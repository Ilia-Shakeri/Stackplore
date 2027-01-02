# Stage 9 — deployment rehearsal preparation

**Preparation only.** [ADR-0027](../adr/0027-release-acceptance.md) sets the
2.x technical requirements. Use disposable hosted runners for deployment,
processor and release checks under [ADR-0026](../adr/0026-integration-releases.md).
Independent review and an opted-in pilot remain open for stable 3.0.

## Current workload rule

For each authenticated phase, require 80 successful reads in ten rounds of
eight, 600 ms apart. Keep the 10,000 ms request timeout, p95 of 1–10,000 ms
and batch duration of 6,000–120,000 ms. Retain the off baseline, warm-ups,
response validation, complete generation overlap, bounded resources, both
languages, 40-second processor limit and separate one-hour soak.

The balanced profile failed the former 10% comparison on
[Intel at 38/49 ms](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52502480901)
and [AMD at 30/43 ms](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52506918015).
Keep both failures. Publish the off, idle and active results and the 10%
verdict for every run. Absolute limits now govern the 2.x workload.
The trials below retain their original criteria through the installation
rehearsals. For current checks see the [rehearsal matrix](#rehearsal-matrix).

## Investigation input and timeouts

The [8.47 balanced load](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52721238847)
on AMD EPYC 9V74 completed all seven read operations in both languages.
The processor calls closed at 39,996 ms with 861 English input tokens and
39,987 ms with 936 Persian input tokens. Both runs retained unknown usage.
The recorded server p95 values were 23/29/39 ms off/idle/active. Server timing
cannot replace a complete client comparison. The load job failed.

For investigations with at least three reads the local adapter sends the five
coverage column names once. Each row preserves the tool, availability,
completeness, record count and continuation flag in plan order. A record
inherits its item's quality only when both JSON values match byte for byte.
Common item quality may already live in the shared scope. A distinct timestamp
or quality status remains attached to its record. Resource IDs stay at their
original paths. Guide text stays separate. The original authority, budget,
timeout and settlement checks apply.

## Exact resource identity

The [8.48 workload](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52734777336)
completed both incident requests with 568 English and 602 Persian input
tokens in 17.527 and 20.333 seconds. Load p95 was 29/29/32 ms off/idle/active.
This missed the previous 10% comparison. The one-hour read phase passed
100 cycles, 8,000 reads and 200 health checks. The following Persian viewer
journey failed the exact identity check, so the overall job failed.

Under [ADR-0028](../adr/0028-verified-resource-quotations.md), a processor
can explicitly quote a resource ID from one authorized inventory witness.
The observer records the section form. Only the exact value and the current
matching reference can satisfy the browser check. A mismatched literal fails.

[8.49 load](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53270349048)
passed both languages and roles. Read p95 was 24/37/32 ms off/idle/active,
missing the previous relative limit. The soak job stopped before its read
phase. Its first English call returned a literal fact in 18.466 seconds.
The application recorded an uncertain step and showed unavailable. The
retained metadata cannot identify the rejected text.
[ADR-0030](../adr/0030-inventory-fact-selection.md) requires the processor
to select the field or a prose statement before writing an inventory fact.

In the [first 8.50 check](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53272377076)
the English incident response displayed the correct identifier under
`hypotheses`. The fact check failed before citation navigation. Keep
the question after the coverage data for typed inventory requests and
reject standalone identifiers outside facts. The browser must still
verify the original section kind, value and witness.

The [second 8.50 run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53273692946)
returned two resource selectors for the English viewer. A direct quotation
now closes its array after one selector. A mixed explanation keeps one
quotation alongside up to eleven prose sections. Count all sections in
the diagnostic. Reject repeated selectors without trimming the reply.

## Hosted lifecycle precursor

The separate `stage9-lifecycle` workflow runs eight service-boundary regressions
one hundred times each with race detection, two parallel tests, shuffle seed 214
and a ten-minute test deadline. Its report requires all 800 planned observations;
missing, failed, skipped, duplicate or incomplete results reject. Only fixed
names, counts, durations and the source revision are retained.

These use deterministic service dependencies, not a real processor or database.
They exercise active producer shutdown, concurrent cancellation, late admission,
ownership loss, expiry and revoked-user reads. They do not satisfy real process
restart, browser reconnect, installation, sixty-minute soak or pilot requirements.
The main eight-job gate still tests actual PostgreSQL, processor, desktop and
deployment. Source `01b8cfc` passes all 800 planned observations with no skipped
or failed cases and the complete separate eight-job source gate. This closes only
the deterministic service-regression precursor, not the lifecycle matrix below.
[Exact receipt scope](../evidence/2.0.0-alpha.8.2/README.md).

Alpha.8.4 adds a separate `real-transport` job. Each of its three cycles
requires a real processor dispatch, authenticated disconnect and replay,
explicit cancellation, and a separate in-flight run followed by a graceful
application restart against the same database and data directory. The receipt
keeps terminal run, lease, step and reservation counts. The
`stage9-lifecycle` workflow takes `real_runtime=true` for ten hosted shards
of ten cycles. Every shard runs the same checks and uploads its exact-attempt
transport and processor receipts. The aggregate requires all 100 indices,
bounded cancellation and owned cleanup. Browser lifecycle, abrupt termination
and the pilot have separate checks.
[Owning candidate evidence](../evidence/2.0.0-alpha.8.4/README.md).

Alpha.8.9 adds a separate in-flight request inside every transport cycle.
It kills the owned server process without a shutdown handler, checks that
the processor request closes, starts the installation on the same data
directory and database, and waits for the abandoned run to become terminal.
The test requires no recovered answer, no duplicate dispatch and no held
reservation. The full matrix requires all 100 abrupt recoveries along with
the earlier graceful restarts and cancellation checks. The first
[alpha.8.9 run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46872124022/job/143428740290)
recovered two abrupt stops in about 30 seconds each. The third cycle hit
the old diagnostic observer cap before its ninth planned dispatch.
Alpha.8.11 sets the observer budget to nine calls for the three-cycle
precursor and 30 calls for ten-cycle shards. Product quotas and the
observer limit for regular browser checks are unchanged. The alpha.8.11
[precursor](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46873257320)
passed all three cycles. Abrupt recovery took 30.34 to 30.38 seconds and
cancellation closed the processor connection in 20 to 46 ms. The full
[100-cycle matrix](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46873300114)
passed all 100 cycles at 6ae1777. The slowest observed cancellation was
538 ms and the slowest abrupt recovery was 30.651 seconds. The
[alpha.8.19 exact-source rerun](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46888175454)
also passed all 100 cycles. Its slowest cancellation was 718 ms and its
slowest abrupt recovery was 31.058 seconds.

The English and Persian desktop administrator journeys also interrupt their
first live status request and use the visible reconnect control on the same
run. Each journey still requires exactly one admission, its own grounded
answer and citation, and successfully cleared content. This browser
rehearsal passed in the [alpha.8.10 hosted processor job](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46872723044/job/143430828970).
It runs separately from the read-latency workload.

## Actual workload and read/interface soak candidate

Version 2.0.0-alpha.8.3 introduced the hosted `stage9-workload` workflow with
independent load and soak jobs. The original load job measured 80 reads
idle and during one real admitted generation and verified overlap before
applying the former 10% p95 ceiling. The soak keeps the application, database and processor
processes alive for 60 minutes with 100 clear/reopen/read cycles, 8,000 reads and 200
health checks. Owned-process RSS/descriptors and database wait/queue metadata are
sampled every 30 seconds. Counts, limits and open gates are specified in the
[candidate evidence](../evidence/2.0.0-alpha.8.3/README.md).

The [original read/interface soak](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/43641543919/job/132590176093)
passed at `48266ca`. Its load job failed. A changed CPU allocation and wire
encoding require new source-bound measurements. The expanded load job checks
authenticated feature-off reads and zero admitted runs, then runs the enabled
workload on the same runner and CPU allocation. All enabled busy reads must
finish during the same successful processor request. Both installations run a
matching warm-up before the timed workload. The 10% p95 comparison used
feature-off/on. The idle/busy ratio helped diagnose issues. At that checkpoint,
cancellation, reconnection, restart, semantic quality and pilot evidence were open.

At `9533bba`, the two-core processor limit hit the Persian evidence deadline
on two different hosts before the load could start. The next load rehearsal
uses three processor CPUs and two application CPUs with one shared logical
CPU. Both timed modes use the same application affinity. Soak uses three
processor CPUs and one separate application CPU. The phase, CPU allocation,
failure and attempt are retained separately in the hosted receipts.

The shared-CPU run collected all reads but exceeded the off/on p95 limit
(38 ms off and 55 ms busy, with 61 ms enabled idle). A new rehearsal warms
both applications at the same desktop viewport with the assistant panel
closed and records their idle-expiry budgets. It moves synchronous diagnostic
database probes before and after the load browser process. The soak keeps
its periodic sampler. Each load result preserves ten round timings, four
route percentiles, and the gap between idle and busy. The feature-off
installation stays separate so enabled workers cannot run during its baseline.

The [alpha.8.6 rerun](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46868589794/job/143416859280)
passed the read and interface soak in 3,600,001 ms. It completed 100
cycles, 8,000 reads and 200 health checks. The largest observed per-cycle
read p95 was 154 ms.

### Disjoint hosted CPU allocation

Alpha.8.6 uses three logical CPUs for the processor and one separate logical
CPU for the application, PostgreSQL and browser. The feature-off and
feature-on measurements use the same application allocation, the same request
schedule and the same 10% p95 ceiling. This addresses the shared logical CPU
in the earlier fixture. GitHub Actions must measure the new allocation before
any capacity claim. The alpha.8.6 [hosted load attempt](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46868589794/job/143416859188)
measured 47 ms feature-off and 70 ms during generation across all 160 reads
with full overlap. This exceeds the 10% ceiling. The earlier failed
observations remain in the
[alpha.8.5 record](../evidence/2.0.0-alpha.8.5/README.md).

Alpha.8.8 keeps the allocation, workload and acceptance limit. Its load
fixture disables busy polling in the processor wait pools and uses bounded
polling in the test's browser status observer. It records the server's
request duration separately from the browser-side wait and body handling.
Server samples are matched to fixed synthetic probe IDs. Only aggregate
counts and percentiles enter the hosted artifacts. These measurements help
diagnose the bottleneck while the full end-to-end p95 remains the gate.
The [initial alpha.8.8 workload run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46871478227)
stopped at the formatter. Alpha.8.9 applies the hosted format correction
and labels the strict enabled-idle probes for the API receipt. Its
[load retry](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46872372604)
stopped at lint. Alpha.8.10 stores evidence observed by the browser
event callback in one state object and applies the hosted style fix
to the recovery aggregate. The
[alpha.8.10 load run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46872832898)
completed all 160 comparison reads with full overlap. Its end-to-end p95
was 44 ms off and 60 ms busy. The API handler p95 was 24 ms off, 32 ms
enabled-idle and 41 ms busy across 80 reads per phase. The gate failed.

Alpha.8.13 gives the application, browser and database two logical CPUs,
with two separate CPUs for the processor in both load states. The processor
wait pools still block instead of polling. Earlier two-core processor
attempts hit the Persian deadline with a different runtime schedule. The
updated allocation must complete both language journeys and all timed
reads within the original budgets. The hour soak keeps three processor
CPUs and one application CPU. The
[alpha.8.13 run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46875322007)
passed both processor languages. It measured 28 ms feature-off and 36 ms
during generation and still missed the ceiling. API p95 was 18/23 ms over
the same read groups.

Alpha.8.16 skips the database control row lock when the claim queue is
empty or there is no work to recover. Work that can change state still
takes the original lock and checks current authorization and leases.
A PostgreSQL integration test holds that row locked, verifies empty
polls return, then admits and claims a run. The load workflow checks
whether this improves the original off/on comparison. Its
[alpha.8.16 run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46878120968)
completed both languages and all reads. API p95 was 12 ms off, 13 ms
enabled-idle and 24 ms busy. End-to-end p95 was 25 ms off and 36 ms busy.
The load gate still failed.

Alpha.8.18 lets the existing installation recovery worker perform the
periodic scan for both dispatch workers. Each production claim still needs
a recent successful recovery and the original database authorization. A
stale or failed recovery prevents new claims. The active heartbeat and its
lease and authorization checks stay at their previous interval. The first
[alpha.8.18 load attempt](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46880497991)
collected 160 comparison reads, with 56 ms off and 55 ms busy in the
English browser scenario. A Persian investigation then hit the 40-second
processor deadline, so those samples did not establish capacity. The
ordinary bilingual processor job passed at `6fc55de`. The
[second hosted load attempt](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46883354936)
ran on an AMD EPYC 7763 runner. The Persian evidence protocol exceeded the
same deadline at 40.03 seconds, before the workload could be measured.

Alpha.8.19 adds a named `processor` allocation for an additional hosted
comparison of the same application changes. It reserves three logical
CPUs for generation and one separate logical CPU for the application,
database and browser. Both feature states use that same allocation.
The request schedule, language checks and p95 limit stay the same. The
[first exact-source trial](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46884792567)
passed the end-to-end gate with 105 ms off and 66 ms busy over all 160
comparison reads. Both languages passed. The API handler p95 was 31 ms
off and 43 ms busy. This records one passing host and retains the separate
API slowdown and earlier failed measurements. The
[repeat](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46887332714)
also completed both languages and all 160 comparison reads. Its p95 was
54 ms off and 84 ms busy, above the ceiling. API p95 was 34/55 ms.
The exact same source and named profile produced different results on
the AMD EPYC 9V74 and Intel Xeon 8370C hosted runners.
[Both receipts](../evidence/2.0.0-alpha.8.19/README.md).

Alpha.8.20 removes a second immediate session lookup from product reads.
The request uses the authenticated context and its current cookie expiry.
The next request still resolves the session, and revoked sessions are
rejected and cleared. The regression check covers resources, topology,
current metrics and events. The earlier Intel result is still failed.
A hosted repeat uses the same feature-off/busy workload, both languages,
full generation overlap and the original 10 percent p95 limit.

On Intel Xeon 6975P-C, the first alpha.8.20 candidate at
`868dc391e18fd1c28d1b2fd7ab912d1ccf25a688` completed both language
journeys and all 160 comparison reads with full generation overlap in
both CPU allocations. Both exceeded the 10 percent limit.

| Processor allocation | End-to-end p95 off / busy | API p95 off / busy | Hosted run |
| --- | --- | --- | --- |
| Two logical CPUs | 21 / 43 ms | 13 / 29 ms | [Balanced run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47487660020/job/145573105151) |
| Three logical CPUs | 39 / 67 ms | 26 / 48 ms | [Processor run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47487679750/job/145573195292) |

Both values are same-configuration within-run comparisons. The processor model
and test runs differ from the archived Intel Xeon 8370C result.

The follow-up alpha.8.20 candidate shortens an unchanged status poll to one
bounded transaction. It still checks current and durable actor access,
source and restore versions, and the database-clock replay window. New
events, expired windows and cursor mismatches retain the full replay path.
PostgreSQL and service checks cover a caught-up cursor, revoked access
and expired retention. Capacity needs a new exact-source run.

The follow-up source `699da924ccf7c90d45083c1289319cd0b9c7945e`
passed all 100 [real lifecycle cycles](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47489147281),
including cancellation, replay and graceful and abrupt recovery. On Intel
Xeon 6975P-C with three processor CPUs, it measured 43 ms off and 92 ms
busy end to end, and 27/49 ms in the API over all 160 comparison reads.
The 10 percent gate failed with full generation overlap.
[Hosted load receipt](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47489140544).
The [same-source verification](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47489139838)
passed installed Compose and Helm, but rejected the Go integration fixture's
formatting. The follow-up fixes that fixture and requires a fresh run.

The formatting-corrected alpha.8.20 at `f674659c8c40fc41d7af45a63c342b6c74c5a984`
again missed the Intel Xeon 6975P-C gate. End-to-end p95 was 48 ms off and
67 ms busy, with 23/37 ms in the API across all 160 reads. Both languages
completed and all enabled reads overlapped actual generation.
[Exact hosted repeat](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47490282843).

Alpha.8.26 adds the load-only `isolated-client` experiment. On the same
four-logical-CPU runner, two CPUs run the processor, one runs the API and
PostgreSQL, and one runs the browser and its test worker. The test checks
the isolated worker's CPU affinity before reading. Both feature states use
the same allocation and the original request counts, overlap, languages
and 10 percent limit. This measures the cost of client colocation
separately. The balanced and processor profiles retain their original
allocations and receipts.

The independent read and interface soak on `699da924ccf7c90d45083c1289319cd0b9c7945e`
passed in 3,600,021 ms. It completed 100 cycles, 8,000 reads and 200 health
checks, with a maximum per-cycle read p95 of 153 ms. The ready application,
database and pinned processor stayed alive. Sustained generation and
process restart are separate measurements. [Soak](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47489482839).

The first isolated-client attempt used AMD EPYC 7763 and hit the 40-second
Persian evidence deadline before any capacity samples. The repeat at
`d2cd8dce1d696505bd104da47409730f5b2af72f` on Intel Xeon 6975P-C completed
the 80 English feature-off reads, the 80 busy reads with full generation
overlap, and separate English and Persian processor journeys. End-to-end
p95 was 28 ms off and 43 ms busy. API p95 was 18 ms off and 23 ms busy.
The browser had its own logical CPU. The repeat still failed the 10 percent
limit, so capacity acceptance remains open. [AMD receipt](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47492865388)
· [Intel repeat](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47494289538).

### Read-path follow-up

The automatic balanced run at `33a88a8` on AMD EPYC 7763 stopped at
the 40-second Persian protocol deadline and collected no off/on p95.
Its separate one-hour read and interface soak passed all 100 cycles,
8,000 reads and 200 health checks. The worst per-cycle read p95 was 142 ms.
The same revision also passed the development seed evaluation and the first
real lifecycle shard.

- [Balanced load and read/interface soak](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47496768535)
- [Development seed evaluation](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47496768636)
- [First lifecycle shard](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47496768612)

The Intel isolated-client receipt shows API p95 of 18 ms off, 18 ms idle
and 23 ms busy. Browser response-wait p95 was 25/26/39 ms and body-read
p95 was 5/3/8 ms in the same phases. All four routes slowed in the busy
phase. These measurements place the largest observed difference before the
response arrived. They do not establish a single cause.

Alpha.8.27 avoids opening a write transaction for an empty worker claim
poll. A possible claim still takes the control lock and rechecks authority.
A lease heartbeat still verifies authority, ownership, fence and expiry
before skipping a write when the stored expiry is already at the deadline.
API timing receipts now include p95 by route and by read round. The job summary
identifies the CPU, affinity profile and scope.
That comparison kept all requests, full generation overlap and the original
10 percent cap. At that checkpoint the Intel result still needed a matching
hosted measurement of the new candidate.

Alpha.8.28 combines the active heartbeat's scope authorization and lease
renewal inside one PostgreSQL transaction. The service still reevaluates
scope every second. PostgreSQL checks the current actor and session,
control, source, restore generation, deadline and lease fence, and holds
the relevant locks through renewal. A failed check stops the active run.
The load gate remains open until results on the new source are available.

The subsequent balanced test on Intel Xeon 6975P-C at `583f97b`
completed the full 160-read comparison and measured 22 ms off / 40 ms
busy end-to-end. Enabled idle was 23 ms. The API measured 11 ms off,
14 ms idle and 20 ms busy. All four API routes slowed. The result is
81.8 percent above baseline and fails the 10 percent ceiling.
[Hosted run and route timing receipts](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47516944924).

Alpha.8.30 records the runner-visible CPU core, package and sibling mapping
plus the visible cgroup v2 CPU bandwidth before running the workload. The
reported topology and bandwidth describe the runner's view. The
database container is managed separately. Missing fields stay absent or
null, and no cgroup paths or task identifiers enter the receipt. This
snapshot does not measure in-window scheduler delay. Compare it with the
API and client timings and preserve previous failures.

The three-CPU follow-up on Intel Xeon Platinum 8573C at `307c98d`
measured 63 ms off and 68 ms generating, a 7.94 percent increase below
the 10 percent ceiling. All 80 busy reads overlapped active generation
and both languages passed. API handler p95 was 35 ms off and 44 ms busy.
The different Intel model and the 124 ms enabled-idle diagnostic warrant
keeping the 6975P-C repeat open. [Full receipt](../evidence/2.0.0-alpha.8.28/README.md).

### Foreground CPU experiment

The three-CPU processor run on AMD EPYC 7763 at `583f97b` completed the
full comparison. End-to-end p95 was 54 ms off, 175 ms enabled idle and
84 ms during generation. The off/on comparison failed. The idle-to-busy
drop illustrates why the idle diagnostic alone is insufficient.
[Three-CPU AMD receipt](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47516963360).

The hosted `read-priority` load experiment assigns one logical CPU to
the processor, two to the API and PostgreSQL, and one to the browser.
Both off and active windows use that allocation on the same runner.
The English and Persian protocol and application checks, per-call deadline,
80 reads per compared state, full generation overlap, and 10 percent p95
cap still apply. The shipped Windows processor launcher currently accepts
two to four threads. Treat this one-thread experiment as diagnostic unless
a separately supported deployment profile passes the complete acceptance
checks.

At `25c5278`, the foreground-priority experiment passed on the Intel Xeon
6975P-C that failed earlier attempts. End-to-end p95 was 29 ms off and
27 ms during active generation. The API measured 11 ms and 15 ms.
The enabled-idle diagnostic was 24 ms end-to-end, so the busy phase
was 12.5 percent slower than that diagnostic. The two Linux core sibling
pairs visible in this receipt were 0/2 and 1/3. This confirms a result
on one runner and one allocation. [Exact receipt](../evidence/2.0.0-alpha.8.31/README.md).

### Balanced CPU placement

The [Intel 6975P-C receipt](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52388182387)
at `26df3e4` shows two sibling pairs, 0/2 and 1/3. The old 0,1 versus 2,3
split shared both physical cores. Server p95 rose from 12 to 17 ms and
browser p95 from 21 to 30 ms across 160 compared reads with full overlap.

Balanced load now groups two verified sibling pairs by package and core.
On this topology the processor gets 0,2 and the application, database and
browser get 1,3. Incomplete or inconsistent topology keeps the previous
logical split. Both compared states have the same CPU budget and 10%
ceiling. The soak and other named profiles keep their existing allocations.
Check the actual topology and CPU sets in each receipt before interpreting it.

Two [direct](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52392325789)
and [combined](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52392199883)
load attempts on Intel 8573C at `0325091` stopped during the Persian evidence
probe. The 724-token input reached the 40-second limit before any compared
reads. The combined run's separate one-hour soak passed. The next revision
shortens repeated instructions for Persian answers. The question, evidence,
role boundary, response checks, worker count and deadline stay unchanged.
Check exact copied values, punctuation and citation IDs in both locales.

The [first compact request](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52472826720)
at `9c3afbe` used 522 tokens and completed in 25.75 seconds on AMD 9V45,
but returned three sections for a single-section task. The next revision
lists permissible kinds and explicitly preserves the requested section
count. The single-section and exact-value checks remain mandatory.

### Current metric read path

The current metric reader uses a single repeatable-read snapshot. It now
reuses the capability that bounded sample selection. Only a cached outage
or a capture in progress needs a second resolution. The integration test
`TestCurrentMetricsRetainCapabilityRestrictionsWithCachedSamples` checks
that cached rows stay stale during an outage and stay hidden for permission
denial and unsupported capabilities. This removes one database round trip
from a healthy read. Measure end-to-end p95 independently.

Two separate AMD EPYC 9V74 runners used balanced CPU sets 0,1 and 2,3.
Each compared 160 reads with full generation overlap. Times are p95 in
milliseconds, in off, idle and active order.

| Source and run | End to end | API | Decision |
| --- | --- | --- | --- |
| [f9549ca](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52473460754) | 33 / 30 / 39 | 21 / 22 / 23 | Failed, +18.2% active vs off |
| [ca0afef](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52473751520) | 58 / 33 / 33 | 20 / 21 / 22 | Passed on this runner |

The high feature-off client time in the second run prevents attributing
the entire change to the query optimization. Repeat on Intel and keep
both receipts. At `ca0afef` the [real lifecycle matrix](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52473956113)
covered 100 of 100 cycles. The [Linux archive rehearsal](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52473951859)
passed eight checks including interruptions before migrations 18–22,
a separate restore and session revocation.

## Native upgrade and rollback rehearsal

The hosted release workflow has an opt-in Linux amd64 rehearsal from the
published 1.0.3 archive to the candidate archive. It checks the original
17 migrations, applied timestamps and existing signed-in session after upgrade.
Rollback uses the original storage tool and a separate database. It checks
the restored ledger, session revocation and fresh sign-in. The rehearsal uses
its own artifact and does not add files to the release package.
[English procedure](../operations/upgrade-rollback.md#hosted-linux-rehearsal-for-ledger-17-to-22)
and [Persian procedure](../operations/upgrade-rollback.fa.md).

The branch-built archive at `acb7f2e` passed interruption before migration 18
commit, restart, rollback and current-schema restore. Further interrupted
boundaries and independent installation acceptance have their own evidence.
[Native receipt](../evidence/2.0.0-alpha.8.4/native-recovery-acb.json).

Alpha.8.17 extends the hosted native rehearsal to all five upgrade
boundaries from migration 18 through 22. A fixture-only trigger blocks each
selected ledger insert after its migration body runs. The test stops the
owned candidate, then checks the visible ledger and relation inventory
against the snapshot taken at the boundary. It removes the trigger before
the successful upgrade and rechecks the original session and ledger. All five
boundaries passed at `69aa883` along with image, archive, source dependency
and secret scans. [Exact rehearsal](../evidence/2.0.0-alpha.8.17/README.md).

The alpha.8.10 [package rehearsal](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46872888194)
stopped before native recovery. Its image scan found CVE-2026-140044 in the
PostgreSQL image's BusyBox packages. Alpha.8.12 pins the patched package
set for each image's Alpine branch and requires the same release scans.
Its [retry](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46873865887)
passed image and archive scans and the native recovery rehearsal. The
source dependency scan then found vulnerable `cross-spawn` and `minimatch`
versions. Alpha.8.14 pins the fixed versions, updates the lockfile from
the public registry integrity metadata. Its first hosted build passed the
frozen install and rejected the old lockfile hash in the web notices.
Alpha.8.15 refreshes that digest. The changed packages are development
dependencies. The installed production license set must still verify.

## Container deployment evidence

The `compose-install` job covers first launch, authenticated UI and API,
migration, restart and persistent data with the feature off. The
`helm-install` job covers the chart, real external PostgreSQL TLS, ingress
configuration and application readiness with the feature off. The downloaded
Linux binary smoke covers guest and normal authentication with the feature off.

Alpha.8.5 adds a second check inside each disposable Compose and Helm
installation. With the profile enabled and the literal loopback processor
unavailable, it verifies readiness and authenticated reads, safe admission
failure and known usage settlement in history. It also checks disabled
history access before enabling the profile. The job removes the test
installation and its private fixture files.

Alpha.8.7 configures a third check in each hosted install job. A disposable
image uses the same digest-checked Linux processor archive and public model as
the hosted desktop test. Compose adds the processor to the API network
namespace. Helm tests the chart-created API Deployment with a processor in
the same Pod. Loopback stays unpublished. The processor has a non-root user,
a read-only filesystem, no added capabilities and its own CPU and memory
limits. The Helm fixture disables service-account token mounting.

The test waits for the real listener, submits a run for a synthetic resource
and requires a completed result with an exact grounded fact. It opens the
owning citation, checks anonymous denial, verifies known usage in the run
history and repeats authenticated application reads. Each job keeps a
metadata-only receipt tied to the source revision, image ID and fixture
digests. The image exists on the hosted runner only. The hosted run must
pass before this case is marked verified. The alpha.8.7
[Compose job](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46870168276)
produced an active receipt at bc48e74. The Helm job loaded the image and
failed the lookup of its short name in the cluster runtime. Alpha.8.8 uses
the resolved registry name and requires the expected image ID and tag.
Both [Compose](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46871478255/job/143426493305)
and [Helm](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46871478255/job/143426493352)
passed at 3509352. Both image receipts match the running fixture and retain
the same verified archive and model digests. These are disposable
installation results. A subsequent alpha.8.16 job failed while the
loaded image was still absent from the node's runtime lookup. Alpha.8.17
uses its full name from image build through node import and requires
registration with the same tag and ID within a bounded wait. The
corrected Compose and Helm checks both passed at `69aa883`. The independent
pilot gate remains open.

## Independent entry gate

For 2.x, inspect the [automated evaluation](stage8-readiness.md), authorized
citations, security results, hardware bounds and open risks. Disclose pending
human evaluation and pilot work. Stable 3.0 also requires independent sign-off
by two reviewers, a sealed holdout, grounding and abstention scores for each
language, and a real pilot. Public development cases cannot serve as a blind holdout.

## Rehearsal matrix

| Rehearsal | Required observations | Owning evidence |
| --- | --- | --- |
| Native, feature off/on | Exact downloaded binary and digest, startup, login, permissions, bounded profile and shutdown | Platform, source/artifact digest and independent runtime receipt |
| Compose and Helm, off/on | Persistent PostgreSQL, restricted networking, unavailable profile, quotas and stop switch | Exact hosted install runs and owned cleanup |
| Upgrade from 1.0.3 | Pre-upgrade native backup, migration history, interrupted boundaries, data and ownership fences | Real database upgrade and recovery receipts |
| Restore and rollback | Restore verification, revoked old sessions/generations, no uncertain usage refund | Independent restore receipt; rollback through the verified old backup where schema compatibility is absent |
| Lifecycle | 60-minute soak and 100 cancel/reconnect/restart cycles, no late answer/orphan/queue growth | Case counts, failures, owned cleanup, RSS and duration metadata |
| Workload | Same-source off/on baseline, unchanged v1 workload, latency, RAM and database waits | Named hardware, absolute limits and the separate 10% comparison |
| Pilot for stable 3.0 | Real desktop English/Persian journeys, operator responsibilities and incident response | Named environment, operator opt-in and independent sign-off |

## Evidence rules

Keep source verification, signed artifact publication, synthetic hosted rehearsal
and real customer/pilot acceptance separate. Record failures and actual denominators.
Use only synthetic data on hosted runners. Do not expose prompts, answers, credentials,
private service targets, account IDs or raw database plans in public metadata.
An external environment needs its own authorization; current permission covers
repository work and hosted tests. No environment or reviewer is invented to close
the matrix. [Full roadmap](../roadmap-v2.md), [recovery](../operations/backup-restore.md).

## فارسی

در نسخهٔ ۸٫۴۹ آزمون بار برای هر دو زبان و هر دو نقش موفق بود.
آزمون پایداری پیش از آغاز خواندن‌ها متوقف شد. نخستین درخواست انگلیسی
پس از حدود ۱۸ ثانیه نتیجه‌ای نامطمئن داشت و برنامه پاسخی نشان نداد.
از این پس پردازنده پیش از نوشتن متن، نوع داده را انتخاب می‌کند.

در نسخهٔ ۸٫۴۸ هر ۸۰۰۰ خواندن و ۲۰۰ بررسی سلامت تمام شد. پس از آن در
نمای فارسیِ کاربر مشاهده‌گر، شناسه با منبع انتخاب‌شده یکسان نبود. نتیجهٔ کل
آزمون مردود ماند. برای نقل شناسهٔ دقیق، پردازنده می‌تواند فیلد شناسه را از
یک شاهد مجاز انتخاب کند. شناسهٔ ناسازگار رد می‌شود.

در آزمون بار ۸٫۴۷ هر هفت خواندن در هر دو زبان کامل شد، ولی پردازش پاسخ
به سقف ۴۰ ثانیه رسید. وضعیت مصرف نامشخص ماند. از ۸٫۴۸ برای بررسی رخداد با
سه خواندن یا بیشتر، نام ستون‌ها یک بار فرستاده می‌شود. کیفیت یک رکورد فقط
در صورت برابری دقیق با کیفیت دادهٔ والد از آن به ارث می‌رسد. شناسه، زمان
متفاوت، وضعیت دسترسی و نشانهٔ ادامهٔ نتایج حفظ می‌شود. مهلت تغییر نکرده است.

برای نسخه‌های ۲، نصب، ارتقا، پشتیبان‌گیری، بازیابی، بازگشت، یک ساعت
دوام و صد چرخهٔ عمر هر کدام رسید جدا می‌خواهند. پروفایل متوازن از سقف
قبلی ۱۰٪ گذشت. طبق [تصمیم ۲۷](../adr/0027-release-acceptance.md)، نتیجهٔ
این مقایسه همچنان منتشر می‌شود و حدهای مطلق ملاک پذیرش بار هستند.
داوری مستقل و اجرای آزمایشی واقعی برای نسخهٔ پایدار ۳٫۰ لازم‌اند.
تست Compose و Helm سه حالت دارد. قابلیت خاموش، روشن با پردازشگر قطع،
و روشن با پردازشگر فعال. حالت فعال به نتیجهٔ معتبر، شاهد قابل‌خواندن،
ثبت مصرف در تاریخچه و رسید جدا نیاز دارد.
