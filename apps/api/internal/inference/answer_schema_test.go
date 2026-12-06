package inference

import (
	"bytes"
	"encoding/json"
	"slices"
	"testing"
)

type answerSchemaTestNode struct {
	Type                 string
	AdditionalProperties *bool
	Required             []string
	Properties           map[string]answerSchemaTestNode
	MinItems, MaxItems   *int
	MinLength, MaxLength int
	UniqueItems          bool
	Items                json.RawMessage
	Enum                 []string
}

func TestAnswerSchemaForGuidedReferencesSeparatesCitationKinds(t *testing.T) {
	for _, test := range []struct {
		name         string
		ids          []string
		guidanceIDs  []string
		observations []string
	}{
		{"mixed", []string{"e2", "g1", "e1", "g2"}, []string{"g2", "g1"}, []string{"e2", "e1"}},
		{"guides only", []string{"g1"}, []string{"g1"}, nil},
	} {
		t.Run(test.name, func(t *testing.T) {
			raw, err := AnswerSchemaForGuidedReferences(test.ids, test.guidanceIDs)
			if err != nil {
				t.Fatal("guided schema failed")
			}
			var schema answerSchemaTestNode
			if json.Unmarshal(raw, &schema) != nil || schema.Type != "object" ||
				schema.AdditionalProperties == nil || *schema.AdditionalProperties ||
				!slices.Equal(schema.Required, []string{"sections"}) {
				t.Fatal("guided schema root is not closed")
			}
			sections := schema.Properties["sections"]
			var items map[string][]answerSchemaTestNode
			if sections.Type != "array" || sections.MinItems == nil || *sections.MinItems != 1 ||
				sections.MaxItems == nil || *sections.MaxItems != MaximumSections ||
				json.Unmarshal(sections.Items, &items) != nil || len(items) != 1 || len(items["anyOf"]) != 2 {
				t.Fatal("guided section array changed its limits or added an ambiguous union")
			}
			kinds := [][]string{{"facts", "gaps"}, {"hypotheses", "next_checks"}}
			references := [][]string{test.observations, test.ids}
			for index, branch := range items["anyOf"] {
				kind, text := branch.Properties["kind"], branch.Properties["text"]
				if branch.Type != "object" || branch.AdditionalProperties == nil || *branch.AdditionalProperties ||
					!slices.Equal(branch.Required, []string{"kind", "text", "citations"}) ||
					kind.Type != "string" || !slices.Equal(kind.Enum, kinds[index]) ||
					text.Type != "string" || text.MinLength != 1 || text.MaxLength != 4096 {
					t.Fatal("guided section is not a closed branch with the intended kinds")
				}
				citations, want := branch.Properties["citations"], references[index]
				var member answerSchemaTestNode
				if citations.Type != "array" || citations.MinItems != nil || citations.MaxItems == nil ||
					*citations.MaxItems != len(want) || citations.UniqueItems != (len(want) > 0) ||
					json.Unmarshal(citations.Items, &member) != nil || member.Type != "string" ||
					!slices.Equal(member.Enum, want) {
					t.Fatal("guided section permits a foreign citation or changes array bounds")
				}
			}
		})
	}
}

func TestAnswerSchemaForGuidedReferencesRejectsInvalidSetsAndKeepsUnguidedSchema(t *testing.T) {
	for _, test := range []struct{ ids, guidanceIDs []string }{
		{[]string{"e1", "g1"}, []string{"g2"}},
		{[]string{"e1", "g1"}, []string{"g1", "g1"}},
		{[]string{"g1", "g1"}, []string{"g1"}},
		{[]string{"g1", "bad key"}, []string{"g1"}},
		{make([]string, MaximumEvidence+1), []string{"g1"}},
		{nil, []string{"g1"}},
	} {
		if _, err := AnswerSchemaForGuidedReferences(test.ids, test.guidanceIDs); err != ErrInvalid {
			t.Fatal("invalid guided reference set was accepted")
		}
	}
	ids := []string{"e2", "e1"}
	want, err := AnswerSchemaForReferences(ids)
	if err != nil {
		t.Fatal("unguided schema failed")
	}
	got, err := AnswerSchemaForGuidedReferences(ids, nil)
	if err != nil || !bytes.Equal(got, want) {
		t.Fatal("unguided reference schema changed")
	}
}
