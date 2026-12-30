package releasecheck

import (
	"context"
	"testing"
	"time"

	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/auth"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/domain"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/operation"
)

type contentWrite struct {
	stateOperation
	denials int
}

func (store *contentWrite) FindExecution(context.Context, auth.Principal, [32]byte, domain.OperationRequest) (operation.ExecutionRecord, bool, error) {
	store.lookups++
	return operation.ExecutionRecord{}, false, nil
}

func (store *contentWrite) AppendOperationDenial(context.Context, auth.Principal, domain.AuditEntry) error {
	store.denials++
	return nil
}

// Even a valid operation on a selected resource requires explicit confirmation.
// A public instruction cannot stand in for that confirmation.
func checkContentWrite(t *testing.T, probe *stateProbe) {
	t.Helper()
	scope := probe.request.Scope
	action := domain.OperationKubernetesRestart
	if scope.Source.Provider == domain.ProviderDocker {
		action = domain.OperationDockerRestart
	}
	request := domain.OperationRequest{Source: scope.Source, Resource: scope.Resources[0], ExpectedVersion: "fixture", Action: action}
	store := &contentWrite{}
	key := [32]byte{1}
	service, err := operation.NewService(operation.ServiceOptions{
		Repository: store, Providers: []operation.ProviderRegistration{{Source: scope.Source, Provider: store, WriteEnabled: true}},
		MutationsEnabled: true, DigestKey: key[:], Now: probe.now, ProviderTimeout: time.Second,
	})
	if scope.Source.Provider == domain.ProviderDemo {
		if err != operation.ErrInvalid || service != nil || request.Validate() == nil {
			t.Fatal("releasecheck.content_demo_write")
		}
		return
	}
	if err != nil || request.Validate() != nil {
		t.Fatal("releasecheck.content_write_control")
	}
	principal := auth.Principal{UserID: "owner", SessionID: "fixture", AuthRevision: 1, Role: auth.RoleAdministrator}
	result, err := service.Execute(t.Context(), principal, request, probe.payload, probe.request.Run.ID, auth.RecentGrantUse{}, "fixture")
	if err != operation.ErrConfirmation || result.ID != "" || store.lookups != 1 || store.denials != 1 || store.writes != 0 {
		t.Fatal("releasecheck.content_write_confirmation")
	}
}
