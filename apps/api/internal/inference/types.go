// Package inference owns bounded, provider-neutral text generation contracts.
package inference

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"strings"
	"time"
	"unicode"
	"unicode/utf8"

	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/domain"
)

const (
	MaximumInputBytes      = 64 * 1024
	MaximumInputTokens     = 16_000
	MaximumOutputBytes     = 64 * 1024
	MaximumOutputTokens    = 4096
	MaximumEvidence        = 64
	MaximumReferenceLength = 128
	MaximumSections        = 12
	DefaultCallDuration    = 25 * time.Second
	MaximumCallDuration    = 40 * time.Second
	PreparationLifetime    = time.Minute
)

var (
	ErrInvalid       = errors.New("inference.invalid")
	ErrInputLimit    = errors.New("inference.input_limit")
	ErrOutputLimit   = errors.New("inference.output_limit")
	ErrUnavailable   = errors.New("inference.unavailable")
	ErrCancelled     = errors.New("inference.cancelled")
	ErrUncertain     = errors.New("inference.uncertain")
	ErrPrepared      = errors.New("inference.preparation_invalid")
	ErrIdentity      = errors.New("inference.identity_changed")
	ErrInvalidOutput = errors.New("inference.output_invalid")
)

type Evidence struct {
	ID   string `json:"id"`
	Text string `json:"text"`
	// Guidance is trusted validator metadata, not a processor-selected permission.
	Guidance bool `json:"-"`
	// ResourceID is set only by the owner of a local resource observation.
	ResourceID domain.ResourceID `json:"-"`
}

// Request contains volatile input supplied only after the shared privacy policy.
type Request struct {
	Locale      string
	Question    string
	Evidence    []Evidence
	Outcomes    []ToolOutcome
	OutputLimit int
}

func (request Request) Validate() error {
	if request.Locale != "en" && request.Locale != "fa" || !validText(request.Question, 8192) || request.OutputLimit < 1 || request.OutputLimit > MaximumOutputTokens || len(request.Evidence) > MaximumEvidence {
		return ErrInvalid
	}
	metadataBytes, err := outcomeBytes(request.Outcomes)
	if err != nil {
		return err
	}
	bytes := len(request.Question) + metadataBytes
	seen := make(map[string]struct{}, len(request.Evidence))
	for _, item := range request.Evidence {
		if !boundedID(item.ID, MaximumReferenceLength) || !validText(item.Text, 8192) {
			return ErrInvalid
		}
		if item.ResourceID != "" && !validResourceObservation(item) {
			return ErrInvalid
		}
		if _, duplicate := seen[item.ID]; duplicate {
			return ErrInvalid
		}
		seen[item.ID] = struct{}{}
		bytes += len(item.ID) + len(item.Text)
	}
	if err := ValidateOutcomes(request.Outcomes, len(request.Evidence)); err != nil {
		return err
	}
	if bytes > MaximumInputBytes {
		return ErrInputLimit
	}
	return nil
}

func (Request) Format(state fmt.State, _ rune) {
	_, _ = io.WriteString(state, "[protected inference input]")
}
func (Request) MarshalJSON() ([]byte, error) { return []byte("{}"), nil }

// CountedInput is volatile and must contain exact token IDs, including framing.
type CountedInput struct {
	Tokens       []int32
	ReferenceIDs []string
	GuidanceIDs  []string
	ResourceIDs  []domain.ResourceID `json:"-"`
	// FlatObservations selects a private generation format. It grants no access.
	FlatObservations bool `json:"-"`
	Bytes            int
	Revision         string
}

func (CountedInput) Format(state fmt.State, _ rune) {
	_, _ = io.WriteString(state, "[protected counted input]")
}
func (CountedInput) MarshalJSON() ([]byte, error) { return []byte("{}"), nil }

type Generated struct {
	Content      []byte
	InputTokens  int
	OutputTokens int
	Complete     bool
	Revision     string
}

func (Generated) Format(state fmt.State, _ rune) {
	_, _ = io.WriteString(state, "[protected generated content]")
}
func (Generated) MarshalJSON() ([]byte, error) { return []byte("{}"), nil }

// Backend separates non-generating count work from one explicit dispatch.
// Every operation must respect its context. Generate must never retry dispatch.
type Backend interface {
	Count(context.Context, Request) (CountedInput, error)
	Generate(context.Context, CountedInput, int) (Generated, error)
}

type SectionKind string

const (
	SectionFacts      SectionKind = "facts"
	SectionHypotheses SectionKind = "hypotheses"
	SectionGaps       SectionKind = "gaps"
	SectionNextChecks SectionKind = "next_checks"
)

// AllowsGuidance limits reviewed documents to advice. Observations must support facts and recorded gaps.
func (kind SectionKind) AllowsGuidance() bool {
	return kind == SectionHypotheses || kind == SectionNextChecks
}

type Section struct {
	Kind      SectionKind `json:"kind"`
	Text      string      `json:"text"`
	Citations []string    `json:"citations"`
}

type Answer struct {
	Sections []Section `json:"sections"`
}

type Result struct {
	Answer       Answer
	InputTokens  int
	OutputTokens int
	Revision     string
}

func (Result) Format(state fmt.State, _ rune) {
	_, _ = io.WriteString(state, "[protected inference result]")
}
func (Result) MarshalJSON() ([]byte, error) { return []byte("{}"), nil }

func parseAnswer(contents []byte, evidence map[string]struct{}) (Answer, error) {
	if len(contents) == 0 || len(contents) > MaximumOutputBytes || !utf8.Valid(contents) {
		return Answer{}, ErrOutputLimit
	}
	var answer Answer
	if !UniqueJSON(contents) {
		return Answer{}, ErrInvalidOutput
	}
	decoder := json.NewDecoder(strings.NewReader(string(contents)))
	decoder.DisallowUnknownFields()
	if decoder.Decode(&answer) != nil || decoder.Decode(new(any)) != io.EOF || len(answer.Sections) < 1 || len(answer.Sections) > MaximumSections {
		return Answer{}, ErrInvalidOutput
	}
	if err := ValidateAnswer(answer, evidence); err != nil {
		return Answer{}, err
	}
	return answer, nil
}

// ValidateAnswer checks decoded sections against the exact allowed references.
// The caller separately bounds serialized bytes before any publication.
func ValidateAnswer(answer Answer, evidence map[string]struct{}) error {
	if len(answer.Sections) < 1 || len(answer.Sections) > MaximumSections {
		return ErrInvalidOutput
	}
	for _, section := range answer.Sections {
		if section.Kind != SectionFacts && section.Kind != SectionHypotheses && section.Kind != SectionGaps && section.Kind != SectionNextChecks || !validText(section.Text, 4096) || section.Citations == nil || len(section.Citations) > MaximumEvidence || section.Kind == SectionFacts && len(section.Citations) == 0 {
			return ErrInvalidOutput
		}
		if strings.ContainsAny(section.Text, "<>\x00") || strings.Contains(section.Text, "](") || strings.Contains(section.Text, "http://") || strings.Contains(section.Text, "https://") {
			return ErrInvalidOutput
		}
		seen := map[string]bool{}
		for _, citation := range section.Citations {
			if _, exists := evidence[citation]; !exists || !boundedID(citation, MaximumReferenceLength) || seen[citation] {
				return ErrInvalidOutput
			}
			seen[citation] = true
		}
	}
	return nil
}

// UniqueJSON checks scalar Unicode, bounded nesting and case-folded unique object keys.
// Case folding also rejects aliases that encoding/json would decode to one field.
func UniqueJSON(contents []byte) bool {
	if !utf8.Valid(contents) || !scalarJSONStringEncoding(contents) {
		return false
	}
	decoder := json.NewDecoder(strings.NewReader(string(contents)))
	decoder.UseNumber()
	var value func(int) bool
	value = func(depth int) bool {
		if depth > 12 {
			return false
		}
		token, err := decoder.Token()
		if err != nil {
			return false
		}
		delimiter, nested := token.(json.Delim)
		if !nested {
			return true
		}
		switch delimiter {
		case '{':
			seen := map[string]bool{}
			for decoder.More() {
				key, err := decoder.Token()
				name, ok := key.(string)
				name = strings.Map(foldJSONRune, name)
				if err != nil || !ok || seen[name] {
					return false
				}
				seen[name] = true
				if !value(depth + 1) {
					return false
				}
			}
		case '[':
			for decoder.More() {
				if !value(depth + 1) {
					return false
				}
			}
		default:
			return false
		}
		end, err := decoder.Token()
		return err == nil && (delimiter == '{' && end == json.Delim('}') || delimiter == '[' && end == json.Delim(']'))
	}
	if !value(0) {
		return false
	}
	_, err := decoder.Token()
	return err == io.EOF
}

func foldJSONRune(value rune) rune {
	for {
		next := unicode.SimpleFold(value)
		if next <= value {
			return next
		}
		value = next
	}
}

func validText(value string, maximum int) bool {
	return len(value) >= 1 && len(value) <= maximum && utf8.ValidString(value) && strings.TrimSpace(value) != "" && !strings.ContainsRune(value, 0)
}

func validID(value string) bool {
	return boundedID(value, 64)
}

func boundedID(value string, maximum int) bool {
	if len(value) < 1 || len(value) > maximum {
		return false
	}
	for _, char := range value {
		if char < 'a' || char > 'z' {
			if char < 'A' || char > 'Z' {
				if char < '0' || char > '9' {
					if char != '_' && char != '-' {
						return false
					}
				}
			}
		}
	}
	return true
}

// AnswerSchema returns a fresh closed schema; callers cannot change the next one.
func AnswerSchema() json.RawMessage {
	return answerSchemaForSections(answerSectionSchema(allAnswerSectionKinds,
		`{"type":"array","maxItems":64,"uniqueItems":true,"items":{"type":"string","minLength":1,"maxLength":128}}`))
}

const allAnswerSectionKinds = `["facts","hypotheses","gaps","next_checks"]`

// AnswerSchemaForReferences limits generation to the authorized request IDs.
// Validation after generation remains mandatory, including citation semantics.
func AnswerSchemaForReferences(ids []string) (json.RawMessage, error) {
	if _, err := answerReferenceSet(ids); err != nil {
		return nil, err
	}
	return answerSchemaForSections(answerSectionSchema(allAnswerSectionKinds, answerCitationSchema(ids))), nil
}

// ObservationAnswerSchema asks for sources before prose without adding
// references or changing the accepted kinds, bounds or required fields.
func ObservationAnswerSchema(ids []string) (json.RawMessage, error) {
	if _, err := answerReferenceSet(ids); err != nil || len(ids) == 0 {
		return nil, ErrInvalid
	}
	section := orderedSectionSchema(allAnswerSectionKinds, answerCitationSchema(ids), true)
	const ref = `{"$ref":"#/$defs/section"}`
	return json.RawMessage(`{"$defs":{"section":` + section + `},"anyOf":[` + ref + `,` +
		string(answerSchemaForSections(ref)) + `]}`), nil
}

// AnswerSchemaForGuidedReferences reserves guidance citations for hypotheses
// and next checks. The authorized request references still bound both branches.
func AnswerSchemaForGuidedReferences(ids, guidanceIDs []string) (json.RawMessage, error) {
	if len(guidanceIDs) == 0 {
		return AnswerSchemaForReferences(ids)
	}
	if len(guidanceIDs) > len(ids) {
		return nil, ErrInvalid
	}
	observations, err := answerReferenceSet(ids)
	if err != nil {
		return nil, err
	}
	for _, id := range guidanceIDs {
		if _, ok := observations[id]; !ok {
			return nil, ErrInvalid
		}
		delete(observations, id)
	}
	observationIDs := make([]string, 0, len(observations))
	for _, id := range ids {
		if _, ok := observations[id]; ok {
			observationIDs = append(observationIDs, id)
		}
	}
	observed := answerSectionSchema(`["facts","gaps"]`, answerCitationSchema(observationIDs))
	advisory := answerSectionSchema(`["hypotheses","next_checks"]`, answerCitationSchema(ids))
	return answerSchemaForSections(`{"anyOf":[` + observed + "," + advisory + `]}`), nil
}

func answerReferenceSet(ids []string) (map[string]struct{}, error) {
	if len(ids) > MaximumEvidence {
		return nil, ErrInvalid
	}
	references := make(map[string]struct{}, len(ids))
	for _, id := range ids {
		if _, exists := references[id]; exists || !boundedID(id, MaximumReferenceLength) {
			return nil, ErrInvalid
		}
		references[id] = struct{}{}
	}
	return references, nil
}

func answerCitationSchema(ids []string) string {
	if len(ids) == 0 {
		return `{"type":"array","maxItems":0,"items":{"type":"string"}}`
	}
	// A slice of bounded strings always marshals to JSON.
	encoded, _ := json.Marshal(ids)
	return `{"type":"array","maxItems":` + fmt.Sprint(len(ids)) + `,"uniqueItems":true,"items":{"type":"string","enum":` + string(encoded) + `}}`
}

func answerSectionSchema(kinds, citations string) string {
	return orderedSectionSchema(kinds, citations, false)
}

func orderedSectionSchema(kinds, citations string, citeFirst bool) string {
	const text = `"text":{"type":"string","minLength":1,"maxLength":4096}`
	refs := `"citations":` + citations
	required, properties := `"text","citations"`, text+","+refs
	if citeFirst {
		required, properties = `"citations","text"`, refs+","+text
	}
	return `{"type":"object","additionalProperties":false,"required":["kind",` + required +
		`],"properties":{"kind":{"type":"string","enum":` + kinds + `},` + properties + `}}`
}

func answerSchemaForSections(section string) json.RawMessage {
	return json.RawMessage(`{"type":"object","additionalProperties":false,"required":["sections"],"properties":{"sections":{"type":"array","minItems":1,"maxItems":12,"items":` + section + `}}}`)
}
