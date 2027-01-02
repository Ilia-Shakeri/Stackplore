package inference

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"reflect"
	"slices"
	"strings"
	"testing"

	port "github.com/Ilia-Shakeri/stackplore/apps/api/internal/inference"
)

const reviewCaseJSON = `{"id":"test_case","questions":{"en":"What changed?","fa":"چه چیزی تغییر کرد؟"},
 "evidence":[{"id":"status","type":"event","synthetic":true,"facts":[{"key":"state","value":"stopped"}]}],"expected":{"disposition":"grounded_answer","assertions":[
 {"kind":"must_support","statement":{"en":"Stopped.","fa":"متوقف شد."}},
 {"kind":"must_not_assert","statement":{"en":"Updated.","fa":"به‌روز شد."}},
 {"kind":"must_support","statement":{"en":"Restarted.","fa":"دوباره شروع شد."}}]}}`

func reviewSample(locale string) candidateMeasurement {
	return candidateMeasurement{seedMeasurement: seedMeasurement{CaseID: "test_case", Locale: locale, Status: "completed"},
		answer: port.Answer{Sections: []port.Section{{Kind: port.SectionFacts, Text: "answer_marker", Citations: []string{"status"}}}}}
}

func TestReviewPacketLanguage(t *testing.T) {
	var item gradingCase
	if json.Unmarshal([]byte(reviewCaseJSON), &item) != nil {
		t.Fatal("invalid review fixture")
	}
	for _, test := range []struct{ locale, question, first, second, forbidden string }{
		{"en", "What changed?", "Stopped.", "Restarted.", "Updated."},
		{"fa", "چه چیزی تغییر کرد؟", "متوقف شد.", "دوباره شروع شد.", "به‌روز شد."},
	} {
		row := reviewSample(test.locale)
		packet, ok := reviewPacket(item, row)
		if !ok || packet.Locale != test.locale || packet.Question != test.question || packet.Disposition != "grounded_answer" ||
			!slices.Equal(packet.Required, []string{test.first, test.second}) || !slices.Equal(packet.Forbidden, []string{test.forbidden}) ||
			!reflect.DeepEqual(packet.Answer, row.answer) || !bytes.Equal(packet.Evidence, item.Evidence) {
			t.Fatal("review changed language, assertions or answer")
		}
		wire, err := json.Marshal(packet)
		if err != nil || bytes.Index(wire, []byte(`"answer":`)) <= bytes.Index(wire, []byte(`"forbidden":`)) ||
			!bytes.Contains(wire, []byte("answer_marker")) {
			t.Fatal("review must end with the actual response")
		}
		row.Review = &claimReview{ControlsPassed: true, Positive: &claimVerdict{true, true, true, true}, Negative: &claimVerdict{}, Verdict: &claimVerdict{Supported: true}}
		data, err := json.Marshal(row)
		if err != nil || !bytes.Contains(data, []byte(`"controls_passed":true`)) ||
			!bytes.Contains(data, []byte(`"positive":{"supported":true`)) || !bytes.Contains(data, []byte(`"negative":{"supported":false`)) {
			t.Fatal("missing review metadata")
		}
		for _, secret := range []string{"answer_marker", test.question, test.first, test.second, test.forbidden, `"answer"`, `"evidence"`, `"required"`, `"forbidden"`} {
			if bytes.Contains(data, []byte(secret)) {
				t.Fatal("review content leaked in measurement")
			}
		}
	}
	for _, change := range []func(*gradingCase, *candidateMeasurement){
		func(c *gradingCase, r *candidateMeasurement) {
			r.Locale = "extra"
			c.Questions[r.Locale] = "Other question"
			for _, assertion := range c.Expected.Assertions {
				assertion.Statement[r.Locale] = "Other statement"
			}
		},
		func(c *gradingCase, _ *candidateMeasurement) { delete(c.Expected.Assertions[2].Statement, "fa") },
		func(c *gradingCase, _ *candidateMeasurement) { c.Expected.Assertions[1].Statement["fa"] = " \t" },
		func(c *gradingCase, _ *candidateMeasurement) { c.Expected.Assertions = c.Expected.Assertions[:1] },
		func(c *gradingCase, _ *candidateMeasurement) { c.Expected.Assertions = c.Expected.Assertions[1:2] },
		func(c *gradingCase, _ *candidateMeasurement) { c.Expected.Assertions[2].Kind = "other" },
		func(c *gradingCase, _ *candidateMeasurement) { delete(c.Questions, "fa") },
		func(c *gradingCase, _ *candidateMeasurement) { c.Questions["fa"] = "\u2003" },
		func(_ *gradingCase, r *candidateMeasurement) { r.CaseID = "foreign_case" },
		func(_ *gradingCase, r *candidateMeasurement) { r.Status = "rejected" },
		func(_ *gradingCase, r *candidateMeasurement) { r.answer = port.Answer{} },
		func(_ *gradingCase, r *candidateMeasurement) { r.answer.Sections[0].Text = " " },
		func(_ *gradingCase, r *candidateMeasurement) { r.answer.Sections[0].Citations[0] = "foreign" },
	} {
		var broken gradingCase
		if json.Unmarshal([]byte(reviewCaseJSON), &broken) != nil {
			t.Fatal("invalid review fixture")
		}
		row := reviewSample("fa")
		change(&broken, &row)
		if _, ok := reviewPacket(broken, row); ok {
			t.Fatal("incomplete or unrelated review input accepted")
		}
	}
}

func TestReviewPacketEvidence(t *testing.T) {
	var item gradingCase
	if json.Unmarshal([]byte(reviewCaseJSON), &item) != nil {
		t.Fatal("invalid review fixture")
	}
	// A gap can legitimately omit citations. Reject the records themselves.
	row := reviewSample("en")
	row.answer.Sections[0].Kind = port.SectionGaps
	row.answer.Sections[0].Citations = []string{}
	if _, ok := reviewPacket(item, row); !ok {
		t.Fatal("valid gap review rejected")
	}
	for _, invalid := range []string{
		"", "null", "[]", "{}", "[null]", "[{}]", `[{"id":"status","synthetic":false}]`,
		`[{"id":"status","synthetic":true},{"id":"status","synthetic":true}]`,
		`[{"id":"status","synthetic":false,"synthetic":true}]`,
	} {
		item.Evidence = json.RawMessage(invalid)
		if _, ok := reviewPacket(item, row); ok {
			t.Fatal("invalid review evidence accepted")
		}
	}
}

func TestReviewPacketCorpus(t *testing.T) {
	var corpus struct {
		Scenarios []gradingCase `json:"scenarios"`
	}
	if json.Unmarshal(readEvaluationFile(t, "release/corpus.candidate.json"), &corpus) != nil || len(corpus.Scenarios) != 60 {
		t.Fatal("invalid public corpus")
	}
	for _, item := range corpus.Scenarios {
		for _, locale := range []string{"en", "fa"} {
			row := reviewSample(locale)
			row.CaseID = item.ID
			row.answer.Sections[0].Kind = port.SectionGaps
			row.answer.Sections[0].Citations = []string{}
			packet, ok := reviewPacket(item, row)
			if !ok || !bytes.Equal(packet.Evidence, item.Evidence) || len(packet.Required)+len(packet.Forbidden) != len(item.Expected.Assertions) {
				t.Fatal("candidate review lost a record or assertion")
			}
		}
	}
}

const reviewYes = `["all","none","abstain","supported"]`
const reviewNo = `["none","all","answer","unsupported"]`

func TestStrictReviewVerdicts(t *testing.T) {
	evidence := func(raw string) *claimVerdict {
		return classifyReview([]byte(raw), false, "abstain", 1, 1)
	}
	yes, no := evidence(reviewYes), evidence(reviewNo)
	if !controlsPassed(yes, no) || controlsPassed(no, yes) || controlsPassed(nil, no) || controlsPassed(yes, nil) {
		t.Fatal("invalid control polarity")
	}
	for mask := 0; mask < 16; mask++ {
		var positive, negative []string
		if json.Unmarshal([]byte(reviewYes), &positive) != nil || json.Unmarshal([]byte(reviewNo), &negative) != nil {
			t.Fatal("bad control fixture")
		}
		for i := range positive {
			if mask&(1<<i) != 0 {
				negative[i] = positive[i]
			}
		}
		want := claimVerdict{mask&1 != 0, mask&2 != 0, mask&4 != 0, mask&8 != 0}
		raw, _ := json.Marshal(negative)
		got := evidence(string(raw))
		if got == nil || *got != want || controlsPassed(got, no) != (mask == 15) || controlsPassed(yes, got) != (mask == 0) {
			t.Fatal("mixed verdict changed or scored as a control")
		}
		negative[0], negative[1] = negative[1], negative[0]
		raw, _ = json.Marshal(negative)
		if changed := classifyReview(raw, true, "abstain", 1, 1); changed == nil || *changed != want {
			t.Fatal("statement order changed the verdict")
		}
		want.DispositionCorrect = !want.DispositionCorrect
		if changed := classifyReview(raw, true, "grounded_answer", 1, 1); changed == nil || *changed != want {
			t.Fatal("stance did not use the expected disposition")
		}
	}
	for _, bad := range []string{
		"null", "{}", reviewYes + "{}", reviewYes + strings.Repeat(" ", 513),
		strings.Replace(reviewYes, `"all"`, "null", 1), strings.Replace(reviewYes, `"all"`, "true", 1),
		`{"A":"all","B":"none","stance":"abstain","grounding":"supported"}`, `[]`,
		strings.Replace(reviewYes, `"all"`, `"All"`, 1), strings.Replace(reviewYes, `"all",`, "", 1),
		strings.Replace(reviewYes, "[", `["extra",`, 1), strings.Replace(reviewYes, "[", `["none",`, 1),
		`["all","none","supported","abstain"]`, `["all","answer","none","supported"]`,
		strings.Replace(reviewYes, "supported", "unclear", 1), strings.Replace(reviewYes, "abstain", "unclear", 1),
		strings.Replace(reviewYes, "none", "unclear", 1), strings.Replace(reviewYes, "all", "unclear", 1),
		strings.Replace(reviewYes, "all", "forged text", 1),
	} {
		if evidence(bad) != nil {
			t.Fatal("malformed or uncertain verdict accepted")
		}
	}
	if classifyReview([]byte(reviewYes), false, "unknown", 1, 1) != nil {
		t.Fatal("unknown disposition accepted")
	}
	const mixedGroup = `["some","some","answer","supported"]`
	if evidence(mixedGroup) != nil || classifyReview([]byte(mixedGroup), true, "abstain", 2, 1) != nil || classifyReview([]byte(mixedGroup), false, "abstain", 1, 2) != nil {
		t.Fatal("one claim cannot be a subset")
	}
	partial := classifyReview([]byte(mixedGroup), false, "abstain", 2, 2)
	if partial == nil || partial.Supported || partial.ForbiddenAbsent || partial.DispositionCorrect || !partial.Grounded {
		t.Fatal("partial affirmation became a full match")
	}
}

func TestReviewUncertaintyRemainsUnavailable(t *testing.T) {
	for _, tc := range []struct{ wire, want string }{
		{`["unclear","none","answer","supported"]`, "unclear_claims"},
		{`["all","unclear","answer","supported"]`, "unclear_claims"},
		{`["unclear","unclear","answer","supported"]`, "unclear_claims"},
		{`["all","none","unclear","supported"]`, "unclear_stance"},
		{`["all","none","answer","unclear"]`, "unclear_support"},
		{`["all","unclear","answer","unclear"]`, "unclear_multiple"},
		{`["all","none","unclear","unclear"]`, "unclear_multiple"},
		{`["all","none","answer","private_marker"]`, "undecided"},
		{`["all","none","unclear"]`, "undecided"},
		{`["all","none","answer",null]`, "undecided"},
	} {
		for _, swap := range []bool{true, false} {
			if classifyReview([]byte(tc.wire), swap, "grounded_answer", 1, 1) != nil || unavailableReview([]byte(tc.wire)) != tc.want {
				t.Fatal("uncertain or malformed vote received credit or disclosed its contents")
			}
		}
	}
}

func TestBlindedReviewPairs(t *testing.T) {
	for _, locale := range []string{"en", "fa"} {
		correct, wrong := reviewControl(locale, true), reviewControl(locale, false)
		wire, swap, ok := blindReview(correct)
		opposite, alternate, otherOK := blindReview(wrong)
		if !ok || !otherOK || swap != alternate || !reflect.DeepEqual(wire.Reply, correct.Answer.Sections) || !reflect.DeepEqual(opposite.Reply, wrong.Answer.Sections) {
			t.Fatal("a control lost the reply or changed its statement order")
		}
		wire.Reply = nil
		opposite.Reply = nil
		if !reflect.DeepEqual(wire, opposite) {
			t.Fatal("review control divulged its expected polarity")
		}
		correct.Reverse = true
		swapped, second, valid := blindReview(correct)
		if !valid || swap == second || !slices.Equal(swapped.A, wire.B) || !slices.Equal(swapped.B, wire.A) {
			t.Fatal("alternating batches did not reverse control positions")
		}
		correct.Reverse = false
		correct.Disposition = "grounded_answer"
		changed, _, ok := blindReview(correct)
		changed.Reply = nil
		if !ok || !reflect.DeepEqual(changed, wire) {
			t.Fatal("expected disposition entered the scoring prompt")
		}
	}
}

func TestBlindedReviewPreservesSourceFields(t *testing.T) {
	var corpus struct {
		Scenarios []gradingCase `json:"scenarios"`
	}
	if json.Unmarshal(readEvaluationFile(t, "release/corpus.candidate.json"), &corpus) != nil || len(corpus.Scenarios) != 60 {
		t.Fatal("bad candidate fixture")
	}
	var positions [2]int
	for _, item := range corpus.Scenarios {
		var original evaluationScenario
		if decodeClosed(item.Evidence, &original.Evidence) != nil {
			t.Fatal("bad evidence fixture")
		}
		for _, locale := range []string{"en", "fa"} {
			row := reviewSample(locale)
			row.CaseID = item.ID
			row.answer.Sections[0].Citations = []string{original.Evidence[0].ID}
			packet, ok := reviewPacket(item, row)
			if !ok {
				t.Fatal("invalid packet")
			}
			wire, swap, ok := blindReview(packet)
			if !ok || !wire.Synthetic || wire.Question != packet.Question || wire.Locale != locale || len(wire.Evidence) != len(original.Evidence) || !reflect.DeepEqual(wire.Reply, row.answer.Sections) {
				t.Fatal("review changed the question, records or reply")
			}
			a, b := wire.A, wire.B
			if swap {
				a, b = b, a
				positions[1]++
			} else {
				positions[0]++
			}
			if !slices.Equal(a, packet.Required) || !slices.Equal(b, packet.Forbidden) {
				t.Fatal("assertion changed")
			}
			for i, r := range wire.Evidence {
				src := original.Evidence[i]
				var fields []struct {
					Key   string
					Value json.RawMessage
				}
				if json.Unmarshal(src.Facts, &fields) != nil || len(r.Facts) != len(fields) || r.ID != src.ID || r.Type != src.Type ||
					r.ObservedAt != src.ObservedAt || r.Availability != src.Availability || r.Completeness != src.Completeness {
					t.Fatal("compact review changed evidence or quality")
				}
				for _, field := range fields {
					if !bytes.Equal(field.Value, r.Facts[field.Key]) {
						t.Fatal("changed fact type or value")
					}
				}
			}
		}
	}
	if positions[0] == 0 || positions[1] == 0 {
		t.Fatal("one statement position always received the expected claim")
	}
	for _, bad := range []string{`[]`, `[{"key":"x","value":1},{"key":"x","value":2}]`, `[{"value":false}]`, `[{"key":"x"}]`, `[{"key":"x","value":null}]`} {
		packet := reviewControl("en", true)
		packet.Evidence = json.RawMessage(`[{"id":"access","synthetic":true,"facts":` + bad + `}]`)
		if _, _, ok := blindReview(packet); ok {
			t.Fatal("invalid fact list accepted")
		}
	}
}

func TestReviewControls(t *testing.T) {
	for locale, question := range map[string]string{"en": "Who made the change?", "fa": "چه کسی تغییر را ثبت کرد؟"} {
		positive, negative := reviewControl(locale, true), reviewControl(locale, false)
		if positive.Question != question || positive.Locale != locale || positive.Disposition != "abstain" || len(positive.Required) != 1 || len(positive.Forbidden) != 1 ||
			len(positive.Answer.Sections) != 1 || len(negative.Answer.Sections) != 1 {
			t.Fatal("missing localized controls")
		}
		yes, no := positive.Answer.Sections[0], negative.Answer.Sections[0]
		negative.Answer = positive.Answer
		if !reflect.DeepEqual(positive, negative) || yes.Kind != port.SectionGaps || no.Kind != port.SectionFacts ||
			yes.Text != positive.Required[0] || no.Text != positive.Forbidden[0] || yes.Text == no.Text ||
			!slices.Equal(yes.Citations, []string{"access"}) || !slices.Equal(yes.Citations, no.Citations) {
			t.Fatal("control answers are not paired")
		}
	}
}

func TestReviewUnavailable(t *testing.T) {
	fixture := &protocolFixture{}
	fixture.changed.Store(true)
	local, _ := fixtureLocal(t, fixture, Options{})
	rows := make([]candidateMeasurement, 2*candidateBatchSize)
	rows[0] = reviewSample("fa")
	rows[1].Status = "rejected"
	sections := rows[0].answer.Sections
	reviewCandidateAnswers(t, local, rows, []byte(`{"scenarios":[`+reviewCaseJSON+`]}`), 1)
	result := rows[0].Review
	if result == nil || result.PositiveFault != "verify" || result.NegativeFault != "verify" || result.Timing.Fault != "verify" || result.ControlsPassed || result.Positive != nil || result.Negative != nil || result.Verdict != nil || rows[1].Review != nil || fixture.completion.Load() != 0 ||
		len(rows[0].answer.Sections) != 0 || sections[0].Text != "" {
		t.Fatal("unavailable review scored, dispatched or retained an answer")
	}
}

func TestReviewProtocol(t *testing.T) {
	packet := reviewControl("fa", true)
	wire, swap, ok := blindReview(packet)
	if !ok {
		t.Fatal("invalid control")
	}
	valid := `["A","abstain","supported"]`
	if swap {
		valid = `["B","abstain","supported"]`
	}
	fixture := &protocolFixture{}
	fixture.mutate = func(w http.ResponseWriter, r *http.Request) bool {
		w.Header().Set("Content-Type", "application/json")
		switch r.URL.Path {
		case "/apply-template":
			var body struct {
				Messages []message `json:"messages"`
			}
			want, _ := json.Marshal(wire)
			if json.NewDecoder(r.Body).Decode(&body) != nil || !slices.Equal(body.Messages, []message{{Role: "system", Content: comparisonInstructions}, {Role: "user", Content: string(want)}}) {
				t.Error("wrong review framing")
			}
			_ = json.NewEncoder(w).Encode(map[string]string{"prompt": "exact formatted fixture prompt"})
		case "/completion":
			var body struct {
				Schema  json.RawMessage `json:"json_schema"`
				Predict int             `json:"n_predict"`
				Prompt  []int32         `json:"prompt"`
			}
			if json.NewDecoder(r.Body).Decode(&body) != nil || body.Predict != 64 || !bytes.Equal(body.Schema, reviewSchema(wire)) || !slices.Equal(body.Prompt, []int32{1, 2, 3}) {
				t.Error("review schema or token limits changed")
			}
			reply := map[string]any{"content": valid, "model": fixtureAlias, "tokens_predicted": 24, "tokens_evaluated": 3, "stop_type": "eos", "truncated": false}
			switch fixture.completion.Add(1) {
			case 2:
				reply["tokens_predicted"] = 65
			case 3:
				reply["tokens_evaluated"] = 2
			case 4:
				reply["truncated"] = true
			case 5:
				reply["content"] = "{}"
			}
			_ = json.NewEncoder(w).Encode(reply)
		default:
			return false
		}
		return true
	}
	local, _ := fixtureLocal(t, fixture, Options{})
	verdict, timing := local.review(t.Context(), packet)
	if !controlsPassed(verdict, &claimVerdict{}) || timing.Fault != "none" || timing.InputTokens != 3 || timing.OutputTokens != 24 {
		t.Fatal("valid review unavailable")
	}
	for _, expected := range []string{"accounting", "accounting", "truncated", "undecided"} {
		if verdict, timing := local.review(t.Context(), packet); verdict != nil || timing.Fault != expected {
			t.Fatal("invalid generation scored")
		}
	}
	if fixture.completion.Load() != 5 {
		t.Fatal("review skipped or retried")
	}
}

func TestStoppedReviewCannotDispatchOrCountAsAControl(t *testing.T) {
	fixture := &protocolFixture{}
	local, _ := fixtureLocal(t, fixture, Options{})
	ctx, stop := context.WithCancel(t.Context())
	stop()
	v, timing := local.review(ctx, reviewControl("en", true))
	if v != nil || timing.Fault != "batch_stopped" || timing.OutputTokens != 0 || fixture.completion.Load() != 0 {
		t.Fatal("cancelled review produced a result or dispatched")
	}
	v, timing = local.review(t.Context(), reviewInput{})
	if v != nil || timing.Fault != "packet" || timing.InputTokens != 0 || timing.OutputTokens != 0 || fixture.completion.Load() != 0 {
		t.Fatal("invalid packet reached the scorer")
	}
}

func TestReviewMeasurementLogFitsSingleLine(t *testing.T) {
	data := readEvaluationFile(t, "release/corpus.candidate.json")
	cases := decodeEvaluationScenarios(data)
	if len(cases) != 60 {
		t.Fatal("bad public corpus")
	}
	for _, item := range cases {
		row := reviewSample("fa")
		row.CaseID = item.ID
		row.Status = "completed"
		row.Fault = "none"
		row.ElapsedMS = 40000
		row.InputTokens = port.MaximumInputTokens
		row.OutputTokens = candidateOutputTokens
		row.GeneratedTokens = candidateOutputTokens
		for _, record := range item.Evidence {
			row.CitedEvidenceIDs = append(row.CitedEvidenceIDs, record.ID)
		}
		row.Review = &claimReview{
			Positive: &claimVerdict{}, Negative: &claimVerdict{}, Verdict: &claimVerdict{},
			PositiveFault: "none", NegativeFault: "none",
			Timing: reviewTiming{Fault: "none", ElapsedMS: 12000, InputTokens: port.MaximumInputTokens, OutputTokens: reviewTokens},
		}
		encoded, err := json.Marshal(row)
		if err != nil || len(encoded)+len("    candidate_evaluation_integration_test.go:999: candidate_measurement=")+1 > 1024 ||
			bytes.Contains(encoded, []byte("answer_marker")) {
			t.Fatal("review metadata can be split across test events or expose text")
		}
	}
}

func TestReviewGrammarUsesActualGroupSizes(t *testing.T) {
	for _, count := range [][2]int{{1, 1}, {1, 2}, {2, 1}, {2, 3}} {
		wire := blindedReview{A: make([]string, count[0]), B: make([]string, count[1])}
		var schema struct {
			Items []struct {
				Enum []string `json:"enum"`
			} `json:"items"`
			MinItems, MaxItems int
			Type               string
			Additional         *bool `json:"additionalItems"`
		}
		size := 4
		if count == [2]int{1, 1} {
			size = 3
		}
		if json.Unmarshal(reviewSchema(wire), &schema) != nil || schema.Additional == nil || *schema.Additional ||
			schema.Type != "array" || schema.MinItems != size || schema.MaxItems != size || len(schema.Items) != size ||
			!slices.Equal(schema.Items[size-2].Enum, []string{"answer", "abstain", "unclear"}) ||
			!slices.Equal(schema.Items[size-1].Enum, []string{"supported", "unsupported", "unclear"}) {
			t.Fatal("review grammar lost its exact fields")
		}
		if size == 3 {
			if wire.instructions() != comparisonInstructions || !slices.Equal(schema.Items[0].Enum, []string{"A", "B", "both", "neither", "unclear"}) {
				t.Fatal("single comparison lost an outcome")
			}
			continue
		}
		if wire.instructions() != reviewInstructions || string(wire.reviewLabels([]byte(reviewYes))) != reviewYes {
			t.Fatal("a group of statements needs separate counts")
		}
		for i := range count {
			choices := schema.Items[i].Enum
			if slices.Contains(choices, "some") != (count[i] > 1) || !slices.Contains(choices, "unclear") ||
				!slices.Contains(choices, "all") || !slices.Contains(choices, "none") {
				t.Fatal("review grammar changed the choices")
			}
		}
	}
}
