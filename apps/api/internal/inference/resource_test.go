package inference

import (
	"context"
	"encoding/json"
	"slices"
	"strconv"
	"strings"
	"testing"

	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/domain"
)

func TestResourceReferenceSchemaRejectsAmbiguousHandles(t *testing.T) {
	for _, invalid := range []struct{ all, allowed []string }{
		{[]string{"e1"}, nil},
		{[]string{"e1"}, []string{"e2"}},
		{[]string{"e1", "e2"}, []string{"e1", "e1"}},
		{[]string{"e1", "e1"}, []string{"e1"}},
		{[]string{"e1", "g1"}, []string{"e1"}},
		{[]string{"e01"}, []string{"e01"}},
	} {
		if _, err := AnswerSchemaForResourceReferences(invalid.all, invalid.allowed); err != ErrInvalid {
			t.Fatal("invalid field handles accepted")
		}
	}
}

func TestResourceGrammarFitsCompletionEnvelope(t *testing.T) {
	t.Parallel()
	maximum := make([]string, MaximumEvidence)
	for i := range maximum {
		maximum[i] = "e" + strconv.Itoa(i+1)
	}
	for _, ids := range [][]string{maximum[:1], maximum[:3], maximum} {
		schema, err := AnswerSchemaForResourceReferences(ids, ids[:1])
		if err != nil {
			t.Fatal("resource grammar unavailable")
		}
		// The full request, including the outer json_schema member, passes
		// the same bounded decoder as the PostgreSQL reservation fixture.
		envelope, err := json.Marshal(map[string]json.RawMessage{"json_schema": schema})
		if err != nil || len(envelope) > MaximumInputBytes || !UniqueJSON(envelope) {
			t.Error("completion envelope exceeds the closed wire contract")
		}
	}
}

func resourceObservation(letter, suffix string) Evidence {
	item := Evidence{ID: "ev_" + strings.Repeat(letter, 64), ResourceID: domain.ResourceID("r1_" + strings.Repeat("A", 42) + suffix)}
	quality := `{"availability":"available","completeness":"complete","observed_at":"2026-01-01T10:00:00Z","synthetic":true}`
	item.Text = `{"version":1,"source_reference":"ev_` + strings.Repeat("c", 64) + `","provider":"demo","configuration_version":1,"policy_version":1,"restore_generation":0,` +
		`"range":{"start":"2026-01-01T09:00:00Z","end":"2026-01-01T10:00:00Z"},"quality":` + quality + `,"more_available":false,` +
		`"records":[{"citation_id":"` + item.ID + `","kind":"resource","resource_id":"` + string(item.ResourceID) + `","quality":` + quality + `,"health":"unknown"}],"item_index":0,"item_count":1}`
	return item
}

func TestResourceBindingsRequireIndependentMetadata(t *testing.T) {
	t.Parallel()
	first, second := resourceObservation("a", "A"), resourceObservation("b", "Q")
	unbound := first
	unbound.ResourceID = ""
	if ResourceBindings([]Evidence{unbound}) != nil || ResourceBindings(nil) != nil {
		t.Fatal("text granted a binding")
	}
	wire, err := json.Marshal(first)
	plain, _ := json.Marshal(unbound)
	if err != nil || string(wire) != string(plain) {
		t.Fatal("private binding changed evidence serialization")
	}
	items := []Evidence{first, {ID: "note", Text: "Plain text"}, second}
	ids := ResourceBindings(items)
	if !slices.Equal(ids, []domain.ResourceID{first.ResourceID, "", second.ResourceID}) {
		t.Fatal("binding order differs from reference order")
	}
	items[0].ResourceID = ""
	if ids[0] != first.ResourceID {
		t.Fatal("binding aliased caller input")
	}
}

func TestResourceBindingMismatchRejectsBeforeCount(t *testing.T) {
	t.Parallel()
	item := resourceObservation("a", "A")
	gateway := fixtureGateway(t, func(b *fixtureBackend) {
		b.count = func(context.Context, Request) (CountedInput, error) {
			t.Fatal("invalid binding reached counting")
			return CountedInput{}, ErrInvalid
		}
	})
	for name, modify := range map[string]func(*Evidence){
		"guide":                 func(e *Evidence) { e.Guidance = true },
		"other owner":           func(e *Evidence) { e.ID = "ev_" + strings.Repeat("b", 64) },
		"noncanonical owner":    func(e *Evidence) { e.Text = strings.Replace(e.Text, e.ID, "note", 1); e.ID = "note" },
		"false binding":         func(e *Evidence) { e.ResourceID = resourceObservation("b", "Q").ResourceID },
		"noncanonical resource": func(e *Evidence) { *e = resourceObservation("a", "B") },
		"fractional version":    func(e *Evidence) { e.Text = strings.Replace(e.Text, `"version":1`, `"version":1.00000000000000001`, 1) },
		"untyped quality":       func(e *Evidence) { e.Text = strings.Replace(e.Text, `"synthetic":true`, `"synthetic":"true"`, 1) },
		"wrong kind":            func(e *Evidence) { e.Text = strings.Replace(e.Text, `"resource"`, `"health"`, 1) },
		"multiple records":      func(e *Evidence) { e.Text = strings.Replace(e.Text, `"records":[`, `"records":[{},`, 1) },
		"case alias":            func(e *Evidence) { e.Text = strings.Replace(e.Text, "resource_id", "Resource_ID", 1) },
		"duplicate key":         func(e *Evidence) { e.Text = strings.Replace(e.Text, `"kind":`, `"kind":"resource","kind":`, 1) },
		"hidden guide":          func(e *Evidence) { e.Text = strings.Replace(e.Text, `"health":`, `"guidance":{},"health":`, 1) },
		"nested alias": func(e *Evidence) {
			e.Text = strings.Replace(e.Text, `"synthetic":`, `"resource_id":"alias","synthetic":`, 1)
		},
	} {
		t.Run(name, func(t *testing.T) {
			bad := item
			modify(&bad)
			req := fixtureRequest()
			req.Evidence = []Evidence{resourceObservation("d", "g"), bad}
			if prepared, err := gateway.Prepare(t.Context(), req); err != ErrInvalid || prepared != nil || ResourceBindings(req.Evidence) != nil {
				t.Fatal("invalid binding accepted or partially exposed")
			}
		})
	}
}

func resourceAnswer(t *testing.T, section Section) Generated {
	t.Helper()
	answer := fixtureGenerated()
	var err error
	answer.Content, err = json.Marshal(Answer{Sections: []Section{section}})
	if err != nil {
		t.Fatal("encode answer fixture")
	}
	return answer
}

func TestResourceBindingSealedBeforeCountAndClearedOnUse(t *testing.T) {
	t.Parallel()
	first, other := resourceObservation("a", "A"), resourceObservation("b", "Q")
	req := fixtureRequest()
	req.Evidence = []Evidence{first}
	var counted []Evidence
	var sent []domain.ResourceID
	gateway := fixtureGateway(t, func(b *fixtureBackend) {
		b.count = func(_ context.Context, detached Request) (CountedInput, error) {
			counted = detached.Evidence
			counted[0] = other
			return CountedInput{Tokens: []int32{1, 2, 3}, Bytes: 30, Revision: "revision_1", ResourceIDs: []domain.ResourceID{other.ResourceID}}, nil
		}
		b.generate = func(_ context.Context, input CountedInput, _ int) (Generated, error) {
			sent = input.ResourceIDs
			if len(sent) != 1 || sent[0] != first.ResourceID {
				t.Fatal("backend replaced original authority")
			}
			sent[0] = other.ResourceID
			return resourceAnswer(t, Section{Kind: SectionFacts, Text: string(other.ResourceID), Citations: []string{first.ID}}), nil
		}
	})
	prepared, err := gateway.Prepare(t.Context(), req)
	if err != nil || req.Evidence[0] != first || len(counted) != 1 || counted[0] != (Evidence{}) {
		t.Fatal("count did not isolate and clear its input")
	}
	req.Evidence[0] = other
	if result, err := gateway.Dispatch(t.Context(), prepared); err != ErrInvalidOutput || len(result.Answer.Sections) != 0 {
		t.Fatal("generation rewrote the allowed binding")
	}
	if len(sent) != 1 || sent[0] != "" || prepared.input.ResourceIDs[0] != "" {
		t.Fatal("consumed input retained bindings")
	}
	if _, err := gateway.Dispatch(t.Context(), prepared); err != ErrPrepared {
		t.Fatal("failed generation was reusable")
	}
}

func TestBareResourceLiteralRequiresCitedBinding(t *testing.T) {
	t.Parallel()
	first, second := resourceObservation("a", "A"), resourceObservation("b", "Q")
	req := fixtureRequest()
	req.Evidence = append(req.Evidence, first, second)
	id := string(first.ResourceID)
	for _, tc := range []struct {
		name  string
		text  string
		cited []string
		want  error
	}{
		{"exact", id, []string{first.ID}, nil},
		{"additional note", id, []string{first.ID, "e_1"}, nil},
		{"prose unchanged", "Discuss " + id, []string{second.ID}, nil},
		{"wrong citation", id, []string{second.ID}, ErrInvalidOutput},
		{"quoted", "«" + id + "»", []string{second.ID}, ErrInvalidOutput},
		{"quoted spaces", "« " + id + " »", []string{second.ID}, ErrInvalidOutput},
		{"malformed", id[:45] + ".", []string{first.ID}, ErrInvalidOutput},
		{"no bound citation", id, []string{"e_1"}, ErrInvalidOutput},
		{"conflict", id, []string{first.ID, second.ID}, ErrInvalidOutput},
	} {
		t.Run(tc.name, func(t *testing.T) {
			gateway := fixtureGateway(t, func(b *fixtureBackend) {
				b.generate = func(context.Context, CountedInput, int) (Generated, error) {
					return resourceAnswer(t, Section{Kind: SectionFacts, Text: tc.text, Citations: tc.cited}), nil
				}
			})
			prepared, err := gateway.Prepare(t.Context(), req)
			if err != nil {
				t.Fatal("prepare resource observation")
			}
			result, err := gateway.Dispatch(t.Context(), prepared)
			if err != tc.want || err != nil && len(result.Answer.Sections) != 0 ||
				err == nil && (len(result.Answer.Sections) != 1 || result.Answer.Sections[0].Text != tc.text) {
				t.Fatal("unsupported or rewritten literal")
			}
		})
	}
}

func TestStandaloneResourceCannotStandInForInterpretation(t *testing.T) {
	t.Parallel()
	item := resourceObservation("a", "A")
	req := fixtureRequest()
	req.Evidence = []Evidence{item}
	for _, kind := range []SectionKind{SectionHypotheses, SectionGaps, SectionNextChecks} {
		t.Run(string(kind), func(t *testing.T) {
			gateway := fixtureGateway(t, func(b *fixtureBackend) {
				b.generate = func(context.Context, CountedInput, int) (Generated, error) {
					return resourceAnswer(t, Section{Kind: kind, Text: string(item.ResourceID), Citations: []string{item.ID}}), nil
				}
			})
			prepared, err := gateway.Prepare(t.Context(), req)
			if err != nil {
				t.Fatal("prepare resource observation")
			}
			if result, err := gateway.Dispatch(t.Context(), prepared); err != ErrInvalidOutput || len(result.Answer.Sections) != 0 {
				t.Fatal("a standalone resource value escaped as an interpretation")
			}
			if _, err := gateway.Dispatch(t.Context(), prepared); err != ErrPrepared {
				t.Fatal("invalid interpretation allowed a second generation")
			}
		})
	}
}

func TestCountCannotGrantBindingToPlainEvidence(t *testing.T) {
	t.Parallel()
	item := resourceObservation("a", "A")
	item.ResourceID = ""
	req := fixtureRequest()
	req.Evidence = []Evidence{item}
	gateway := fixtureGateway(t, func(b *fixtureBackend) {
		b.count = func(context.Context, Request) (CountedInput, error) {
			return CountedInput{Tokens: []int32{1, 2, 3}, Bytes: 30, Revision: "revision_1", ResourceIDs: []domain.ResourceID{resourceObservation("b", "Q").ResourceID}}, nil
		}
		b.generate = func(_ context.Context, input CountedInput, _ int) (Generated, error) {
			if input.ResourceIDs != nil {
				t.Fatal("count granted an unowned binding")
			}
			return resourceAnswer(t, Section{Kind: SectionFacts, Text: "Observation", Citations: []string{item.ID}}), nil
		}
	})
	prepared, err := gateway.Prepare(t.Context(), req)
	if err != nil {
		t.Fatal("unbound evidence rejected")
	}
	if _, err := gateway.Dispatch(t.Context(), prepared); err != nil {
		t.Fatal("ordinary cited answer rejected")
	}
}
