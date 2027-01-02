package inference

import (
	"encoding/json"
	"strings"
	"testing"
)

func TestComparisonPreservesAllControlDecisions(t *testing.T) {
	wire := blindedReview{A: []string{"first"}, B: []string{"second"}}
	for _, swap := range []bool{false, true} {
		for _, expected := range []string{"grounded_answer", "abstain"} {
			for _, choice := range []string{"A", "B", "both", "neither"} {
				for _, stance := range []string{"answer", "abstain"} {
					for _, support := range []string{"supported", "unsupported"} {
						raw, _ := json.Marshal([]string{choice, stance, support})
						positive, negative := "A", "B"
						if swap {
							positive, negative = negative, positive
						}
						want := claimVerdict{
							Supported:          choice == positive || choice == "both",
							ForbiddenAbsent:    choice != negative && choice != "both",
							DispositionCorrect: (expected == "abstain") == (stance == "abstain"),
							Grounded:           support == "supported",
						}
						got := classifyReview(wire.reviewLabels(raw), swap, expected, 1, 1)
						if got == nil || *got != want ||
							controlsPassed(got, &claimVerdict{}) != (want == (claimVerdict{true, true, true, true})) ||
							controlsPassed(&claimVerdict{true, true, true, true}, got) != (want == (claimVerdict{})) {
							t.Fatal("paired comparison changed a flag or a control")
						}
					}
				}
			}
		}
	}
}

func TestComparisonRejectsPartialOrMalformedDecisions(t *testing.T) {
	wire := blindedReview{A: []string{"first"}, B: []string{"second"}}
	for _, tc := range []struct{ input, fault string }{
		{`["unclear","answer","supported"]`, "unclear_claims"},
		{`["A","unclear","supported"]`, "unclear_stance"},
		{`["neither","answer","unclear"]`, "unclear_support"},
		{`["unclear","unclear","supported"]`, "unclear_multiple"},
		{`["A","answer","supported"]` + strings.Repeat(" ", 513), "undecided"},
		{`["B","answer",null]`, "undecided"},
		{`["A",true,"supported"]`, "undecided"},
		{`["both","answer"]`, "undecided"},
		{`["Some","answer","supported"]`, "undecided"},
		{`["A","abstain","supported"][]`, "undecided"},
		{`["A","unsupported","answer"]`, "undecided"},
		{reviewYes, "undecided"}, {reviewNo, "undecided"},
	} {
		labels := wire.reviewLabels([]byte(tc.input))
		if classifyReview(labels, false, "abstain", 1, 1) != nil || unavailableReview(labels) != tc.fault {
			t.Fatal("undecided comparison counted or fault lost")
		}
	}
}
