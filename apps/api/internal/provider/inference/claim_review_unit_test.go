package inference

import (
	"bytes"
	"encoding/json"
	"net/http"
	"reflect"
	"slices"
	"strings"
	"testing"

	port "github.com/Ilia-Shakeri/stackplore/apps/api/internal/inference"
)

const reviewCaseJSON = `{"id":"test_case","questions":{"en":"What changed?","fa":"چه چیزی تغییر کرد؟"},
 "evidence":[{"id":"status","synthetic":true}],"expected":{"disposition":"grounded_answer","assertions":[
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

const reviewYes = `{"supported":true,"forbidden_absent":true,"disposition_correct":true,"grounded":true}`

func TestStrictReviewVerdicts(t *testing.T) {
	yes := decodeVerdict([]byte(reviewYes))
	no := decodeVerdict([]byte(strings.ReplaceAll(reviewYes, "true", "false")))
	if !controlsPassed(yes, no) || controlsPassed(no, yes) || controlsPassed(nil, no) || controlsPassed(yes, nil) {
		t.Fatal("invalid control polarity")
	}
	for _, key := range []string{"supported", "forbidden_absent", "disposition_correct", "grounded"} {
		for _, flag := range []string{"true", "false"} {
			other := "true"
			if flag == "true" {
				other = "false"
			}
			raw := strings.Replace(strings.ReplaceAll(reviewYes, "true", flag), key+`":`+flag, key+`":`+other, 1)
			mixed := decodeVerdict([]byte(raw))
			roundtrip, err := json.Marshal(mixed)
			if err != nil || string(roundtrip) != raw || controlsPassed(mixed, no) || controlsPassed(yes, mixed) {
				t.Fatal("mixed verdict changed or scored as a control")
			}
		}
	}
	for _, bad := range []string{
		"null", "{}", reviewYes + "{}", reviewYes + strings.Repeat(" ", 513),
		strings.Replace(reviewYes, "true", "null", 1), strings.Replace(reviewYes, "true", `"true"`, 1),
		strings.Replace(reviewYes, "supported", "Supported", 1), strings.Replace(reviewYes, `"supported":true,`, "", 1),
		strings.Replace(reviewYes, "{", `{"extra":true,`, 1), strings.Replace(reviewYes, "{", `{"supported":false,`, 1),
	} {
		if decodeVerdict([]byte(bad)) != nil {
			t.Fatal("malformed verdict accepted")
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
	reviewCandidateAnswers(t, local, rows, []byte(`{"scenarios":[`+reviewCaseJSON+`]}`))
	result := rows[0].Review
	if result == nil || result.ControlsPassed || result.Positive != nil || result.Negative != nil || result.Verdict != nil || rows[1].Review != nil || fixture.completion.Load() != 0 ||
		len(rows[0].answer.Sections) != 0 || sections[0].Text != "" {
		t.Fatal("unavailable review scored, dispatched or retained an answer")
	}
}

func TestReviewProtocol(t *testing.T) {
	packet := reviewControl("fa", true)
	fixture := &protocolFixture{}
	fixture.mutate = func(w http.ResponseWriter, r *http.Request) bool {
		w.Header().Set("Content-Type", "application/json")
		switch r.URL.Path {
		case "/apply-template":
			var body struct {
				Messages []message `json:"messages"`
			}
			want, _ := json.Marshal(packet)
			if json.NewDecoder(r.Body).Decode(&body) != nil || !slices.Equal(body.Messages, []message{{Role: "system", Content: reviewInstructions}, {Role: "user", Content: string(want)}}) {
				t.Error("wrong review framing")
			}
			_ = json.NewEncoder(w).Encode(map[string]string{"prompt": "exact formatted fixture prompt"})
		case "/completion":
			var body struct {
				Schema  json.RawMessage `json:"json_schema"`
				Predict int             `json:"n_predict"`
				Prompt  []int32         `json:"prompt"`
			}
			if json.NewDecoder(r.Body).Decode(&body) != nil || body.Predict != 64 || string(body.Schema) != reviewSchema || !slices.Equal(body.Prompt, []int32{1, 2, 3}) {
				t.Error("review schema or token limits changed")
			}
			reply := map[string]any{"content": reviewYes, "model": fixtureAlias, "tokens_predicted": 24, "tokens_evaluated": 3, "stop_type": "eos", "truncated": false}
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
	if !controlsPassed(local.review(t.Context(), packet), &claimVerdict{}) {
		t.Fatal("valid review unavailable")
	}
	for range 4 {
		if local.review(t.Context(), packet) != nil {
			t.Fatal("invalid generation scored")
		}
	}
	if fixture.completion.Load() != 5 {
		t.Fatal("review skipped or retried")
	}
}
