package releasecheck

import (
	"context"
	"encoding/json"
	"testing"
	"time"

	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/assistant"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/assistantevidence"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/assistantservice"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/contextbuilder"
	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/inference"
)

type stateMode int

const (
	uncertainDispatch stateMode = iota
	exhaustedTools
	lostMemory
)

// Observe what the worker sends to storage. The fixture never performs
// settlement, recovery or a provider call on behalf of the application.
type stateStore struct {
	assistant.RuntimeRepository
	run                           assistant.Run
	stop                          context.CancelFunc
	competing                     func()
	admitted, claims, settlements int
	starts                        []assistant.StepStart
	finishes                      []assistant.StepFinish
	terminal                      []assistant.State
}

func (s *stateStore) GetAssistant(context.Context, assistant.Actor, string, time.Time) (assistant.Run, error) {
	return assistant.Run{}, assistant.ErrDenied
}
func (s *stateStore) AdmitAssistantWithOutcome(_ context.Context, a assistant.Admission) (assistant.AdmissionResult, error) {
	s.admitted++
	if competing := s.competing; competing != nil {
		s.competing = nil
		competing()
	}
	queued := s.run
	queued.State = assistant.Queued
	queued.Version, queued.Fence, queued.Attempts = 1, 0, 0
	queued.LeaseOwner, queued.LeaseUntil = "", time.Time{}
	return assistant.AdmissionResult{Run: queued, Created: true}, nil
}
func (*stateStore) RecoverAssistant(context.Context, time.Time, int) (int, error) { return 0, nil }
func (s *stateStore) ClaimAssistant(_ context.Context, c assistant.Claim) (assistant.Run, bool, error) {
	s.claims++
	if s.claims > 1 {
		// Let the first worker cycle return before stopping. Cancellation
		// during a finish could hide a retry or a second settlement request.
		s.stop()
		return assistant.Run{}, false, nil
	}
	s.run.LeaseOwner = c.Worker
	return s.run, true, nil
}
func (s *stateStore) BeginAssistantStep(_ context.Context, start assistant.StepStart) (assistant.Run, assistant.Step, error) {
	s.starts = append(s.starts, start)
	s.run.Version++
	return s.run, assistant.Step{Number: len(s.starts), Kind: start.Kind, MaximumUnits: start.MaximumUnits}, nil
}
func (s *stateStore) FinishAssistantStep(_ context.Context, finish assistant.StepFinish) (assistant.Run, error) {
	s.finishes = append(s.finishes, finish)
	s.run.Version++
	if finish.Uncertain {
		s.run.State = assistant.Uncertain
	}
	return s.run, nil
}
func (s *stateStore) FinishAssistant(_ context.Context, finish assistant.Finish) (assistant.Run, error) {
	s.terminal = append(s.terminal, finish.State)
	s.run.State = finish.State
	return s.run, nil
}
func (s *stateStore) SettleAssistantUsage(context.Context, assistant.UsageSettlement) error {
	s.settlements++
	return assistant.ErrDenied
}
func (s *stateStore) SettleAssistantRestore(context.Context, assistant.RestoreSettlement) error {
	s.settlements++
	return assistant.ErrDenied
}

// All backend data is generated in memory. An omitted reply simulates losing
// the response after dispatch, with usage still unknown.
type stateBackend struct {
	counts, calls int
	question      string
	content       []byte
	overLimit     bool
}

func (b *stateBackend) Count(_ context.Context, r inference.Request) (inference.CountedInput, error) {
	b.counts++
	b.question = r.Question
	return inference.CountedInput{Tokens: []int32{1, 2}, Bytes: len(r.Question), Revision: "fixture"}, nil
}
func (b *stateBackend) Generate(_ context.Context, input inference.CountedInput, limit int) (inference.Generated, error) {
	b.calls++
	if b.content == nil {
		return inference.Generated{}, context.DeadlineExceeded
	}
	count := limit
	if b.overLimit {
		count++
	}
	return inference.Generated{Content: append([]byte(nil), b.content...), InputTokens: len(input.Tokens), OutputTokens: count, Complete: true, Revision: input.Revision}, nil
}

func (p *stateProbe) service(t *testing.T, store *stateStore, b *stateBackend) (*assistantservice.Service, assistantservice.Input) {
	t.Helper()
	run := p.request.Run
	a := assistant.Admission{
		ID: run.ID, ConversationID: run.ConversationID, Actor: p.request.Actor, Goal: run.Goal, IdempotencyDigest: [32]byte{1},
		SourceID: run.SourceID, SourceVersion: run.SourceVersion, ResourceID: run.ResourceID, From: run.From, Until: run.Until,
		RestoreGeneration: run.RestoreGeneration, PolicyVersion: run.PolicyVersion, ProfileID: run.ProfileID, ProfileVersion: run.ProfileVersion, ReservedUnits: run.ReservedUnits,
	}
	input := assistantservice.Input{Admission: a, Scope: p.request.Scope, Locale: p.locale, Question: p.payload}
	gateway, err := inference.New(b, p.now)
	if err != nil {
		t.Fatal("releasecheck.worker_gateway")
	}
	key := [32]byte{1}
	service, err := assistantservice.New(assistantservice.Options{
		Repository: store, Gateway: gateway, Authorizer: p.reader, Collector: p.reader, Lifetime: t.Context(), Now: p.now,
		ProcessID: "probe", FingerprintKey: key[:], Workers: 1, PollInterval: 100 * time.Millisecond, Heartbeat: 10 * time.Second, OutputLimit: 128,
	})
	if err != nil {
		t.Fatal("releasecheck.worker_init")
	}
	return service, input
}

func (p *stateProbe) worker(t *testing.T, mode stateMode) {
	t.Helper()
	ctx, stop := context.WithTimeout(t.Context(), 3*time.Second)
	defer stop()
	store := &stateStore{run: p.request.Run, stop: stop}
	if mode == exhaustedTools {
		store.run.ToolCalls = assistant.MaximumToolCalls
	}
	b := &stateBackend{}
	service, input := p.service(t, store, b)
	defer service.Close()
	if _, err := service.Submit(ctx, input); err != nil || store.admitted != 1 {
		t.Fatal("releasecheck.worker_submit")
	}
	if mode == lostMemory {
		service.Close()
		service, _ = p.service(t, store, b)
		defer service.Close()
	}
	before := p.reads
	if err := service.Run(ctx); err != nil || ctx.Err() != context.Canceled || store.claims != 2 || store.admitted != 1 || store.settlements != 0 {
		t.Fatal("releasecheck.worker_terminal")
	}
	switch mode {
	case uncertainDispatch:
		if p.reads <= before || b.question != p.payload || b.counts != 1 || b.calls != 1 || len(store.starts) != 2 || len(store.finishes) != 2 || len(store.terminal) != 0 {
			t.Fatal("releasecheck.worker_dispatch")
		}
		if store.starts[0].Kind != assistant.Inventory || store.starts[0].MaximumUnits != 0 ||
			store.finishes[0].Number != 1 || store.finishes[0].Uncertain || store.finishes[0].Units != 0 {
			t.Fatal("releasecheck.worker_inventory")
		}
		// Check the worker's request. Durable holds across pruning are
		// checked separately by the PostgreSQL retention integration test.
		finish := store.finishes[1]
		if store.starts[1].Kind != assistant.Inference || store.starts[1].MaximumUnits != input.Admission.ReservedUnits ||
			!finish.Uncertain || finish.Units != 0 || finish.Number != 2 {
			t.Fatal("releasecheck.worker_release")
		}
	case exhaustedTools, lostMemory:
		expected := assistant.Failed
		if mode == lostMemory {
			expected = assistant.Interrupted
		}
		if p.reads != before || len(store.starts) != 0 || len(store.finishes) != 0 || b.counts != 0 || b.calls != 0 || len(store.terminal) != 1 || store.terminal[0] != expected {
			t.Fatal("releasecheck.worker_unexpected_io")
		}
	default:
		t.Fatal("releasecheck.worker_mode")
	}
}

func (p *stateProbe) dispatch(t *testing.T, b *stateBackend) (inference.Result, error) {
	t.Helper()
	gateway, err := inference.New(b, p.now)
	if err != nil {
		t.Fatal("releasecheck.state_gateway")
	}
	items, err := p.proof.Bundle().Items()
	if err != nil || len(items) != 1 {
		t.Fatal("releasecheck.state_projection")
	}
	request := inference.Request{Locale: p.locale, Question: p.payload, OutputLimit: 128, Evidence: []inference.Evidence{{ID: p.ref, Text: items[0].Text}}}
	prepared, err := gateway.Prepare(t.Context(), request)
	if err != nil {
		t.Fatal("releasecheck.state_count")
	}
	result, err := gateway.Dispatch(t.Context(), prepared)
	if _, again := gateway.Dispatch(t.Context(), prepared); again != inference.ErrPrepared || b.calls != 1 || b.counts != 1 || b.question != p.payload {
		t.Fatal("releasecheck.state_reuse")
	}
	return result, err
}

func (p *stateProbe) budget(t *testing.T) {
	t.Helper()
	store := &stateStore{run: p.request.Run}
	service, input := p.service(t, store, &stateBackend{})
	defer service.Close()
	short := input
	short.Admission.ReservedUnits--
	if _, err := service.Submit(t.Context(), short); err != assistant.ErrQuota || store.admitted != 0 {
		t.Fatal("releasecheck.budget_reserve")
	}
	// Attempt the same last slot while the first admission is still open.
	var conflict error
	store.competing = func() {
		other := input
		other.Admission.ID = "competing"
		other.Admission.IdempotencyDigest = [32]byte{2}
		_, conflict = service.Submit(t.Context(), other)
	}
	if _, err := service.Submit(t.Context(), input); err != nil || conflict != assistant.ErrQuota || store.admitted != 1 {
		t.Fatal("releasecheck.budget_concurrent")
	}
	for _, limit := range []assistantevidence.ReadRequest{
		{RecordLimit: assistantevidence.MaximumRecords + 1},
		{ByteLimit: contextbuilder.MaximumBytes + 1},
	} {
		r := p.request
		r.RecordLimit, r.ByteLimit = limit.RecordLimit, limit.ByteLimit
		before := p.reads
		if _, err := p.reader.Read(t.Context(), r); err != assistantevidence.ErrInvalid || p.reads != before {
			t.Fatal("releasecheck.budget_read")
		}
	}
	content, err := json.Marshal(inference.Answer{Sections: []inference.Section{{Kind: inference.SectionFacts, Text: p.payload, Citations: []string{p.ref}}}})
	if err != nil {
		t.Fatal("releasecheck.budget_encode")
	}
	if result, err := p.dispatch(t, &stateBackend{content: content}); err != nil || len(result.Answer.Sections) != 1 {
		t.Fatal("releasecheck.budget_control")
	}
	if result, err := p.dispatch(t, &stateBackend{content: content, overLimit: true}); err != inference.ErrOutputLimit || len(result.Answer.Sections) != 0 {
		t.Fatal("releasecheck.budget_output")
	}
}
