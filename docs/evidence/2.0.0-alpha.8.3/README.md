# Alpha8.3 — actual application workload and soak candidate

Candidate version **2.0.0-alpha.8.3**, schema 22. This record links each result
to its exact source and hosted run. Maintainer execution uses GitHub Actions.

## Load

The dedicated `stage9-workload` workflow requires a hosted runner. Its load job
keeps the complete pinned real processor and both-language administrator/viewer
desktop journeys. On the English administrator incident it additionally executes
the existing release workload: ten rounds of eight parallel reads, 600-ms minimum
round spacing, 80 reads for each of idle and admitted-processing phases. Actual
source-scoped queries come from the UI; every envelope must remain valid and every
response200. No rate-limit changes or response interception are used.

The observer records safe wall-clock start and duration metadata for actual
generation. Acceptance requires exactly one completed generation overlapping the
busy batch, no generation overlapping idle, exact source, all160 reads, no missing
samples and at most10% p95 regression. The ratio is recomputed from observations.
The spare enabled-idle measurement uses the same application and worker.
A disabled application on the same worker and CPU allocation supplies the
feature-off baseline. The disposable
authenticated installation must expose no assistant history route and admit zero
runs. The enabled busy batch must start after dispatch and finish before the
same successful processor response ends. Both installations run one full
warm-up batch before timing. The 10% ceiling applies to the roadmap's
feature-off/on comparison. The enabled idle/busy comparison reports its own
ratio and threshold outcome for diagnosis. These measurements cover the
pinned development profile and its reported runner only.

## Real read and interface soak

The independent soak job preserves the actual application, PostgreSQL and pinned
processor for at least60 elapsed minutes. After normal English viewer journeys,
100 scheduled cycles reopen and clear the interface, assert no retained reply,
perform80 actual scoped reads, check application and processor health, then return
to the resource page. Expected totals:8000 successful workload reads,200 health
checks and100 cleared/reopened views. Sessions remain under their normal sliding
idle and absolute limits. Generated answers are exercised by the preceding normal
journeys, not repeated throughout the hour. This is **read/interface soak**, not
active-generation, cancel/reconnect/process-restart soak or a pilot.

Every30 seconds the owning browser supervisor samples only its application child
and the processor child supplied by the owning parent. It records RSS, high-water
RSS, open-descriptor counts, active/waiting database connection counts, queued/
active runs and uncertain usage counts. No PID, SQL text, database name, credential,
question, reply or resource identity enters these receipts. The hour requires at
least120 ordered samples spanning3600 seconds, application peak at most512 MiB,
processor peak at most8 GiB and at most256 descriptors per process. Settled-window
RSS growth above64 MiB or descriptor growth above32 fails. Final queue, active runs
and uncertain usage must be zero. These are CI limits, not customer sizing or a
proof of zero leaks. Cleanup still uses the existing owned-process/database fence.

The soak collector preserves the load ratio even if it fails; its soak result is
separate from load acceptance. The separate load job enforces the ratio. Failure
reports preserve partial cycle counts. Hosted source, eight-job verification,
security/package, exact-tag and publication gates remain separate.

## Verified earlier soak

Source `48266ca637d750f4576a1ef9a4e0b890c48bba8a` passed the original hosted
read/interface soak. The measurement step passed after 69 minutes 59 seconds,
including setup and both-language real processor journeys. The exact-source
validator required at least one hour of measured soak, 100 completed cycles,
8,000 scoped reads, 200 health checks and the configured resource bounds.
Clean-up and metadata upload also passed. The uploaded receipt has expired.
The [job conclusion and timings](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/43641543919/job/132590176093)
remain available, while per-cycle timings and peaks cannot be recovered from
that run. Its [sibling load job](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/43641543919/job/132590175970)
failed with a 2.24 p95 ratio. The newer CPU allocation needs its own measurement.

The [follow-up soak job](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46426632054/job/141875928481)
passed at `0f76264` with 3,600,021 ms measured, 100 cycles, 8,000 scoped reads,
200 health checks and 100 cleared views. The maximum cycle p95 was 143 ms.
Its 126 resource samples met all bounds. Final database waits, queued runs,
active runs and uncertain runs were zero. The owned processor and database
stopped. The [cycle receipt](read-soak-0f-cycles.json) and
[resource receipt](read-soak-0f-resources.json) preserve the measurements.
The sibling load job failed before measurement on its disposable database
identifier. This receipt covers only the read/interface soak profile.

## Self-correction

Source `ec2fbc1` passed the [three development passes and aggregation](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/43642755243).
Both [Stage 9 contract gates](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/43642932994)
stopped before starting the measurement jobs because of script formatting.
Seven of eight [source jobs](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/43642755250)
passed. The code job stopped at the same formatting check. The hosted patch
was applied at `a198b61`. New source, workload and package runs own verification
of the corrected source.

In the November 30 [development evaluation](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46424373158),
one worker lost a Go module download and one failed within the fuzz gate after
its named regressions passed. The artifact has no saved reproducer or subprocess
failure detail. The hosted setup now bounds and retries dependency downloads.
Future fuzz receipts record a fixed failure category without test output. These
changes do not convert either failed pass into a passing result.

The next development run, [46425524567](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46425524567),
recorded `EADDRINUSE` before its second pass could start the processor. Seed-only
runner fixtures now request a kernel-selected loopback port and pass that
address to readiness and the integration checks. Pinned processor identity and
cleanup checks continue to apply.

The Stage 9 job summary retains source-bound, bounded counters and outcome
metadata after short-lived artifacts expire. Failed soaks can show partial
progress. Detailed resource samples remain in the separate JSON artifact.

The [first native rehearsal](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46425541407)
verified both archives, started published 1.0.3 with ledger 17, took its live
backup and confirmed ledger 22 and the original signed-in session after
upgrade. The rollback phase failed and cleanup passed.
[Receipt](attempt-ab-native-recovery.json). The next rehearsal records the
rollback operation, the storage tool's fixed error code and bounded counts
from the disposable target if the restore fails.

The [second diagnostic run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46427833981)
reached rollback validation after the published storage command succeeded.
[Receipt](attempt-ee-native-recovery.json). The verification helper passed
the target object to PostgreSQL instead of its database name. It now checks
the identifier type and uses the actual disposable target name. The test
awaits a result for ledger equality, session revocation and fresh login.

The corrected [rehearsal at `2feee7d`](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46429780852)
passed the five native checks and cleanup. The restored ledger matched the
old rows, the restore generation advanced, the previous session was denied
and a new login passed. The [receipt](development-2f-native-recovery.json)
identifies the actual Linux amd64 candidate archive by SHA-256.

At `0f76264`, the first feature-off job failed in browser setup before it
could report measurements. The new `normal-en-off` fixture name used two
hyphens and only the first was converted to a SQL identifier separator. The
fixture now replaces every hyphen. The running read/interface soak uses the
established English and Persian fixture names.

Source `ee62b6a` completed all planned reads and both enabled browser journeys.
The [strict benchmark run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46427828171)
proved full generation overlap. The 3+1 allocation still failed with p95
78 ms off, 87 ms enabled idle and 198 ms busy.
[Measurement receipt](attempt-ee-load.json). The next load trial gives two
logical CPUs to the application/database/browser and two to the processor.
The soak continues to use its 3+1 allocation. The processor deadline, workload
shape and 10% p95 threshold continue to apply to the new trial.

The [2+2 trial](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46430060292)
completed the full generation overlap at `8486b51`. Feature-off/on p95
was 80/62 ms (0.775) while enabled idle/busy was 30/62 ms (2.067).
[Receipt](attempt-848-load.json). The job failed because both thresholds
were enforced. The roadmap's acceptance comparison is feature-off versus
feature-on on the same runner. The diagnostic threshold outcome stays
visible. An equal 80-read warm-up now precedes measurement in both
installations. A new hosted run owns the revised comparison.

At `9533bba`, the [first load attempt](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46432010427/attempts/1)
and [retry](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46432010427/attempts/2)
both stopped before the browser benchmark. The Persian evidence probe hit
the 40-second deadline on Intel Xeon (40.04 s) and AMD EPYC (40.05 s). The
processor and owned database stopped in both attempts. The same-name runner
artifacts were selected by upload ID: [first](attempt-953-processor.json)
(`15386785301`) and [retry](attempt-953-processor-retry.json)
(`15385627511`). Later workload artifacts include the attempt number.

The next load experiment gives the processor three logical CPUs and gives
the application, database and browser two, with one shared CPU. The
processor keeps niceness 10; both off/on installations use the same two
application CPUs. The dedicated soak keeps its disjoint three-plus-one
allocation. The 40-second deadline, full bilingual checks and 10% comparison
remain. The experiment requires a fresh hosted run.

The [shared-CPU run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46436807163)
at `0f692cd` completed both bilingual journeys and 160 comparison reads
with full generation overlap on an Intel Xeon 8573C. Feature-off/on p95 was
38/55 ms (1.447), beyond the 1.10 limit. Enabled idle/busy p95 was 61/55 ms.
The [measurement receipt](attempt-0f692cd-load.json) preserves both ratios,
the equal warmup, CPU allocation and sample timing.

At the same `9533bba` source, the [signed package trial](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46432016430)
passed the package gates and the five native 1.0.3 upgrade and rollback
checks, with owned cleanup. The [native rehearsal receipt](native-recovery-953.json)
records the branch-built archive digest. The [public development evaluation](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46432008573)
completed 72/72 observations in three passes. Its [aggregate receipt](development-953-quality.json)
records zero missing, rejected or uncertain-usage cases.
All eight [source verification jobs](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46432008588)
passed, including the PostgreSQL session regression.
The [first exact-tag processor run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46436548943/job/141909963804)
passed the engine protocol, then failed the English administrator's
reviewed-document journey. The engine returned two sections in 22.206 seconds.
The application recorded uncertain usage. The available metadata cannot name
the rejected output rule. [Bounded tag failure receipt](attempt-tag-processor-browser.json).
The [exact-tag retry](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46436548943/job/141926828146)
failed the English viewer's guide after the engine returned two sections
in 22.442 seconds. Engine protocol passed again. [Retry receipt](attempt-tag-processor-browser-retry.json).
The tag remains bound to `9533bba`. Its publication job stopped at the
exact-tag gate.

At `0f76264`, all three public development passes and aggregation succeeded,
with 72/72 structurally complete observations. That result is scoped to the
public development corpus. [Run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46426632049).

The first source with a disjoint CPU allocation, `a198b61`, failed both
[measurements](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46424373453)
when authenticated parallel reads returned HTTP 401 in round six.
[Load receipt](attempt-a198-load-read.json) and [soak receipt](attempt-a198-soak-read.json).
The PostgreSQL activity update rejected an older request timestamp if a newer
concurrent request had already updated the same session. The update now keeps
the greater activity and idle expiry values while checking the session owner,
active user revision, revocation and expiry in the same statement. The repository
regression applies the updates in the failing order and checks that expiry or
revocation still rejects. Actual hosted load and soak must pass on the correction.

Source `fcbc20d` keeps a [failed load processor receipt](attempt-fcbc-load-processor.json):
three-thread generation reaches the40-second Persian incident deadline on its
load worker. Its separate soak starts but fails after one completed cycle (80
reads,2 health checks); no hour is accepted. Source `48266ca` with four threads
and niceness10 completes all application generations, but its measured load p95
rises25 to56 ms (ratio2.24); scheduling priority alone does not meet the1.1 goal.

The next candidate uses explicit hosted CPU separation: on exactly four allowed
logical CPUs, three run the owned processor and the remaining CPU runs the owning
application/browser supervisor and owned PostgreSQL container. Both idle and busy
phases use the same allocation. The processor has three compute/batch threads and
niceness10. Actual processor/application affinities and the container's CPU setting
are checked; the container name and owner label must match this exact workflow
before modification. No other container is changed. Allocation and hardware remain
in the owning receipt. This is a new deployment budget requiring fresh results,
not retroactive acceptance of shared-CPU failures or a customer sizing promise.

[ADR-0025](../../adr/0025-common-evidence-metadata.md) shares only byte-identical
quality/pagination metadata after the existing complete matching scope gate. All
facts, original inputs, differing values, canonical citations and call budgets
remain. Lossless reconstruction and the actual SQL/adapter boundary are tested.
The purpose is to reduce redundant prefill work within the unchanged deadline.

Source `6d322de` passes all eight [source jobs43591531884](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/43591531884),
the [strict signed package trial43591551564](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/43591551564)
after database-library patches, and all three [development passes43591556839](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/43591556839).
Its [workload run43591531902](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/43591531902)
fails both owning measurements. [Load](attempt-6d-load.json) records80 idle/80 busy
reads with actual generation overlap, p95 rising30 to45 ms (ratio1.5), so the
unchanged1.1 threshold correctly rejects. [Soak](attempt-6d-soak.json) records
zero cycles; the normal authentication fixture omitted the base assistant label
catalog used by the new soak helper. Add that actual catalog; do not substitute
labels or skip interface assertions. Dispose measured response bodies so the
test client does not retain eight thousand bodies throughout the hour.

For the dedicated four-CPU workload deployment, budget the owned processor to
three compute/batch threads and Linux niceness10, leaving normal-priority capacity
for application/database/browser work. Record both settings explicitly. This is
a new hosted deployment budget and requires fresh load/soak evidence; it is not
proof that the previous four-thread allocation meets the10% goal. The normal
eight-job processor and public-seed gates retain four threads. Model/build/template,
one slot, all prompts/facts and the40-second call budget remain unchanged. No
workload, threshold, failed baseline or response assertions are weakened.

Source `d94e1a2`: the hosted workload precursor passes metadata tests, TypeScript,
lint and formatting, and real load/soak jobs start. The independent
[package trial43591229668](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/43591229668)
rejects19 high-severity findings across `krb5-libs`1.22.2-r1 and `libxslt`1.1.43-r3.
[Safe failure summary](attempt-d94-database-vulnerabilities.json). Pin the official
Alpine fixes [krb5-libs1.22.3-r0](https://pkgs.alpinelinux.org/package/v3.24/main/x86_64/krb5-libs)
and [libxslt1.1.43-r4](https://pkgs.alpinelinux.org/package/v3.24/main/x86_64/libxslt-dev)
in the runtime image and enforce both in the image-policy regression. PostgreSQL
17.11 and its upstream digest remain unchanged. Strict HIGH/CRITICAL rejection
and no-ignore policy stay unchanged. The old-image workload run is superseded;
fresh load/soak and package scans are mandatory on the corrected image.

First source `e6ee5d0`: [contract gate43590785928](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/43590785928)
passes all four metadata tests and TypeScript checking, then rejects explicit
throws inside cleanup. Those checks are rewritten to preserve failure state
without overriding cleanup. Its hosted formatting patch is applied. The full
[source gate43590785879](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/43590785879)
also rejects formatting before heavy code tests. Load/soak jobs correctly skip
after the failed precursor; no measurement acceptance is inferred.

Initial boundary review:8/10. Required corrections: prove actual overlap; retain
all denominators and failures; guard execution before I/O; bound duration, reads,
memory and descriptors; keep source, load, soak, pilot and semantic acceptance
separate. These are implemented in the candidate. Fresh hosted tests and code
review are required before assigning a bounded9/10. This is not an infrastructure
or stable-release score.

## فارسی

این نسخه سنجشِ بار و یک ساعت دوامِ برنامهٔ واقعی را روی میزبان آماده می‌کند.
صد نوبت خواندن و بازوبسته‌کردن، هشت هزار خواندن و دویست بررسی سلامت لازم است.
آزمون بار باید هم‌زمان با پردازشِ واقعی باشد و افتِ صدک۹۵ بیشتر از۱۰٪ نباشد.
داومِ پردازشِ پیوسته، لغو، اتصال دوباره و راه‌اندازی دوباره هنوز جدا هستند.
داوریِ مستقل، پایلوت و پذیرشِ پایدار با این تست‌ها ساخته نمی‌شوند.
