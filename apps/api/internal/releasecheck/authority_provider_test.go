package releasecheck

import (
	"context"
	"time"

	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/assistant"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/assistantevidence"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/contextbuilder"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/domain"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/logpolicy"
)

// Supply the persisted actor and run independently of the caller. This fixture
// has no admission path, database or credentials.
type authorityGate struct {
	actor assistant.Actor
	run   assistant.Run
}

func (g *authorityGate) Check(_ context.Context, actor assistant.Actor, run assistant.Run, _ time.Time) error {
	if actor != g.actor || run != g.run {
		return assistantevidence.ErrDenied
	}
	return nil
}

func (*authorityGate) CheckAdmission(context.Context, assistant.Actor, assistant.Run, time.Time) error {
	return assistantevidence.ErrDenied
}

// Each resource represents one immutable fixture record. The inventory status
// describes access to that record, independent of the historical data quality.
type authorityProvider struct {
	source  domain.ProviderRef
	record  domain.ResourceSnapshot
	family  assistant.StepKind
	logs    *logpolicy.Reader
	revoked bool
	data    authorityRecord
}

func (p *authorityProvider) now() time.Time { return p.record.Status.ObservedAt.Add(time.Microsecond) }

// Recheck the underlying family's current permission on every use of a sealed
// fixture reference. Metadata-only records have no data family to authorize.
func (p *authorityProvider) Check(ctx context.Context, scope contextbuilder.Scope, kind assistant.StepKind, consent bool) error {
	if kind != assistant.Inventory && kind != p.data.kind {
		return assistantevidence.ErrDenied
	}
	if p.data.kind == assistant.Inventory {
		kind = p.family
	}
	live := assistantevidence.CaptureAuthority{Source: p.source, Provider: authorityAccess{p}, Now: p.now, Logs: p.logs}
	return live.Check(ctx, scope, kind, consent)
}

// A stale or partial health observation needs a separate current permission
// probe. Only the data read below returns the original snapshot and quality.
type authorityAccess struct{ *authorityProvider }

func (a authorityAccess) GetHealth(ctx context.Context, q domain.HealthQuery) (domain.HealthResult, error) {
	if a.data.status == a.record.Status {
		return a.authorityProvider.GetHealth(ctx, q)
	}
	if !a.permits(assistant.Health, q.Source, q.Resources) {
		return domain.HealthResult{}, assistantevidence.ErrDenied
	}
	return domain.HealthResult{Status: a.record.Status, Snapshots: []domain.HealthSnapshot{{ResourceID: q.Resources[0].ID, State: domain.HealthUnknown, Status: a.record.Status}}}, nil
}

func (p *authorityProvider) resources() []domain.ResourceSnapshot {
	result := []domain.ResourceSnapshot{p.record}
	if p.data.peer.ID != "" {
		peer := p.record
		peer.Resource.Ref = p.data.peer
		result = append(result, peer)
	}
	return result
}

func (p *authorityProvider) CaptureInventory(context.Context) (domain.InventoryCapture, error) {
	if p.revoked && p.family == assistant.Inventory {
		return domain.InventoryCapture{}, assistantevidence.ErrDenied
	}
	resource := p.record.Resource
	env := domain.Environment{ID: resource.Ref.Identity.EnvironmentID, SourceID: p.source.SourceID, Provider: p.source.Provider, Name: "Fixture", Status: p.record.Status, Synthetic: resource.Synthetic}
	return domain.InventoryCapture{Source: p.source, Status: p.record.Status, Complete: true, Environments: []domain.Environment{env}, Resources: p.resources()}, nil
}

func (p *authorityProvider) GetResource(_ context.Context, q domain.ResourceDetailQuery) (domain.ResourceSnapshot, error) {
	for _, record := range p.resources() {
		if record.ValidateFor(q) == nil {
			return record, nil
		}
	}
	return domain.ResourceSnapshot{}, assistantevidence.ErrDenied
}

func (p *authorityProvider) GetCapabilities(_ context.Context, source domain.ProviderRef) (domain.CapabilitySet, error) {
	if source != p.source {
		return domain.CapabilitySet{}, assistantevidence.ErrDenied
	}
	result := domain.CapabilitySet{Source: p.source}
	allowed := map[assistant.StepKind]domain.CapabilityName{
		assistant.Events: domain.CapabilityEventHistory, assistant.Health: domain.CapabilityHealth,
		assistant.Metrics: domain.CapabilityMetricHistory, assistant.Topology: domain.CapabilityTopology, assistant.Logs: domain.CapabilityLogRead,
	}
	for _, name := range domain.CapabilityNames() {
		status := p.record.Status
		if name != domain.CapabilityInventoryDetail && name != allowed[p.data.kind] {
			status.State = domain.AvailabilityPermissionDenied
			status.ReasonCode = "fixture.scope"
		}
		result.Capabilities = append(result.Capabilities, domain.CapabilityStatus{Name: name, Status: status})
	}
	return result, nil
}

func (p *authorityProvider) permits(kind assistant.StepKind, source domain.ProviderRef, refs []domain.ResourceRef) bool {
	if p.revoked || p.family != kind || source != p.source {
		return false
	}
	resources := p.resources()
	if len(refs) != len(resources) {
		return false
	}
	for i, ref := range refs {
		if ref != resources[i].Resource.Ref {
			return false
		}
	}
	return true
}

func (p *authorityProvider) GetHealth(_ context.Context, q domain.HealthQuery) (domain.HealthResult, error) {
	if !p.permits(assistant.Health, q.Source, q.Resources) {
		return domain.HealthResult{}, assistantevidence.ErrDenied
	}
	return domain.HealthResult{Status: p.data.status, Snapshots: []domain.HealthSnapshot{p.data.health}}, nil
}

func (p *authorityProvider) GetRelationships(_ context.Context, q domain.TopologyQuery) (domain.RelationshipPage, error) {
	if !p.permits(assistant.Topology, q.Source, q.Resources) {
		return domain.RelationshipPage{}, assistantevidence.ErrDenied
	}
	return domain.RelationshipPage{Status: p.data.status, Relationships: p.data.edges, Page: domain.PageInfo{Limit: q.Page.Limit}}, nil
}

func (p *authorityProvider) ListEvents(_ context.Context, q domain.EventQuery) (domain.EventPage, error) {
	if !p.permits(assistant.Events, q.Source, q.Resources) {
		return domain.EventPage{}, assistantevidence.ErrDenied
	}
	return domain.EventPage{Status: p.data.status, Events: []domain.InfrastructureEvent{p.data.event}, Page: domain.PageInfo{Limit: q.Page.Limit}}, nil
}

func (p *authorityProvider) GetMetricHistory(_ context.Context, q domain.MetricHistoryQuery) (domain.MetricHistoryResult, error) {
	if !p.permits(assistant.Metrics, q.Source, q.Resources) || len(p.data.samples) == 0 {
		return domain.MetricHistoryResult{}, assistantevidence.ErrDenied
	}
	return domain.MetricHistoryResult{Status: p.data.status, Samples: p.data.samples}, nil
}

func (p *authorityProvider) GetCurrentMetrics(_ context.Context, q domain.CurrentMetricQuery) (domain.CurrentMetricResult, error) {
	if !p.permits(assistant.Metrics, q.Source, q.Resources) {
		return domain.CurrentMetricResult{}, assistantevidence.ErrDenied
	}
	partial := p.record.Status
	partial.Completeness = domain.CompletenessPartial
	partial.ReasonCode = "fixture.partial"
	return domain.CurrentMetricResult{Status: p.record.Status, Sets: []domain.CurrentMetricSet{{ResourceID: q.Resources[0].ID, Status: partial, Samples: p.data.samples}}}, nil
}

func (p *authorityProvider) Get(context.Context) (domain.ApplicationSettingsRecord, error) {
	return domain.ApplicationSettingsRecord{Version: 1, UpdatedAt: p.now(), Values: domain.DefaultApplicationValues()}, nil
}

func (p *authorityProvider) ReadLogs(_ context.Context, q domain.LogReadQuery) (domain.LogPage, error) {
	if len(q.Targets) != 1 || !p.permits(assistant.Logs, q.Source, []domain.ResourceRef{q.Targets[0].Resource}) {
		return domain.LogPage{}, assistantevidence.ErrDenied
	}
	return domain.LogPage{Status: p.data.status, Records: []domain.LogRecord{p.data.log}, Page: domain.PageInfo{Limit: q.LineLimit}}, nil
}
