package postgres

import (
	"context"
	"errors"
	"strings"
	"testing"
	"time"

	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/domain"
	"github.com/jackc/pgx/v5"
)

type inventoryProbeTx struct {
	pgx.Tx
	probes int
}

func (tx *inventoryProbeTx) QueryRow(ctx context.Context, sql string, args ...any) pgx.Row {
	if strings.HasPrefix(sql, "SELECT EXISTS(") && strings.Contains(sql, activeResourceJoin) {
		tx.probes++
	}
	return tx.Tx.QueryRow(ctx, sql, args...)
}

func TestInventoryCacheProbeUsesActiveSourceRows(t *testing.T) {
	fixture := newObservationFixture(t)
	source := fixture.token.Source
	query := domain.InventoryQuery{
		Source: source, SortField: domain.ResourceSortName, SortDirection: domain.SortAscending,
		Page: domain.PageRequest{Limit: 10},
	}
	check := func(state domain.AvailabilityState, reason domain.ReasonCode, rows, probes int) {
		t.Helper()
		var counted *inventoryProbeTx
		page, err := readObservation(fixture.ctx, fixture.store, func(ctx context.Context, reader *observationRead) (domain.ResourcePage, error) {
			counted = &inventoryProbeTx{Tx: reader.queries}
			reader.queries = counted
			return reader.ListResources(ctx, query)
		})
		if err != nil {
			t.Fatal(err)
		}
		if page.Status.State != state || page.Status.ReasonCode != reason || len(page.Resources) != rows || page.Page.HasMore || page.Page.NextCursor != "" || counted.probes != probes {
			t.Fatalf("got %s (%s), %d rows, %d probes, want %s (%s), %d rows, %d probes", page.Status.State, page.Status.ReasonCode, len(page.Resources), counted.probes, state, reason, rows, probes)
		}
		if reason == "source.collection_in_progress" && page.Status.Completeness != domain.CompletenessPartial {
			t.Fatal("unfinished capture reported complete inventory")
		}
	}
	setCapability := func(state domain.AvailabilityState, reason string) {
		t.Helper()
		tag, err := fixture.store.pool.Exec(fixture.ctx, `UPDATE source_capabilities SET availability=$1,reason_code=$2
WHERE source_id=$3 AND capability_name='inventory.list'`, string(state), reason, string(source.SourceID))
		if err != nil || tag.RowsAffected() != 1 {
			t.Fatalf("set inventory capability: %v", err)
		}
	}

	check(domain.AvailabilityAvailable, "", 3, 0)
	setCapability(domain.AvailabilityPermissionDenied, "provider.permission_denied")
	check(domain.AvailabilityPermissionDenied, "provider.permission_denied", 0, 0)
	setCapability(domain.AvailabilityUnsupported, "source.capability_unavailable")
	check(domain.AvailabilityUnsupported, "source.capability_unavailable", 0, 0)
	setCapability(domain.AvailabilityUnavailable, "provider.disconnected")
	check(domain.AvailabilityStale, "provider.disconnected", 3, 1)
	_, err := readObservation(fixture.ctx, fixture.store, func(ctx context.Context, reader *observationRead) (domain.ObservationStatus, error) {
		status, err := reader.GetObservationStatus(ctx, source)
		if err != nil {
			return domain.ObservationStatus{}, err
		}
		return reader.resolveCapabilityStatus(ctx, source, domain.CapabilityInventoryList, status, func() (bool, error) {
			return false, domain.ErrRepositoryUnavailable
		})
	})
	if !errors.Is(err, domain.ErrRepositoryUnavailable) {
		t.Fatalf("cache lookup failure must stop the read, got %v", err)
	}
	// An empty search result says nothing about the source-wide cache.
	query.Filter.Search = "no-matching-resource"
	check(domain.AvailabilityStale, "provider.disconnected", 0, 1)
	query.Filter.Search = ""

	if _, err := fixture.store.BeginCapture(fixture.ctx, source.SourceID, 1, fixture.at.Add(time.Second)); err != nil {
		t.Fatal(err)
	}
	tag, err := fixture.store.pool.Exec(fixture.ctx, `DELETE FROM source_capabilities WHERE source_id=$1 AND capability_name='inventory.list'`, string(source.SourceID))
	if err != nil || tag.RowsAffected() != 1 {
		t.Fatalf("remove inventory capability: %v", err)
	}
	check(domain.AvailabilityStale, "source.collection_in_progress", 3, 1)
	// Retired rows still exist, but cannot establish active inventory authority.
	tag, err = fixture.store.pool.Exec(fixture.ctx, `UPDATE resources SET retired_at_us=last_seen_at_us WHERE source_id=$1`, string(source.SourceID))
	if err != nil || tag.RowsAffected() != 3 {
		t.Fatalf("retire inventory: %v", err)
	}
	check(domain.AvailabilityUnsupported, "source.capability_unavailable", 0, 1)
	// A disconnected source with only retired rows has no usable inventory.
	tag, err = fixture.store.pool.Exec(fixture.ctx, `INSERT INTO source_capabilities
(source_id,capability_name,availability,completeness,observed_at_us,reason_code)
VALUES ($1,'inventory.list','unavailable','complete',$2,'provider.disconnected')`,
		string(source.SourceID), fixture.at.UnixMicro())
	if err != nil || tag.RowsAffected() != 1 {
		t.Fatalf("restore unavailable inventory capability: %v", err)
	}
	check(domain.AvailabilityUnavailable, "provider.disconnected", 0, 1)
}
