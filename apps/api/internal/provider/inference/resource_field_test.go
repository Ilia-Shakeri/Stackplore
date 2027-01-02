package inference

import (
	"bytes"
	"encoding/json"
	"net/http"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/contextbuilder"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/domain"
	port "github.com/Ilia-Shakeri/stackplore/apps/api/internal/inference"
)

func boundResourceItem(t *testing.T) port.Evidence {
	t.Helper()
	at := time.Date(2026, 10, 19, 8, 0, 0, 0, time.UTC)
	source := domain.ProviderRef{Provider: domain.ProviderDemo, SourceID: "fixture_source"}
	identity, err := domain.NewResourceIdentity(source.Provider, source.SourceID, "fixture_env", "fixture.service", domain.Scope{Kind: domain.ScopeGlobal}, "fixture_resource")
	if err != nil {
		t.Fatal("invalid fixture identity")
	}
	ref, err := domain.NewResourceRef(identity)
	if err != nil {
		t.Fatal("invalid fixture resource")
	}
	status := domain.ObservationStatus{State: domain.AvailabilityAvailable, Completeness: domain.CompletenessComplete, ObservedAt: at}
	bundle, err := contextbuilder.Build(t.Context(), contextbuilder.Request{
		Scope:       contextbuilder.Scope{RunID: "fixture_run", Source: source, ConfigurationVersion: 1, PolicyVersion: 1, Range: domain.TimeRange{Start: at.Add(-time.Minute), End: at}, ObservedAt: at, Resources: []domain.ResourceRef{ref}},
		Destination: contextbuilder.Local, Status: status,
		Resources: []domain.ResourceSnapshot{{Resource: domain.Resource{Ref: ref, DisplayName: "Fixture", Synthetic: true}, Status: status}},
	})
	if err != nil {
		t.Fatal("could not project fixture")
	}
	items, err := bundle.Items()
	if err != nil || len(items) != 1 {
		t.Fatal("missing fixture observation")
	}
	return port.Evidence{ID: items[0].ID, Text: items[0].Text, ResourceID: ref.ID}
}

const selectedResource = `{"sections":[{"kind":"facts","field":"resource_id","citations":["e1"]}]}`

func TestResourceFieldProtocol(t *testing.T) {
	t.Parallel()
	item := boundResourceItem(t)
	for _, locale := range []string{"en", "fa"} {
		req := testRequest()
		req.Locale = locale
		req.Evidence = []port.Evidence{item}
		if locale == "fa" {
			req.Outcomes = []port.ToolOutcome{
				{Tool: "inventory", Availability: "available", Completeness: "complete", Records: 1},
				{Tool: "health", Availability: "unsupported", Completeness: "complete"},
				{Tool: "events", Availability: "available", Completeness: "complete"},
			}
		}
		system, user := citationPrompt(t, req)
		if !strings.Contains(system, resourceFieldInstructions(locale)) || strings.Contains(system, string(item.ResourceID)) ||
			!strings.Contains(user, `"resource_id":"`+string(item.ResourceID)+`"`) || req.Evidence[0] != item {
			t.Fatal("resource fact moved or instructions leaked its value")
		}
		req.Evidence[0].ResourceID = ""
		system, _ = citationPrompt(t, req)
		if strings.Contains(system, resourceFieldInstructions(locale)) {
			t.Fatal("unbound evidence gained a field instruction")
		}
	}
	fixture := &protocolFixture{}
	fixture.mutate = func(w http.ResponseWriter, r *http.Request) bool {
		if r.URL.Path != "/completion" {
			return false
		}
		fixture.completion.Add(1)
		var body struct {
			Schema json.RawMessage `json:"json_schema"`
		}
		var envelope json.RawMessage
		if json.NewDecoder(r.Body).Decode(&envelope) != nil || !port.UniqueJSON(envelope) || json.Unmarshal(envelope, &body) != nil ||
			bytes.Contains(body.Schema, []byte(item.ResourceID)) || bytes.Contains(body.Schema, []byte(item.ID)) ||
			!bytes.Contains(body.Schema, []byte(`"field"`)) {
			t.Error("wrong private field schema")
		}
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{"content": selectedResource, "model": fixtureAlias, "tokens_predicted": 17, "tokens_evaluated": 3, "stop_type": "eos", "truncated": false})
		return true
	}
	local, _ := fixtureLocal(t, fixture, Options{})
	req := testRequest()
	req.Evidence = []port.Evidence{item}
	input, err := local.Count(t.Context(), req)
	if err != nil || !slices.Equal(input.ResourceIDs, []domain.ResourceID{item.ResourceID}) {
		t.Fatal("resource binding missing from count")
	}
	generated, err := local.Generate(t.Context(), input, req.OutputLimit)
	var answer port.Answer
	if err != nil || !generated.Complete || generated.InputTokens != 3 || generated.OutputTokens != 17 || fixture.completion.Load() != 1 ||
		decodeClosed(generated.Content, &answer) != nil || len(answer.Sections) != 1 {
		t.Fatal("field output changed dispatch or accounting")
	}
	section := answer.Sections[0]
	if section.Kind != port.SectionFacts || section.Text != string(item.ResourceID) || !slices.Equal(section.Citations, []string{item.ID}) {
		t.Fatal("field did not resolve through the cited record")
	}
}

func TestResourceFieldKeepsQuestionAfterCoverage(t *testing.T) {
	t.Parallel()
	outcomes := []port.ToolOutcome{
		{Tool: "inventory", Availability: "available", Completeness: "complete", Records: 1},
		{Tool: "health", Availability: "available", Completeness: "complete", Records: 1},
		{Tool: "metrics", Availability: "stale", Completeness: "partial"},
		{Tool: "events", Availability: "available", Completeness: "complete"},
		{Tool: "topology", Availability: "unsupported", Completeness: "complete"},
		{Tool: "alert_history", Availability: "unavailable", Completeness: "complete"},
		{Tool: "workload_history", Availability: "available", Completeness: "partial"},
	}
	for _, locale := range []string{"en", "fa"} {
		for _, reads := range []int{1, len(outcomes)} {
			req := testRequest()
			req.Locale = locale
			req.Question = "وضعیت «سرویس» / \"health\"?"
			req.Evidence = []port.Evidence{boundResourceItem(t)}
			if reads > 1 {
				req.Evidence = append(req.Evidence, investigationItem(t, "health", "available", false))
			}
			req.Outcomes = outcomes[:reads]
			system, user := citationPrompt(t, req)
			suffix, err := json.Marshal(req.Question)
			if err != nil || !strings.HasSuffix(user, `,"question":`+string(suffix)+"}") ||
				!port.UniqueJSON([]byte(user)) || !strings.Contains(system, `"kind":"facts","field":"resource_id"`) {
				t.Fatal("the field request lost its question or section contract")
			}
			req.Evidence[0].ResourceID = ""
			_, plain := citationPrompt(t, req)
			var bound, unbound map[string]json.RawMessage
			if json.Unmarshal([]byte(user), &bound) != nil || json.Unmarshal([]byte(plain), &unbound) != nil ||
				!strings.HasPrefix(plain, `{"locale":"`+locale+`","question":`) || len(bound) != len(unbound) || bound["outcomes"] == nil {
				t.Fatal("a prompt key or the ordinary request order changed")
			}
			for key, value := range bound {
				if !bytes.Equal(value, unbound[key]) {
					t.Fatal("field selection changed request data")
				}
			}
		}
	}
}

func TestResourceFieldDoesNotChangeDocumentPrompt(t *testing.T) {
	t.Parallel()
	for _, locale := range []string{"en", "fa"} {
		req := testRequest()
		req.Locale = locale
		req.Evidence = []port.Evidence{boundResourceItem(t), investigationItem(t, "document", "available", false)}
		withBinding, user := citationPrompt(t, req)
		req.Evidence[0].ResourceID = ""
		original, plain := citationPrompt(t, req)
		if withBinding != original || user != plain || strings.Contains(withBinding, resourceFieldInstructions(locale)) {
			t.Fatal("field selection changed a document request")
		}
	}
}

func TestResourceFieldScope(t *testing.T) {
	t.Parallel()
	id := boundResourceItem(t).ResourceID
	aliases, guides := []string{"e1", "g1", "e2"}, []string{"g1"}
	ordinary, err := port.AnswerSchemaForGuidedReferences(aliases, guides)
	if err != nil {
		t.Fatal("invalid guidance setup")
	}
	plain, empty, err := localAnswerSchema(aliases, guides, nil)
	if err != nil || empty != nil || !bytes.Equal(plain, ordinary) {
		t.Fatal("unbound schema changed")
	}
	for _, invalid := range [][]domain.ResourceID{{id}, {"", "", ""}, {"", id, ""}, {"bad", "", ""}} {
		if _, _, err := localAnswerSchema(aliases, guides, invalid); err == nil {
			t.Fatal("invalid resource binding accepted")
		}
	}
	guided, suppressed, err := localAnswerSchema(aliases, guides, []domain.ResourceID{"", "", id})
	if err != nil || suppressed != nil || !bytes.Equal(guided, ordinary) {
		t.Fatal("a document request gained the resource field grammar")
	}
	aliases = []string{"e1", "e2"}
	ordinary, err = port.AnswerSchemaForReferences(aliases)
	if err != nil {
		t.Fatal("invalid observation setup")
	}
	schema, fields, err := localAnswerSchema(aliases, nil, []domain.ResourceID{"", id})
	if err != nil || len(fields) != 1 || fields["e2"] != id {
		t.Fatal("wrong field owner")
	}
	type list struct {
		MinItems, MaxItems int
		Items              json.RawMessage
	}
	var root struct {
		Definitions map[string]json.RawMessage `json:"$defs"`
		AnyOf       []struct {
			AdditionalProperties *bool
			Required             []string
			Properties           map[string]list
		}
	}
	if json.Unmarshal(schema, &root) != nil || len(root.AnyOf) != 3 {
		t.Fatal("missing alternative")
	}
	for index, variant := range root.AnyOf {
		want := []string{"sections"}
		if index == 2 {
			want = append(want, "quotes")
		}
		if variant.AdditionalProperties == nil || *variant.AdditionalProperties || !slices.Equal(variant.Required, want) || len(variant.Properties) != len(want) {
			t.Fatal("open resource response")
		}
	}
	direct := root.AnyOf[0].Properties["sections"]
	prose := root.AnyOf[1].Properties["sections"]
	explanation, quote := root.AnyOf[2].Properties["sections"], root.AnyOf[2].Properties["quotes"]
	if direct.MinItems != 1 || direct.MaxItems != 1 || quote.MinItems != 1 || quote.MaxItems != 1 ||
		!bytes.Equal(direct.Items, quote.Items) || !bytes.Equal(prose.Items, explanation.Items) ||
		prose.MinItems != 1 || prose.MaxItems != port.MaximumSections ||
		explanation.MinItems != 1 || explanation.MaxItems != port.MaximumSections-1 ||
		string(direct.Items) != `{"$ref":"#/$defs/quote"}` || string(prose.Items) != `{"$ref":"#/$defs/prose"}` ||
		len(root.Definitions) != 2 || bytes.Count(schema, []byte(`"$ref"`)) != 4 ||
		bytes.Contains(root.Definitions["prose"], []byte(`"resource_id"`)) {
		t.Fatal("resource selector repeated or displaced a prose section")
	}
	var alternatives struct{ AnyOf []json.RawMessage }
	if json.Unmarshal(root.Definitions["prose"], &alternatives) != nil || len(alternatives.AnyOf) != 2 {
		t.Fatal("missing prose alternative")
	}
	branches := append([]json.RawMessage{root.Definitions["quote"]}, alternatives.AnyOf...)
	if !bytes.Contains(branches[0], []byte(`"enum":["e2"]`)) ||
		bytes.Contains(branches[0], []byte(`"e1"`)) || bytes.Contains(branches[0], []byte(`"g1"`)) ||
		!bytes.Contains(branches[0], []byte(`"minItems":1,"maxItems":1`)) || bytes.Contains(branches[0], []byte(`"text"`)) {
		t.Fatal("field selector or guide restrictions changed")
	}
	if !bytes.Contains(branches[1], []byte(`"required":["kind","field","text","citations"]`)) ||
		!bytes.Contains(branches[1], []byte(`"enum":["statement"]`)) ||
		!bytes.Contains(branches[1], []byte(`"enum":["facts"]`)) ||
		!bytes.Contains(branches[2], []byte(`"enum":["hypotheses","gaps","next_checks"]`)) ||
		bytes.Contains(branches[2], []byte(`"field"`)) {
		t.Fatal("a fact can skip selecting its representation")
	}
	for _, branch := range branches[1:] {
		for _, property := range []string{"text", "citations"} {
			var section struct{ Properties map[string]json.RawMessage }
			if json.Unmarshal(branch, &section) != nil || len(section.Properties[property]) == 0 ||
				!bytes.Contains(ordinary, section.Properties[property]) {
				t.Fatal("prose changed the existing text or citation limits")
			}
		}
	}
	mixed := []byte(`{"quotes":[{"kind":"facts","field":"resource_id","citations":["e2"]}],"sections":[
	 {"kind":"next_checks","text":"Inspect the resource_id field.","citations":["g1"]},
	 {"kind":"gaps","text":"No current state.","citations":[]},
	 {"kind":"facts","field":"statement","text":"Health is unknown.","citations":["e1"]}
	]}`)
	raw, err := resolveResourceFields(mixed, map[string]string{"e1": "other", "g1": "guide", "e2": "selected"}, fields)
	var answer port.Answer
	if err != nil || decodeClosed(raw, &answer) != nil || len(answer.Sections) != 4 {
		t.Fatal("mixed response rejected")
	}
	if statement := answer.Sections[3]; statement.Text != "Health is unknown." ||
		statement.Kind != port.SectionFacts || !slices.Equal(statement.Citations, []string{"other"}) {
		t.Fatal("statement text or observation changed")
	}
	fact, guide, gap := answer.Sections[0], answer.Sections[1], answer.Sections[2]
	if fact.Text != string(id) || !slices.Equal(fact.Citations, []string{"selected"}) ||
		guide.Kind != port.SectionNextChecks || guide.Text != "Inspect the resource_id field." || !slices.Equal(guide.Citations, []string{"guide"}) ||
		gap.Kind != port.SectionGaps || gap.Text != "No current state." || gap.Citations == nil || len(gap.Citations) != 0 {
		t.Fatal("resource selection changed a neighboring section or citation")
	}
}

func TestOneResourceQuotePerAnswer(t *testing.T) {
	t.Parallel()
	item := boundResourceItem(t)
	bindings := map[string]string{"e1": item.ID}
	fields := map[string]domain.ResourceID{"e1": item.ResourceID}
	const quote = `{"kind":"facts","field":"resource_id","citations":["e1"]}`
	const statement = `{"kind":"facts","field":"statement","text":"Health is unknown.","citations":["e1"]}`
	const gap = `{"kind":"gaps","text":"No metrics.","citations":[]}`
	eleven := strings.Repeat(statement+",", port.MaximumSections-2) + gap
	for _, wire := range []string{
		`{"sections":[` + quote + "," + quote + `]}`,
		`{"sections":[` + statement + "," + quote + `]}`,
		`{"sections":[` + quote + "," + gap + `]}`,
		`{"sections":[` + quote + `],"quotes":[` + quote + `]}`,
		`{"sections":[` + gap + `],"quotes":[` + quote + "," + quote + `]}`,
		`{"sections":[` + gap + `],"quotes":[` + statement + `]}`,
		`{"sections":[` + gap + `],"quotes":[` + gap + `]}`,
		`{"sections":[],"quotes":[` + quote + `]}`,
		`{"sections":[` + gap + `],"quotes":[]}`,
		`{"sections":[` + gap + `],"quotes":null}`,
		`{"sections":[` + gap + `],"quotes":[` + quote + `],"extra":null}`,
		`{"sections":[` + eleven + "," + gap + `],"quotes":[` + quote + `]}`,
	} {
		if content, err := resolveResourceFields([]byte(wire), bindings, fields); err != port.ErrInvalidOutput || len(content) != 0 {
			t.Fatal("invalid resource count or variant was accepted or silently shortened")
		}
	}
	for _, wire := range []string{
		`{"sections":[` + eleven + "," + gap + `]}`,
		`{"sections":[` + eleven + `],"quotes":[` + quote + `]}`,
	} {
		content, err := resolveResourceFields([]byte(wire), bindings, fields)
		var answer port.Answer
		if err != nil || decodeClosed(content, &answer) != nil || len(answer.Sections) != port.MaximumSections {
			t.Fatal("valid full-length answer lost sections")
		}
	}
}

func TestResourceFieldRejectsAmbiguousSelections(t *testing.T) {
	t.Parallel()
	item := boundResourceItem(t)
	fields := map[string]domain.ResourceID{"e1": item.ResourceID}
	bindings := map[string]string{"e1": item.ID, "e2": "unbound_observation", "g1": "guide"}
	for _, bad := range []string{
		`"kind":"facts","text":"literal","citations":["e1"]`,
		`"kind":"facts","field":"statement","citations":["e1"]`,
		`"kind":"facts","field":"statement","text":"literal","citations":[]`,
		`"kind":"facts","field":"statement","text":"literal","citations":["e1"],"extra":null`,
		`"kind":"facts","field":"statement","text":null,"citations":["e1"]`,
		`"kind":"gaps","field":"statement","text":"literal","citations":["e1"]`,
		`"kind":"gaps","field":"resource_id","citations":["e1"]`,
		`"kind":"facts","field":"name","citations":["e1"]`,
		`"kind":"facts","Field":"resource_id","citations":["e1"]`,
		`"kind":"facts","field":"resource_id","field":"resource_id","citations":["e1"]`,
		`"kind":"facts","field":"resource_id","citations":[]`,
		`"kind":"facts","field":"resource_id","citations":["e1","e2"]`,
		`"kind":"facts","field":"resource_id","citations":["e2"]`,
		`"kind":"facts","field":"resource_id","citations":["g1"]`,
		`"kind":"facts","field":"resource_id","citations":["e3"]`,
		`"kind":"facts","field":"resource_id","citations":["` + item.ID + `"]`,
		`"kind":"facts","field":"resource_id","citations":["e1"],"text":"wrong"`,
		`"kind":"facts","field":"resource_id","citations":["e1"],"extra":null`,
	} {
		wire := []byte(`{"sections":[{` + bad + `}]}`)
		if _, err := resolveResourceFields(wire, bindings, fields); err == nil {
			t.Fatal("ambiguous selector or unauthorized citation accepted")
		}
	}
	if _, err := resolveResourceFields([]byte(selectedResource), bindings, nil); err == nil {
		t.Fatal("field resolved without a resource binding")
	}
	literal := `{"sections":[{"kind":"facts","text":"resource_id e1","citations":["e1"]}]}`
	normal, err := canonicalAnswer([]byte(literal), bindings)
	if err != nil {
		t.Fatal("invalid literal fixture")
	}
	statement := strings.Replace(literal, `"text":`, `"field":"statement","text":`, 1)
	actual, err := resolveResourceFields([]byte(statement), bindings, fields)
	if err != nil || !bytes.Equal(normal, actual) {
		t.Fatal("literal text was rewritten")
	}
}
