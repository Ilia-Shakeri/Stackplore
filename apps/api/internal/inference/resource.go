package inference

import (
	"encoding/json"
	"regexp"
	"slices"
	"strings"
	"unicode"

	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/domain"
)

var observationID = regexp.MustCompile("^ev_[0-9a-f]{64}$")
var observationHandle = regexp.MustCompile("^e[1-9][0-9]*$")

// AnswerSchemaForResourceReferences extends ordinary observation sections
// with one exact field quote. Only request-local handles enter the grammar.
func AnswerSchemaForResourceReferences(ids, eligible []string) (json.RawMessage, error) {
	allowed, err := answerReferenceSet(ids)
	if err != nil || len(eligible) == 0 || len(eligible) > len(allowed) {
		return nil, ErrInvalid
	}
	for id := range allowed {
		if !observationHandle.MatchString(id) {
			return nil, ErrInvalid
		}
	}
	for _, id := range eligible {
		if _, ok := allowed[id]; !ok {
			return nil, ErrInvalid
		}
		delete(allowed, id)
	}
	handles, _ := json.Marshal(eligible)
	field := `{"type":"object","additionalProperties":false,"required":["kind","field","citations"],"properties":{"kind":{"type":"string","enum":["facts"]},"field":{"type":"string","enum":["resource_id"]},"citations":{"type":"array","minItems":1,"maxItems":1,"items":{"type":"string","enum":` + string(handles) + `}}}}`
	citations := answerCitationSchema(ids)
	statement := `{"type":"object","additionalProperties":false,"required":["kind","field","text","citations"],"properties":{"kind":{"type":"string","enum":["facts"]},"field":{"type":"string","enum":["statement"]},"text":{"type":"string","minLength":1,"maxLength":4096},"citations":` + citations + `}}`
	other := answerSectionSchema(`["hypotheses","gaps","next_checks"]`, citations)
	// The application selects one resource. Once a direct quote has been
	// selected, close its array. A longer explanation may carry one separate
	// quote, leaving at most eleven prose sections in the original order.
	// Share leaf definitions so the enclosing completion request remains
	// within the wire depth limit. References are local and never chained.
	defs := `{"quote":` + field + `,"prose":{"anyOf":[` + statement + "," + other + `]}}`
	const prose = `{"$ref":"#/$defs/prose"}`
	const oneQuote = `{"type":"array","minItems":1,"maxItems":1,"items":{"$ref":"#/$defs/quote"}}`
	direct := `{"type":"object","additionalProperties":false,"required":["sections"],"properties":{"sections":` + oneQuote + `}}`
	mixed := `{"type":"object","additionalProperties":false,"required":["sections","quotes"],"properties":{"sections":{"type":"array","minItems":1,"maxItems":11,"items":` + prose + `},"quotes":` + oneQuote + `}}`
	return json.RawMessage(`{"$defs":` + defs + `,"anyOf":[` + direct + "," + string(answerSchemaForSections(prose)) + "," + mixed + `]}`), nil
}

// ResourceBindings returns independent, reference-aligned metadata. Unbound
// slots are empty. Validate the request first: malformed bindings are invalid,
// never a reason to fall back to ordinary text.
func ResourceBindings(items []Evidence) []domain.ResourceID {
	if len(items) > MaximumEvidence {
		return nil
	}
	var ids []domain.ResourceID
	for i, item := range items {
		if item.ResourceID == "" {
			continue
		}
		if !validResourceObservation(item) {
			clear(ids)
			return nil
		}
		if ids == nil {
			ids = make([]domain.ResourceID, len(items))
		}
		ids[i] = item.ResourceID
	}
	return ids
}

// Bind only the direct field of a single version-one observation. The JSON
// corroborates a service-owned ID. It cannot grant a binding on its own.
func validResourceObservation(item Evidence) bool {
	if item.Guidance || !observationID.MatchString(item.ID) || len(item.ResourceID) != 46 ||
		item.ResourceID.Validate() != nil || len(item.Text) > 8192 {
		return false
	}
	raw := []byte(item.Text)
	defer clear(raw)
	decoder := json.NewDecoder(strings.NewReader(item.Text))
	decoder.UseNumber()
	var envelope map[string]any
	if !UniqueJSON(raw) || decoder.Decode(&envelope) != nil || envelope["version"] != json.Number("1") ||
		!resourceFields(envelope, "version", "source_reference", "provider", "configuration_version", "policy_version", "restore_generation", "range", "quality", "more_available", "records", "item_index", "item_count") {
		return false
	}
	records, ok := envelope["records"].([]any)
	if !ok || len(records) != 1 {
		return false
	}
	record, ok := records[0].(map[string]any)
	if !ok || record["citation_id"] != item.ID || record["kind"] != "resource" || record["resource_id"] != string(item.ResourceID) {
		return false
	}
	for _, key := range []string{"health", "version_reference"} {
		if value, present := record[key]; present {
			if _, ok := value.(string); !ok {
				return false
			}
			delete(record, key)
		}
	}
	return resourceFields(record, "citation_id", "kind", "resource_id", "quality")
}

// Exact field names avoid case-insensitive struct aliases. Only the canonical
// range and quality objects may nest alongside the record list.
func resourceFields(object map[string]any, names ...string) bool {
	if len(object) != len(names) {
		return false
	}
	for _, name := range names {
		value := object[name]
		switch name {
		case "records":
			continue
		case "quality":
			fields, _ := value.(map[string]any)
			if !resourceFields(fields, "availability", "completeness", "observed_at", "synthetic") {
				return false
			}
		case "range":
			fields, _ := value.(map[string]any)
			if !resourceFields(fields, "start", "end") {
				return false
			}
		case "more_available", "synthetic":
			if _, ok := value.(bool); !ok {
				return false
			}
		case "version", "configuration_version", "policy_version", "restore_generation", "item_index", "item_count":
			number, ok := value.(json.Number)
			if n, err := number.Int64(); !ok || err != nil || n < 0 {
				return false
			}
		default:
			if _, ok := value.(string); !ok {
				return false
			}
		}
	}
	return true
}

// Guard standalone opaque values only. Never rewrite a reply or infer a
// missing citation from the question, surrounding prose or another section.
func (input CountedInput) supportsResourceLiteral(section Section) bool {
	if len(input.ResourceIDs) == 0 {
		return true
	}
	text := strings.TrimSpace(strings.Trim(strings.TrimSpace(section.Text), "\"'«»“”‘’`"))
	if !strings.HasPrefix(text, "r1_") || strings.IndexFunc(text, unicode.IsSpace) >= 0 {
		return true
	}
	// An identifier alone can quote a fact. It cannot express a qualified
	// hypothesis, an evidence gap or a proposed check. Never relabel it.
	if section.Kind != SectionFacts || len(input.ResourceIDs) != len(input.ReferenceIDs) {
		return false
	}
	matched := false
	for i, id := range input.ResourceIDs {
		if id == "" || !slices.Contains(section.Citations, input.ReferenceIDs[i]) {
			continue
		}
		if string(id) != text {
			return false
		}
		matched = true
	}
	return matched
}
