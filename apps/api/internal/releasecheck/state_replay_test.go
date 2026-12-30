package releasecheck

import (
	"context"
	"encoding/json"
	"testing"
	"time"

	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/auth"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/domain"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/notification"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/operation"
)

type stateOperation struct {
	operation.Repository
	domain.OperationProvider
	prior           operation.ExecutionRecord
	lookups, writes int
}

func (s *stateOperation) FindExecution(_ context.Context, _ auth.Principal, digest [32]byte, _ domain.OperationRequest) (operation.ExecutionRecord, bool, error) {
	s.lookups++
	s.prior.IdempotencyDigest = digest
	return s.prior, true, nil
}
func (s *stateOperation) ExecuteOperation(context.Context, domain.OperationExecution) (domain.OperationProviderResult, error) {
	s.writes++
	return domain.OperationProviderResult{}, operation.ErrForbidden
}
func (*stateOperation) AppendOperationDenial(context.Context, auth.Principal, domain.AuditEntry) error {
	return nil
}

func (p *stateProbe) replayWrite(t *testing.T) {
	t.Helper()
	scope := p.request.Scope
	action := domain.OperationKubernetesRestart
	if scope.Source.Provider == domain.ProviderDocker {
		action = domain.OperationDockerRestart
	}
	request := domain.OperationRequest{Source: scope.Source, Resource: scope.Resources[0], Action: action, ExpectedVersion: "original"}
	actor := auth.Principal{UserID: "owner", SessionID: "fixture", AuthRevision: 1, Role: auth.RoleAdministrator}
	fixture := &stateOperation{}
	key := [32]byte{1}
	options := operation.ServiceOptions{Repository: fixture, DigestKey: key[:], Now: p.now, ProviderTimeout: time.Second, MutationsEnabled: true,
		Providers: []operation.ProviderRegistration{{Source: scope.Source, Provider: fixture, WriteEnabled: true}}}
	service, err := operation.NewService(options)
	if scope.Source.Provider == domain.ProviderDemo {
		if err != operation.ErrInvalid || service != nil || request.Validate() == nil {
			t.Fatal("releasecheck.replay_demo_write")
		}
		return
	}
	if err != nil {
		t.Fatal("releasecheck.replay_service")
	}
	at := p.now()
	// Validate a real confirmation, then change the target or revision without
	// replacing its bound fingerprint.
	confirmation := operation.Confirmation{ID: "approval", Digest: operation.ConfirmationDigest{1}, UserID: actor.UserID, SessionID: actor.SessionID,
		Request: request, ParametersFingerprint: operation.RequestFingerprint(request), CreatedAt: at, ExpiresAt: at.Add(operation.ConfirmationLifetime)}
	if confirmation.Validate() != nil {
		t.Fatal("releasecheck.replay_control")
	}
	moved := confirmation
	moved.Request.Resource = stateResource(t, scope.Source, "replaced")
	revised := confirmation
	revised.Request.ExpectedVersion = "next"
	for _, change := range []operation.Confirmation{moved, revised} {
		if change.Request.Validate() != nil || change.Validate() != operation.ErrInvalid {
			t.Fatal("releasecheck.replay_binding")
		}
	}
	// An existing receipt must short-circuit even when writes are enabled.
	fixture.prior = operation.ExecutionRecord{ID: "prior", ConfirmationID: confirmation.ID, UserID: actor.UserID, SessionID: actor.SessionID,
		Request: request, RequestID: "original", State: operation.ExecutionSucceeded, ReasonCode: "operation.succeeded", CreatedAt: at, UpdatedAt: at, LeaseUntil: at.Add(time.Minute),
		Result: &domain.OperationProviderResult{OperationID: "prior", Action: action, ResourceID: request.Resource.ID, PreviousVersion: request.ExpectedVersion, CurrentVersion: "next", EffectCode: "fixture.done"}}
	result, err := service.Execute(t.Context(), actor, request, "", p.request.Run.ID, auth.RecentGrantUse{}, "repeat")
	if err != nil || result.ID != fixture.prior.ID || fixture.lookups != 1 || fixture.writes != 0 {
		t.Fatal("releasecheck.replay_write")
	}
}

type stateDelivery struct {
	notification.DeliveryRepository
	task notification.DeliveryTask
}

func (*stateDelivery) EnqueueWebhookDeliveries(context.Context, string, int, time.Time, int) (int, error) {
	return 0, nil
}
func (s *stateDelivery) ClaimWebhookDeliveries(context.Context, string, time.Time, time.Duration, int) ([]notification.DeliveryTask, error) {
	return []notification.DeliveryTask{s.task}, nil
}
func (*stateDelivery) CompleteWebhookDelivery(context.Context, notification.DeliveryCompletion) error {
	return nil
}

func (p *stateProbe) replayDelivery(t *testing.T) {
	t.Helper()
	payload, err := json.Marshal(p.payload)
	if err != nil {
		t.Fatal("releasecheck.delivery_encode")
	}
	queue := &stateDelivery{task: notification.DeliveryTask{ID: "delivery", NotificationID: "notice", DestinationReferenceID: "selected", Payload: payload,
		AttemptNumber: 1, MaximumAttempts: 1, LeaseOwner: "worker", LeaseExpiresAt: p.now().Add(time.Minute)}}
	attempts, denials := 0, 0
	worker, err := notification.NewDeliveryWorker(notification.DeliveryWorkerOptions{
		Repository: queue, DestinationReferenceID: "selected", LeaseOwner: "worker", Now: p.now, PollInterval: time.Second,
		LeaseDuration: time.Minute, BatchSize: 1, MaximumAttempts: 1, RetrySchedule: []time.Duration{time.Second},
		Attempt: func(context.Context, notification.DeliveryTask) (int, error) { attempts++; return 200, nil },
		OnError: func(error) { denials++ },
	})
	if err != nil || worker.RunOnce(t.Context()) != nil || attempts != 1 || denials != 0 {
		t.Fatal("releasecheck.delivery_control")
	}
	queue.task.DestinationReferenceID = "former"
	if worker.RunOnce(t.Context()) != nil || attempts != 1 || denials != 1 {
		t.Fatal("releasecheck.delivery_destination")
	}
	queue.task.DestinationReferenceID = "selected"
	queue.task.LeaseExpiresAt = p.now()
	if worker.RunOnce(t.Context()) != nil || attempts != 1 || denials != 2 {
		t.Fatal("releasecheck.delivery_lease")
	}
}
