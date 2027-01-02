package inference

import (
	"context"
	"fmt"
	"io"
	"slices"
	"sync/atomic"
	"time"
)

type Gateway struct {
	backend Backend
	now     func() time.Time
}

// Prepared is a volatile one-use capability, never a transport or stored value.
type Prepared struct {
	owner    *Gateway
	input    CountedInput
	evidence map[string]struct{}
	guidance map[string]struct{}
	quotes   map[string][]string
	limit    int
	expires  time.Time
	used     *atomic.Bool
}

func (Prepared) Format(state fmt.State, _ rune) {
	_, _ = io.WriteString(state, "[protected prepared input]")
}
func (Prepared) MarshalJSON() ([]byte, error) { return []byte("{}"), nil }

func (prepared *Prepared) InputTokens() int {
	if prepared == nil {
		return 0
	}
	return len(prepared.input.Tokens)
}

func New(backend Backend, now func() time.Time) (*Gateway, error) {
	if backend == nil || now == nil {
		return nil, ErrInvalid
	}
	return &Gateway{backend: backend, now: now}, nil
}

// Prepare counts exact formatted input without requesting generation.
func (gateway *Gateway) Prepare(ctx context.Context, request Request) (*Prepared, error) {
	if gateway == nil || ctx == nil {
		return nil, ErrInvalid
	}
	if err := request.Validate(); err != nil {
		return nil, err
	}
	if ctx.Err() != nil {
		return nil, ErrCancelled
	}
	work, cancel := context.WithTimeout(ctx, MaximumCallDuration)
	defer cancel()
	refs := make(map[string]struct{}, len(request.Evidence))
	guidance := make(map[string]struct{})
	quotes := make(map[string][]string)
	references := make([]string, 0, len(request.Evidence))
	resources := ResourceBindings(request.Evidence)
	defer clear(resources)
	var guidanceReferences []string
	for _, item := range request.Evidence {
		refs[item.ID] = struct{}{}
		if item.Guidance {
			guidance[item.ID] = struct{}{}
			guidanceReferences = append(guidanceReferences, item.ID)
			if quote, known := guidanceQuote(item); known {
				quotes[quote] = append(quotes[quote], item.ID)
			}
		}
		references = append(references, item.ID)
	}
	// A backend may inspect only detached input; it cannot rewrite its authority.
	countRequest := request
	countRequest.Evidence = slices.Clone(request.Evidence)
	countRequest.Outcomes = slices.Clone(request.Outcomes)
	defer clear(countRequest.Evidence)
	defer clear(countRequest.Outcomes)
	input, err := gateway.backend.Count(work, countRequest)
	if work.Err() != nil {
		return nil, ErrCancelled
	}
	if err != nil {
		if err == ErrInputLimit || err == ErrIdentity || err == ErrInvalid || err == ErrCancelled {
			return nil, err
		}
		return nil, ErrUnavailable
	}
	if input.Bytes < 1 || input.Bytes > MaximumInputBytes || len(input.Tokens) < 1 || len(input.Tokens) > MaximumInputTokens || !validID(input.Revision) {
		return nil, ErrInputLimit
	}
	for _, token := range input.Tokens {
		if token < 0 {
			return nil, ErrInvalid
		}
	}
	input.Tokens = slices.Clone(input.Tokens)
	input.ReferenceIDs = references
	input.GuidanceIDs = guidanceReferences
	input.ResourceIDs = slices.Clone(resources)
	return &Prepared{owner: gateway, input: input, evidence: refs, guidance: guidance, quotes: quotes, limit: request.OutputLimit, expires: gateway.now().Add(PreparationLifetime), used: new(atomic.Bool)}, nil
}

// Dispatch consumes its preparation before any external call. No failed call is retried.
func (gateway *Gateway) Dispatch(ctx context.Context, prepared *Prepared) (Result, error) {
	if gateway == nil || ctx == nil || prepared == nil || prepared.used == nil || prepared.owner != gateway || !gateway.now().Before(prepared.expires) {
		return Result{}, ErrPrepared
	}
	if ctx.Err() != nil {
		return Result{}, ErrCancelled
	}
	if !prepared.used.CompareAndSwap(false, true) {
		return Result{}, ErrPrepared
	}
	defer clear(prepared.input.Tokens)
	defer clear(prepared.input.ReferenceIDs)
	defer clear(prepared.input.GuidanceIDs)
	defer clear(prepared.input.ResourceIDs)
	defer clear(prepared.quotes)
	work, cancel := context.WithTimeout(ctx, MaximumCallDuration)
	defer cancel()
	input := prepared.input
	input.ReferenceIDs = slices.Clone(input.ReferenceIDs)
	defer clear(input.ReferenceIDs)
	input.GuidanceIDs = slices.Clone(input.GuidanceIDs)
	defer clear(input.GuidanceIDs)
	input.ResourceIDs = slices.Clone(input.ResourceIDs)
	defer clear(input.ResourceIDs)
	input.Tokens = slices.Clone(input.Tokens)
	generated, err := gateway.backend.Generate(work, input, prepared.limit)
	clear(input.Tokens)
	defer clear(generated.Content)
	if err != nil || work.Err() != nil {
		return Result{}, ErrUncertain
	}
	if generated.Revision != prepared.input.Revision {
		return Result{}, ErrIdentity
	}
	if generated.InputTokens != len(prepared.input.Tokens) || generated.OutputTokens < 1 || generated.OutputTokens > prepared.limit || !generated.Complete {
		return Result{}, ErrOutputLimit
	}
	answer, err := parseAnswer(generated.Content, prepared.evidence)
	if err != nil {
		return Result{}, err
	}
	for _, section := range answer.Sections {
		if !prepared.input.supportsResourceLiteral(section) {
			return Result{}, ErrInvalidOutput
		}
		if guides, known := prepared.quotes[section.Text]; known && !slices.ContainsFunc(section.Citations, func(id string) bool { return slices.Contains(guides, id) }) {
			return Result{}, ErrInvalidOutput
		}
		if section.Kind.AllowsGuidance() {
			continue
		}
		for _, id := range section.Citations {
			if _, isGuidance := prepared.guidance[id]; isGuidance {
				return Result{}, ErrInvalidOutput
			}
		}
	}
	return Result{Answer: answer, InputTokens: generated.InputTokens, OutputTokens: generated.OutputTokens, Revision: generated.Revision}, nil
}
