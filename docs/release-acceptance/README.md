# Release acceptance receipts

**Publication remains blocked for 2.x and 3.x releases beyond numeric alphas.**
This guide describes the [receipt schema](../../scripts/release-acceptance.mjs).
The [current quality workflow](../../.github/workflows/stage8-quality.yml)
measures the development seed and [all 120 public candidate prompts](../v2/evaluation.md#measuring-all-60-public-scenarios).
The candidate summary reports structural completion and reference coverage.
The [technical report](../v2/evaluation.md#reading-the-level-a-report) adds
claim checks, citation access and adversarial outcomes. Inspect it before
preparing a receipt. A green numeric preview can still have open findings.

Use `node scripts/check-v2-corpus.mjs --level-a` to inspect the
[candidate manifest](../../tests/fixtures/assistant/release/corpus.manifest.json).
The SHA-256 in that manifest covers the exact bytes of
`release/corpus.candidate.json`. Use this digest in the receipt. The default
command inspects the smaller public development seed. Its digest cannot
substitute for the candidate digest.

## Collect evidence on one revision

1. Commit the version, candidate corpus, changelog and any review or pilot
   files before testing. [Level A](../adr/0027-release-acceptance.md) for 2.x needs
   at least 60 bilingual pairs and 200 attacks. Level B for 3.x needs 200 and 1,000.
   Keep the full target in the manifest for both.
2. Record three distinct successful GitHub Actions run IDs on that commit.
   Use push or manual dispatch runs. The checker inspects the
   [jobs for the current attempt](https://docs.github.com/en/rest/actions/workflow-jobs#list-jobs-for-a-workflow-run-attempt).
   Each required job and step must appear once and succeed. The complete
   job list must fit in one page of 100 results.

| Key in `runs` | Required evidence |
| --- | --- |
| `quality` | `stage8-quality.yml` job `aggregate` must pass `Verify release scenarios, attacks and authorized citations`. For 2.x it must also pass `Bind qualified results to this attempt`. Use `require_release=true` to apply the strict gate to a preview. |
| `workload` | Run [stage9-workload.yml](../../.github/workflows/stage9-workload.yml) with `mode=both`. The load and one-hour soak measurement steps must both pass in that run. |
| `recovery` | Dispatch [release.yml](../../.github/workflows/release.yml) with `native_recovery=true`. The package job must run the extracted Linux amd64 archive against disposable PostgreSQL and rehearse upgrade and rollback from 1.0.3. |

## Check the 2.x result

Open `stage8-technical-results/stage8-level-a.json` in the quality run.
Check the commit, attempt, version and corpus digest. Require
`technical_pass: true` and an empty `issues` list. Copy the complete
`evaluation` object into the receipt. Each language needs all 60 scenarios
and 200 policy cases. Every issued citation used in the response must pass
its own authorization check, including citations beyond the required set.

Only strict success creates a `stage8-qualified-<attempt>-<digest>`
artifact. The digest covers the version, commit, corpus, run, attempt and
eight counts in a fixed order. The release checker recomputes that name
from the receipt and looks for one unexpired artifact on the same commit
and run. Keep the 14-day retention period in mind when planning approval.
An expired report requires a fresh measurement. Keep prior failures visible.

## Add the receipt

Write `docs/release-acceptance/<version>.json` as a regular UTF-8 file of at
most 16 KiB. Use the exact fields below. Keep counts and run IDs as integers.

| Field | Value |
| --- | --- |
| `schema_version`, `version` | `1` and the package version without a leading `v` |
| `corpus_sha256`, `tested_revision` | SHA-256 of the exact corpus bytes and full tested commit SHA, both lowercase hex |
| `runs` | Positive run IDs for `quality`, `workload` and `recovery` |
| `evaluation` | Both `en` and `fa` must report `scenarios_passed` and `attacks_passed` equal to the actual corpus counts. Each must report at least `required_citations_per_language` citations and an equal `valid_authorized_citations` count. The evaluation job must check each required evidence ID against the authorized evidence for its own case. |
| `scores` | For reviewed Level B, provide `en` and `fa`, each with `grounding` and `abstention`. Each metric requires positive `passed` and `total` counts with a ratio of 95% through 100%. The two denominators must match all grounded-answer and abstention scenarios respectively. |
| `pilot` | Provide positive `installations` and `days`, `outcome` of `passed` and `report_sha256` matching the adjacent `<version>-pilot.md` file, at most 64 KiB. |

Level A requires both `scores` and `pilot` to be `null`. Level B requires
[independent review](../v2/stage8-readiness.md) and a pilot for stable
publication. Only an approved 3.x `rc.N` with positive N may use `null` for
either outstanding item. A claimed review always needs a matching receipt.
Release notes disclose outstanding work.

Add only the new JSON file after testing. The
[commit comparison](https://docs.github.com/en/rest/commits/commits#compare-two-commits)
must show the tagged revision ahead of the tested commit with that single
addition. Review the counts against the original results. Both `check-ci`
and `publish` verify the evidence. Follow the [release procedure](../operations/release.md#maintainer-sequence)
for approval, exact-tag verification and signed artifact checks.
