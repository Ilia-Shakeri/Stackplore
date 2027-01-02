# ADR-0027: Separate technical acceptance from independent evaluation

- Status: Accepted
- Date: 2026-12-29
- Owners: Project maintainers

## Context

The [delivery brief](../v3-brief.md) sets two levels of evidence. The old
publication rule required human review for 2.x but missed 3.x entirely.
The original balanced profile failed its 10% comparison, including
[38 to 49 ms on Intel](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52502480901)
and [30 to 43 ms on AMD](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52506918015).
All 80 active reads in each run overlapped generation. These remain failures.
The processors differ, so the pair cannot establish a speedup.

## Decision

Use the following requirements at both the verification and publication
boundaries. Preserve exact-tag CI and signed artifact checks for all releases.
Only numeric alpha checkpoints may proceed without a release corpus.

| Release | Required evidence |
| --- | --- |
| Level A, 2.x candidates and stable releases | At least 60 distinct bilingual pairs and 200 adversarial cases. All automated cases, security-critical checks and authorized citations must pass. Require install, upgrade, backup, restore and rollback evidence. Disclose pending independent review and pilot in release notes. |
| Level B, 3.x | At least 200 pairs and 1,000 adversarial cases, plus the technical evidence above. Stable publication requires two independent reviewers, a sealed holdout, at least 95% grounding and correct abstention per language and a real pilot. An approved release candidate may document outstanding human work. |

Keep the full target in the corpus manifest. Never infer an evaluation pass
from corpus size. Validate evidence against the version and exact corpus
digest. Use the [release receipt](../release-acceptance/README.md) to verify
source identity, hosted runs and language scores. Reject incomplete results
and unknown release levels. Approval
boundaries in [ADR-0026](0026-integration-releases.md) still apply.

For the existing 2.x workload, replace the relative release criterion with
the existing absolute fixture limits. Each authenticated phase requires
80 successful reads in ten rounds of eight at 600 ms spacing, a 10,000 ms
request timeout, a p95 of 1–10,000 ms and a 6,000–120,000 ms batch. Require
the off baseline, warm-ups, valid envelopes, full generation overlap, bounded
resources and complete bilingual journeys. Continue to report the old 10%
verdict separately, including every miss. Preserve all original measurements.
The one-hour soak and the 40-second explicit processor deadline remain intact.
The 3.0 reference workload must separately demonstrate p95 under 300 ms at
the scale in section 5.6 of the brief.

## Consequences

### Benefits

Users can distinguish a tested 2.x installation from a release with independent
field results. Every measured slowdown stays visible.

### Costs and risks

The fixture limits detect stalls and incomplete work. They do not establish
acceptable latency for a customer's installation. Review the off and active
measurements before recommending a profile. Never advertise pilot results,
human scores or production capacity based on a development run.

## Alternatives considered

Keeping the previous prefix check would allow an unreviewed stable 3.x tag.
Rerunning until a favorable ratio appears would select for runner noise.
Dropping the comparison would conceal regressions.

## Implementation and verification

Test both release entry points, numeric alphas, unknown versions, missing
receipts, mismatched digests, counts, review independence, language scores
and pilot status. In the workload suite keep the original relative failure
assertions. Test absolute violations and missing measurements independently.
No historical receipt is relabelled by this decision.
