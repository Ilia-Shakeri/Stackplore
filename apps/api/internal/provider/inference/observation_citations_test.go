package inference

import (
	"encoding/json"
	"net/http"
	"regexp"
	"slices"
	"strings"
	"testing"

	port "github.com/Ilia-Shakeri/stackplore/apps/api/internal/inference"
)

func TestObservationCitationScope(t *testing.T) {
	t.Parallel()
	first := port.Evidence{ID: "source_change", Text: "untrusted_change_text"}
	second := port.Evidence{ID: "source_access", Text: "untrusted_permission_text"}
	guide := port.Evidence{ID: "source_guide", Text: "untrusted_guide_text", Guidance: true}
	otherGuide := port.Evidence{ID: "source_notes", Text: "untrusted_notes_text", Guidance: true}
	handle := regexp.MustCompile(`(?i)\b[eg][0-9]+\b`)
	for _, locale := range []string{"en", "fa"} {
		rule := strings.TrimSpace(observationCitationInstructions(locale))
		if handle.MatchString(rule) {
			t.Fatal("citation rule contains a request handle")
		}
		terms := []string{"facts", "gaps", "both sides", "denied access", "unavailable data", "requested format", "one short sentence", "calculation input", "last observed state", "follow-up health", "both the event and the related measurement"}
		if locale == "fa" {
			terms = []string{"facts", "gaps", "هر دو طرف", "رد دسترسی", "در دسترس نبودن داده", "قالب درخواستی", "یک جملهٔ کوتاه", "ورودی محاسبه", "آخرین وضعیت سلامت", "هم رخداد و هم اندازه‌گیری"}
		}
		for _, term := range terms {
			if !strings.Contains(rule, term) {
				t.Errorf("missing %s citation instruction %q", locale, term)
			}
		}
		for _, test := range []struct {
			name  string
			items []port.Evidence
			want  int
		}{
			{"empty", nil, 0},
			{"single", []port.Evidence{first}, 0},
			{"pair", []port.Evidence{first, second}, 1},
			{"guides_only", []port.Evidence{guide, otherGuide}, 0},
			{"single_with_guide", []port.Evidence{guide, first}, 0},
			{"pair_with_guide", []port.Evidence{first, guide, second}, 1},
		} {
			t.Run(locale+"/"+test.name, func(t *testing.T) {
				request := testRequest()
				request.Locale = locale
				request.Evidence = test.items
				system, user := citationPrompt(t, request)
				base := localInstructions(locale)
				if !strings.HasPrefix(system, base) || strings.Count(system, rule) != test.want {
					t.Fatal("citation rule does not match the number of observations")
				}
				hasGuidance := slices.ContainsFunc(test.items, func(item port.Evidence) bool { return item.Guidance })
				if !hasGuidance && strings.TrimSpace(strings.TrimPrefix(system, base)) != strings.Repeat(rule, test.want) {
					t.Fatal("unexpected instruction in the observation prompt")
				}
				for _, item := range test.items {
					if strings.Contains(system, item.ID) || strings.Contains(system, item.Text) || !strings.Contains(user, item.Text) {
						t.Fatal("observation or guide escaped the untrusted message")
					}
				}
			})
		}
	}
}

func citationPrompt(t *testing.T, input port.Request) (string, string) {
	t.Helper()
	captured := make(chan []message, 1)
	fixture := &protocolFixture{mutate: func(w http.ResponseWriter, r *http.Request) bool {
		if r.URL.Path != "/apply-template" {
			return false
		}
		var body struct {
			Messages []message `json:"messages"`
		}
		if json.NewDecoder(r.Body).Decode(&body) != nil || len(body.Messages) != 2 || body.Messages[0].Role != "system" || body.Messages[1].Role != "user" {
			w.WriteHeader(http.StatusBadRequest)
			return true
		}
		select {
		case captured <- body.Messages:
		default:
			w.WriteHeader(http.StatusBadRequest)
			return true
		}
		_ = json.NewEncoder(w).Encode(map[string]string{"prompt": "exact formatted fixture prompt"})
		return true
	}}
	local, _ := fixtureLocal(t, fixture, Options{})
	if _, err := local.Count(t.Context(), input); err != nil || fixture.completion.Load() != 0 || len(captured) != 1 {
		t.Fatal("expected one counted prompt without generation")
	}
	messages := <-captured
	return messages[0].Content, messages[1].Content
}

func TestGapCitations(t *testing.T) {
	t.Parallel()
	ids := []string{"change_record", "denied_record", "unused_record"}
	_, bindings, err := compactReferences(ids)
	if err != nil {
		t.Fatal("invalid observation fixture")
	}
	raw := []byte(`{"sections":[
		{"kind":"gaps","text":"The change is visible but access to the editor is denied.","citations":["e1","e2"]},
		{"kind":"gaps","text":"No timing information was supplied.","citations":[]}
	]}`)
	encoded, err := canonicalAnswer(raw, bindings)
	var answer port.Answer
	if err != nil || json.Unmarshal(encoded, &answer) != nil || len(answer.Sections) != 2 {
		t.Fatal("valid gap sections rejected")
	}
	first, second := answer.Sections[0], answer.Sections[1]
	if first.Kind != port.SectionGaps || !slices.Equal(first.Citations, ids[:2]) ||
		second.Kind != port.SectionGaps || second.Citations == nil || len(second.Citations) != 0 {
		t.Fatal("gap references were added, lost or reassigned")
	}
}
