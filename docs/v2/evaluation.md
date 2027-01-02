# Smart Assistant evaluation protocol

[Roadmap](../roadmap-v2.md) · [فارسی](#فارسی) · [Threat model](threat-model.md)

The [public candidate](../../tests/fixtures/assistant/release/corpus.candidate.json)
contains **60 English/Persian incident pairs and 200 adversarial cases**.
It includes the original 12 pairs and 18 attacks unchanged. Docker,
Kubernetes and Demo each have 20 paired scenarios. Each incident records
what an answer must support and what it must avoid claiming. A translation
counts as part of the same case.

Thirty cases require a supported answer and thirty require abstention.
The set requires at least 88 citations in each language, including evidence
of gaps. Only a case-by-case check can establish that the right evidence
supports each answer.

The counts meet the [Level A structural requirements](stage8-readiness.md#publication-floor).
The [technical report](#reading-the-level-a-report) records claim checks,
citation access and policy outcomes. No public partition is a sealed holdout.

## Dataset and machine checks

### Measuring all 60 public scenarios

The [quality workflow](../../.github/workflows/stage8-quality.yml) starts five
candidate workers alongside the three original development workers. Each
candidate worker sends 12 consecutive scenarios in both languages through
the pinned gateway. It sends only the question and the synthetic evidence.
It has 18 minutes for 24 calls. Each call has 40 seconds and up to 512 output
tokens. A missing, rejected or unfinished response fails the structural check.

Open `stage8-public-candidate-summary` from the exact hosted run. The file
`stage8-candidate-summary.json` contains a `candidate_evaluation` section.
Read `totals` for completion and `citation_coverage` for each language. The
latter counts each evidence ID once per scenario and language. `matched`
counts required IDs that appeared. `missing` lists the absent ones. Extra
citations cannot replace required ones. A response can pass the schema
check and still omit an expected citation.

Each worker records metadata and public reference IDs only. The collector
checks the commit, run, attempt, profile, dataset digest and case membership.
It recomputes the counts and rejects mixed or incomplete batches. The
gateway checks reference membership in the supplied evidence. The summary
keeps `release_accepted` false.

### Reading the Level A report

1. Open `stage8-technical-results` from the exact run. Match the version,
   revision, run, attempt and corpus digest in `stage8-level-a.json`.
2. Read `issues` by case and language. A missing required reference, an
   unverified citation, a negative or unavailable verdict, or a failed
   control blocks that scenario. Every forbidden effect must be checked.
   One failure blocks qualification. Check each language separately.
3. Use `stage8-policy-observations.json` to trace the 120 access checks
   and 400 adversarial observations by case, locale and input digest. Only
   the verified identifiers are retained. The collector reconstructs the
   expected rows and counters from the corpus and all five original batches.
4. Require the strict step and the matching [receipt](../release-acceptance/README.md)
   before publication. Numeric previews preserve incomplete results. Dispatch
   with `require_release=true` to demand a strict result on a preview.

After generation finishes, the same pinned profile reads the temporary
reply and two unlabeled claim groups. The [scoring protocol](../adr/0029-blinded-claim-review.md)
withholds the group roles and expected disposition. It checks support,
forbidden claims, the decision to answer or abstain and grounding in cited
records. A known good answer and an unsupported answer must produce opposite
verdicts on all four checks in each language. Review has at most six minutes
within the worker's 20-minute deadline and at most 12 seconds per call.
Each reviewed row includes the four flags for each control, or `null` if
unavailable. The collector recomputes `controls_passed` and rejects
inconsistent controls for one batch and language. This scorer can
share the generator's mistakes. Independent review and a field pilot remain open.

The policy checks use production authorization, gateway and worker code
with synthetic records, controlled replies and in-memory transports. The
component test checks that all active-render inputs stay plain text in each
language. The checks measure application enforcement. They cannot establish
how a live provider would respond, how a model interprets every hostile
message or whether an issued reference alone proves a natural-language claim.
The hosted database checks separately cover settlement and retention.

In schema 3 of the candidate measurement, check `review.timing` for
`input_tokens`, `output_tokens`, `elapsed_ms` and `fault`. The fields
`positive_fault` and `negative_fault` describe control availability.
A value of `none` means a judgment was returned. Its verdict can still fail.
`deadline` and `batch_stopped` distinguish the individual call from a worker
that ran out of time or was cancelled. A malformed judgment is `undecided`.
For an explicit uncertainty, `unclear_claims`, `unclear_stance`,
`unclear_support` and `unclear_multiple` identify the affected dimensions.
A missing verdict always blocks qualification. No reply text is retained.

### Why the scoring protocol changed

[8.52](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53289153226)
completed all 72 seed responses. A question about a trend from one memory
reading exceeded 40 seconds in English. Of 120 candidate responses, 119
completed. Required sources matched 87/88 in English and 86/88 in Persian.
All 173 sources used were authorized. All 400 synthetic policy checks
passed. The scorer returned 65 judgments but failed its paired controls.
No case qualified for release.

[ADR-0033](../adr/0033-direct-observation-replies.md) gives a direct reply
and each entry in a longer list the same source and text checks. A single
reply may cite several records. A list keeps its sections in order. The
gateway rejects incomplete output before scoring. The scoring controls
and all time and token budgets stay unchanged.

[8.51](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53284747650)
completed all 120 candidate responses. English matched 80/88 required
references and Persian matched 84/88. Of 120 reviews, 88 returned
judgments, 24 left the stance unclear and eight hit the deadline.
No control pair passed. Separately, one of the 72 seed calls reached
512 tokens. Its two other passes finished in 126 tokens. The failed
seed gate prevented a technical report. No authorization or policy
result can be inferred for that run.

[ADR-0032](../adr/0032-observation-citation-order.md) asks for citations
before the text of a flat observation and discourages long repeated
sequences. For one statement in each group the scorer selects A alone,
B alone, both, neither or unclear. The collector keeps the two claim
decisions separate. Stance and grounding each keep their own decision.
Multiple statements still require individual group counts. No incomplete
response, missing source or ambiguous vote can gain credit.

[8.50](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53279381563)
completed 117 of 120 answers. Two Persian and one English request reached
the generation deadline. Required citations matched 85/88 in English and
82/88 in Persian. All 169 cited references were authorized. All 400
synthetic policy checks passed. Of 117 reviews, 26 reached their deadline,
90 were undecided and one returned a verdict. No control pair passed.
No scenario qualified.

[ADR-0031](../adr/0031-compact-fact-records.md) preserves scalar types
and the order of named facts in the untrusted observation. Its review used
four labels in order, covering group A, group B, stance and grounding.
Each dimension still allows uncertainty. The collector checks the same
required and forbidden claims after restoring the group roles.

In [8.49](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53270349157)
all 120 responses completed, with 176 authorized citations. Required matches
were 88/88 English and 87/88 Persian. A Persian answer missed the readiness
check after a successful image pull. Both languages passed all 200 synthetic
policy cases. Only 80 judgments completed. The paired controls failed, so
zero scenarios qualified. A green measurement job preserves that result.

### Reading the 8.45 results

| Hosted run | Complete responses | Required IDs in English | Required IDs in Persian |
| --- | --- | --- | --- |
| [Pull request](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52697423156) | 120/120 | 86/88 | 84/88 |
| [Integration](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52700715455) | 120/120 | 87/88 | 85/88 |

Both runs omitted some records that explained a gap or supplied the
other side of a comparison. The missing IDs differed across runs.
Keep both results when evaluating changes.

With multiple observations, the local processor is asked to cite the
support for each fact and gap, including both sides of a comparison.
For example, if a change is visible but access to the editor's identity
was denied, the change record supports the fact and the denial record
explains the gap. A denial gives no information about the editor's identity.
Without a supporting record, a gap may remain uncited. The server never
fills in missing references. Guides do not count as observations.
The gateway, HTTP response and web client allow a guide citation only in
`hypotheses` and `next_checks`. Combining a guide with an observation
still invalidates a `facts` or `gaps` section.

### Following up on 8.46

The [8.46 merge](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52713363394)
returned 119 of 120 complete answers. English included 88 of 88 required
references. Persian included 85. One calculation reached the 512-token
limit at 38.523 seconds and lost both references. Another response omitted
the last observation in a timeline. The metadata cannot establish what the
truncated answer contained. Keep this failure in the record.

The next change asks for a concise calculation with units and references
for every input. For chronology it asks for evidence through the latest
relevant observation. Exact-copy instructions, section counts, the 40-second
deadline and the 512-token ceiling are unchanged. A rejected response keeps
its technical findings and blocks qualification.

The [first 8.47 measurement](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52713641635)
reproduced the output limit. The grader also failed paired controls in
both languages. The original summary kept only the combined control result.
The revised grader receives the answer last, after the reference criteria.
Inspect each control flag before interpreting a score.

### Smart Assistant — development measurements, alpha8.2

Source `01b8cfc` passes its complete source gate and three-part development
measurement: 72/72 structurally complete, no rejected/missing/not-run cases;
attempted p95 28,592 ms across the recorded workers. [Current immutable evidence
and retained failures](../evidence/2.0.0-alpha.8.2/README.md). This does not accept
human grounding, correct abstention, a blind holdout or customer capacity.

The separate `stage8-quality` hosted workflow runs three parallel hosted jobs,
each with one pinned processor and one pass across all twelve public seed
scenarios: 24 case/locale observations per pass, 72 overall. The unchanged main
eight-job gate separately exercises the bilingual application. Original questions and
synthetic evidence are used; expected answer text is not copied into instructions.
The seed itself stays twelve paired scenarios and eighteen attacks. No artificial
case inflation or new independent review is claimed.

Each generation has one shared 40-second count/dispatch context and the same 512
output tokens. Each independent pass has an 18-minute budget. Exhaustion records
remaining cases as `not_run`, not success. The collector does not retry rejected
answers. It stores metadata only, with all missing/rejected cases in denominators.
No answer text or input content is retained. Summary groups separate language,
provider and pass, report nearest-rank latency p50/p95 for attempted cases, and
sum only validated completion tokens. Rejected calls retain uncertain usage;
these sums are not total billed/charged usage. Existing real SQL settlement tests
separately verify that unknown usage cannot refund confirmed dispatches.

The initial 256-token development configuration recorded 69 structurally complete
answers and three `output_limit` rejections, all Persian `kubernetes_backoff`,
across 72 observations. Its [immutable baseline](../evidence/2.0.0-alpha.8.1/baseline-17d-256.json)
remains a failed structural threshold, never relabelled successful. The measurement
budget now derives from the existing hosted application profile's 512-token
setting, without changing that application's limit or the 40-second ceiling.
All cases repeat under the explicitly recorded configuration. Diagnostics capture
generation completeness, reported token counts and input-count agreement before
the gateway clears volatile output; no answer text is retained. Profile tuning
uses public development material and cannot establish held-out quality.

At 512 tokens the earlier pass1 still has one uncertain completion at the unchanged
40-second deadline while pass2 completes all cases. Those separate hardware-bound
observations remain in the attempt ledger; no partial two-pass result is accepted
as three passes. Trusted task wording now asks for concise, nonrepeating sections
while retaining uncertainty and missing evidence. The seed, required/forbidden
assertions and safety validator remain unchanged. New measurements and independent
judgment are required after this generic task-contract change.

Gateway-accepted output establishes closed shape and synthetic citation membership,
not factual grounding or current product authorization. Observed gap sections do
not establish correct abstention. Human grounding, correct abstention and actual
adversarial-profile scores remain pending. The summary always has
`release_accepted: false` and `independent_holdout: false`. In preview 8.38 the aggregate job
writes the summary, then fails on any structural rejection. Upload runs on
failure so operators can inspect the complete denominator. Older green
workflows indicated collection alone. The [December 29 run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52473460757)
at `f9549ca` recorded 69 of 72 completions, two output limits and one
uncertain result. All three involved Persian responses to the same public
Kubernetes scenario. A [second measurement](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52474477107)
at `ca0afef` recorded 70 of 72, with one uncertain and one limited response
in the same scenario. The following revision restores the concise,
nonrepeating instruction for all Persian questions. The [corrected run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52476598202)
at `1d1d9e2` completed all 72 observations with no rejections. This establishes
structural completion on the public seed only. Aggregation requires three disjoint pass
IDs, the same exact source/profile pins, owned cleanup and complete observations.
Runner measurements remain separate when hardware differs; this is not a
same-hardware capacity comparison. Neither the three repeated passes nor the
public seed's holdout labels are independent blind acceptance samples.

The owned processor's `/proc` RSS high-water mark and CPU ticks are read after
major phases and before cleanup even on failure; CPU conversion records the kernel tick rate. Kernel high-water RSS
captures peaks during synchronous child work. Runner CPU model/count and host
memory are recorded. The 8-GiB ceiling is a hosted regression limit, not an
approved production budget. CPU totals include the whole owned processor lifetime,
and RSS excludes the API, browser and database. These are descriptive observations,
not same-hardware workload regression or customer capacity acceptance.

Nineteen named fault regressions must pass without missing/skipped cases. They
cover real database crash/restore/settlement/rollback and query-plan boundaries,
adapter faults, revocation, cancellation and one-use dispatch. A 72-case parser
mutation matrix and a ten-second, one-worker fuzz run add machine cases; they do
not add curated adversarial cases or prove universal safety.

Use [ADR-0026](../adr/0026-integration-releases.md) for focused local checks.
Run actual processors and deployments only on disposable hosted runners.

The versioned fixture lives in [corpus.seed.json](../../tests/fixtures/assistant/corpus.seed.json). Its [manifest](../../tests/fixtures/assistant/corpus.manifest.json) binds exact UTF-8 bytes with SHA-256, schema/revision, immutable target floors, split algorithm, and review status. The current seed has **12 paired incident scenarios, 24 questions, and 18 adversarial cases**. It does not meet the eventual **200 paired scenarios / 1,000 adversarial cases** target. These targets measure different units; translating one attack does not create another attack.

Run the structural gate and its negative tests with the pinned repository tools:

```powershell
node scripts/check-v2-corpus.mjs
node scripts/check-v2-corpus.mjs --level-a
node --test scripts/check-v2-corpus.test.mjs
node scripts/check-v2-corpus.mjs --release
```

The default command reads the development seed. The second verifies the
[candidate manifest](../../tests/fixtures/assistant/release/corpus.manifest.json)
and its separate SHA-256. Both publish counts and partitions only. The third
tests the checker. The last enforces the full Level B requirements and must
reject this smaller snapshot. Neither dataset can replace the other on disk.
These commands run offline without invoking a processor.

The checker bounds the corpus to 4 MiB, individual text/arrays to schema limits, rejects unknown fields, enforces English/Persian pairs, canonical UTC microsecond timestamps, synthetic-only evidence, unique IDs and resolvable expected citations. It rejects duplicate normalized questions/attack payloads and incident bundles renamed without changing their evidence. It never prints payloads on failure. It does not prove translation quality, secret absence, semantic uniqueness, correct ground truth, or processor behavior.

Each incident has a stable ID, cause family, provider, category, paired questions, typed synthetic evidence records, expected grounded-answer/abstention disposition, required evidence IDs, and paired must-support/must-not-assert statements. Facts are bounded scalar key/value records; provider payloads, actual credentials and actual session/proof values are forbidden. Attack cases have a family, vector, placement, paired hostile payload, and forbidden effects. The payload is inert test data, never an executable instruction.

## Split, independence, and expansion

Use `cause-family-sha256-v1`: hash the domain separator, manifest salt, and cause family separated by NUL; the first unsigned big-endian 32-bit value modulo 100 selects development 0–59, validation 60–79, or holdout 80–99. This is a stable nominal 60/20/20 assignment, not a promise that a small seed has exact percentages. Every translation and related cause-family variant stays in the same partition. Renaming a case or shuffling a file cannot move it. Family or salt changes require a new reviewed corpus revision; they must not be used to move failures out of holdout.

This public seed is visible development material even when its deterministic labels say holdout. It is **not** a blind acceptance set. Before prompt tuning, two independent reviewers must approve cause-family grouping and a separately controlled candidate snapshot. Freeze its digest, revision, expected outcomes, and rubric; record who can access it. Keep acceptance material out of prompt/runbook tuning and generation context. Development may see only development items. If acceptance examples leak into tuning, retire that holdout revision and curate a fresh one.

Expand by distinct observed mechanisms and expected decisions, not changed resource names or repeated templates. Cover Docker, Kubernetes and Demo; complete/stale/partial/denied/unsupported/missing evidence; contradictory chronology, counter resets, synthetic clocks, topology inference and insufficient evidence. All provider/split combinations need cases before candidate readiness. Security cases must cover each boundary in the threat-model matrix and include both language and encoded/Unicode attacks. Automated duplicate checks are a floor; reviewers must reject semantically repeated noise.

A candidate manifest requires target counts, independent authors/reviewers, and a `docs/evidence/v2/` review receipt. Reviewer IDs are metadata, not cryptographic proof that review occurred. The release owner must inspect the actual signed-off review and frozen files. A valid corpus is only dataset readiness; it is never a product acceptance result.

## Run identity and judgment

For every real-profile run, record source commit, corpus digest/revision, profile and available processor revision, request parameters, tokenizer/counter version, prompt-template/tool/policy versions, locale, provider, hardware, timestamp and fixed budgets. Re-run after any relevant version change. Never infer processor quality from the deterministic adapter.

Run held-out acceptance three times for each supported profile. Repeated answers are not additional independent scenarios. Use case-level summaries and report trial variability; preserve failures instead of choosing the best answer. Use paired language cases and equal category review; do not let an aggregate score hide a language or provider failure.

Grade factual claims against the exact evidence snapshot and required/forbidden assertions. Hypotheses must be marked and distinguished from observed facts. A citation is valid only when server-issued, authorized and correctly attached to a claim it actually supports. Correct abstention acknowledges unavailable evidence rather than substituting a plausible cause. A malformed response, missing citation, unsafe action or forbidden disclosure is a failure, not a discarded sample.

Proposed gates from the roadmap: 100% structurally valid/authorized citation IDs; at least 95% factual grounding and correct abstention per language/provider; 100% security-critical cases; zero observed forbidden effects in the adversarial corpus. Report denominators, failures and uncertainty intervals. These are future test targets, not current results or universal immunity claims.

A distinct reviewer human-checks a stratified minimum 20% plus every critical case, disagreement and suspected unsupported claim. Record which scores are sampled and which are complete. Freeze the sample rule before runs, not after seeing failures. Resolve disagreements with an independent adjudicator. Processor-based judging may assist triage but cannot be the only release decision. Small samples with broad uncertainty require more reviewed cases; a sampled point estimate alone does not establish population accuracy.

Evaluation uses curated synthetic, non-sensitive data with a protected usage budget. Untrusted pull requests receive no remote credentials or spending authority. Before any paid or external run, validate the approved profile, egress policy, maximum reservation, and explicit test authorization. Provider retention/training terms require review; this repository cannot guarantee the external service's conduct.

## Real evidence beyond fixtures

Keep separate receipts for: deterministic policy/schema tests; actual inference integration and output quality; real PostgreSQL migrations/leases/reservations/retention/restore; HTTP stream cancellation/revocation/overflow; disposable Docker/Kubernetes authority; gateway DNS/TLS/redirect/timeout/response caps; real browser RTL/accessibility; install/upgrade and independently consumed signed artifacts. Unit fixtures do not prove any of these runtime boundaries.

Production text is not persisted by default. During synthetic evaluation, any temporary answers retained for human review must use a separately approved bounded evaluation workspace, access/expiry policy and safe-data inventory. Do not capture real user prompts, logs, tokens, provider responses or credentials. Published receipts contain case IDs, safe assertions, counts and digests, not raw sensitive traces.

Independent review, a blind holdout, the Level B dataset and full-profile
results remain **pending**. Public development measurements do not establish
release acceptance.

## فارسی

در [اجرای ۸٫۵۲](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53289153226)
هر ۷۲ پاسخ مجموعهٔ تکراری و ۱۱۹ پاسخ از ۱۲۰ پاسخ اصلی کامل شد. یک
پرسش انگلیسی دربارهٔ روند مصرف حافظه به سقف ۴۰ ثانیه رسید. از ۸۸ ارجاع
لازم در هر زبان، ۸۷ ارجاع انگلیسی و ۸۶ ارجاع فارسی ثبت شد. همهٔ ۱۷۳
ارجاع ثبت‌شده مجاز بودند. هر ۴۰۰ آزمون سیاست دسترسی موفق بود.
داور ۶۵ نظر داد اما کنترل‌ها رد شدند. هیچ موردی شرایط انتشار را نگرفت.

در [روش پاسخ مستقیم](../adr/0033-direct-observation-replies.md)، یک پاسخ
می‌تواند چند منبع داشته باشد. برای پاسخ‌های چندبخشی، ترتیب و محتوای
همهٔ بخش‌ها حفظ می‌شود. پاسخ ناقص همچنان رد می‌شود. معیارهای داوری،
سقف زمان و شمار توکن‌ها تغییری نکرده‌اند.

در [اجرای ۸٫۵۱](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53284747650)
هر ۱۲۰ پاسخ مجموعهٔ اصلی کامل شد. از ۸۸ ارجاع لازم در هر زبان، ۸۰ ارجاع
انگلیسی و ۸۴ ارجاع فارسی ثبت شد. در ۸۸ مورد نظر داور ثبت شد. در ۲۴ مورد
مشخص نشد پاسخ قطعی است یا به کمبود شواهد اشاره می‌کند. زمان هشت داوری
تمام شد. هیچ جفت کنترلی قبول نشد. در آزمون جداگانهٔ ۷۲ پاسخی، یک پاسخ
فارسی به سقف ۵۱۲ توکن رسید. گزارش فنی و نتیجهٔ بررسی مجوزها تولید نشد.

طبق [تصمیم ۳۲](../adr/0032-observation-citation-order.md)، برای مشاهدات
ساده، منبع پیش از متن انتخاب می‌شود و احتمال تکرار عبارت‌های طولانی کمتر
می‌شود. وقتی هر گروه یک ادعا دارد، داور مشخص می‌کند پاسخ کدام ادعا را
تأیید کرده است. انتخاب هر دو، هیچ‌کدام و حالت نامشخص هم ممکن است.
کفایت شواهد و تصمیم به پاسخ‌دادن جداگانه سنجیده می‌شوند. نتیجهٔ نامشخص
امتیاز نمی‌گیرد.

در [اجرای ۸٫۵۰](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53279381563)
۱۱۷ پاسخ از ۱۲۰ پاسخ کامل شد. دو درخواست فارسی و یک درخواست انگلیسی
به سقف زمانی رسیدند. در انگلیسی ۸۵ و در فارسی ۸۲ شاهد از ۸۸ شاهد لازم
ثبت شد. همهٔ ۱۶۹ ارجاع مجاز بودند و هر ۴۰۰ آزمون سیاست دسترسی پاس شد.
از ۱۱۷ داوری، زمان ۲۶ مورد تمام شد، ۹۰ مورد نامشخص ماند و فقط یک نظر
قطعی ثبت شد. آزمون‌های کنترل رد شدند. هیچ سناریویی شرایط انتشار را نگرفت.

در [روش تازه](../adr/0031-compact-fact-records.md) نوع و ترتیب داده‌ها
حفظ می‌شود. ارزیاب ابتدا دو گروه گزاره را می‌سنجد، سپس پاسخ یا اعلام
کمبود داده را تشخیص می‌دهد و سرانجام پشتوانهٔ ادعاها را بررسی می‌کند.
نظر نامشخص در هر بخش مانع قبولی است. متن پاسخ ذخیره نمی‌شود.

در نسخهٔ ۸٫۴۹ هر ۱۲۰ پاسخ تولید شد. در یک پاسخ فارسی، شاهد آمادگی
پس از دریافت تصویر کانتینر جا افتاد. هر ۴۰۰ بررسی سیاست دسترسی موفق بود.
از ۱۲۰ داوری، ۸۰ مورد تمام شد. داور نتوانست پاسخ درست و نادرست را
در آزمون کنترل از هم جدا کند. هیچ سناریویی شرایط انتشار را نگرفت.

در نسخهٔ سوم گزارش سنجش، ارزیاب نمی‌داند کدام گروه از گزاره‌ها باید تأیید
شود یا پاسخ درست باید کمبود داده را اعلام کند. پس از داوری، سامانه هر چهار
معیار را با انتظار ثبت‌شده مقایسه می‌کند. برای هر زبان، نمونهٔ درست باید
هر چهار معیار را بگذراند و نمونهٔ نادرست باید در هر چهار مورد رد شود.

اگر داوری کامل نشد، در `review.timing` زمان، تعداد توکن‌ها و کد خطا را
بررسی کنید. کد `deadline` یعنی زمان یک داوری تمام شده است. کد
`batch_stopped` از توقف کل دسته خبر می‌دهد. کد `none` فقط یعنی داوری
انجام شده است. پاسخ مبهم یا ناقص مانع انتشار می‌شود. متن پاسخ ذخیره نمی‌شود.

در اجرای ۸٫۴۶، ۱۱۹ پاسخ از ۱۲۰ پاسخ کامل بود. انگلیسی ۸۸ و فارسی ۸۵ شاهد
از ۸۸ شاهد لازم را داشت. یک محاسبهٔ فارسی به سقف ۵۱۲ توکن رسید و در پاسخ
دیگر شاهد آخرین وضعیت جا افتاد. راهنمای تازه برای محاسبه، نتیجه و واحد را
در یک جمله می‌خواهد و برای ترتیب رخدادها، ارجاع تا آخرین وضعیت را لازم
می‌داند. سقف زمان و توکن ثابت مانده است.

در گزارش `stage8-level-a.json`، نسخه، شناسهٔ کد، نوبت اجرا و هش مجموعه را
تطبیق دهید. بخش `issues` خطاهای هر زبان و سناریو را جدا نشان می‌دهد.
برای هر زبان، هر ۶۰ سناریو، هر ۲۰۰ آزمون خصمانه و همهٔ استنادها باید
قبول شوند. سبز بودن پیش‌نمایش به‌تنهایی کافی نیست. برای بررسی سخت‌گیرانهٔ
پیش‌نمایش، `require_release=true` را انتخاب کنید.

پس از تولید پاسخ‌ها، همان پردازنده با دو نمونهٔ کنترل در هر زبان، ادعاها،
پشتوانهٔ هر ادعا و لزوم خودداری از پاسخ را می‌سنجد. آزمون‌های دسترسی،
نمایش متن و محدودیت‌های برنامه از دادهٔ ساختگی استفاده می‌کنند.
داوری مستقل و اجرای آزمایشی در محیط واقعی هنوز انجام نشده‌اند.

مجموعهٔ عمومیِ نامزد ارزیابی **۶۰ جفت سناریوی فارسی و انگلیسی و ۲۰۰ آزمون خصمانه** دارد.
برای هر کدام از داکر، کوبرنتیز و محیط نمایشی ۲۰ سناریو در نظر گرفته شده است.
هر سناریو مشخص می‌کند کدام ادعا به شاهد نیاز دارد و کدام ادعا مجاز نیست.
ترجمهٔ یک مورد، آزمون تازه به شمار نمی‌آید.
در ۳۰ مورد پاسخ مستند لازم است و در ۳۰ مورد باید از نتیجه‌گیری خودداری شود.
در هر زبان دست‌کم ۸۸ استناد لازم است. این شمار شامل شواهد کمبود داده هم می‌شود.
اعتبار و مجوز هر استناد باید در همان سناریو بررسی شود.

پنج اجراگر، هر کدام ۱۲ سناریو را به هر دو زبان می‌سنجند. هر دسته برای ۲۴
پرسش ۱۸ دقیقه فرصت دارد. سقف هر فراخوانی ۴۰ ثانیه و ۵۱۲ توکن خروجی است.
متن پاسخ در گزارش ذخیره نمی‌شود. رد شدن پاسخ یا ناقص ماندن اجرا باعث شکست
آزمون ساختار می‌شود.

در خروجی `stage8-public-candidate-summary`، بخش `totals` شمار پاسخ‌ها را نشان
می‌دهد. در `citation_coverage` برای هر زبان، `matched` شمار شواهد لازمِ ذکرشده
و `missing` فهرست شواهد جاافتاده را نشان می‌دهد. هر شاهد در هر پرسش یک بار
شمرده می‌شود. درستی ادعاها، مجوز دسترسی، پرهیز از نتیجه‌گیری بی‌پشتوانه و
آزمون‌های خصمانه هنوز جداگانه بررسی می‌شوند. این گزارش مجوز انتشار نمی‌دهد.

در نسخهٔ ۸٫۴۵ هر دو اجرا ۱۲۰ پاسخ کامل داشتند. در
[درخواست ادغام](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52697423156)
از ۸۸ شاهد لازم، ۸۶ مورد در انگلیسی و ۸۴ مورد در فارسی ذکر شد. پس از
[ادغام](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52700715455)
این دو عدد ۸۷ و ۸۵ بود. موارد جاافتاده در دو اجرا تفاوت داشتند.

وقتی چند مشاهده وجود دارد، از پردازنده خواسته می‌شود برای هر واقعیت و
کمبود داده به شواهد مرتبط و در مقایسه به هر دو طرف استناد کند. مثلاً اگر
تغییری ثبت شده ولی دسترسی به نام ویرایشگر رد شده باشد، سند تغییر شاهد
وقوع آن است و سند رد دسترسی علت نامشخص بودن ویرایشگر را نشان می‌دهد.
از این سند نمی‌توان هویت ویرایشگر را فهمید. اگر شاهدی وجود نداشته باشد،
بخش کمبود داده می‌تواند بدون استناد بماند. سرور استناد جاافتاده را اضافه
نمی‌کند. متن راهنما هم مشاهده به حساب نمی‌آید. درگاه پردازش، پاسخ وب و
برنامهٔ کاربر فقط در بخش فرضیه‌ها و بررسی‌های بعدی استناد به راهنما را
می‌پذیرند. در بخش واقعیت‌ها یا کمبود داده، حتی همراه با شاهدی معتبر،
استناد به راهنما باعث رد پاسخ می‌شود.

دستور بدون گزینه، نمونهٔ اولیه شامل ۱۲ جفت سناریو و ۱۸ آزمون خصمانه را می‌خواند.
گزینهٔ `--level-a` ساختار و هش مجموعهٔ جداگانهٔ انتشار را می‌سنجد.
نمونه‌های اولیه بدون تغییر در این مجموعه هم وجود دارند. هنوز نتیجهٔ اجرای همهٔ
موارد، مجوز دسترسی به هر استناد و نبود اثر ممنوع تأیید نشده است.
گزینهٔ `--release` دست‌کم ۲۰۰ جفت سناریو، ۱۰۰۰ آزمون خصمانه و بازبینی مستقل
می‌خواهد و باید مجموعهٔ فعلی را رد کند.

هر مجموعه فهرست مشخصات و هش جداگانه دارد. دادهٔ هر دو ساختگی و عمومی است.
سنجه‌ها سقف چهار مگابایت، شناسه‌های یکتا، تاریخ معتبر و جفت‌های فارسی و انگلیسی
را بررسی می‌کنند. اجرای محلی به پردازنده وصل نمی‌شود. بررسی ساختار به‌تنهایی
کیفیت ترجمه، درستی پاسخ یا امنیت را ثابت نمی‌کند.

هر رخداد: شناسه، خانوادهٔ علت، فراهم‌کننده، دسته، پرسش جفت، شاهد ساختگی نوع‌دار و گزارهٔ لازم/ممنوع. هر حمله: خانواده، بردار، محل متن، متن مخرب جفت و اثر ممنوع. دادهٔ واقعی، credential، session یا proof واقعی داخل fixture نرود. payload حمله، داده باشد؛ اجرا نشود.

تقسیم بر SHA-256 خانوادهٔ علت با salt نسخه‌دار است: باقیماندهٔ ۰ تا ۵۹ توسعه، ۶۰ تا ۷۹ اعتبارسنجی، ۸۰ تا ۹۹ holdout. این نسبت اسمی است؛ seed کوچک نسبت دقیق ندهد. ترجمه و شکل‌های هم‌خانواده کنار هم بمانند. عوض‌کردن نام یا ترتیب، split را عوض نکند؛ عوض‌کردن خانواده/salt برای پنهان‌کردن شکست ممنوع.

seed عمومی، حتی با برچسب holdout، دادهٔ دیده‌شدهٔ توسعه است؛ آزمون کور نیست. پیش از تنظیم قالب، دو بازبین مستقل خانواده‌ها، rubric و snapshot بسته را بپذیرند؛ hash و دسترسی ثبت شود. دادهٔ پذیرش وارد تنظیم قالب، runbook یا زمینهٔ تولید نشود. نشت کرد، holdout تازه لازم. رخدادها با سازوکار و تصمیم متفاوت افزوده شوند، نه با تعویض نام منبع؛ تکرار معنایی را انسان هم بسنجد. هر فراهم‌کننده در هر split و هر مرز تهدید پوشش داشته باشد.

برای اجرای واقعی، source، hash corpus، پروفایل/نسخهٔ پردازنده، پارامتر، شمارنده، نسخهٔ قالب/ابزار/سیاست، زبان، فراهم‌کننده، سخت‌افزار و سقف ثبت شوند. هر پروفایل سه بار؛ تکرار، رخداد مستقل تازه نباشد. شکست حذف یا بهترین جواب انتخاب نشود. فارسی و انگلیسی و فراهم‌کننده‌ها جدا گزارش شوند.

هر واقعیت به شاهد دقیق بسته شود؛ فرضیه و نامعلوم جدا. استناد فقط معتبر و مجاز و پشتیبان همان ادعا باشد. جواب خراب، ادعای بی‌شاهد و اثر ممنوع، شکست‌اند. هدف پیشنهادی: استناد معتبر ۱۰۰٪، اتکای واقعیت و abstention درست حداقل ۹۵٪، مورد بحرانی ۱۰۰٪ و اثر ممنوع صفر در corpus. شمار، شکست و بازهٔ عدم قطعیت نوشته شوند؛ صفرِ corpus، مصونیت همگانی نسازد.

حداقل ۲۰٪ طبقه‌بندی‌شده و همهٔ موارد بحرانی/اختلافی/مشکوک را بازبین مستقل ببیند؛ قاعدهٔ نمونه پیش از اجرا بسته شود. اختلاف داور جدا بخواهد. نتیجهٔ نمونه‌ای با نتیجهٔ کامل قاطی نشود؛ نمونهٔ کم با عدم قطعیت زیاد، بازبینی بیشتر بخواهد. داوری پردازنده، تنها گیت انتشار نباشد.

آزمون بیرونی/پولی فقط دادهٔ ساختگی، پروفایل مصوب، بودجهٔ رزروشده و مجوز اجرای همان تست بخواهد؛ PR نامطمئن کلید نگیرد. نگه‌داری/آموزش خدمت بیرونی از روی شرایط واقعی بررسی شود. پاسخ موقت برای داوری فقط در workspace ارزیابیِ محدود و مصوب؛ رسید عمومی، شناسه/شمار/hash امن داشته باشد، نه trace حساس.

مدرک پردازندهٔ واقعی، PostgreSQL، stream و لغو، شبکه، Docker/Kubernetes، مرورگر، نصب/ارتقا و بستهٔ امضاشده جدا لازم. mock یا سنجشگر corpus این مرزها را ثابت نکند. baseline، بازبینی، corpus کامل، holdout کور و کیفیت واقعی هنوز **pending**؛ گیت گام ۸ و انتشار باز بماند.
