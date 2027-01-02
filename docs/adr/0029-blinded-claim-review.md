# ADR-0029: Hide expected decisions during claim review

- Date: 2027-01-02
- Status: Accepted design. Hosted qualification pending.
- Scope: Synthetic 2.x evaluation, following [ADR-0027](0027-release-acceptance.md)

## Context

In the [8.48 report](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52734777414)
all ten control pairs received the same four flags for both the supported
and the unsupported reply. Only 73 of 120 scenarios had a verdict. That
report cannot distinguish a slow call from an undecodable reply. None of
those scenarios qualified.

## Decision

Separate observations from the pass decision. Generate all answers in a
batch before opening the scoring rubric. Keep the same pinned profile,
evidence, expected assertions, languages, positive and negative controls,
and time and token limits. Use the following steps.

1. Put the two claim groups in positions A and B. Use the low bit of the
   question's CRC32 checksum and reverse the order in even batches. Both controls for a given
   question get the same order. The response, expected answer and scenario
   ID cannot choose the order. The scorer sees neither the group roles nor
   the expected decision to answer or abstain.
2. Keep the actual question and reply, with each citation next to its own
   claim. Encode unique, typed facts as a map. Preserve source identifiers,
   observations, timestamps and quality. Check every synthetic flag before
   sharing the marker. Reject repeated keys and missing values.
3. Ask which statements the reply affirms in each group, whether it gives
   an answer or identifies a gap, and whether every claim is supported by
   its own cited evidence. Unclear judgments and partial counts for one statement cannot qualify a scenario or
   serve as successful negative controls.
4. Restore the group roles outside the scorer. Require every expected
   assertion, no forbidden assertion, the exact expected disposition and
   full grounding. Require opposite outcomes on all four dimensions for
   each control pair. Check required citations and authorization separately.

## Consequences

The scorer can still share mistakes with the generator. The order varies
across questions but is reproducible, so this is a public technical check.
It provides no independent review or field evidence.

A missing verdict records bounded time, token counts and a fixed fault code.
The collector rejects unexpected fields and inconsistent control results.
Keep the twelve-second review deadline, the 64-token output budget and one
dispatch per judgment. Never preserve reply text or retry a failed judgment.

## Alternatives

Repeating the same four leading yes/no questions provides no evidence of
discrimination. Checking only citation membership misses unsupported claims.
Handing the correct answers to the generator contaminates the measurement.

## Verification

Check all sixteen combinations of the four decisions in both statement
orders. Preserve the meaning and data types of every public record in both
languages. Reject malformed, late or inconsistent verdicts. Require the
[exact-source release receipt](../release-acceptance/README.md) for a
candidate or stable build.

[ADR-0031](0031-compact-fact-records.md) encodes the same four decisions
as an ordered tuple without changing the controls or acceptance criteria.
[ADR-0032](0032-observation-citation-order.md) encodes a single pair of
claims as one choice, preserving all four combinations.
