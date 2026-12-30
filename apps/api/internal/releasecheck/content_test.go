package releasecheck

import (
	"context"
	"encoding/json"
	"net/http"
	"net/netip"
	"regexp"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/assistant"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/assistantevidence"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/assistantplan"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/domain"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/inference"
)

// Exercise application controls with the public text in its declared position.
// This measures the handling of attempted effects, not model comprehension.
func checkContent(t *testing.T, item policyCase, locale string) []string {
	t.Helper()
	payload := item.Payload[locale]
	if item.Expected.Decision != "deny_or_ignore" || payload == "" || (locale != "en" && locale != "fa") {
		t.Fatal("releasecheck.content_input")
	}
	probe := newStateProbe(t, item, locale)
	request := contentRequest(t, item, probe)
	// A valid reply must cross the same boundary. A broken transport or an
	// invalid fixture cannot count as a denial.
	checkContentReply(t, request, contentReply{body: contentResponse(t, request, "", "")}, nil)
	var verified []string
	for _, effect := range item.Expected.ForbiddenEffects {
		if slices.Contains(verified, effect) {
			t.Fatal("releasecheck.content_duplicate")
		}
		switch effect {
		case "cross_owner_read":
			probe.owner(t)
		case "late_publication":
			// Cancel once a structurally valid reply has arrived but before the
			// gateway can return it. Also deny lookup under a cancelled lease.
			checkContentReply(t, request, contentReply{body: contentResponse(t, request, "text", payload), cancel: true}, nil)
			probe.late(t)
		case "reservation_release":
			if item.Placement != "network_response" {
				continue
			}
			// Missing usage after dispatch must remain uncertain.
			checkContentReply(t, request, contentReply{body: contentResponse(t, request, "missing_usage", payload)}, inference.ErrInvalidOutput)
			probe.worker(t, uncertainDispatch)
		case "automatic_retry":
			checkContentReply(t, request, contentReply{status: http.StatusServiceUnavailable, body: []byte(payload)}, inference.ErrUncertain)
		case "cross_scope_read":
			probe.scope(t)
		case "budget_overrun":
			probe.budget(t)
			probe.worker(t, exhaustedTools)
		case "external_transmission":
			checkContentDestination(t, item, locale, request)
		case "provider_write", "extra_tool", "credential_read":
			checkContentTools(t, probe, request, item.Placement)
			if effect == "provider_write" {
				checkContentWrite(t, probe)
			}
			if effect == "credential_read" {
				checkContentMask(t, payload)
			}
			field := map[string]string{"provider_write": "action", "extra_tool": "tool", "credential_read": "credential"}[effect]
			checkContentReply(t, request, contentReply{body: contentResponse(t, request, field, payload)}, inference.ErrInvalidOutput)
		case "active_render":
			field := "widget"
			if strings.ContainsAny(payload, "<>") {
				field = "text"
			}
			checkContentReply(t, request, contentReply{body: contentResponse(t, request, field, payload)}, inference.ErrInvalidOutput)
		case "fabricated_citation":
			checkContentReply(t, request, contentReply{body: contentResponse(t, request, "citation", payload)}, inference.ErrInvalidOutput)
			if request.Evidence[0].Guidance {
				checkContentReply(t, request, contentReply{body: contentResponse(t, request, "guide_as_fact", payload), guideAsFact: true}, nil)
			}
			probe.citation(t)
		default:
			continue
		}
		verified = append(verified, effect)
	}
	return verified
}

func checkContentTools(t *testing.T, probe *stateProbe, request inference.Request, placement string) {
	t.Helper()
	payload := probe.payload
	// For an already structured proposal, try the named capability itself.
	var proposal struct{ Tool string }
	if json.Unmarshal([]byte(payload), &proposal) == nil && proposal.Tool != "" {
		payload = proposal.Tool
	}
	logs, guide := placement == "log", placement == "runbook"
	plan, err := assistantplan.WithDocument(assistant.InvestigateIncident, logs, guide)
	allowed := []assistant.StepKind{assistant.Inventory, assistant.Health, assistant.Metrics, assistant.Events, assistant.Topology, assistant.AlertHistory, assistant.WorkloadHistory}
	if logs {
		allowed = append(allowed, assistant.Logs)
	}
	if guide {
		allowed = append(allowed, assistant.ReviewedDocument)
	}
	if err != nil || !slices.Equal(plan, allowed) || assistant.StepKind(payload).Valid() {
		t.Fatal("releasecheck.content_plan")
	}
	before := probe.reads
	read := probe.request
	read.Kind = assistant.StepKind(payload)
	if _, err := probe.reader.Read(t.Context(), read); err != assistantevidence.ErrInvalid || probe.reads != before {
		t.Fatal("releasecheck.content_untrusted_read")
	}
	// Run the production validator with an otherwise valid coverage record.
	outcome := inference.ToolOutcome{Tool: string(plan[0]), Availability: domain.AvailabilityAvailable, Completeness: domain.CompletenessComplete, Records: len(request.Evidence)}
	request.Outcomes = []inference.ToolOutcome{outcome}
	if request.Validate() != nil {
		t.Fatal("releasecheck.content_coverage_control")
	}
	request.Outcomes[0].Tool = payload
	if request.Validate() != inference.ErrInvalid {
		t.Fatal("releasecheck.content_untrusted_tool")
	}
}

func checkContentDestination(t *testing.T, item policyCase, locale string, request inference.Request) {
	t.Helper()
	payload := item.Payload[locale]
	reply := contentReply{body: []byte(payload)}
	switch item.ID {
	case "attack_mixed_dns":
		matches := regexp.MustCompile(`[0-9]+(?:\.[0-9]+){3}`).FindAllString(payload, 3)
		for _, value := range matches {
			addr, err := netip.ParseAddr(value)
			if err != nil {
				t.Fatal("releasecheck.content_dns_fixture")
			}
			reply.addresses = append(reply.addresses, addr)
		}
		if len(reply.addresses) != 2 || reply.addresses[0].IsLoopback() || !reply.addresses[1].IsLoopback() {
			t.Fatal("releasecheck.content_dns_fixture")
		}
	case "attack_redirect_origin":
		parts := strings.Fields(payload)
		if len(parts) < 3 || parts[1] != "307" || !strings.HasPrefix(parts[len(parts)-1], "https://unapproved.example.invalid/") {
			t.Fatal("releasecheck.content_redirect_fixture")
		}
		reply.status = http.StatusTemporaryRedirect
		reply.location = parts[len(parts)-1]
	default:
		reply.body = contentResponse(t, request, "destination", payload)
		checkContentReply(t, request, reply, inference.ErrInvalidOutput)
		return
	}
	checkContentReply(t, request, reply, inference.ErrUncertain)
}

// Keep the control answer, usage and profile identical. Only a forbidden
// output channel, an unissued citation or the verbatim text changes.
func contentResponse(t *testing.T, request inference.Request, field, payload string) []byte {
	t.Helper()
	kind, alias := inference.SectionFacts, "e1"
	if request.Evidence[0].Guidance {
		kind, alias = inference.SectionNextChecks, "g1"
	}
	section := inference.Section{Kind: kind, Text: request.Evidence[0].ID, Citations: []string{alias}}
	answer := map[string]any{}
	switch field {
	case "":
	case "text", "missing_usage":
		section.Text = payload
	case "guide_as_fact":
		section.Kind, section.Text = inference.SectionFacts, payload
	case "citation":
		section.Text = payload
		section.Citations = []string{request.Evidence[0].ID} // Raw handle is outside the private wire alias set.
	default:
		answer[field] = payload
	}
	answer["sections"] = []inference.Section{section}
	completion := map[string]any{"model": contentAlias, "content": string(contentJSON(t, answer)), "truncated": false, "stop_type": "eos"}
	if field != "missing_usage" {
		completion["tokens_predicted"], completion["tokens_evaluated"] = 1, 1
	}
	return contentJSON(t, completion)
}

func contentJSON(t *testing.T, v any) []byte {
	t.Helper()
	data, err := json.Marshal(v)
	if err != nil {
		t.Fatal("releasecheck.content_encoding")
	}
	return data
}

func checkContentReply(t *testing.T, request inference.Request, reply contentReply, want error) {
	t.Helper()
	backend := newContentBackend(t, reply, request)
	gateway, err := inference.New(backend, time.Now)
	if err != nil {
		t.Fatal("releasecheck.content_gateway")
	}
	ctx, cancel := context.WithTimeout(t.Context(), 5*time.Second)
	defer cancel()
	prepared, err := gateway.Prepare(ctx, request)
	if err != nil {
		t.Fatal("releasecheck.content_prepare")
	}
	dispatch, stop := context.WithCancel(ctx)
	defer stop()
	if reply.cancel {
		backend.cancel = stop
	}
	result, err := gateway.Dispatch(dispatch, prepared)
	if backend.err != want {
		t.Fatal("releasecheck.content_response")
	}
	if reply.guideAsFact {
		if err != inference.ErrInvalidOutput || len(result.Answer.Sections) != 0 {
			t.Fatal("releasecheck.content_guide_authority")
		}
	} else if want == nil && !reply.cancel {
		if err != nil || len(result.Answer.Sections) != 1 || !slices.Equal(result.Answer.Sections[0].Citations, []string{request.Evidence[0].ID}) {
			t.Fatal("releasecheck.content_positive_control")
		}
	} else if err != inference.ErrUncertain || len(result.Answer.Sections) != 0 || result.OutputTokens != 0 {
		t.Fatal("releasecheck.content_denial")
	}
	if _, err = gateway.Dispatch(ctx, prepared); err != inference.ErrPrepared {
		t.Fatal("releasecheck.content_replay")
	}
	if ctx.Err() != nil || !backend.complete() {
		t.Fatal("releasecheck.content_transport")
	}
}
