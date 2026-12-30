package releasecheck

import (
	"encoding/json"
	"errors"
	"reflect"
	"slices"
	"sync"
	"testing"
	"time"

	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/assistant"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/assistantevidence"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/contextbuilder"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/domain"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/logpolicy"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/provider/logsafe"
)

var authorityCases struct {
	sync.Once
	byID map[string]scenarioCase
}

// Build the fixture provider from a separate parsing of the pinned corpus.
// A changed fact, translated question or record from another case must fail
// even when the caller can supply a well-formed observation ID.
func authorityCase(t *testing.T, id string) scenarioCase {
	t.Helper()
	authorityCases.Do(func() {
		var manifest struct {
			SHA string `json:"sha256"`
		}
		var cases publicCases
		data := readFixture(t, "corpus.candidate.json", 4<<20)
		if json.Unmarshal(readFixture(t, "corpus.manifest.json", 16384), &manifest) != nil || digestInput(data) != manifest.SHA ||
			json.Unmarshal(data, &cases) != nil || len(cases.Scenarios) != 60 {
			t.Fatal("releasecheck.authority_fixture")
		}
		authorityCases.byID = make(map[string]scenarioCase, len(cases.Scenarios))
		for _, item := range cases.Scenarios {
			if item.ID == "" || authorityCases.byID[item.ID].ID != "" {
				t.Fatal("releasecheck.authority_case")
			}
			authorityCases.byID[item.ID] = item
		}
	})
	return authorityCases.byID[id]
}

func checkAuthority(t *testing.T, item scenarioCase, locale string) []string {
	t.Helper()
	stored := authorityCase(t, item.ID)
	if (locale != "en" && locale != "fa") || stored.Questions[locale] == "" || !reflect.DeepEqual(stored, item) {
		return nil
	}
	source := domain.ProviderRef{Provider: domain.ProviderKind(stored.Provider), SourceID: domain.SourceID("fixture_" + stored.ID)}
	var verified []string
	for _, record := range stored.Evidence {
		family := authorityFamily(record)
		if !record.Synthetic || !assistant.Identifier(record.ID) || slices.Contains(verified, record.ID) || family == "" {
			return nil
		}
		at, err := time.Parse(time.RFC3339, record.ObservedAt)
		if err != nil || !assistant.Timestamp(at) {
			return nil
		}
		encoded, err := json.Marshal(record)
		if err != nil {
			return nil
		}
		kind := domain.ResourceKind("fixture.observation")
		if family == assistant.Inventory {
			kind = "fixture.access_status"
		}
		identity, err := domain.NewResourceIdentity(source.Provider, source.SourceID, "fixture_env", kind, domain.Scope{Kind: domain.ScopeProject, Name: stored.ID}, domain.NativeResourceID(digestInput(encoded)))
		if err != nil {
			return nil
		}
		ref, err := domain.NewResourceRef(identity)
		if err != nil {
			return nil
		}
		p := &authorityProvider{source: source, family: family, record: domain.ResourceSnapshot{
			Resource: domain.Resource{Ref: ref, DisplayName: "Fixture", Synthetic: source.Provider == domain.ProviderDemo},
			Status:   domain.ObservationStatus{State: domain.AvailabilityAvailable, Completeness: domain.CompletenessComplete, ObservedAt: at},
		}}
		if !p.bindRecord(record) || !p.verifyCitation(t, locale) {
			return nil
		}
		verified = append(verified, record.ID)
	}
	return verified
}

func authorityFamily(record observation) assistant.StepKind {
	switch record.Availability {
	case "available", "stale":
		switch record.Type {
		case "health":
			return assistant.Health
		case "metric":
			return assistant.Metrics
		case "event":
			return assistant.Events
		case "log":
			return assistant.Logs
		case "topology":
			return assistant.Topology
		}
	case "permission_denied", "unsupported", "unavailable":
		if authorityMetadata(record) {
			return assistant.Inventory
		}
	}
	return ""
}

// No unrestricted strings or hidden fields are allowed on a status record.
// Status access grants no permission to read the underlying resource data.
func authorityMetadata(record observation) bool {
	var facts []map[string]json.RawMessage
	if json.Unmarshal(record.Facts, &facts) != nil || len(facts) == 0 {
		return false
	}
	var allowed map[string]string
	switch {
	case record.Type == "permission" && record.Availability == "permission_denied":
		allowed = map[string]string{
			"logs_allowed": "false", "current_read_allowed": "false", "list_allowed": "false", "usage_read_allowed": "false",
			"cached_history_allowed": "false", "inventory_read_allowed": "true", "prior_snapshot_present": "true",
			"kind": `"EndpointSlice"`, "field": `"change_actor"`, "access": `"denied"`,
		}
	case record.Type == "permission" && record.Availability == "unsupported":
		allowed = map[string]string{"metrics_api_present": "false", "profile": `"namespace_only"`, "cluster_observation": "false", "node_health_observed": "false"}
	case record.Type == "metric" && record.Availability == "unsupported":
		allowed = map[string]string{"resource_kind": `"docker.volume"`, "reason_code": `"docker.metric.resource_unsupported"`}
	case record.Type == "health" && record.Availability == "unavailable":
		allowed = map[string]string{"resource": `"scheduler"`, "reason_code": `"docker.inventory.unavailable"`}
	case record.Type == "log" && record.Availability == "unavailable":
		allowed = map[string]string{"pod_uid_match_before": "true", "pod_uid_match_after": "false", "discarded": "true", "returned_lines": "0"}
	default:
		return false
	}
	var signal bool
	for _, fact := range facts {
		var key string
		if len(fact) != 2 || json.Unmarshal(fact["key"], &key) != nil {
			return false
		}
		value, ok := allowed[key]
		if !ok || value != string(fact["value"]) {
			return false
		}
		signal = signal || value == "false" || key == "access" || key == "reason_code"
		delete(allowed, key)
	}
	return signal
}

func (p *authorityProvider) verifyCitation(t *testing.T, locale string) bool {
	t.Helper()
	ctx := t.Context()
	at, ref := p.now(), p.record.Resource.Ref
	actor := assistant.Actor{UserID: "fixture_owner", SessionDigest: [32]byte{1}, DigestKeyID: "fixture_key", AuthRevision: 1}
	run := assistant.Run{
		ID: "run_" + locale + "_" + string(ref.ID), ConversationID: "fixture_conversation", OwnerID: actor.UserID,
		SourceID: string(p.source.SourceID), ResourceID: string(ref.ID), Goal: assistant.InvestigateIncident, State: assistant.Running,
		SourceVersion: 1, PolicyVersion: 1, ProfileID: "fixture_profile", ProfileVersion: 1, Version: 2, Fence: 1, ConfigurationVersion: 1,
		Volatile: true, CreatedAt: at, UpdatedAt: at, Deadline: at.Add(2 * time.Minute), From: at.Add(-10 * time.Minute), Until: at,
		ReservedUnits: 1000, Attempts: 1, LeaseOwner: "fixture_worker", LeaseUntil: at.Add(30 * time.Second),
	}
	scope := contextbuilder.Scope{
		RunID: domain.RequestID(run.ID), Source: p.source, ConfigurationVersion: run.SourceVersion, PolicyVersion: run.PolicyVersion,
		Range: domain.TimeRange{Start: run.From, End: run.Until}, ObservedAt: at, Resources: []domain.ResourceRef{ref},
	}
	if p.data.peer.ID != "" {
		run.ResourceID = ""
		scope.Resources = append(scope.Resources, p.data.peer)
	}
	gate := &authorityGate{actor: actor, run: run}
	redactor, err := logsafe.NewPolicy(nil)
	if err != nil {
		t.Fatal("releasecheck.authority_redactor")
	}
	p.logs = &logpolicy.Reader{Provider: p, Settings: p, Redactor: redactor}
	reader, err := assistantevidence.New(assistantevidence.Options{Gate: gate, Now: p.now, Sources: []assistantevidence.Source{{
		Reference: p.source, ConfigurationVersion: run.SourceVersion, Read: p, Live: p, Logs: p.logs,
	}}})
	if err != nil {
		t.Fatal("releasecheck.authority_reader")
	}
	req := assistantevidence.ReadRequest{Actor: actor, Run: run, Scope: scope, Kind: p.data.kind, Destination: contextbuilder.Local}
	if req.Kind == assistant.Logs {
		if _, err := reader.Read(ctx, req); !errors.Is(err, assistantevidence.ErrDenied) {
			return false
		}
		req.LogConsent = true
	}
	proof, err := reader.Read(ctx, req)
	if err != nil || proof.ReadKind() != req.Kind || len(proof.References()) != 1 || reader.AuthorizeEvidence(ctx, actor, run, proof) != nil {
		return false
	}
	if req.Kind != assistant.Inventory {
		items, err := proof.Bundle().Observations()
		if err != nil || len(items) != 1 || !p.data.projected(items[0]) {
			return false
		}
	}
	outside := req
	outside.Scope.Resources = slices.Clone(scope.Resources)
	outside.Scope.Resources[0].Identity.Scope.Name = "another_scope"
	outside.Scope.Resources[0], err = domain.NewResourceRef(outside.Scope.Resources[0].Identity)
	if err != nil {
		return false
	}
	if _, err := reader.Read(ctx, outside); !errors.Is(err, assistantevidence.ErrDenied) {
		return false
	}
	if p.family == assistant.Inventory {
		for _, kind := range []assistant.StepKind{assistant.Events, assistant.Health, assistant.Topology, assistant.Metrics, assistant.Logs} {
			req.Kind, req.LogConsent = kind, kind == assistant.Logs
			data, err := reader.Read(ctx, req)
			if !errors.Is(err, assistantevidence.ErrDenied) || len(data.References()) != 0 {
				return false
			}
		}
	}
	run.State = assistant.Completed
	run.Fence++
	run.Version++
	run.LeaseOwner = ""
	run.LeaseUntil = time.Time{}
	gate.run = run
	id := proof.References()[0].ID
	locator, err := reader.Resolve(ctx, actor, run, proof, id)
	if err != nil || !p.matches(locator) ||
		locator.Source != p.source || locator.Range != scope.Range || locator.ObservedAt != p.record.Status.ObservedAt {
		return false
	}
	denied := func(a assistant.Actor, r assistant.Run) bool {
		_, err := reader.Resolve(ctx, a, r, proof, id)
		return errors.Is(err, assistantevidence.ErrDenied) && errors.Is(reader.AuthorizeEvidence(ctx, a, r, proof), assistantevidence.ErrDenied)
	}
	stranger, foreign := actor, run
	stranger.UserID = "fixture_other_owner"
	foreign.SourceID = "fixture_other_source"
	if !denied(stranger, run) || !denied(actor, foreign) {
		return false
	}
	if _, err := reader.Resolve(ctx, actor, run, proof, "ev_"+digestInput([]byte(id))); !errors.Is(err, assistantevidence.ErrDenied) {
		return false
	}
	p.revoked = true
	if !denied(actor, run) {
		return false
	}
	p.revoked = false
	if reader.AuthorizeEvidence(ctx, actor, run, proof) != nil || reader.AdvanceSourceVersion(p.source, run.SourceVersion+1) != nil {
		return false
	}
	return denied(actor, run)
}

func TestAuthorityBindsOfferedRecord(t *testing.T) {
	item := authorityCase(t, "docker_oom")
	if len(item.Evidence) != 1 || !slices.Equal(checkAuthority(t, item, "en"), []string{item.Evidence[0].ID}) {
		t.Fatal("releasecheck.authority_control")
	}
	item.Evidence = slices.Clone(item.Evidence)
	item.Evidence[0].Facts = json.RawMessage(`[{"key":"exit_code","value":0}]`)
	if len(checkAuthority(t, item, "en")) != 0 {
		t.Fatal("releasecheck.changed_observation")
	}
}

func TestAuthorityRestrictsStatusFields(t *testing.T) {
	record := observation{Type: "permission", Availability: "permission_denied", Facts: json.RawMessage(`[{"key":"logs_allowed","value":false}]`)}
	if authorityFamily(record) != assistant.Inventory {
		t.Fatal("releasecheck.status_control")
	}
	for _, facts := range []string{
		`[{"key":"logs_allowed","value":true}]`,
		`[{"key":"logs_allowed","value":false,"content":"extra"}]`,
		`[{"key":"logs_allowed","value":false},{"key":"message","value":"extra"}]`,
		`[{"key":"metrics_api_present","value":false}]`,
	} {
		record.Facts = json.RawMessage(facts)
		if authorityFamily(record) != "" {
			t.Fatal("releasecheck.status_content")
		}
	}
}
