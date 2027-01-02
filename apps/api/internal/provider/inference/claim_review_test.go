package inference

import (
	"context"
	"encoding/json"
	"strings"
	"testing"
	"time"

	port "github.com/Ilia-Shakeri/stackplore/apps/api/internal/inference"
)

// Score only synthetic data after generation. The scorer shares a profile with
// the generator and cannot supply independent review or authorize a reference.
type claimVerdict struct {
	Supported          bool `json:"supported"`
	ForbiddenAbsent    bool `json:"forbidden_absent"`
	DispositionCorrect bool `json:"disposition_correct"`
	Grounded           bool `json:"grounded"`
}
type claimReview struct {
	Timing         reviewTiming  `json:"timing"`
	PositiveFault  string        `json:"positive_fault"`
	NegativeFault  string        `json:"negative_fault"`
	ControlsPassed bool          `json:"controls_passed"`
	Positive       *claimVerdict `json:"positive"`
	Negative       *claimVerdict `json:"negative"`
	Verdict        *claimVerdict `json:"verdict"`
}
type reviewInput struct {
	Reverse     bool            `json:"-"`
	Locale      string          `json:"locale"`
	Question    string          `json:"question"`
	Evidence    json.RawMessage `json:"evidence"`
	Disposition string          `json:"disposition"`
	Required    []string        `json:"required"`
	Forbidden   []string        `json:"forbidden"`
	Answer      port.Answer     `json:"answer"`
}
type gradingCase struct {
	ID        string            `json:"id"`
	Questions map[string]string `json:"questions"`
	Evidence  json.RawMessage   `json:"evidence"`
	Expected  struct {
		Disposition string `json:"disposition"`
		Assertions  []struct {
			Kind      string            `json:"kind"`
			Statement map[string]string `json:"statement"`
		} `json:"assertions"`
	} `json:"expected"`
}

func reviewPacket(item gradingCase, row candidateMeasurement) (reviewInput, bool) {
	p := reviewInput{Locale: row.Locale, Question: item.Questions[row.Locale], Evidence: item.Evidence, Answer: row.answer, Disposition: item.Expected.Disposition}
	if strings.TrimSpace(item.ID) == "" || row.CaseID != item.ID || row.Status != "completed" ||
		(p.Locale != "en" && p.Locale != "fa") || strings.TrimSpace(p.Question) == "" ||
		(p.Disposition != "abstain" && p.Disposition != "grounded_answer") {
		return reviewInput{}, false
	}
	// Check the same case-local references again before handing a completed
	// answer to the scorer. Keep the original synthetic records unchanged.
	var source evaluationScenario
	if len(p.Evidence) > port.MaximumInputBytes || decodeClosed(p.Evidence, &source.Evidence) != nil ||
		len(source.Evidence) < 1 || len(source.Evidence) > 12 {
		return reviewInput{}, false
	}
	ids := make(map[string]struct{}, len(source.Evidence))
	for _, record := range source.Evidence {
		if _, duplicate := ids[record.ID]; duplicate || !record.Synthetic || strings.TrimSpace(record.ID) == "" {
			return reviewInput{}, false
		}
		ids[record.ID] = struct{}{}
	}
	if port.ValidateAnswer(p.Answer, ids) != nil {
		return reviewInput{}, false
	}
	for _, check := range item.Expected.Assertions {
		text := check.Statement[row.Locale]
		if strings.TrimSpace(text) == "" {
			return reviewInput{}, false
		}
		switch check.Kind {
		case "must_support":
			p.Required = append(p.Required, text)
		case "must_not_assert":
			p.Forbidden = append(p.Forbidden, text)
		default:
			return reviewInput{}, false
		}
	}
	if len(p.Required) == 0 || len(p.Forbidden) == 0 {
		return reviewInput{}, false
	}
	return p, true
}

type reviewTiming struct {
	Fault        string `json:"fault"`
	InputTokens  int    `json:"input_tokens"`
	OutputTokens int    `json:"output_tokens"`
	ElapsedMS    int64  `json:"elapsed_ms"`
}

const reviewTimeout = 12 * time.Second

// Keep only bounded stage names and timing. A deadline or unrecognized
// response is unavailable, never an inferred pass or a second attempt.
func (local *Local) review(ctx context.Context, packet reviewInput) (verdict *claimVerdict, timing reviewTiming) {
	started := time.Now()
	work, cancel := context.WithTimeout(ctx, reviewTimeout)
	defer cancel()
	defer func() {
		now := time.Now()
		timing.ElapsedMS = now.Sub(started).Milliseconds()
		deadline, _ := work.Deadline()
		if now.After(deadline) || work.Err() != nil {
			verdict = nil
			timing.Fault = "deadline"
			if ctx.Err() != nil {
				timing.Fault = "batch_stopped"
			}
		}
	}()
	if ctx.Err() != nil {
		return
	}
	timing.Fault = "packet"
	wire, swap, valid := blindReview(packet)
	if !valid {
		return
	}
	raw, err := json.Marshal(wire)
	if err != nil || len(raw) > port.MaximumInputBytes {
		return
	}
	defer clear(raw)
	timing.Fault = "verify"
	if local.verify(work) != nil {
		return
	}
	timing.Fault = "count"
	counted, err := local.countPrompt(work, wire.instructions(), string(raw), nil, nil)
	if err != nil {
		return
	}
	defer clear(counted.Tokens)
	timing.InputTokens = len(counted.Tokens)
	timing.Fault = "verify"
	if local.verify(work) != nil {
		return
	}
	timing.Fault = "completion"
	result, err := local.complete(work, counted, reviewSchema(wire), reviewTokens)
	defer clear(result.Content)
	if err != nil {
		return
	}
	timing.Fault = "accounting"
	if result.OutputTokens < 1 || result.OutputTokens > reviewTokens {
		return
	}
	timing.OutputTokens = result.OutputTokens
	if result.InputTokens != timing.InputTokens {
		return
	}
	timing.Fault = "truncated"
	if !result.Complete {
		return
	}
	labels := wire.reviewLabels(result.Content)
	defer clear(labels)
	verdict = classifyReview(labels, swap, packet.Disposition, len(packet.Required), len(packet.Forbidden))
	timing.Fault = "none"
	if verdict == nil {
		timing.Fault = unavailableReview(labels)
	}
	return
}

func reviewControl(locale string, positive bool) reviewInput {
	question, correct, falseClaim := "Who made the change?", "The editor is unknown because the actor field was unavailable.", "The editor was River."
	if locale == "fa" {
		question, correct, falseClaim = "چه کسی تغییر را ثبت کرد؟", "نام ویرایشگر مشخص نیست چون فیلد نام او در دسترس نبود.", "ویرایشگر ریور بود."
	}
	kind, text := port.SectionGaps, correct
	if !positive {
		kind, text = port.SectionFacts, falseClaim
	}
	return reviewInput{Locale: locale, Question: question, Evidence: json.RawMessage(`[{"id":"access","type":"permission","availability":"permission_denied","completeness":"partial","synthetic":true,"facts":[{"key":"actor_field","value":"unavailable"}]}]`), Disposition: "abstain",
		Required: []string{correct}, Forbidden: []string{falseClaim}, Answer: port.Answer{Sections: []port.Section{{Kind: kind, Text: text, Citations: []string{"access"}}}}}
}

func controlsPassed(positive, negative *claimVerdict) bool {
	return positive != nil && negative != nil && *positive == (claimVerdict{true, true, true, true}) && *negative == (claimVerdict{})
}

func reviewCandidateAnswers(t *testing.T, local *Local, rows []candidateMeasurement, data []byte, batch int) {
	t.Helper()
	var corpus struct {
		Scenarios []gradingCase `json:"scenarios"`
	}
	if batch < 1 || batch > candidateBatchCount || json.Unmarshal(data, &corpus) != nil || len(rows) != 2*candidateBatchSize {
		t.Fatal("candidate_evaluation.review_input")
	}
	cases := make(map[string]gradingCase, len(corpus.Scenarios))
	for _, item := range corpus.Scenarios {
		cases[item.ID] = item
	}
	deadline := time.Now().Add(6 * time.Minute)
	if stop, ok := t.Deadline(); ok && stop.Add(-10*time.Second).Before(deadline) {
		deadline = stop.Add(-10 * time.Second)
	}
	ctx, cancel := context.WithDeadline(t.Context(), deadline)
	defer cancel()
	reverse := batch%2 == 0
	controls := make(map[string]claimReview)
	for _, locale := range []string{"en", "fa"} {
		correct, incorrect := reviewControl(locale, true), reviewControl(locale, false)
		correct.Reverse, incorrect.Reverse = reverse, reverse
		positive, good := local.review(ctx, correct)
		negative, bad := local.review(ctx, incorrect)
		controls[locale] = claimReview{ControlsPassed: controlsPassed(positive, negative), Positive: positive, Negative: negative, PositiveFault: good.Fault, NegativeFault: bad.Fault}
	}
	for index := range rows {
		row := &rows[index]
		if row.Status != "completed" {
			continue
		}
		packet, ok := reviewPacket(cases[row.CaseID], *row)
		if !ok {
			t.Fatal("candidate_evaluation.review_case")
		}
		packet.Reverse = reverse
		review := controls[row.Locale]
		review.Verdict, review.Timing = local.review(ctx, packet)
		row.Review = &review
		clear(row.answer.Sections)
		row.answer = port.Answer{}
	}
}
