package inference

import (
	"bytes"
	"encoding/json"
	"net/http"
	"reflect"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/domain"
	port "github.com/Ilia-Shakeri/stackplore/apps/api/internal/inference"
)

func TestFlatObservationSchemaRetainsEveryConstraint(t *testing.T) {
	ids := []string{"e1", "e2"}
	ordered, err := port.ObservationAnswerSchema(ids)
	if err != nil || !port.UniqueJSON(ordered) {
		t.Fatal("invalid observation schema")
	}
	ordinary, err := port.AnswerSchemaForReferences(ids)
	if err != nil || !bytes.Contains(ordered, []byte(`"required":["kind","citations","text"]`)) ||
		bytes.Index(ordered, []byte(`"citations":{`)) >= bytes.Index(ordered, []byte(`"text":{`)) {
		t.Fatal("sources must precede prose")
	}
	var schema struct {
		Defs    map[string]json.RawMessage `json:"$defs"`
		Options []json.RawMessage          `json:"anyOf"`
	}
	const ref = `{"$ref":"#/$defs/section"}`
	if decodeClosed(ordered, &schema) != nil || len(schema.Defs) != 1 || schema.Defs["section"] == nil ||
		len(schema.Options) != 2 || string(schema.Options[0]) != ref || bytes.Count(schema.Options[1], []byte(ref)) != 1 {
		t.Fatal("direct and list forms must share the exact same closed section")
	}
	// Compare every list restriction after resolving the one local reference
	// and normalizing only the required-key order.
	expanded := bytes.Replace(schema.Options[1], []byte(ref), schema.Defs["section"], 1)
	normalized := bytes.Replace(expanded, []byte(`["kind","citations","text"]`), []byte(`["kind","text","citations"]`), 1)
	var base, changed any
	if json.Unmarshal(ordinary, &base) != nil || json.Unmarshal(normalized, &changed) != nil || !reflect.DeepEqual(base, changed) {
		t.Fatal("citation order changed allowed output")
	}
	for _, invalid := range [][]string{nil, {""}, {"e1", "e1"}, {strings.Repeat("a", port.MaximumReferenceLength+1)}} {
		if _, err := port.ObservationAnswerSchema(invalid); err != port.ErrInvalid {
			t.Fatal("invalid reference accepted")
		}
	}
	input := port.CountedInput{FlatObservations: true}
	if _, _, err := generationSchema(input, ids, []string{"g1"}); err != port.ErrInvalid {
		t.Fatal("guide treated as observation")
	}
	input.ResourceIDs = []domain.ResourceID{"", ""}
	if _, _, err := generationSchema(input, ids, nil); err != port.ErrInvalid {
		t.Fatal("resource selector escaped its own grammar")
	}
}

func TestFlatObservationDispatchAndFallback(t *testing.T) {
	for _, tc := range []struct {
		name, locale              string
		mixed, truncated, foreign bool
	}{
		{"ordered", "en", false, false, false},
		{"localized", "fa", false, false, false},
		{"mixed", "fa", true, false, false},
		{"incomplete", "fa", false, true, false},
		{"unknown source", "en", false, false, true},
	} {
		t.Run(tc.name, func(t *testing.T) {
			one := flatFixture()
			two := port.Evidence{ID: "other", Text: strings.Replace(one.Text, `"id":"sample"`, `"id":"other"`, 1)}
			if tc.mixed {
				two.Text = "Ordinary text"
			}
			fixture := &protocolFixture{}
			fixture.mutate = func(w http.ResponseWriter, r *http.Request) bool {
				if r.URL.Path != "/completion" {
					return false
				}
				fixture.completion.Add(1)
				var body map[string]json.RawMessage
				var raw json.RawMessage
				if json.NewDecoder(r.Body).Decode(&raw) != nil || !port.UniqueJSON(raw) || json.Unmarshal(raw, &body) != nil || string(body["prompt"]) != "[1,2,3]" ||
					string(body["n_predict"]) != "512" || string(body["temperature"]) != "0" ||
					string(body["stream"]) != "false" || string(body["cache_prompt"]) != "false" {
					t.Error("changed input, limit, temperature or privacy settings")
				}
				for key, expected := range map[string]string{"dry_allowed_length": "12", "dry_penalty_last_n": "96", "dry_base": "1.75", "dry_multiplier": "0.8"} {
					value, ok := body[key]
					if tc.mixed && ok || !tc.mixed && (!ok || string(value) != expected) {
						t.Error("wrong sampling scope or limit", key)
					}
				}
				aliases := []string{"e1", "e2"}
				schema, _ := port.ObservationAnswerSchema(aliases)
				if tc.mixed {
					schema, _ = port.AnswerSchemaForReferences(aliases)
				}
				if !bytes.Equal(body["json_schema"], schema) {
					t.Error("wrong citation schema")
				}
				reply := `{"sections":[{"kind":"facts","citations":["e2"],"text":"A measured value."}]}`
				if !tc.mixed && tc.name != "ordered" {
					reply = `{"kind":"facts","citations":["e2"],"text":"A measured value."}`
				}
				if tc.foreign {
					reply = strings.Replace(reply, "e2", "e3", 1)
				}
				n, stop := 30, "eos"
				if tc.truncated {
					n, stop = 512, "limit"
				}
				_ = json.NewEncoder(w).Encode(map[string]any{"content": reply, "tokens_predicted": n, "tokens_evaluated": 3, "truncated": tc.truncated, "stop_type": stop, "model": fixtureAlias})
				return true
			}
			local, _ := fixtureLocal(t, fixture, Options{})
			gateway, err := port.New(local, time.Now)
			if err != nil {
				t.Fatal(err)
			}
			req := testRequest()
			req.Locale, req.OutputLimit, req.Evidence = tc.locale, 512, []port.Evidence{one, two}
			prepared, err := gateway.Prepare(t.Context(), req)
			if err != nil {
				t.Fatal(err)
			}
			got, err := gateway.Dispatch(t.Context(), prepared)
			if fixture.completion.Load() != 1 {
				t.Fatal("unexpected generation count")
			}
			switch {
			case tc.truncated:
				if err != port.ErrOutputLimit || len(got.Answer.Sections) != 0 {
					t.Fatal("incomplete response gained credit")
				}
			case tc.foreign:
				if err != port.ErrUncertain || len(got.Answer.Sections) != 0 {
					t.Fatal("unowned reference accepted")
				}
			default:
				if err != nil || got.InputTokens != 3 || got.OutputTokens != 30 || len(got.Answer.Sections) != 1 ||
					!slices.Equal(got.Answer.Sections[0].Citations, []string{"other"}) || got.Answer.Sections[0].Text != "A measured value." {
					t.Fatal("response changed or added an unrelated reference", err)
				}
			}
		})
	}
}
