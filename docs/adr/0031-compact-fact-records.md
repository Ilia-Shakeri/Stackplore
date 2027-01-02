# ADR-0031: Preserve typed facts in a shorter observation request

- Date: 2027-01-02
- Status: Measured on [8.51](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53284747650).
- [ADR-0032](0032-observation-citation-order.md) changes citation order
  and combines the first two decisions for a single pair of claims.
- Extends [ADR-0019](0019-request-local-citation-handles.md) and
  [ADR-0029](0029-blinded-claim-review.md) for the local wire only.

## Context

The [8.50 measurement](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53279381563)
completed 117 of 120 answers. Three calls ended uncertain at the
40-second deadline. One comparison used 836 input tokens in Persian.
Each flat observation was a JSON string inside an outer object. Each fact
repeated two keys, even for a single number. During scoring 26 reviews
hit the 12-second deadline and 90 were undecided. Both controls in each
language failed to establish the required distinction.

## Decision

1. Recognize a complete group of flat observations only by its closed
   record shape, validated values and exact citation ownership. A record
   holds its identifier, type, observation time, availability, completeness,
   synthetic flag and an ordered list of named scalar facts.
2. Put each record in the untrusted message as JSON. Its outer handle
   carries the reference. Preserve the time, quality, synthetic flag,
   order, names and typed scalar values. The original record stays intact
   at the gateway. Reconstruct it with the original handle mapping.
   If any member is unfamiliar, retain the full original group.
3. Ask for a brief answer after the evidence. Request references for
   every relevant input, event and gap. Never assign references to the
   answer. Keep ordinary text, inventory, documents and tool coverage
   on their existing paths. No switch depends on a case, question,
   language, expected answer or whether an observation is synthetic.
4. After generation, the blinded scorer returns a fixed four-item array
   for group A, group B, stance and grounding. It must make the same
   four decisions including the option to report uncertainty. The
   [pinned converter](https://github.com/ggml-org/llama.cpp/blob/b11729/common/json-schema-to-grammar.cpp)
   supports ordered tuples. Check exact length and each position before
   restoring the hidden group roles. Never use an unclear decision as
   a control or a pass.

## Consequences and alternatives

No new public shape, permission, storage, endpoint or dependency. Typed
input can reduce escaping and duplicated field names. The actual latency
and reliability need a new measurement. A shorter reply can still omit
evidence. Reject missing support. Do not increase budgets, remove cases,
guess the intended verdict, or repeat a failed generation.

## Verification

Round-trip all public records, including all fields and original numeric
values. Exercise mixed groups, false and zero, duplicate names, large
integers, untrusted content, unfamiliar shapes and guide isolation. Check
both group orders, every decision pattern and unavailable verdicts.
Keep 512 tokens and 40 seconds per answer, 64 tokens and 12 seconds per
review, the same pinned profile, all three seed passes, all five public
batches and the authorization checks.
