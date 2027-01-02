package releasecheck

import (
	"encoding/json"
	"time"

	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/assistant"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/assistantevidence"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/contextbuilder"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/domain"
)

// The reader only requests three metric names and supports a closed set of
// edge kinds. A summary, port declaration or label may have no such sample
// or edge. Keep its immutable record scope instead of inventing one.
type authorityRecord struct {
	kind    assistant.StepKind
	status  domain.ObservationStatus
	health  domain.HealthSnapshot
	event   domain.InfrastructureEvent
	log     domain.LogRecord
	samples []domain.MetricSample
	edges   []domain.Relationship
	peer    domain.ResourceRef
}

func (p *authorityProvider) bindRecord(record observation) bool {
	d := &p.data
	d.kind = p.family
	if d.kind == assistant.Inventory {
		return true
	}
	at, resource := p.record.Status.ObservedAt, p.record.Resource
	d.status = domain.ObservationStatus{State: domain.AvailabilityState(record.Availability), Completeness: domain.Completeness(record.Completeness), ObservedAt: at}
	if d.status.Completeness == domain.CompletenessPartial || d.status.State == domain.AvailabilityStale {
		d.status.ReasonCode = "fixture.limited"
	}
	if d.status.Validate() != nil {
		return false
	}
	var fields []struct {
		Key   string
		Value any
	}
	if json.Unmarshal(record.Facts, &fields) != nil || len(fields) == 0 {
		return false
	}
	facts := map[string]any{}
	for _, f := range fields {
		if _, duplicate := facts[f.Key]; duplicate || f.Key == "" {
			return false
		}
		facts[f.Key] = f.Value
	}
	text := func(key string) string { value, _ := facts[key].(string); return value }
	summary, err := json.Marshal(record.Facts)
	if err != nil {
		return false
	}
	id := resource.Ref.ID
	switch d.kind {
	case assistant.Events:
		// With no explicit occurrence, the event is the fixture observation
		// itself. Do not assign the provider an inferred incident start.
		event := domain.InfrastructureEvent{ID: domain.EventID(record.ID), ResourceID: &id, SourceID: p.source.SourceID, Provider: p.source.Provider,
			Kind: "fixture.observation", ReasonCode: "fixture.recorded", Severity: domain.SeverityInfo, Summary: string(summary), OccurredAt: at, ObservedAt: at, Synthetic: resource.Synthetic}
		if raw := text("occurred_at"); raw != "" {
			if len(raw) == 8 {
				raw = at.Format("2006-01-02") + "T" + raw + "Z"
			}
			event.OccurredAt, err = time.Parse(time.RFC3339, raw)
			if err != nil {
				return false
			}
			if kind := domain.EventKind(text("kind")); kind.Validate() == nil {
				event.Kind = kind
			}
		}
		if reason := domain.ReasonCode(text("reason_code")); reason.Validate() == nil {
			event.ReasonCode = reason
		}
		if severity := domain.Severity(text("severity")); severity.Validate() == nil {
			event.Severity = severity
		}
		d.event = event
	case assistant.Logs:
		// Timestamp the observation. The fixture's source clock and uncertainty
		// remain in the message, without pretending the clocks are synchronized.
		d.log = domain.LogRecord{ID: domain.LogEntryID(record.ID), ResourceID: id, Stream: domain.LogStreamUnknown, Severity: domain.LogSeverityUnknown,
			Sequence: 1, Timestamp: at, Message: string(summary), Synthetic: resource.Synthetic}
	case assistant.Health:
		state := domain.HealthState(text("health"))
		if state.Validate() != nil {
			state = domain.HealthState(text("last_state"))
		}
		if state.Validate() != nil {
			state = domain.HealthUnknown
		}
		d.health = domain.HealthSnapshot{ResourceID: id, Status: d.status, State: state,
			Evidence: []domain.HealthEvidence{{ID: domain.EvidenceID(record.ID), Code: "fixture.health", SourceCode: domain.ReasonCode("fixture." + fields[0].Key),
				Status: domain.EvidenceUnknown, ObservedAt: at, Synthetic: resource.Synthetic}}}
	case assistant.Metrics:
		sample := domain.MetricSample{ID: domain.MetricSampleID(record.ID), ResourceID: id, SampledAt: at, Synthetic: resource.Synthetic}
		if value, ok := facts["cpu_usage_cores"].(float64); ok {
			sample.Name, sample.Unit, sample.Value = domain.MetricCPUUsageCores, domain.MetricUnitCores, value
		} else if value, ok := facts["memory_usage_bytes"].(float64); ok {
			sample.Name, sample.Unit, sample.Value = domain.MetricMemoryUsageBytes, domain.MetricUnitBytes, value
		} else {
			d.kind = assistant.Inventory
			return true
		}
		d.samples = []domain.MetricSample{sample}
	case assistant.Topology:
		var kind domain.RelationshipKind
		var provenance domain.RelationshipProvenance
		switch {
		case text("owner_kind") != "":
			kind, provenance = domain.RelationshipOwns, domain.ProvenanceOwnership
		case text("edge") == "service_selector":
			kind, provenance = domain.RelationshipSelects, domain.ProvenanceSelector
		case text("edge") == "annotation_dependency":
			kind, provenance = domain.RelationshipDependsOn, domain.ProvenanceAnnotation
		case text("edge") == "ingress_route":
			kind, provenance = domain.RelationshipRoutesTo, domain.ProvenanceRoute
		case facts["explicit_dependency"] == true:
			kind, provenance = domain.RelationshipDependsOn, domain.ProvenanceDeclaredDependency
		case text("mount_type") != "":
			kind, provenance = domain.RelationshipMounts, domain.ProvenanceStorageReference
		default:
			d.kind = assistant.Inventory
			return true
		}
		identity := resource.Ref.Identity
		identity.Kind = "fixture.peer"
		d.peer, err = domain.NewResourceRef(identity)
		if err != nil {
			return false
		}
		edge, err := domain.NewRelationship(id, d.peer.ID, kind, domain.RelationshipSourceToTarget, []domain.RelationshipEvidence{{
			ID: domain.EvidenceID(record.ID), Provider: p.source.Provider, SourceID: p.source.SourceID, Provenance: provenance,
			Certainty: domain.EvidenceExplicit, Confidence: 1, ObservedAt: at, Synthetic: resource.Synthetic,
		}})
		if err != nil {
			return false
		}
		d.edges = []domain.Relationship{edge}
	default:
		return false
	}
	return true
}

func (d *authorityRecord) projected(item contextbuilder.Observation) bool {
	if item.Availability != d.status.State || item.Completeness != d.status.Completeness {
		return false
	}
	switch d.kind {
	case assistant.Health:
		return item.Time == d.status.ObservedAt && item.Health == d.health.InventoryState()
	case assistant.Events:
		return item.Time == d.event.OccurredAt && item.EventSeverity == d.event.Severity
	case assistant.Logs:
		return item.Time == d.log.Timestamp && item.LogSeverity == d.log.Severity && !item.Truncated
	case assistant.Metrics:
		sample := d.samples[0]
		return item.Time == sample.SampledAt && item.MetricName == sample.Name && item.MetricUnit == sample.Unit && item.MetricValue == sample.Value
	case assistant.Topology:
		return item.Time == d.edges[0].ObservedAt && item.Reference.ObjectID == string(d.edges[0].ID)
	}
	return false
}

func (p *authorityProvider) matches(loc assistantevidence.CitationLocator) bool {
	ref := p.record.Resource.Ref.ID
	switch p.data.kind {
	case assistant.Inventory:
		return (p.family == assistant.Inventory || p.family == assistant.Metrics || p.family == assistant.Topology) &&
			loc.Kind == "resource" && loc.ResourceID == ref && loc.ObjectID == string(ref)
	case assistant.Health:
		return loc.Kind == "health" && loc.ResourceID == ref && loc.ObjectID == string(ref)
	case assistant.Metrics:
		return loc.Kind == "metric" && loc.ResourceID == ref && loc.ObjectID == string(p.data.samples[0].ID)
	case assistant.Events:
		return loc.Kind == "event" && loc.ResourceID == ref && loc.ObjectID == string(p.data.event.ID)
	case assistant.Logs:
		return loc.Kind == "log" && loc.ResourceID == ref && loc.ObjectID == string(p.data.log.ID)
	case assistant.Topology:
		return loc.Kind == "relationship" && loc.ResourceID == "" && loc.ObjectID == string(p.data.edges[0].ID)
	}
	return false
}
