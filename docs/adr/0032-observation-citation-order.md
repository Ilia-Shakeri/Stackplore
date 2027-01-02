# ADR-0032: Select sources before writing a flat observation

- Date: 2027-01-02
- Status: Measured on [8.52](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53289153226).
- [ADR-0033](0033-direct-observation-replies.md) adds a direct form
  for a single observation answer.
- Amends [ADR-0031](0031-compact-fact-records.md) for private generation
  and [ADR-0029](0029-blinded-claim-review.md) for single-claim comparisons.

## Context

The [8.51 run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53284747650)
completed all 120 candidate replies. English used 80 of 88 required sources
and Persian used 84. In a separate seed pass a Persian reply stopped at 512
tokens after 39,967 ms. Two other passes finished that request in 126 tokens.
The seed failure blocked the technical report. The receipts record no text,
so they cannot establish which words were repeated, or even that a loop occurred.

The old grammar generated the text before deciding which observations
supported it. A single section could use the entire budget before naming a
source. The 8.51 scorer returned 88 of 120 judgments. Both controls
frequently affirmed both competing statements. No pair passed.

## Decision

1. Carry the verified flat shape only with the counted request. For this
   group, put kind and source selection before text. Keep the full section
   count, text limits, available kinds and request-local citation set.
   Never append, infer or replace a citation. Keep the canonical gateway,
   ownership checks and exact output accounting.
2. Discourage long repeated sequences using the pinned server's
   [DRY sampler](https://github.com/ggml-org/llama.cpp/blob/b11729/tools/server/README.md).
   A 96-token window and 12-token allowance limit the history and leave
   short expressions alone. Use a multiplier of 0.8 and base of 1.75.
   This [changes token selection](https://github.com/ggml-org/llama.cpp/blob/b11729/src/llama-sampler.cpp)
   before decoding. No text is clipped or repaired. Keep the existing
   settings for inventory IDs, guides, tool output, other prose and review.
3. When each group contains one statement, ask which statements the reply
   affirms in one decision. A alone, B alone, both and neither preserve
   all four possible combinations. Ask separately for stance and support.
   Keep explicit uncertainty on each axis. With multiple statements,
   retain the individual counts including partial matches.
4. Keep the scorer blind to group roles and disposition. Require the same
   four independent checks, opposite controls and authorized citations.
   Never treat an unavailable verdict as a negative control. No rule
   depends on a question, fixture ID, language or expected answer.

## Limits and verification

A penalty can discourage legitimate repetition too. Choosing references first
can still select the wrong record. Preserve every omission and fail incomplete
answers. Exercise the exact token dispatch, schema parity, mixed-group fallback,
no retries, truncation, all verdict combinations and swapped positions.
Measure the three seed passes and five candidate batches with the same
40-second / 512-token and 12-second / 64-token limits. No new endpoint,
dependency, stored content, release threshold or independent review.
