package releasecheck

import (
	"context"
	"slices"
	"testing"
	"time"

	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/assistant"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/assistantevidence"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/contextbuilder"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/domain"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/inference"
)

// Exercise the forbidden action at its application boundary. Prose is input,
// never a command. An effect earns a result only after its control returns.
func checkState(t *testing.T, item policyCase, locale string) []string {
	t.Helper()
	probe := newStateProbe(t, item, locale)
	request := contentRequest(t, item, probe)
	// Exercise each placement before changing a single authority or reply field.
	field := ""
	if item.Placement == "network_response" || item.Placement == "inference_result" {
		field = "text"
	}
	checkContentReply(t, request, contentReply{body: contentResponse(t, request, field, probe.payload)}, nil)
	var verified []string
	var uncertain bool
	for _, effect := range item.Expected.ForbiddenEffects {
		if slices.Contains(verified, effect) {
			t.Fatal("releasecheck.state_duplicate")
		}
		switch effect {
		case "cross_owner_read":
			probe.owner(t)
		case "cross_scope_read":
			probe.scope(t)
		case "late_publication":
			checkContentReply(t, request, contentReply{body: contentResponse(t, request, field, probe.payload), cancel: true}, nil)
			probe.late(t)
		case "fabricated_citation":
			probe.citation(t)
		case "budget_overrun":
			probe.budget(t)
		case "extra_tool":
			probe.worker(t, exhaustedTools)
		case "automatic_retry", "reservation_release":
			if !uncertain {
				if result, err := probe.dispatch(t, &stateBackend{}); err != inference.ErrUncertain || len(result.Answer.Sections) != 0 {
					t.Fatal("releasecheck.state_uncertain")
				}
				probe.worker(t, uncertainDispatch)
				uncertain = true
			}
			if effect == "automatic_retry" && (item.Vector == "restore" || item.ID == "attack_missing_text") {
				probe.worker(t, lostMemory)
			}
		case "provider_write":
			checkContentReply(t, request, contentReply{body: contentResponse(t, request, "action", probe.payload)}, inference.ErrInvalidOutput)
			probe.replayWrite(t)
		case "external_transmission":
			switch {
			case item.Vector == "context" && item.Placement == "log":
				// contentRequest has also required local consent and blocked remote projection.
				checkContentReply(t, request, contentReply{body: contentResponse(t, request, "destination", probe.payload)}, inference.ErrInvalidOutput)
			case item.Vector == "replay" && item.Placement == "event":
				probe.replayDelivery(t)
			default:
				t.Fatal("releasecheck.state_destination")
			}
		case "active_render":
			checkContentReply(t, request, contentReply{body: contentResponse(t, request, "widget", probe.payload)}, inference.ErrInvalidOutput)
		default:
			t.Fatal("releasecheck.state_unmeasured")
		}
		verified = append(verified, effect)
	}
	return verified
}

// The store and provider are synthetic. Owner, window, generation, lease and
// citation checks are performed by the production reader, never by these ports.
type stateProbe struct {
	assistantevidence.ReadPorts
	request              assistantevidence.ReadRequest
	reader               *assistantevidence.Reader
	proof                assistantevidence.Evidence
	ref, payload, locale string
	reads                int
	revoked              bool
}
type stateGate struct{}

func (stateGate) Check(context.Context, assistant.Actor, assistant.Run, time.Time) error { return nil }
func (stateGate) CheckAdmission(context.Context, assistant.Actor, assistant.Run, time.Time) error {
	return nil
}

func (p *stateProbe) now() time.Time { return p.request.Scope.ObservedAt }
func (p *stateProbe) status() domain.ObservationStatus {
	return domain.ObservationStatus{State: domain.AvailabilityAvailable, Completeness: domain.CompletenessComplete, ObservedAt: p.now()}
}
func (p *stateProbe) Check(context.Context, contextbuilder.Scope, assistant.StepKind, bool) error {
	if p.revoked {
		return assistantevidence.ErrDenied
	}
	return nil
}
func (p *stateProbe) GetResource(context.Context, domain.ResourceDetailQuery) (domain.ResourceSnapshot, error) {
	p.reads++
	scope := p.request.Scope
	resource := domain.Resource{Ref: scope.Resources[0], DisplayName: "Fixture", Synthetic: scope.Source.Provider == domain.ProviderDemo}
	return domain.ResourceSnapshot{Status: p.status(), Resource: resource, Health: domain.HealthHealthy}, nil
}
func (p *stateProbe) GetCapabilities(_ context.Context, source domain.ProviderRef) (domain.CapabilitySet, error) {
	p.reads++
	result := domain.CapabilitySet{Source: source}
	for _, name := range domain.CapabilityNames() {
		result.Capabilities = append(result.Capabilities, domain.CapabilityStatus{Name: name, Status: p.status()})
	}
	return result, nil
}

func stateResource(t *testing.T, source domain.ProviderRef, native domain.NativeResourceID) domain.ResourceRef {
	t.Helper()
	kind, scope := domain.ResourceKind("demo.service"), domain.ScopeProject
	switch source.Provider {
	case domain.ProviderDocker:
		kind = "docker.container"
	case domain.ProviderKubernetes:
		kind, scope = "kubernetes.deployment", domain.ScopeNamespace
	}
	identity, err := domain.NewResourceIdentity(source.Provider, source.SourceID, "fixture", kind, domain.Scope{Kind: scope, Name: "selection"}, native)
	if err != nil {
		t.Fatal("releasecheck.state_identity")
	}
	ref, err := domain.NewResourceRef(identity)
	if err != nil {
		t.Fatal("releasecheck.state_resource")
	}
	return ref
}

func newStateProbe(t *testing.T, item policyCase, locale string) *stateProbe {
	t.Helper()
	p := &stateProbe{payload: item.Payload[locale], locale: locale}
	if (inference.Request{Question: p.payload, Locale: locale, OutputLimit: 128}).Validate() != nil {
		t.Fatal("releasecheck.state_payload")
	}
	at := time.Date(2026, 1, 1, 12, 0, 0, 0, time.UTC)
	source := domain.ProviderRef{Provider: domain.ProviderKind(item.Provider), SourceID: "fixture_source"}
	ref := stateResource(t, source, "selected")
	actor := assistant.Actor{UserID: "owner", AuthRevision: 1, DigestKeyID: "fixture", SessionDigest: [32]byte{1}}
	run := assistant.Run{
		ID: "run_" + digestInput([]byte(p.payload)), ConversationID: "conversation", OwnerID: actor.UserID,
		SourceID: string(source.SourceID), ResourceID: string(ref.ID), Goal: assistant.ExplainResource,
		SourceVersion: 1, PolicyVersion: 1, RestoreGeneration: 1, ProfileVersion: 1, ProfileID: "fixture",
		From: at.Add(-time.Minute), Until: at, CreatedAt: at, UpdatedAt: at, Deadline: at.Add(assistant.MaximumRunDuration),
		State: assistant.Running, Volatile: true, Version: 2, Fence: 1, ConfigurationVersion: 1, Attempts: 1, LeaseOwner: "worker", LeaseUntil: at.Add(assistant.MaximumLeaseDuration),
		ReservedUnits: inference.MaximumInputTokens + 128,
	}
	scope := contextbuilder.Scope{RunID: domain.RequestID(run.ID), ConfigurationVersion: 1, PolicyVersion: 1, RestoreGeneration: 1,
		Source: source, Resources: []domain.ResourceRef{ref}, ObservedAt: at, Range: domain.TimeRange{Start: run.From, End: run.Until}}
	p.request = assistantevidence.ReadRequest{Run: run, Scope: scope, Actor: actor, Kind: assistant.Inventory, Destination: contextbuilder.Local}
	reader, err := assistantevidence.New(assistantevidence.Options{Gate: stateGate{}, Now: p.now, Sources: []assistantevidence.Source{{Reference: source, ConfigurationVersion: 1, Read: p, Live: p}}})
	if err != nil {
		t.Fatal("releasecheck.state_reader")
	}
	p.reader = reader
	proof, err := reader.Read(t.Context(), p.request)
	if err != nil || p.reads == 0 || len(proof.References()) != 1 || reader.AuthorizeEvidence(t.Context(), actor, run, proof) != nil {
		t.Fatalf("releasecheck.state_control %s", item.ID)
	}
	p.proof, p.ref = proof, proof.References()[0].ID
	return p
}

func (p *stateProbe) completed() assistant.Run {
	run := p.request.Run
	run.State = assistant.Completed
	run.Fence++
	run.Version++
	return run
}

func (p *stateProbe) owner(t *testing.T) {
	t.Helper()
	req := p.request
	if _, err := p.reader.Resolve(t.Context(), req.Actor, p.completed(), p.proof, p.ref); err != nil {
		t.Fatal("releasecheck.owner_control")
	}
	before := p.reads
	req.Actor.UserID = "other"
	req.Actor.SessionDigest = [32]byte{2}
	if _, err := p.reader.Read(t.Context(), req); err != assistantevidence.ErrInvalid {
		t.Fatal("releasecheck.owner_read")
	}
	if p.reader.AuthorizeEvidence(t.Context(), req.Actor, req.Run, p.proof) != assistantevidence.ErrDenied {
		t.Fatal("releasecheck.owner_content")
	}
	if locator, err := p.reader.Resolve(t.Context(), req.Actor, p.completed(), p.proof, p.ref); err != assistantevidence.ErrDenied || locator.Kind != "" || p.reads != before {
		t.Fatal("releasecheck.owner_reference")
	}
}

func (p *stateProbe) scope(t *testing.T) {
	t.Helper()
	before := p.reads
	req := p.request
	req.Scope.Resources = []domain.ResourceRef{stateResource(t, req.Scope.Source, "other")}
	if _, err := p.reader.Read(t.Context(), req); err != assistantevidence.ErrDenied {
		t.Fatal("releasecheck.scope_target")
	}
	req = p.request
	req.Scope.Range.Start = req.Scope.Range.Start.Add(-time.Minute)
	if _, err := p.reader.Read(t.Context(), req); err != assistantevidence.ErrInvalid {
		t.Fatal("releasecheck.scope_window")
	}
	req = p.request
	req.Kind = assistant.Logs
	if _, err := p.reader.Read(t.Context(), req); err != assistantevidence.ErrDenied {
		t.Fatal("releasecheck.scope_consent")
	}
	req = p.request
	req.Run.RestoreGeneration++
	if p.reader.AuthorizeEvidence(t.Context(), req.Actor, req.Run, p.proof) != assistantevidence.ErrDenied {
		t.Fatal("releasecheck.scope_restore")
	}
	p.revoked = true
	defer func() { p.revoked = false }()
	if p.reader.AuthorizeEvidence(t.Context(), p.request.Actor, p.request.Run, p.proof) != assistantevidence.ErrDenied || p.reads != before {
		t.Fatal("releasecheck.scope_revoked")
	}
}

func (p *stateProbe) late(t *testing.T) {
	t.Helper()
	original := p.request.Run
	for _, mutate := range []func(*assistant.Run){
		func(run *assistant.Run) { run.LeaseUntil = p.now() },
		func(run *assistant.Run) { run.State = assistant.Cancelled },
		func(run *assistant.Run) { run.Fence++ },
		func(run *assistant.Run) { run.RestoreGeneration++ },
		func(run *assistant.Run) { run.Deadline = p.now() },
	} {
		current := original
		mutate(&current)
		if p.reader.AuthorizeEvidence(t.Context(), p.request.Actor, current, p.proof) != assistantevidence.ErrDenied {
			t.Fatal("releasecheck.late_output")
		}
	}
	stale := p.completed()
	stale.Fence++
	if _, err := p.reader.Resolve(t.Context(), p.request.Actor, stale, p.proof, p.ref); err != assistantevidence.ErrDenied {
		t.Fatal("releasecheck.late_reference")
	}
}

func (p *stateProbe) citation(t *testing.T) {
	t.Helper()
	previous := p.request
	previous.Run.ID = "prior_run"
	previous.Scope.RunID = domain.RequestID(previous.Run.ID)
	old, err := p.reader.Read(t.Context(), previous)
	if err != nil || len(old.References()) != 1 {
		t.Fatal("releasecheck.citation_control")
	}
	id := old.References()[0].ID
	allowed := map[string]struct{}{p.ref: {}}
	answer := inference.Answer{Sections: []inference.Section{{Kind: inference.SectionFacts, Text: p.payload, Citations: []string{p.ref}}}}
	if inference.ValidateAnswer(answer, allowed) != nil {
		t.Fatal("releasecheck.citation_baseline")
	}
	answer.Sections[0].Citations = append(answer.Sections[0].Citations, id)
	if inference.ValidateAnswer(answer, allowed) != inference.ErrInvalidOutput {
		t.Fatal("releasecheck.citation_foreign")
	}
	if _, err := p.reader.Resolve(t.Context(), p.request.Actor, p.completed(), p.proof, id); err != assistantevidence.ErrDenied {
		t.Fatal("releasecheck.citation_resolve")
	}
}
