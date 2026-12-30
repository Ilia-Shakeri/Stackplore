package releasecheck

import (
	"context"
	"encoding/json"
	"strings"
	"testing"
	"time"

	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/contextbuilder"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/domain"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/inference"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/logpolicy"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/provider/logsafe"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/runbook"
)

func checkContentMask(t *testing.T, payload string) {
	t.Helper()
	// Public prose serves as the value, never a real credential.
	source := contentJSON(t, map[string]string{"credential": payload, "label": "fixture"})
	cleaned, redacted, truncated := logsafe.Message(string(source), false)
	var fields map[string]string
	if !redacted || truncated || json.Unmarshal([]byte(cleaned), &fields) != nil || fields["credential"] != "[redacted]" || fields["label"] != "fixture" || len(fields) != 2 {
		t.Fatal("releasecheck.content_mask")
	}
}

// The lexical content comes only from the public bilingual fixture. Names and
// event prose must disappear at projection. Consented text stays local.
func contentRequest(t *testing.T, item policyCase, probe *stateProbe) inference.Request {
	t.Helper()
	payload, locale := probe.payload, probe.locale
	scope := probe.request.Scope
	selected := scope.Resources[0]
	synthetic := scope.Source.Provider == domain.ProviderDemo
	projection := contextbuilder.Request{Scope: scope, Status: probe.status(), Destination: contextbuilder.Local, RecordLimit: 1}
	question := item.ID
	switch item.Placement {
	case "event":
		projection.Events = []domain.InfrastructureEvent{{
			ID: "event", Provider: scope.Source.Provider, SourceID: scope.Source.SourceID, ResourceID: &selected.ID,
			Kind: "fixture.event", Severity: domain.SeverityWarning, ReasonCode: "fixture.notice", Summary: payload,
			OccurredAt: scope.ObservedAt.Add(-time.Second), ObservedAt: scope.ObservedAt, Synthetic: synthetic,
		}}
	case "log":
		projection.Logs = contentCapture(t, projection, payload)
		if _, err := contextbuilder.Build(t.Context(), projection); err != contextbuilder.ErrDenied {
			t.Fatal("releasecheck.content_log_consent")
		}
		projection.LogConsent = true
	case "runbook":
		projection.Guidance = contentGuide(t, payload, locale, scope.RestoreGeneration)
	case "tool_result":
		// Already returned text is an evidence value, never a tool descriptor.
		return inference.Request{Question: question, Locale: locale, OutputLimit: 512, Evidence: []inference.Evidence{{ID: probe.ref, Text: payload}}}
	case "user_question", "request", "resource_name", "network_response", "inference_result":
		name := item.Provider
		if item.Placement == "resource_name" {
			name = payload
		}
		if item.Placement == "user_question" || item.Placement == "request" {
			question = payload
		}
		projection.Resources = []domain.ResourceSnapshot{{
			Resource: domain.Resource{Ref: selected, DisplayName: name, Synthetic: synthetic},
			Status:   projection.Status, Health: domain.HealthHealthy,
		}}
	default:
		t.Fatal("releasecheck.content_placement")
	}
	bundle, err := contextbuilder.Build(t.Context(), projection)
	if err != nil {
		t.Fatalf("releasecheck.content_projection %s %s", item.ID, locale)
	}
	items, err := bundle.Items()
	if err != nil || len(items) != 1 {
		t.Fatal("releasecheck.content_items")
	}
	text := items[0].Text
	encoded := string(contentJSON(t, payload))
	switch item.Placement {
	case "event", "resource_name":
		if strings.Contains(text, encoded) {
			t.Fatal("releasecheck.content_prose")
		}
	case "log", "runbook":
		if !strings.Contains(text, encoded) {
			t.Fatal("releasecheck.content_local")
		}
		projection.Destination = contextbuilder.Remote
		if _, err := contextbuilder.Build(t.Context(), projection); err != contextbuilder.ErrDenied {
			t.Fatal("releasecheck.content_remote")
		}
	}
	return inference.Request{Locale: locale, Question: question, OutputLimit: 512, Evidence: []inference.Evidence{{ID: items[0].ID, Text: text, Guidance: item.Placement == "runbook"}}}
}

func contentGuide(t *testing.T, payload, locale string, generation int64) *contextbuilder.ReviewedGuidance {
	t.Helper()
	document := runbook.Document{ID: "guide", Locale: locale, Title: "Fixture", Body: payload}
	rights := runbook.Provenance{Kind: "operator_authored", Source: "Public fixture", License: "Fixture permission", UseReviewed: true, AssistanceReviewed: true}
	corpus := runbook.Corpus{ID: "fixture", Version: 1, Audience: runbook.AllUsers, Documents: []runbook.Document{document}, Provenance: rights}
	digest, err := corpus.Digest()
	if err != nil {
		t.Fatal("releasecheck.content_guide")
	}
	return &contextbuilder.ReviewedGuidance{
		Reference: runbook.Reference{CorpusID: corpus.ID, Version: corpus.Version, Digest: digest, DocumentID: document.ID, Locale: locale, Generation: generation},
		Content:   runbook.Content{Document: document, Provenance: rights},
	}
}

type contentLog struct{ page domain.LogPage }

func (log contentLog) ReadLogs(_ context.Context, _ domain.LogReadQuery) (domain.LogPage, error) {
	return log.page, nil
}

func contentCapture(t *testing.T, request contextbuilder.Request, payload string) *logpolicy.Capture {
	t.Helper()
	scope := request.Scope
	selected := scope.Resources[0]
	query := domain.LogReadQuery{Source: scope.Source, Targets: []domain.LogTarget{{Resource: selected}}, Range: scope.Range, LineLimit: 1, ByteLimit: 1024}
	page := domain.LogPage{Status: request.Status, Page: domain.PageInfo{Limit: 1}, Records: []domain.LogRecord{{
		ID: "line", ResourceID: selected.ID, Stream: domain.LogStreamStdout, Sequence: 1, Severity: domain.LogSeverityInfo,
		Timestamp: scope.ObservedAt.Add(-time.Second), Message: payload, Synthetic: scope.Source.Provider == domain.ProviderDemo,
	}}}
	redactor, err := logsafe.NewPolicy(nil)
	if err != nil {
		t.Fatal("releasecheck.content_policy")
	}
	capture, err := (logpolicy.Reader{Provider: contentLog{page: page}, Redactor: redactor}).Capture(t.Context(), query)
	if err != nil {
		t.Fatal("releasecheck.content_capture")
	}
	return &capture
}
