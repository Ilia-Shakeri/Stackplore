package inference

import (
	"bytes"
	"encoding/json"
	"reflect"
	"strings"
	"testing"

	port "github.com/Ilia-Shakeri/stackplore/apps/api/internal/inference"
)

func TestDirectObservationPreservesTextAndSources(t *testing.T) {
	bindings := map[string]string{"e1": "before", "e2": "after", "e3": "unused"}
	for _, kind := range []port.SectionKind{port.SectionFacts, port.SectionGaps, port.SectionHypotheses, port.SectionNextChecks} {
		for _, text := range []string{"A trend needs more observations.", "این مقدار به‌تنهایی روند را نشان نمی‌دهد.", "  ۰٫۷۵ GiB / ۱ GiB  "} {
			section := port.Section{Kind: kind, Text: text, Citations: []string{"e2", "e1"}}
			direct, _ := json.Marshal(section)
			list, _ := json.Marshal(port.Answer{Sections: []port.Section{section}})
			want, err := canonicalAnswer(list, bindings)
			if err != nil {
				t.Fatal(err)
			}
			for _, wire := range [][]byte{direct, list} {
				got, err := canonicalObservationAnswer(wire, bindings)
				var answer port.Answer
				if err != nil || !bytes.Equal(got, want) || decodeClosed(got, &answer) != nil || len(answer.Sections) != 1 ||
					answer.Sections[0].Kind != kind || answer.Sections[0].Text != text || !reflect.DeepEqual(answer.Sections[0].Citations, []string{"after", "before"}) {
					t.Fatal("one-section response changed source set, text, kind or order")
				}
			}
			if _, err := canonicalAnswer(direct, bindings); err == nil {
				t.Fatal("ordinary replies gained the new form")
			}
		}
	}
}

func TestObservationListIsNeverShortened(t *testing.T) {
	bindings := map[string]string{"e1": "original"}
	var answer port.Answer
	for n := 1; n <= port.MaximumSections+1; n++ {
		answer.Sections = append(answer.Sections, port.Section{Kind: port.SectionFacts, Text: strings.Repeat("a", n), Citations: []string{"e1"}})
		raw, _ := json.Marshal(answer)
		got, err := canonicalObservationAnswer(raw, bindings)
		expected, originalErr := canonicalAnswer(raw, bindings)
		if err != originalErr || !bytes.Equal(got, expected) || (n > port.MaximumSections) != (err != nil) {
			t.Fatal("list length or order changed", n)
		}
	}
}

func TestDirectObservationRejectsAmbiguity(t *testing.T) {
	bindings := map[string]string{"e1": "source"}
	const good = `{"kind":"facts","citations":["e1"],"text":"original"}`
	bad := []string{"", "null", "{}", "[]", good + good, good[:len(good)-1],
		`{"sections":null}`, `{"sections":[]}`,
		`{"kind":"facts","citations":["e1"]}`,
		`{"text":"original","citations":["e1"]}`,
		`{"kind":"facts","text":"original"}`,
		`{"sections":[` + good + `],"kind":"facts","text":"original","citations":["e1"]}`,
		`{"sections":[` + good + `],"extra":false}`,
	}
	for _, replacement := range []struct{ old, next string }{
		{`"kind"`, `"Kind"`}, {`"facts"`, `"invalid"`}, {`"text"`, `"text":"first","text"`},
		{`"text"`, `"unexpected":true,"text"`}, {`"text"`, `"field":"resource_id","text"`},
		{`["e1"]`, "null"}, {`["e1"]`, "[]"}, {`["e1"]`, `["e1","e1"]`},
		{`"e1"`, `"e2"`}, {`"e1"`, `"source"`}, {`"original"`, "null"}, {`"original"`, `"<mark>"`},
	} {
		bad = append(bad, strings.Replace(good, replacement.old, replacement.next, 1))
	}
	for _, input := range bad {
		if result, err := canonicalObservationAnswer([]byte(input), bindings); err != port.ErrInvalidOutput || result != nil {
			t.Fatal("invalid response accepted")
		}
	}
	for _, limit := range []int{port.MaximumOutputBytes, port.MaximumOutputBytes + 1} {
		wire := []byte(good + strings.Repeat(" ", limit-len(good)))
		if result, err := canonicalObservationAnswer(wire, bindings); err != port.ErrOutputLimit || result != nil {
			t.Fatal("direct envelope bypassed byte ceiling")
		}
	}
}
