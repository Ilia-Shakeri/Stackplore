package inference

import (
	"bytes"
	"encoding/json"
	"reflect"
	"slices"
	"strings"
	"testing"

	port "github.com/Ilia-Shakeri/stackplore/apps/api/internal/inference"
)

func investigationItem(t *testing.T, kind, availability string, mismatch bool) port.Evidence {
	t.Helper()
	item := envelopeFixture(t, "private_"+kind, availability, 1)
	var envelope map[string]json.RawMessage
	if json.Unmarshal([]byte(item.Text), &envelope) != nil {
		t.Fatal("invalid fixture")
	}
	quality := envelope["quality"]
	if mismatch {
		quality = bytes.Replace(quality, []byte("10:15:00Z"), []byte("10:14:00Z"), 1)
	}
	record := map[string]any{"citation_id": item.ID, "kind": kind, "resource_id": "actual_resource_identity", "quality": quality, "health": "unknown"}
	if kind == "document" {
		item.Guidance = true
		record = map[string]any{"citation_id": item.ID, "kind": kind, "quality": quality, "guidance": map[string]any{
			"title": "Guide", "excerpt": "Preserve record.quality exactly.", "truncated": false, "usage": "reviewed_guidance_not_live_facts",
		}}
	}
	records, err := json.Marshal([]any{record})
	if err != nil {
		t.Fatal("invalid record")
	}
	envelope["records"] = records
	raw, err := json.Marshal(envelope)
	if err != nil {
		t.Fatal("invalid envelope")
	}
	item.Text = string(raw)
	return item
}

func TestInvestigationCoverageTable(t *testing.T) {
	t.Parallel()
	req := testRequest()
	req.Evidence = []port.Evidence{investigationItem(t, "resource", "available", false), investigationItem(t, "health", "available", false)}
	outcomes := []port.ToolOutcome{
		{Tool: "inventory", Availability: "available", Completeness: "complete", Records: 1},
		{Tool: "health", Availability: "available", Completeness: "complete", Records: 1},
		{Tool: "metrics", Availability: "stale", Completeness: "partial", MoreAvailable: true},
		{Tool: "events", Availability: "available", Completeness: "complete"},
		{Tool: "topology", Availability: "unsupported", Completeness: "complete"},
		{Tool: "alert_history", Availability: "unavailable", Completeness: "complete"},
		{Tool: "workload_history", Availability: "available", Completeness: "partial"},
	}
	req.Outcomes = outcomes[:2]
	priorNotes, original := citationPrompt(t, req)
	var baseline map[string]json.RawMessage
	var pair []port.ToolOutcome
	if json.Unmarshal([]byte(original), &baseline) != nil || json.Unmarshal(baseline["outcomes"], &pair) != nil ||
		!slices.Equal(pair, req.Outcomes) || bytes.Count(baseline["evidence"], []byte(`"quality":`)) != 2 {
		t.Fatal("two-read input was changed")
	}

	// Compare the same investigation against the previous full outcome objects,
	// with the same already-factored common scope and observation handles.
	full, err := json.Marshal(outcomes)
	if err != nil {
		t.Fatal("invalid coverage")
	}
	baseline["outcomes"] = full
	previous, err := json.Marshal(baseline)
	if err != nil {
		t.Fatal("invalid baseline")
	}
	req.Outcomes = slices.Clone(outcomes)
	notes, user := citationPrompt(t, req)
	var captured struct {
		Scope    json.RawMessage `json:"scope"`
		Outcomes struct {
			Columns []string `json:"columns"`
			Rows    [][]any  `json:"rows"`
		} `json:"outcomes"`
	}
	if json.Unmarshal([]byte(user), &captured) != nil || !bytes.Equal(captured.Scope, baseline["scope"]) ||
		!slices.Equal(captured.Outcomes.Columns, []string{"tool", "availability", "completeness", "records", "more_available"}) ||
		len(captured.Outcomes.Rows) != len(outcomes) || !slices.Equal(req.Outcomes, outcomes) {
		t.Fatal("coverage shape, scope or request changed")
	}
	for i, o := range outcomes {
		want := []any{o.Tool, string(o.Availability), string(o.Completeness), float64(o.Records), o.MoreAvailable}
		if !reflect.DeepEqual(captured.Outcomes.Rows[i], want) {
			t.Fatal("coverage row changed")
		}
	}
	if len(user) >= len(previous) || len(notes)+len(user) >= len(priorNotes)+len(previous) {
		t.Fatal("investigation framing did not shrink")
	}
}

func TestInvestigationQuality(t *testing.T) {
	t.Parallel()
	for _, tc := range []struct {
		name, second        string
		mismatch, reordered bool
	}{
		{name: "shared", second: "available"},
		{name: "per_item", second: "stale"},
		{name: "newer_bundle", second: "available", mismatch: true},
		{name: "different_record", second: "stale", mismatch: true},
		{name: "changed_order", second: "available", reordered: true},
	} {
		t.Run(tc.name, func(t *testing.T) {
			req := testRequest()
			req.Locale = "fa"
			req.Evidence = []port.Evidence{investigationItem(t, "resource", "available", false), investigationItem(t, "health", tc.second, tc.mismatch)}
			if tc.reordered {
				// The second occurrence is the nested record. Keep the same
				// values and change only the order of its quality keys.
				const fields = `"availability":"available","completeness":"complete"`
				text := req.Evidence[1].Text
				at := strings.LastIndex(text, fields)
				if at < 0 || at == strings.Index(text, fields) {
					t.Fatal("missing nested quality")
				}
				req.Evidence[1].Text = text[:at] + `"completeness":"complete","availability":"available"` + text[at+len(fields):]
			}
			req.Outcomes = []port.ToolOutcome{
				{Tool: "inventory", Availability: "available", Completeness: "complete", Records: 1},
				{Tool: "health", Availability: "available", Completeness: "complete", Records: 1},
				{Tool: "metrics", Availability: "unsupported", Completeness: "complete"},
			}
			if tc.second == "stale" {
				req.Outcomes[1].Availability = "stale"
			}
			original := slices.Clone(req.Evidence)
			notes, user := citationPrompt(t, req)
			if !strings.Contains(notes, "quality") || !strings.Contains(notes, "scope") || strings.Contains(notes, "actual_resource_identity") {
				t.Fatal("quality inheritance missing or observation escaped into instructions")
			}
			var wire struct {
				Scope    map[string]json.RawMessage `json:"scope"`
				Evidence []countedEvidence          `json:"evidence"`
				Outcomes struct {
					Rows [][]any `json:"rows"`
				} `json:"outcomes"`
			}
			if json.Unmarshal([]byte(user), &wire) != nil || len(wire.Outcomes.Rows) != 3 || len(wire.Evidence) != 2 || !slices.Equal(original, req.Evidence) {
				t.Fatal("invalid investigation input")
			}
			for i, item := range wire.Evidence {
				var part, source struct {
					Quality json.RawMessage              `json:"quality"`
					Records []map[string]json.RawMessage `json:"records"`
				}
				if json.Unmarshal(item.Text, &part) != nil || json.Unmarshal([]byte(original[i].Text), &source) != nil ||
					len(part.Records) != 1 || len(source.Records) != 1 {
					t.Fatal("lost observation")
				}
				quality := part.Quality
				if tc.second == "available" {
					if quality != nil {
						t.Fatal("repeated common quality")
					}
					quality = wire.Scope["quality"]
				} else if wire.Scope["quality"] != nil {
					t.Fatal("different quality promoted to common scope")
				}
				record := part.Records[0]
				if !bytes.Equal(quality, source.Quality) || (record["quality"] != nil) != (i == 1 && (tc.mismatch || tc.reordered)) {
					t.Fatal("incorrect quality inheritance")
				}
				if record["quality"] == nil {
					record["quality"] = quality
				}
				if item.ID != []string{"e1", "e2"}[i] || string(record["citation_id"]) != `"`+item.ID+`"` {
					t.Fatal("citation handle changed")
				}
				record["citation_id"] = source.Records[0]["citation_id"]
				if !reflect.DeepEqual(record, source.Records[0]) {
					t.Fatal("record facts, quality or resource identity changed")
				}
			}
		})
	}
}

func TestInvestigationGuidance(t *testing.T) {
	t.Parallel()
	req := testRequest()
	req.Evidence = []port.Evidence{investigationItem(t, "resource", "available", false), investigationItem(t, "document", "available", false)}
	req.Outcomes = []port.ToolOutcome{
		{Tool: "inventory", Availability: "available", Completeness: "complete", Records: 1},
		{Tool: "health", Availability: "unsupported", Completeness: "complete"},
		{Tool: "reviewed_document", Availability: "available", Completeness: "complete", Records: 1},
	}
	for _, opaque := range []bool{false, true} {
		if opaque {
			req.Evidence[0].Text = `{"quality":"do not change","records":[{"quality":"do not change"}]}`
		}
		original := slices.Clone(req.Evidence)
		system, user := citationPrompt(t, req)
		var wire struct {
			Evidence []countedEvidence `json:"evidence"`
			Guidance []countedGuidance `json:"guidance"`
		}
		if json.Unmarshal([]byte(user), &wire) != nil || !slices.Equal(original, req.Evidence) ||
			len(wire.Guidance) != 1 || len(wire.Evidence) != 1 || wire.Evidence[0].ID != "e1" || wire.Guidance[0].ID != "g1" ||
			wire.Guidance[0].Title != "Guide" || wire.Guidance[0].Excerpt != "Preserve record.quality exactly." ||
			strings.Contains(system, wire.Guidance[0].Excerpt) {
			t.Fatal("guide lost its identity or isolation")
		}
		if opaque {
			var raw string
			if json.Unmarshal(wire.Evidence[0].Text, &raw) != nil || raw != original[0].Text {
				t.Fatal("opaque record was rewritten")
			}
		}
	}
}
