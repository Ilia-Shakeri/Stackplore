# Stage 8 — evidence and release readiness

[ADR-0027](../adr/0027-release-acceptance.md) defines the current
[publication floor](#publication-floor). Keep the full 200-pair,
1,000-case target in the manifest for both levels. Record the actual
counts separately. A complete corpus alone cannot establish a passing result.
See the [release receipt](../release-acceptance/README.md) for the required
workflows. Read the [Level A report](evaluation.md#reading-the-level-a-report)
before counting a quality run. Incomplete previews retain findings and skip
qualification. Only a successful strict check can produce the artifact
that binds both languages and the exact run attempt to a 2.x receipt.

## Historical development results

The development checkpoint **2.0.0-alpha.8.3** at `9533bba` passed
72/72 structural observations across three hosted runs. The
[aggregate receipt](../evidence/2.0.0-alpha.8.3/development-953-quality.json)
records the corpus digest and exact denominators. Independent scoring and
holdout acceptance remain open.

Source `01b8cfc` passes all eight hosted jobs, three development passes
(72/72 structural observations), nineteen named fault checks, 800 repeated
race-enabled service-boundary observations and signed trial. Private citation
metadata compaction preserves facts and deadlines; browser receipts use fresh
owning reads. Exact-tag/publication have independent live receipts. Human quality,
same-host workload, real soak and whole-stage acceptance remain open.
[Current evidence](../evidence/2.0.0-alpha.8.2/README.md),
[evaluation details](evaluation.md), [stage9 preparation](stage9-preparation.md).

Immutable tag `v2.0.0-alpha.8` identifies `ec866ca`, which passes all eight source
jobs and signed package/security trial. Exact-tag and publication have separate
[owning live receipts](../evidence/2.0.0-alpha.8/README.md); these results do not
close the independent quality or pilot gates below.

## Verified entry point

Published alpha7.3 source `20daeeb` passes all eight source jobs, all eight
exact-tag jobs and signed public packaging. Its documentation follow-up
`7a39e7d6eea4dc384c010f71ff2c87261fa8d936` passes all eight
[hosted jobs](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/42595387984).
[Immutable feature receipts](../evidence/2.0.0-alpha.7.3/README.md).

## Smart Assistant — corpus review boundary

When a manifest claims independent review, the checker reads the
bounded UTF-8 JSON receipt, rejects links and non-regular
files in the repository-relative input path, and matches the receipt to the
exact corpus ID, revision and SHA-256. Authors must match. At least two distinct
reviewers must match the manifest and accept the review. Actual scenario/attack
counts must agree. A rubric revision and sealed, tuning-excluded holdout
attestation are mandatory. Unknown fields fail closed.

The independent review receipt uses this fixed schema.

| Field | Required value |
| --- | --- |
| `schema_version` | `1` |
| `corpus_id`, `revision`, `sha256` | Exact manifest identity and corpus-byte digest |
| `status` | `accepted` |
| `authors` | Exact manifest author set |
| `reviews` | Exact manifest reviewer set, each `{ reviewer, decision: "accepted" }` |
| `paired_scenarios`, `adversarial_cases` | Actual validated counts |
| `rubric_revision` | Bounded canonical identifier |
| `holdout` | `{ sealed: true, tuning_access: false }` |

The path stays `docs/evidence/v2/<name>.json`. The receipt limit is 64 KiB;
manifest limit 16 KiB; corpus limit 4 MiB. Reads use a bounded buffer and an
opened regular-file identity check. These checks reject static link escapes;
they do not make a concurrently attacker-modified checkout a trusted workspace.
Canonical identifiers, digests and review paths reject final-newline aliases.
Failures print fixed codes rather than corpus or review contents.

This schema records a review assertion. It cannot authenticate reviewer identity,
prove the review occurred, enforce custody outside the repository, or establish
semantic accuracy. Release owners must inspect the actual independent sign-off.
An accepted small seed still cannot pass the release target floor.

## Publication floor

Both `release.mjs check-ci` and `release.mjs publish` require evidence for
the exact version and corpus digest. Numeric alphas retain exact-tag,
security and artifact checks but may omit release evaluation evidence.
A branch packaging trial cannot establish release acceptance.

The [candidate manifest](../../tests/fixtures/assistant/release/corpus.manifest.json)
binds the release dataset separately from the original seed. The Level A
snapshot includes all 12 original pairs and 18 attacks, plus 48 new pairs
and 182 new attacks. Run `node scripts/check-v2-corpus.mjs --level-a` to
check its structure and coverage. Include every provider and adversarial
cases in every partition. The standalone command
`node scripts/check-v2-corpus.mjs --release` applies the strict 200/1,000
floor with independent review. The release workflow selects the level from
the version. Only recorded evaluation results can establish a profile pass.

- **Level A for 2.x** requires 60 distinct English/Persian pairs and 200
  adversarial cases at minimum. Require successful automated evaluation,
  every security-critical check and valid, authorized citations throughout.
  Verify installation, upgrade, backup, restore and rollback. State that
  independent review and the field pilot are pending in 2.x release notes.
- **Level B for 3.x** requires the same technical evidence, at least 200
  pairs and 1,000 adversarial cases. An approved candidate may document
  missing human work. Stable publication requires a sealed holdout, two
  independent reviewers, at least 95% grounding and 95% correct abstention
  for each language, and a real pilot.

Follow the [release checklist](stable-release-checklist.md) for operational
proof and [ADR-0026](../adr/0026-integration-releases.md) for approvals.

## Remaining roadmap and exit gates

| Stage | Remaining work | Acceptance evidence |
| --- | --- | --- |
| 8 — corpus | Review the 60 pairs and 200 attacks for semantic overlap and translation quality | Preserve the digest for the matching evaluation runs |
| 8 — evaluation | Run automated checks for both languages and every supported profile | Valid authorized citations and passing security results with exact denominators |
| 8 — resilience | Fault injection, usage reconciliation, safe telemetry inventory, hot-query review | Fresh hosted database, concurrency and lifecycle receipts; named-hardware RAM and latency bounds |
| 9 — operations | Native, Compose, Helm, upgrade, backup, restore, rollback, 60-minute soak and 100 lifecycle cycles | Hosted results, owned cleanup and recovery receipts |
| 10 — stable | Frozen support scope, final documents, signed stable packages and independent downloaded-asset acceptance | Exact-source and artifact receipts for the actual stable release |
| Stable 3.0 | Complete Level B, including three held-out passes per supported profile | Reviewer scores, sealed holdout and signed pilot findings |

No independent evaluator or pilot is currently available. Preparation and hosted
regressions continue; neither missing gate is marked complete. Desktop English
and Persian journeys remain primary. See [roadmap](../roadmap-v2.md),
[evaluation](evaluation.md), [threat model](threat-model.md) and
[attempt ledger](../evidence/2.0.0-alpha.8/README.md).

## فارسی

برای بررسی سطح A، گزارش `stage8-level-a.json` را با اجرای همان نسخه تطبیق
دهید. اگر حتی یک مورد رد شود یا نتیجه نداشته باشد، رسید معتبر صادر نمی‌شود.

حداقل سطح A برای نسخه‌های ۲، ۶۰ جفت سناریوی فارسی و انگلیسی و ۲۰۰ آزمون
خصمانه است. نتیجهٔ آزمون‌های خودکار و امنیتی بحرانی، اعتبار و مجوز استنادها
و مدارک نصب، ارتقا، پشتیبان‌گیری، بازیابی و بازگشت باید به همان نسخه مربوط
باشند. در یادداشت انتشار، نبود داوری مستقل و اجرای آزمایشی واقعی را اعلام کنید.

سطح B برای نسخه‌های ۳ دست‌کم ۲۰۰ جفت سناریو و ۱۰۰۰ آزمون خصمانه می‌خواهد.
انتشار پایدار به دو داور مستقل، مجموعهٔ محفوظ از فرایند تنظیم، دست‌کم ۹۵٪
اتکای پاسخ به شواهد و ۹۵٪ خودداری درست از پاسخ در هر زبان، و اجرای آزمایشی
واقعی نیاز دارد. تأیید این موارد هنوز باقی است.
