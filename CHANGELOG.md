# Changelog

## [2.0.0-alpha.8.53] - 2027-01-02

- [Choose a direct reply or a list](docs/adr/0033-direct-observation-replies.md)
  for typed observations. Let a single reply close after its text. Preserve
  all 12 sections for longer answers and keep identical citation rules.
- Retain the [8.52 report](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53289153226).
  All 72 seed calls completed. One English candidate exceeded 40 seconds,
  two Persian answers lacked a required source and the scorer failed its
  controls. All 400 policy checks passed. Keep 8.52 untagged.

## [2.0.0-alpha.8.52] - 2027-01-02

- [Select sources before writing](docs/adr/0032-observation-citation-order.md)
  for flat observations. Discourage long repeated sequences while preserving
  short values, all section types, token budgets and ownership checks.
- Compare two single claims together. Retain both, neither and uncertain
  outcomes, separate stance and grounding, and the original controls.
- Keep [8.51](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53284747650)
  untagged. One seed call exhausted 512 tokens. All 120 candidate calls
  completed, but 12 required references were missing. No control pair
  passed. The failed seed gate blocked the technical report.

## [2.0.0-alpha.8.51] - 2027-01-02

- [Keep observation facts typed](docs/adr/0031-compact-fact-records.md)
  in the local request. Retain exact values, order, quality, time and the
  original citation owner. Preserve unfamiliar groups in full.
- Record four blinded review decisions in a fixed order. Report which
  judgment was unclear without retaining response text or giving credit.
  The thresholds, time limits, profile and public contract stay unchanged.
- Keep [8.50](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53279381563)
  untagged after three uncertain dispatches. The [load measurement](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53279381622)
  recorded 40 ms p95 with the feature off and active. Earlier misses of
  the 10% comparison remain recorded. No independent review or field pilot yet.

## [2.0.0-alpha.8.50] - 2027-01-02

- Require [explicit inventory facts](docs/adr/0030-inventory-fact-selection.md)
  before generating prose. Preserve full evidence, guide prompts, existing
  limits and the exact value and citation checks in both languages.
  Put the inventory question after the read results. Allow a single field
  quotation per reply. Reject duplicate selectors and a standalone resource
  ID presented as an explanation, gap or next step.
- [Hide expected decisions](docs/adr/0029-blinded-claim-review.md) during
  scoring. Check opposite control outcomes in alternating statement orders.
  Distinguish an unavailable verdict from a failed criterion without
  recording answer text. Ask for follow-up health and causal evidence.
- Keep [8.49](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53270349048)
  untagged. The first English dispatch was uncertain in the soak job.
  The grader also failed its controls. No independent review or field pilot yet.

## [2.0.0-alpha.8.49] - 2026-12-30

- Allow an exact [resource ID quotation](docs/adr/0028-verified-resource-quotations.md)
  from one authorized inventory record. Reject conflicting standalone IDs.
  Keep the original value in the evidence and the exact browser check intact.
  Keep the original instructions and grammar when a guide is attached.
- Record only the section form and citation counts in diagnostics. The
  [8.48 workload](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52734777336)
  failed the Persian viewer identity check after 8,000 successful reads.
- Grading controls and mandatory citation coverage still block release.
  Independent review and a field pilot have not yet taken place.
- Schema 22. See the [upgrade and rollback guide](docs/operations/upgrade-rollback.md).

## [2.0.0-alpha.8.48] - 2026-12-30

- Reduce the input for incident investigations. Send coverage as an ordered
  table and inherit matching observation quality. Keep every distinct
  timestamp, availability state, record, reference and pagination flag.
- Both languages reached the 40-second deadline in the
  [8.47 workload](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52721238847).
  Keep the original deadline, allocation and output limit.
- The [8.47 evaluation](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52721238936)
  completed 120 responses. Failed grading controls and three missing Persian
  references block qualification. Independent review and a field pilot have
  not yet taken place.
- Schema 22. See the [upgrade and rollback guide](docs/operations/upgrade-rollback.md).

## [2.0.0-alpha.8.47] - 2026-12-30

- Keep calculations brief and cite timeline changes through the latest
  observation. The [8.46 quality run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52713363394)
  lost one Persian response at the output limit. Preserve diagnostics for
  rejected answers and block qualification. Keep the existing limits.

- Score each English and Persian answer after generation. Record failed
  controls, unsupported claims, missed references and incorrect abstention
  without storing the answer. The same profile performs both tasks.
- Check access to cited records and exercise all 200 public policy cases
  in both languages with synthetic inputs. Verify that hostile display
  text stays inert in the resource panel.
- Bind the 2.x [release receipt](docs/release-acceptance/README.md) to
  the exact workflow attempt and counts in both languages. Incomplete
  previews retain a [report](docs/v2/evaluation.md#reading-the-level-a-report).
- Independent review and a field pilot have not yet taken place.
- Schema 22. See the [upgrade and rollback guide](docs/operations/upgrade-rollback.md).

## [2.0.0-alpha.8.46] - 2026-12-30

- Refresh the [English](docs/images/preview/monitoring-en.png) and
  [Persian](docs/images/preview/monitoring-fa.png) README screenshots with
  the current monitoring view and read-only demo data.
- Ask for citations on both sides of a comparison and for records that
  explain why evidence is unavailable. Keep reference guides separate
  from observations. The processor still chooses the citations.
- Reject answers that cite a runbook as proof of a fact or a data gap
  at both the HTTP and client boundaries. Reviewed advice can support
  hypotheses and next checks.
- The [8.45 integration run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52700715455)
  completed 120 public responses. English included 87 of 88 required
  references and Persian included 85. See the [evaluation guide](docs/v2/evaluation.md)
  for the remaining checks.
- Schema 22. See the [upgrade and rollback guide](docs/operations/upgrade-rollback.md).

## [2.0.0-alpha.8.45] - 2026-12-30

- Measure all [60 public scenarios](docs/v2/evaluation.md) in English and
  Persian through the pinned gateway. Keep the three original development
  runs separate. Report missing evidence IDs per language without retaining
  answer text. Authorization, semantic checks and attack outcomes remain open.
- Reject mixed runs, changed profiles, duplicate cases and mismatched totals.
  Keep the 40-second deadline and the 512-token output limit per call.
- [Preview 8.44](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52662513715)
  recorded read p95 of 31 ms off, 38 ms idle and 29 ms active. The separate
  soak comparison missed the former 10% limit at 94 ms idle and 105 ms active.
- Schema 22. See the [upgrade and rollback guide](docs/operations/upgrade-rollback.md).

## [2.0.0-alpha.8.44] - 2026-12-30

- Switch label and background colors together on navigation links, chart
  controls and resource links to keep text readable during theme changes.
- Keep Alerts and the account menu clear of the search box when the side
  dock is expanded on a laptop screen.
- Restore API and PostgreSQL builds after Alpine replaced both musl package
  revisions. Pin musl and musl-utils together for each runtime. Check both
  final stages before packaging. The [8.43 tag](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52654207378)
  failed verification and shipped no release.
- Include the [public evaluation set](docs/v2/evaluation.md) with 60 paired
  English/Persian scenarios and 200 adversarial cases. Reject duplicate
  translations and incomplete citation counts. Full evaluation, independent
  review and a field pilot remain pending.
- At [8.43 integration](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52643766142),
  read p95 was 36 ms off, 33 ms idle and 38 ms active. The off-to-active
  increase was 5.6%. The separate soak run measured 61 ms idle and 111 ms
  active, missing the former 10% comparison.
- Schema 22. See the [upgrade and rollback guide](docs/operations/upgrade-rollback.md).

## [2.0.0-alpha.8.43] - 2026-12-30 (tagged, unpublished)

- Add a separate [public evaluation set](docs/v2/evaluation.md) with 60
  English/Persian scenario pairs and 200 adversarial cases. The original
  12 pairs and 18 attacks remain available for development.
- Reject duplicate translations, conflicting assertions and release evidence
  with too few citations. Full evaluation, independent review and a field
  pilot remain pending. The new counts describe the dataset only.
- On [preview 8.42](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52539665462),
  read p95 was 37 ms off, 47 ms idle and 41 ms active. Absolute limits
  passed. The 10.8% increase from off to active missed the former 10% limit.
- Schema 22. See the [upgrade and rollback guide](docs/operations/upgrade-rollback.md).

## [2.0.0-alpha.8.42] - 2026-12-29

- Skip a redundant inventory lookup when a source is healthy. During an outage
  a search with no results can still show stale inventory. If every resource
  is retired, the inventory stays unavailable. Denied access returns no rows.
- On the [previous preview](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52515381176),
  p95 was 27 ms off, 45 ms idle and 30 ms active. The absolute fixture limits
  passed. The 11.1% increase from off to active missed the previous 10% limit.
  This change makes no claim about tail latency.
- Schema 22. See the [upgrade and rollback guide](docs/operations/upgrade-rollback.md).

## [2.0.0-alpha.8.41] - 2026-12-29

- Apply [two release levels](docs/adr/0027-release-acceptance.md). Check the
  source, bilingual results and required hosted jobs before publication.
  Version 3 stable also needs independent reviews and a field pilot. The
  current seed has 12 pairs and 18 attacks. Full evaluation is still open.
- Show the old 10% comparison alongside the absolute 2.x fixture verdict.
  The balanced profile failed at 38 to 49 ms on Intel and 30 to 43 ms on AMD.
  Keep both results visible. Neither runner establishes production capacity.
- Include the unpublished theme, layout and processor fixes from 8.38 and
  8.39. Schema 22. See the [upgrade and rollback guide](docs/operations/upgrade-rollback.md).

## [2.0.0-alpha.8.39] - Unreleased

- Switch text, forms and backgrounds together when reduced motion is enabled.
  Keep the workspace gradients still so the browser can idle during a local
  investigation. The 40-second profile limit and all seven evidence reads remain.
- Include the unpublished 8.38 updates to layout transfer, metric reads,
  Persian requests, runtime dependencies and installation images.
- This preview uses schema 22. Follow the [upgrade and rollback guide](docs/operations/upgrade-rollback.md).
  Independent review, a field pilot and stable acceptance remain open.

- Redesign the workspace with a pill header, a floating tool dock, soft cards,
  the Urbanist typeface and one entrance motion. Language, right-to-left layout,
  reduced motion and forced colors keep their behavior.
- Add Mono, Pastel, Ocean and Sage color palettes under Preferences.
- Add a panel editor to every metric chart: eight visualizations, four color
  schemes, resource colors, line, fill, legend, calculation, decimals and
  thresholds. Panels keep their look per account in the browser, and dashboard
  panels can also be reordered by dragging.
- Show resource names on charts, and read a metric window in up to six bounded
  requests so a chart covers its selected range or stays marked as partial.
- Add health, usage, load and memory share views to the overview.
- Replace the logo with a three-layer stack whose top layer is the assistant's
  face, across the header, sign-in, introduction, browser tab, installed app and
  share artwork. [Artwork notes](docs/brand.md)

## [2.0.0-alpha.8.38] - Unreleased

[December 29 handoff and validation results](docs/implementation-plan.md)

- Shorten the desktop monitoring header and use the singular CPU unit at one core.
- Require structurally complete development passes in the quality workflow.
  Retain failed summaries and make Persian answers concise and nonrepetitive.
- Reuse the current metric capability in the same PostgreSQL read snapshot.
  Preserve cached outage, permission and partial collection behavior.
- Transfer dashboard layouts by code. Keep chart swatches and focused traces
  consistent and fit more topology entries on desktop.
- Shorten Persian request instructions while retaining the complete evidence
  and the 40-second deadline. Refresh the web notice inventory lockfile digest.
- Use verified processor sibling pairs for balanced load tests and allocate
  loopback ports dynamically for disposable browser fixtures.
- Check English and Persian Markdown section links, including links within a page.
- Patch Vite and parse5 and refresh their platform bindings and parser dependencies.
- Update `golang.org/x/net` to v0.64.0 and refresh linked module notices.
- Build the API, tools and database helper with Go 1.26.12 to address
  four high-severity standard library findings. [Scan history](SECURITY.md)
- Refresh Kerberos and BusyBox pins across the database and API images after
  the previous revisions left the Alpine index. Keep image policy and
  downgrade tests in step with the build.
  [Hosted build failure](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52386225112)

## [2.0.0-alpha.8.37] - 2026-12-07

- Use named icons in the topology toolbar and pager, and for dashboard
  visibility, panel width and reordering. Add an icon to the chart legend
  reset while preserving its visible label.
- Cover pressed states, layout persistence and keyboard access in hosted tests.
  [Desktop workspace guide](docs/desktop-workspaces.md)

## [2.0.0-alpha.8.36] - 2026-12-07

- Use icon menus for language, theme, and account controls. Each menu keeps
  names, the selected choice, and keyboard navigation.
- Merge release guidance, refresh the bilingual user guides, and remove
  duplicate screenshots and superseded planning files.
  [Product review](docs/product-review.md)

## [2.0.0-alpha.8.35] - 2026-12-06

- Refresh the web license inventory checksum after the `cross-spawn`
  7.1.2 security update. This preview includes the desktop redesign and
  illustrated guides.
  [Release evidence](docs/evidence/2.0.0-alpha.8.35/README.md)
  · [Redesign gallery](docs/frontend-redesign-qa.md)

## [2.0.0-alpha.8.34] - 2026-12-06

### Security

- Upgrade the transitive `cross-spawn` dependency to 7.1.2 to address
  CVE-2026-137197. This patch includes the desktop redesign from 8.33.
  [Maintainer advisory](https://github.com/moxystudio/node-cross-spawn/security/advisories/GHSA-w3gc-668g-rf8f)
  · [Redesign gallery](docs/frontend-redesign-qa.md)
  · [Release evidence](docs/evidence/2.0.0-alpha.8.34/README.md)

## [2.0.0-alpha.8.33] - 2026-12-06

### Frontend

- Redesign navigation, workspace controls, settings, sign-in and setup with
  a shared glass surface system. Keep labeled controls, visible focus,
  Persian layouts and opaque surfaces when the browser reduces transparency.
- Inspect exact timestamps and per-resource observations on monitoring
  charts. Use the colored series legend, keyboard sample control and complete
  observation table to compare resource values and gaps.
- Add hosted screenshots for the browser's main workflows in both languages
  and themes. Compare them with the earlier signed-in and guest captures.
  [Gallery and final visual review](docs/frontend-redesign-qa.md)

## [2.0.0-alpha.8.32] - 2026-12-05

- Capture the complete dashboard page in English and Persian in both
  themes with the navigation and panel heading visible. Wait for the
  actual theme before each screenshot.
- Document the exact Intel Xeon 6975P-C comparisons, CPU allocation,
  active generation overlap and installed application checks.

- Use the production request timeout in the real PostgreSQL authentication
  integration test so the race detector has its intended hashing budget.

## [2.0.0-alpha.8.31] - 2026-12-05

- Add the opt-in `read-priority` hosted load experiment. Give the processor
  one logical CPU, the application and database two, and the browser one.
  Keep the sample counts, deadlines and latency ceiling in both states.

## [2.0.0-alpha.8.30] - 2026-12-05

- Record runner-visible CPU topology, sibling relationships, bandwidth
  limits and availability of scheduler counters before the hosted load
  window. Separate these observations from the unchanged capacity gate.

## [2.0.0-alpha.8.29] - 2026-12-05

- Give monitoring charts a labeled scale, distinct resource series, and
  a crosshair for exact observations. Inspect with a pointer, touch, or
  keyboard. Browse one resource at a time while keeping the complete
  accessible data table.
- Refine the desktop dashboard in both themes. Keep account-specific
  layouts and cover the chart controls in English and Persian browser checks.

## [2.0.0-alpha.8.28] - 2026-12-05

- Renew an active run lease and check current access in a single PostgreSQL
  transaction. Keep the same session, source, role and lease checks on
  every heartbeat. Stop the run if the joint check fails.

## [2.0.0-alpha.8.27] - 2026-12-05

- Use one bounded read for empty worker polls and keep the same authority
  checks on candidate claims. Skip unchanged expiry writes after a lease
  reaches its deadline. Record the latest hosted load and soak evidence.

## [2.0.0-alpha.8.26] - 2026-12-05

- Add a separate hosted load profile that gives the browser its own logical
  CPU and keeps the API and database on another. Preserve the read counts,
  both languages, full generation overlap and the 10 percent capacity gate.

## [2.0.0-alpha.8.25] - 2026-12-05

- Return keyboard focus to the opening search result after explicit Close.
  Use the matching results heading if that control is gone. Keep automatic
  private-data clearing free of focus changes.

## [2.0.0-alpha.8.24] - 2026-12-05

- Keep the current reviewed document results during another page request and
  a transient failure. Add Previous and fresh authorized page reads. Clear
  results if access or the cursor is no longer valid.

## [2.0.0-alpha.8.23] - 2026-12-05

- Show an authorized source picker when a link selects a source that has
  been removed. Wait for the user's choice before displaying another source.

## [2.0.0-alpha.8.22] - 2026-12-05

- Preserve the open dashboard editor and keyboard focus while metrics refresh
  in the same account, source and time range. Clear previous results as the
  scope changes or the read fails.

## [2.0.0-alpha.8.21] - 2026-12-05

- Anchor monitoring and resource charts to the requested time window. Show
  isolated samples where observation coverage does not connect, and preserve
  the original observation timestamps in the table.

## [2.0.0-alpha.8.20] - 2026-12-05

- Reuse the current authenticated context when writing the session cookie for
  product reads. Each request still checks its session and clears a revoked
  cookie. Add a regression test across the four capacity routes.
- Use one locked database read for an authorized status cursor with no new
  events. Keep replay, expiration and access denial on their existing paths.

## [2.0.0-alpha.8.19] - 2026-12-02

- Add an explicit processor CPU allocation for hosted capacity rehearsal.
  Both feature states keep the same request schedule and acceptance limit.

## [2.0.0-alpha.8.18] - 2026-12-02

- Share the existing recovery pass across production dispatch workers. Claims
  require a fresh successful pass and retain current authorization checks.
- Record the separate idle, busy, and one-hour hosted results.

## [2.0.0-alpha.8.17] - 2026-12-02

- Verify rollback and restart at each pending native migration from 18 to 22.
- Use the same full processor image name from build through Helm registration
  and wait for the expected tag and image ID on the owned node.

## [2.0.0-alpha.8.16] - 2026-12-02

- Remove idle Smart Assistant claim and recovery lock contention. Keep the
  existing state-change locks, lease checks and authorization rules.
- Add a PostgreSQL regression check and retain the measured load result.

## [2.0.0-alpha.8.15] - 2026-12-02

- Bind the checked web license manifest to the patched dependency lockfile.
- Record the 100-cycle hosted recovery and bilingual browser reconnect results.
  The load limit and independent pilot acceptance remain open.
  See [Stage 9 results](docs/v2/stage9-preparation.md).

## [2.0.0-alpha.8.14] - 2026-12-02

- Pin cross-spawn 7.1.0 and minimatch 11.0.8 after the hosted source scan
  reported CVE-2026-137199 and CVE-2026-140008. Update the transitive glob matcher
  and retain the successful native rehearsal receipt.

## [2.0.0-alpha.8.13] - 2026-12-02

- Give hosted application reads two dedicated cores during the load check.
  Keep the original workload, bilingual processor deadlines and p95 limit.
- Record the separate API timing and three passing abrupt-recovery cycles.

## [2.0.0-alpha.8.12] - 2026-12-02

- Pin the fixed BusyBox package set in the PostgreSQL and application images
  for CVE-2026-140044.
- Upload a native recovery receipt only if the rehearsal step ran.

## [2.0.0-alpha.8.11] - 2026-12-02

- Size the hosted diagnostic observer for three dispatches per lifecycle
  cycle. Retain the first abrupt-recovery attempt and add a budget regression.

## [2.0.0-alpha.8.10] - 2026-12-02

- Fix the hosted browser reconnect check and format the recovery aggregate.
- Record the successful active processor receipts for Compose and Helm.

## [2.0.0-alpha.8.9] - 2026-12-02

- Verify that the desktop status stream can reconnect to the same admitted
  run in English and Persian after a transport interruption.
- Add abrupt application recovery alongside graceful lifecycle checks.
- Apply the hosted formatter correction and label timed enabled-idle reads.

## [2.0.0-alpha.8.8] - 2026-12-02

- Verify the Helm processor image under its full runtime name and exact ID.
- Reduce processor wait polling in the hosted load trial. Capture API timing
  separately from browser-side timing and retain the measured alpha.8.6 failure.

## [2.0.0-alpha.8.7] - 2026-12-02

- Add hosted Compose and Helm checks with an active pinned processor alongside
  the installed application. Verify authentication, a grounded result, citation
  access and accounted history for a synthetic resource.
- Retain source and image metadata for each disposable installation.

## [2.0.0-alpha.8.6] - 2026-12-02

- Isolate processor CPU affinity from the application, PostgreSQL and browser
  in both halves of the four-CPU hosted load comparison. Keep the 10% p95
  threshold, request schedule and full real-generation overlap.

## [2.0.0-alpha.8.5] - 2026-11-30

- Check that installed Compose and Helm applications keep readiness and
  authenticated reads when the enabled local processor is unavailable.
- Verify disabled route handling, authenticated admission and bounded failure
  history against the disposable installations.

## [2.0.0-alpha.8.4] - 2026-11-30

- Rehearse post-dispatch cancellation, authenticated status replay and an
  owned application restart with the pinned local processor.
- Run a 100-cycle transport rehearsal across ten isolated hosted installations.
  Require all same-attempt processor and cleanup receipts before aggregation.
- Record bounded answer-section and citation categories to diagnose rejected
  model output on hosted runs.
- Match the off/on load warm-up view and session timing. Keep diagnostic
  database probes outside timed reads and report route and round timings.
- Clarify one-section exact quotes in the English guide instructions after
  hosted replies added an unexpected section.
- Limit guide citations to hypotheses and next checks in local generation and
  in final answer validation.
- Interrupt the packaged forward upgrade before migration 18 can commit.
  Verify database rollback and restart the same release on the same database.
- Rehearse an online schema 22 backup with the candidate storage tool and
  restore into a separate PostgreSQL database.
- Verify the signed Linux and PostgreSQL artifacts downloaded from a published
  tag and execute the two native startup modes on a separate hosted runner.

## [2.0.0-alpha.8.3] - 2026-11-14

### Hosted workload and real read/interface soak candidate

- Keep authenticated parallel reads working when a newer request updates
  session activity first. Keep the latest timestamps and enforce expiry and
  revocation in the same database write.

- Patch pinned database-image Kerberos and XSLT libraries after the current
  strict scan reports19 high-severity findings; preserve PostgreSQL17.11 and
  strict scan rejection, and test against downgrading the fixed package versions.
- Add a dedicated real application load measurement with unchanged v1 read shape,
  actual completed-generation overlap and the existing10% p95 regression ceiling.
- Add a separate60-minute read/interface soak:100 cycles,8000 scoped reads and200
  health checks, with partial failure receipts and normal session behavior.
- Sample owned application/processor RSS and descriptors plus database wait/queue
  metadata; enforce bounded growth and no unsettled runs at the final read.
- Retain failed shared-CPU load attempts; add an explicit checked CPU allocation
  for the hosted deployment and losslessly share identical evidence metadata to
  reduce redundant prefill. Actual new load/soak results remain required.
- Compare a disabled installation with the enabled installation during one
  complete generation. Preserve the separate enabled idle/busy measurement.
- Rehearse the published 1.0.3 Linux archive upgrade and rollback on disposable
  PostgreSQL. Record strict measurement outcomes in hosted job summaries.
- Retain the full bilingual real application gate. No product limits or permissions
  change. Active-generation/restart soak, independent quality and
  pilot acceptance remain separate and unaccepted until owning receipts exist.

## [2.0.0-alpha.8.2] - 2026-11-10

### Repeated lifecycle preparation

- Add a hosted-only, race-enabled repetition gate for eight service lifecycle
  boundaries: one hundred iterations each, fixed concurrency and test deadline.
- Require exact starts and completions; reject missing, duplicate, skipped,
  failed, truncated and package-level race outcomes. Retain metadata only.
- Preserve the complete eight-job source gate, runtime and deployment checks.
  Deployment profile, schema, permission and call budgets remain unchanged.
- Keep independent quality, real reconnect/restart/soak, load comparison and
  pilot acceptance open. This is stage9 preparation, not stable2 acceptance.
- Reduce redundant observation reference metadata only on the private counted
  wire after a real Persian incident exceeds its unchanged generation deadline.
  Preserve all facts, original canonical evidence, guidance and output bindings;
  retain the failed baseline and require fresh owning runtime receipts.

## [2.0.0-alpha.8.1] - 2026-11-10

### Smart Assistant — measured development evaluation and fault receipts

- Measure three public seed passes on the pinned real profile, with exact case,
  provider and locale denominators; preserve rejected, missing and budget cases.
- Report latency and validated completion tokens without fabricating human
  grounding, correct abstention, blind holdout acceptance or failed-call usage.
- Match the existing application output budget and retain generation-completeness
  diagnostics. Tune Persian brevity while retaining the published English task
  contract, evidence, uncertainty and unchanged safety/time limits; preserve
  earlier rejected baselines.
- Record owned processor peak RSS, CPU ticks and runner hardware with a CI-only
  8-GiB RSS ceiling; production capacity remains separately unproven.
- Add nineteen named fault/database/usage regressions, 72 malformed-output
  permutations and a bounded single-worker parser fuzz run with safe metadata.
- Put focused source checks before expensive hosted gates and add a separate
  development measurement workflow. [Receipts and limits](docs/evidence/2.0.0-alpha.8.1/README.md).
- Prepare the [stage9 rehearsal matrix](docs/v2/stage9-preparation.md); stage8
  independent quality and actual pilot gates remain open.
- Source `2732f13` passes all eight hosted jobs, three real development passes
  with 72/72 structural observations, nineteen named fault regressions and signed
  trial. [Exact-tag/publication and scope](docs/evidence/2.0.0-alpha.8.1/README.md)
  remain separately bound; this is not whole-stage or stable2 acceptance.

## [2.0.0-alpha.8] - 2026-11-09

### Smart Assistant — corpus review and publication floor

- Validate actual bounded review files against corpus revision, digest, counts,
  authors and distinct reviewers; require a rubric and sealed-holdout attestation.
- Reject linked/non-regular corpus inputs, oversized reads and final-newline
  aliases in corpus identities, digests and receipt paths.
- Require corpus release readiness before beta, candidate, stable and other
  non-alpha version2 publication; retain alpha technical release gates.
- Add hosted regression coverage and [stage8 readiness](docs/v2/stage8-readiness.md).
  Independent review, held-out profile quality, pilot and stable acceptance remain open.
- Source `ec866ca` passes all eight hosted jobs and signed package/security trial;
  immutable-tag verification and public publication have [separate receipts](docs/evidence/2.0.0-alpha.8/README.md).

## [2.0.0-alpha.7.3] - 2026-11-09

### Smart Assistant — explicit document guidance checkpoint

- Require separate operator permission and explicit per-question selection before
  a local answer may use one reviewed document excerpt, capped at 256 UTF-8 bytes.
- Reserve the document read in the fixed plan; preserve eight reads, one dispatch
  and existing time/token budgets. Reject simultaneous document and log selection.
- Bind admission identity to the exact document revision and recheck live session,
  audience, generation and permission before read, dispatch, publication and witness.
- Return a typed document citation; forbid its use as an observed fact or a typed
  report timeline row. Keep source text inert and private state volatile.
- Append migration22: existing collections default to reference use only. New
  approvals require explicit `assistance_reviewed`; new v3 digests bind that choice.
- Add bilingual selection/witness controls and hosted browser/SQL/ownership tests.
- Reject widened reference prototypes and final-newline identities; reject exact
  guide quotations with borrowed observation citations without rewriting answers.
- Keep guide data and request-local guide handles separate from observations;
  preserve exact sealed revision binding while minimizing processor metadata.
- Source `20daeeb` passes all eight source jobs, all eight exact-tag jobs, signed package/security trial and public publication;
  [tag/publication and remaining gates](docs/evidence/2.0.0-alpha.7.3/README.md)
  are recorded separately. This is not stable2 acceptance.

## [2.0.0-alpha.7.2] - 2026-11-08

### Smart Assistant — document provenance candidate

- Require explicit source attribution, usage basis and operator review for new
  approvals; bind them to the exact canonical digest and one-use confirmation.
- Append migration21, preserve legacy text/digests without inferred rights and
  reject partial source records. Include the shipped schema20 upgrade prefix.
- Show attribution during review and exact document reads in English/Persian.
  Keep source text inert; add no crawler, disclosure or generation handoff.
- Source/tag hosted verification and signed publication pass at `4c48905`;
  [receipts](docs/evidence/2.0.0-alpha.7.2/README.md). Later guidance, independent
  quality, pilot and stable2 gates remain open.

## [2.0.0-alpha.7.1] - 2026-11-08

### Smart Assistant — selected metadata export candidate

- Download at most ten selected current-page run metadata records, using a fresh
  owner-authorized history read before export.
- Reject changed/missing selections without partial files; fence owner, page,
  filter, locale and pagehide changes. Keep a closed 32-KiB projection without
  questions, responses, reports, session details or cursors.
- Revoke temporary download URLs and leave file custody to the user. Add unit
  privacy cases and real bilingual administrator/viewer download journeys.
- Clear private document prose synchronously during pagehide; add a regression that checks the DOM before that event finishes.
- Keep schema20 and existing HTTP/retention/usage boundaries. Hosted proof,
  full stage7 integration and stable2 acceptance remain separate open gates.

## [2.0.0-alpha.7] - 2026-11-08

### Smart Assistant — reviewed document candidate

- Introduce immutable migration20 for bounded reviewed corpora, fixed-configuration
  PostgreSQL full-text search and metadata-only one-use confirmations.
- Bind approval/revocation to current administrator/session, exact content digest,
  previous revision, restore generation, explicit confirmation and a dedicated
  `runbook.manage` recent-auth grant consumed atomically with content and audit.
- Delete replaced/revoked document rows and derived index entries from future
  authorized reads; preserve revision tombstones and truthful backup/MVCC limits.
- Add locale/audience-gated bounded search and fresh version/digest-bound reads.
  Add private HTTP contracts, checked generated client shapes and a separate
  English/Persian desktop page for search, exact reads and administrator review.
  Whole-stage quality and exact release acceptance still require their own gates.
- All tests/builds/services/scans run on Actions. This candidate is not stable2.0.

## [2.0.0-alpha.6.3] - 2026-11-08

### Smart Assistant — private metadata history candidate

- Repair the operational build-info metric to report the canonical application
  version instead of the fixed `0.0.0` placeholder, with a regression check.
- Add bounded current-owner history over retained metadata, authenticated session-
  and restore-bound cursors, explicit safe HTTP projection and strict typed replies.
- Add a separate English/Persian desktop page, ten-row replacement pagination,
  URL status filters, keyboard focus, explicit refresh and owner/page-exit cleanup.
- Preserve fresh resource authority and explicit new-question submission; history
  never reconstructs an expired response or report and cannot dispatch work.
- Prepare the pure reviewed-corpus model without granting approval or adding search.
  Stage 7 remains partial; human quality, pilot and stable acceptance remain open.
- Schema19 is unchanged. All verification and package/security checks run on Actions;
  this candidate needs its own passing receipts before tagging/publication.
  [Contract, limits and attempts](docs/v2/runbooks.md).

## [2.0.0-alpha.6.2] - 2026-11-04

### Smart Analysis — history integration preview

- Publish immutable `v2.0.0-alpha.6.2` after eight source jobs, eight tag jobs and
  signed packaging/security pass; retain 39 complete public assets and all failed
  attempts. Independent semantic quality and stable acceptance remain open.

- Repair musl/zlib runtime packages after a fresh hosted scan blocks the candidate.
  Keep the exact PostgreSQL engine pin and final-stage repair policy; require fresh
  complete verification and packaging before publication.

- Add independently reserved alert/workload history to the fixed selected-resource
  investigation plan, with current authority on every proof and publication.
- Carry actual transition/sample time, qualified workload shortfall/recovery,
  readable-empty versus unread coverage, and closed scalar fields into the report.
- Add bilingual historical rows and fresh-authorized witness focus. Keep eight
  reads maximum, one final generation, the shared 64-KiB bounds and volatile cleanup.
- All eight hosted source jobs pass at the recorded integration checkpoint.
  [Receipts](docs/evidence/2.0.0-alpha.6.2/README.md) separate source and publication.
  Stage-6 independent quality and stable-2.0 acceptance remain pending; schema19
  is unchanged. All execution is on GitHub Actions.

## [2.0.0-alpha.6.1] - 2026-11-03

### Desktop workspaces — development preview

- Shorten Overview to current-source summary, health and links. Move trends to
  Monitoring and environment/consumer/event detail to Insights. Overview no longer
  requests metric history, events or the resource inventory.
- Start Monitoring with one URL-selected metric. Keep the existing account-local
  customizable five-panel layout under My dashboard.
- Add a dedicated Smart Assistant page with explicit source/resource selection,
  ten resource choices per page, bounded pagination, current-resource validation,
  cancellation and clearing when changing selection. No question is sent on entry.
- Add bilingual task help, topic URLs and a public issue-report link with privacy
  guidance. Keep English/Persian navigation, keyboard access and both themes.
- This preview does not complete incident-history integration or stable 2.0.
  All tests, builds and packaging run on GitHub Actions. The recorded source passes
  eight verification jobs, 14 browser cases and signed trial packaging;
  [receipts](docs/evidence/2.0.0-alpha.6.1/README.md) keep exact-tag publication separate.

## [2.0.0-alpha.6] - 2026-11-01

### Desktop interface — development candidate

- Keep frequent command-palette transitions instant and occasional notification
  fades bounded; respect reduced motion and reduced transparency.
- Reset theme, language and document direction when another tab clears browser
  storage. Restore keyboard focus after closing user-action dialogs, with a main
  region fallback when the invoking control no longer exists.
- Add hosted regressions for repeated dialog cancellation, shortcut reopening,
  notification dismissal and actual theme controls on setup and login. Fresh
  full checks remain required; this is not stable 2.0 acceptance.

### Smart Analysis — development candidate

- Pass all eight source jobs and actual bilingual report/citation/clearing checks at `d1e080b` in the recorded report-core scope. Prepare a separate typed resource/window-bound alert-transition read with protected formatting, bounded read-only SQL and real database tests. Historical state/time stay distinct from current rule/severity. This port is not yet a registered tool; schema remains 18 and full stage-6 quality/publication remain open.

- Add an explicit bilingual desktop report panel with typed chronology, quality flags, qualified hypotheses, fresh supporting/contrary citations and inert next reads. Abort and fence closed/expired/foreign/lost replies, share the retained answer's output cap, and require actual report read/render/citation/clearing receipts on the hosted real journey. New source and stage-6 quality/publication remain pending.

- Add strict detached typed report parsing and explicit session-bound client reads. Validate half-open chronology, scoped unique references, pressure/health/restart support and contrary facts, qualifiers, deterministic ranks and closed inert recommendations. Reject getter/coercion hooks and lost-memory content. Apply hosted contract derivation/formatting; new source requires its own full checks.

- Add an explicit owner-only report-read contract with typed chronology and qualified hypotheses, independent reference/claim validation, private metadata-only failure states and a shared report/answer output budget. Hosted contract derivation and desktop integration remain pending.

- Add pure bounded incident correlation with actual chronology, deterministic qualified ranking, later contrary evidence, reset/conflict handling and explicit unread/missing families. Pressure needs a matching positive limit; absent metrics, warning events and stale/partial/old data cannot establish a cause. Public report integration and held-out quality remain pending.

- Prepare a detached typed observation projection from bounded evidence. Preserve original citation, quality and actual event/sample times; omit provider prose and log messages. Ordinary formatting remains protected. Add focused privacy, time, mutation and empty-family tests for hosted execution.
- Document the incident workflow, failure taxonomy, authority/reservation boundaries, missing alert/replica-history ports and independent held-out quality gate. No public report or complete stage-6 acceptance is claimed.
- Keep all runtime/test/build/security execution on GitHub Actions and desktop as the primary interface target. Stage-5 immutable acceptance remains a separate prerequisite.

## [2.0.0-alpha.5] - 2026-11-01

### Smart Assistant — published bounded checkpoint

- Publish immutable alpha.5 at `3038a64`: eight source and exact-tag jobs, signed trial and actual 39-asset publication pass. Later incident, held-out quality, capacity, pilot and independent public consumption remain separate.

- Add fixed investigation recipes, per-read caps, separate proof reauthorization, typed coverage and an explicit bilingual desktop mode with local log consent. Preserve ordinary explanation and bounded final-publication reads.
- Use request-local compact handles and lossless identical-scope encoding with independent canonical validation, expansion bounds and immutable count-backend reference authority. Keep deadlines, privacy, quotas and strict semantic/citation assertions.
- Allow verification of development branches under `v2/**`; retain the exact eight-job publication gate and immutable alpha.4 source.

## [2.0.0-alpha.4] - 2026-10-28

### Smart Assistant — development in progress

- Pass complete hosted source/race/install/provider and real bilingual desktop journeys at 1e21b36. Require the real processor job in exact-tag publication verification; reject its absence, skipped, failed or incomplete state. Keep later profile/quality/artifact gates explicit.

- Preserve 25-second operator/adapter defaults and introduce an explicit 40-second call ceiling under ADR-0017, within the existing 120-second run bound. The hosted CPU profile requests 40s and records that budget; old 25-second failures remain failed. Preserve cancellation, strict output and all usage/resource limits.

- Add a guarded Linux hosted compute path with pinned CPU archive/model, bounded extraction and metadata-only bilingual protocol/desktop checks using the owned patched PostgreSQL fixture. Retain failed Windows capacity receipts and native launcher checks; no customer or workstation process starts.

- Keep bilingual semantic failures explicit and move only the disposable hosted candidate to independently pinned 1.7B weights. Preserve customer defaults, original operator pins and strict deadlines. Localize the task contract while keeping evidence instructions separate; use an atomic test observer.

- Bind generation citations to authorized request IDs; preserve strict independent output checks and clear volatile reference copies. Correct the hosted semantic probe to request a typed identity actually present in the privacy-filtered evidence, rather than an excluded private display name.

- Add a hosted canonical-evidence probe with safe completion, token, JSON, citation and exact-name diagnostics; preserve uncertain usage and original failures. Correct a redundant optional chain in the browser test without relaxing its assertions.

- Preserve the failed real-browser checkpoint and add bounded, metadata-only browser/database diagnostics plus an Actions formatting-patch artifact. Failed revisions remain failed; no local validation or relaxed deadline is introduced.

- Add an explicit hosted-only real application/browser mode with immutable processor pins, actual isolated PostgreSQL, exact evidence-supported resource-name replies, fresh citations and text cleanup. Keep generated replies out of public receipts. The new source awaits hosted acceptance.

- Move new validation to Actions only, add a pinned real bilingual processor protocol job on a disposable hosted Windows runner, and prioritize the desktop resource journey with a short mobile smoke check. Whole-stage acceptance remains open.

- Fence late and superseded citation completions and warnings to the current volatile view snapshot; retain no private snapshot in warning state. Add a failing regression before the correction and scoped passing checks.

- Register a default-off, snapshot-only operator profile with closed loopback identity pins and bounded limits. Reject enabled guest composition.
- Define the owner-private resource conversation contract and generated transport types, with explicit volatile-loss and bounded status/citation shapes.
- Add explicit protected request constructors, cryptographic idempotency-key generation, UTF-8 bounds, cancellation and no automatic resend.
- Validate closed replies before exposing typed content: bind run/scope/citation identities, preserve distinct content states, reject unsafe or oversized text and forged references, and return detached copies with fixed errors. The owning resource view applies this boundary before rendering.
- Add a pure bounded status-byte decoder with strict UTF-8, owner/run identity, contiguous replay, reset fencing, duplicate-field rejection and cancellation erasure. It opens no connection and does not deliver a live stream or conversation.
- Add conditional private read/cancel/citation transport over the existing service, with trusted actor mapping, current authority, closed publication, no-store responses and protected generic serialization.
- Reject unpaired Unicode escapes before processor JSON decoding can repair them. Share decoded-answer checks with explicit HTTP publication and a cross-runtime synthetic contract fixture.
- Add conditional explicit conversation admission with closed Unicode-safe requests, owner-bound server identities, frozen retries, current trusted resource resolution and atomic continuation guards. Add real SQL/HTTP admission-to-settlement privacy checks.
- Own enabled application composition, purpose-separated installation keys, pinned durable profile identity, retained operator stops, monotonic source epochs and joined worker shutdown before storage close. Verify real SQL idle restart and startup-failure cleanup without processor requests.
- Add one bounded explicit status connection with no automatic reconnect/resend, byte/read/time caps, late-response disposal and owner-cancellation fencing. Server subscriptions and the owning view have separate bounds.
- Add bounded private status subscriptions with fresh SQL/session authority, closed metadata-only publication, contiguous replay/reset, owner quotas and clean deadline expiry. Check real TCP and SQL behavior against a shared client fixture.
- Preserve full valid owner identity length after internal stream/download namespacing.
- Refresh the 2026-10-31 dependency graph to `seroval 1.6.11` and `minimatch 11.0.1`, regenerate production legal metadata and audit all severities. Preserve the earlier graph's receipts separately from final dependency acceptance.
- Patch the server graph to chi 5.4.0 and x/net 0.62.0 with regenerated notices. Retain the package-specific no-fix OpenPGP finding and five-platform evidence that affected imports are absent; do not claim all-severity source zero.
- Fence browser private requests with an opaque volatile session identity, bound reads and status lifetime, abort on owner changes and reject late callbacks. Preserve protected action checks across same-proof authority changes; the owning view retains its own scope lifecycle.
- Mount the bilingual resource conversation with bounded volatile turns, frozen explicit retries, fresh citations, honest cancellation states, scope/session/history cleanup and inert text. Add mobile/keyboard/theme/accessibility browser fixtures with explicitly synthetic private replies; real processor and whole-stage acceptance remain separate.
- Preserve exact alpha.3 source/artifact evidence separately; this development version is not a completed stage or a tagged release.

## [2.0.0-alpha.3] - 2026-10-28

### Smart Assistant

- Add the shared bounded log policy, closed evidence projections, current-authority reader and volatile local explanation service. Public content routes and operator profile composition remain disabled.
- Preserve committed idempotency ownership: only newly committed admission retains new private material; reused runs cannot acquire a replacement question or consume a turn.
- Check current owner/session/source/profile/policy/restore/lease authority before counting, dispatch, publication and completed replay.
- Add actual PostgreSQL authority, rollback, retry, fairness and SQL-content-absence checks; a synthetic HTTP protocol fixture exercises the production local adapter with committed reservations.
- Reconcile alpha.2 public artifact acceptance and canonical project paths. Retain failed downloads and consumer attempts.
- This is a prerelease source checkpoint. New-package branch measurement, live engine quality, browser conversation and remaining roadmap gates are not claimed complete.

## [2.0.0-alpha.2] - Unreleased

- Add application migration 18 for owner-private run/step/status metadata,
  fenced leases, admission quotas, idempotency and protected uncertain usage.
  Preserve all seventeen previous migration bytes; keep PostgreSQL 17.11.
- Add bounded recovery and retention maintenance under server ownership, joined
  before database shutdown. Keep text dispatch and public helper routes absent;
  no raw question, answer, log body or tool payload enters helper tables.
- Define restart, owned subprocess crash boundaries, fair claims, reservation
  reconciliation and restore-generation fencing, with bilingual runtime and
  schema-specific backup/upgrade/rollback guidance. Acceptance remains tied to
  exact-source SQL, native recovery, concurrency, full and hosted receipts.

## [2.0.0-alpha.1] - 2026-10-24

- Apply exact security patches to Vite, Vitest/coverage, brace-expansion and
  undici. Retain failed dependency scan diagnostics without weakening gates.
  Current package audit passes with zero findings; checkpoint release pending.

- Pin Go 1.26.10 for application and gosu builds after the candidate database
  scan found CVE-2026-111943 in the older standard library. Reject the older
  compiler in helper metadata and build policy. Keep the failed trial evidence;
  this source correction alone does not establish scan or release acceptance.

- Add the operator-bound local gateway with exact pre-dispatch token counting,
  one-use dispatch, pinned process identity, bounded network decoding and closed
  cited sections. Keep product dispatch disabled until durable admission and
  shared evidence privacy pass their own stages.
- Add the Windows operator's default-check launcher, explicit start/stop,
  complete pinned archive/install verification, approved model hashing, hidden
  loopback-only startup, bounded status probes and owned-process cleanup.
  Provide both operator guides and a dedicated Windows pure-check CI job.
- Require all seven exact-tag jobs for publication and later-checkpoint browser
  acceptance, rejecting missing, extra, duplicate, incomplete or failed jobs.
  Preserve alpha.0's historical six-job browser policy.
- Record actual synthetic English/Persian protocol probes using the pinned
  Qwen3-0.6B-Q8_0 profile. Compatibility does not establish factual grounding,
  held-out quality, workload capacity or completion of stages 2–10. Remote and
  paid profiles remain unsupported.

## [2.0.0-alpha.0] - 2026-10-19

- Accept the read-only version 2 target design, authority/privacy boundaries,
  durable metadata and volatile text lifecycle in ADRs 0014–0016.
- Add a bilingual execution roadmap, staged evidence ledger, threat matrix and
  bounded corpus checker with an explicitly incomplete synthetic seed.
- Accept only canonical alpha/beta/rc checkpoint database image tags and test
  prerelease manifest, publication, chart and archive bindings.
- Apply the supplied project artwork across navigation, introduction, browser,
  installed application and public offline shell. Twelve optimized derivatives
  total 525,385 bytes, 85.5% below the three sources. Align accessible light/dark
  blue/cyan tokens and browser theme colors; keep offline storage public-only.
- Helper runtime, real processor quality and all later stage gates remain
  pending; this checkpoint does not enable a new user-facing capability.
- Publish immutable `v2.0.0-alpha.0` at
  `eb86ab7554db555f023c1de72c3119acf101226a`, schema 17. Exact main CI
  `39258522963` and tag CI `39262174884` pass all six jobs; release
  `39262174841` publishes prerelease `417357745`. The
  [evidence index](docs/evidence/2.0.0-alpha.0/README.md) distinguishes signed
  consumer checks and actual archive results. These original UTC release facts
  keep their 2026-10-19 date.
- Accept stage 0 within the [public receipt's recorded scope](docs/evidence/2.0.0-alpha.0/published-release.json):
  all 39 files/30 checksums/31 provenance subjects/seven SBOM attestations,
  eight strict scans with zero HIGH/CRITICAL findings, public Windows bytes
  identical to the recovery-tested trial, application-image load/identity only
  without container execution, and actual isolated public PostgreSQL archive
  engine/helper/root-drop/SQL/owned-cleanup proof. Keep consumer failures and
  create-only diagnostics separate; helper corrections did not change product
  code. Actual follow-up database proof is dated 2026-10-21, not backdated.
- Documentation reconciliation on 2026-10-21 records unaccepted stage-1–3
  preparation in draft PR 1 at `e660e16bd0b3c56f0096bb43b5688195135892b1`,
  the unavailable running processor and review-rejected candidate launch.
  Cleanup was also review-rejected: two existing modifications and untracked
  preparation remain locally. Their automatic schema-18 migration runs even
  while the capability is disabled. Use verified alpha.0 archives or a clean
  exact-source export; [preparation status](docs/v2/preparation-status.md) keeps
  this boundary separate. Version-2 stages 1–10 remain incomplete.

- Correct the offline browser fixture's repeated online navigation bursts after
  follow-up CI `39562252755` recorded setup 429 and 13/14 passing cases. Reuse the
  existing bounded default-peer refill before three reloads and require no public
  HTTP failures; preserve server limits, test counts, all assertions and no-retry
  behavior. The failed source and artifact keep their
  [diagnostic receipt](docs/evidence/2.0.0-alpha.0/follow-up-browser-failure.json).

## [1.0.3] - 2026-10-19

- Apply effective PostgreSQL retention settings per bounded batch under a shared
  policy lock; preserve protected history and validate all settings transactions.
- Revoke denied native SSE replay and active feeds, including poll-time denial;
  return the documented typed 403 before subscription and permit clean recovery.
  Commit revocation, replay removal and queued-frame cleanup before producer
  cancellation can close subscribers; preserve replacement-feed ownership.
- Replace oversized native snapshots with a bounded reset and REST refetch;
  preserve the 256 KiB frame cap, change detection, replay limits and recovery.
- Refresh event/log pages after stream changes even when explicit time bounds or
  the synthetic source clock stay fixed; preserve filters and existing intervals.
- Repair Matrix test delivery query composition, align Unicode lengths with
  contract code points and give the production browser the bounded 16 MiB server
  response budget while preserving the generic client's 1 MiB default.
- Populate new alert drafts from effective settings without overwriting edits;
  expose localized retry controls across history and exploration failures.
- Add a bounded bilingual environment selector with truthful route scope,
  keyboard/focus support and filter-preserving source-bound navigation.
- Bound long Helm API names with stable hashes and alphabetic prefixes, preserve existing valid Service
  and PVC identities, and check rendered references plus server dry-run in CI.
  Quote dynamic YAML strings and strictly decode 23 render profiles through the
  Kubernetes type system, including numeric and boolean-like names/references.
- Schema remains 17. Focused proof is recorded in the [fresh audit](docs/evidence/1.0.3/fresh-audit.md).
  Immutable `v1.0.3` at `656581cf05d4774358d5644a6e1af3c69a210f81` passes
  six-job main/tag CI, signed trial/publication and independent public acceptance:
  39 assets, 30 manifest entries, 31 provenance subjects, seven SPDX attestations,
  eight clean strict scans, actual Windows recovery and independent public
  database archive execution. All nine stages are complete within the
  [recorded runtime limits](docs/evidence/1.0.3/published-release.json);
  [final review](docs/evidence/1.0.3/final-review.md) is 9/10. Prior failures remain
  failed. Final documentation follow-up has its own required six-job main gate.

## [1.0.2] - 2026-10-18

### Fresh audit corrections

- Removes complete credential userinfo from provider log/event URLs, including
  nested structured text, escaped slashes, clipped authority and JSON member names.
  Shared REST/initial-and-polled-SSE mapping also masks retained event summaries
  before the 8,192-rune limit; older stored rows/backups remain unchanged.
  Publishes exact Allow headers on four existing routes.
- Keeps a later-page event permission denial authoritative and discards partial
  unauthorized event evidence. Notification/rule keysets use byte ordering under
  every database collation; migration 17 adds the matching indexes.
- Preserves literal PostgreSQL database names through native backup/restore,
  including percent signs and libpq-looking names, without double decoding or
  interpreting names as connection options.
- Preserves trace/unknown log URL filters and localizes severity labels. Deleting
  the rule being edited clears its stale draft and locks Cancel during saving.
  Account rendering uses a 50-row window over the accessible loaded cache;
  topology nodes show their type
  icon, scope and observed state with bounded text and accessible details.
- Adds the required keyboard-accessible navigation palette with English/Persian
  copy, role-aware fixed routes, source preservation and focus return. Release
  notes link documents to their immutable source revision.

### Verification state

- Corrective code passed precommit full local D (477 web, 40 client and 29
  release/policy tests) with real SQL/native checks. Immutable `v1.0.2` at
  `376ed0379900ab870dd8eb8af6b55ef3e5ec389b` then passed exact six-job main/tag
  CI including race, production browser and real installs/providers.
- Signed trial and publication passed. Independent public verification checked
  all 39 assets, 30 manifest entries, all 31 provenance subjects/seven SBOM
  attestations, eight clean strict scans, wrong-source rejection and actual
  Windows/Linux archive proof. The different public database archive was
  independently loaded and executed. All nine stages are complete, review 9/10;
  [public receipt](docs/evidence/1.0.2/published-release.json).
- Original first tag/browser and blocked-release attempts remain failed; the
  unchanged-tag retry passed. A later main-only worker-control/report-retention
  follow-up has 14 passing in-memory cases; two live retry-coverage guards remain
  failed because their first response was 200. It changes no release binary or
  product limit. Six-job CI on the commit containing this follow-up must pass
  before handoff; commit checks and the release body bind that final run/source.
- Main-only commit `7545339` failed its first CI during unmeasured load-test setup
  before the 80 reads; the setup API returned 429 while document status was not
  captured. The full worker-update case passed and hidden reports were retained.
  Four added 2500-ms setup refills and safe document diagnostics leave the measured
  80/8/10/600-ms workload/assertions unchanged. Focused exact callback execution on
  signed release `376ed03` passes all 86 setup responses/80 measured reads and
  valid envelopes, ten diagnostic checks and owned cleanup. This local proof is
  separate from required six-job CI on the containing review commit.
- Earlier 1.0.1 and all failed/corrected checkpoints retain their original
  source, counts and proof limits. Customer deployment remains operator work.

## [1.0.1] - 2026-10-18

### Security correction

- Retains the pinned PostgreSQL 17.11 engine/entrypoint in
  `stackplore-postgres:1.0.1` and rebuilds unchanged official gosu 1.19 using
  Go 1.26.9. Exact full-image scans, bound SPDX and engine/helper/root-drop
  probes passed without suppressing inherited findings.
- Includes the database Docker-save archive and seventh signed SBOM. The
  main-dispatch trial's 39 files, 30 checksums, all 31 provenance subjects and
  seven SBOM attestations were independently verified; wrong source identity
  was rejected. Actual Windows recovery and loaded database archive SQL/runtime,
  identity, root-drop and owned cleanup checks passed.
- Server/native-client minimum is PostgreSQL 17.11 within major 17. Existing
  installations retain operator-owned backup/restore, maintenance and
  upstream-based minor-update review. Customer upgrades are not inferred.

### Verification and publication

- Source `73ece4754554cca548c242768b195d21664d37b8`, immutable `v1.0.1`.
  Full local D passed 28 release/policy, 40 client and 453 web tests; fresh
  browser B passed 14 cases. Exact main CI `39122125020` passed all six jobs;
  signed trial `39122125492` passed. Architecture/code review is 9/10.
- Tag CI `39123016027` passed all six jobs. Release `39123016084` package and
  publication succeeded; stable release `416416913` was published at
  `2026-10-18T11:43:54Z`. All nine stages are delivered and accepted;
  [published receipt](docs/evidence/1.0.1/published-release.json).
- All 39 public files, 30 checksums, all 31 provenance subjects and seven SBOM
  attestations passed independent verification. All eight vulnerability reports
  have zero HIGH/CRITICAL findings. Public Windows bytes match the actual
  recovery-tested trial; the different public database archive was independently
  loaded and executed, with identity, root-drop, read-only non-root SQL and cleanup passing.
- Interrupted public transfers retain their failed exits and partial bytes as
  transport history. Bounded resume preserved normal certificate checks and
  every API size/digest and signed-manifest check; no artifact or trust policy changed.
- Retains failed upstream-only `a252718` trial `39119787671` and derivative
  `f046d523` trial `39121495195` as failed history with passing subchecks.
  The latter exposed the valid versionless source-main package URL, corrected
  narrowly before local D and the successful exact-source trial.
- Immutable 1.0.0 remains withheld; 0.9.0 is superseded for the unsafe database
  default. No tag or failed receipt was rewritten.

## [1.0.0] - 2026-10-18

> Withheld checkpoint: publication canceled after finding the vulnerable database
> default and missing database-image scan. Superseded by the 1.0.1 correction.

### Release scope

- Completes the nine-stage PostgreSQL-only infrastructure exploration product:
  local accounts and guarded administration, read-only Docker/Kubernetes,
  durable observations/alerts, bilingual exploration, safe PWA, and bounded
  opt-in recovery actions with protected audit.
- Ships the single non-root application image, native maintenance tools, external
  PostgreSQL Helm chart, English/Persian user and operator guides, legal notices,
  checksums, SPDX inventories and signed provenance.
- Final review removes sensitive authentication fixture values from failure
  diagnostics and reconciles stale project, installation and security policy text.

### Verification and support

- Final acceptance requires the exact 1.0.0 local, browser, PostgreSQL, provider,
  Compose/Helm, artifact scan, signature and recovery gates. Results and remaining
  gates are recorded in the [1.0 evidence](docs/evidence/1.0.0/README.md).
- Runtime proof targets Windows amd64, Linux amd64 and the Linux amd64 image.
  Linux arm64 and macOS archives are cross-built only. PostgreSQL 17 is the tested
  database major. Customer deployment acceptance remains environment-specific.

## [0.9.0] - 2026-10-17

### Added

- Public offline shell and install manifest with explicit update acceptance; private API, pages and infrastructure data stay network-only.
- Measured frontend and backend core coverage, additive log field redaction, safe kubeconfig profiles and atomic safe timeline outcomes.
- Bounded streamed log download with an explicit completion receipt; URL-backed environment/severity/text event filters; retained resource health history, metric trends and loaded-subset overview evidence.
- Coalesced inventory, topology and overview refresh with canceled-response fences; atomic once-only source creation audit and real PostgreSQL 14-to-16 forward-upgrade checks.
- Pinned release build, secret/dependency/image scans, native packages, SBOMs, checksums and signed build attestations.

### Fixed

- Deep inventory/alert keysets now use matching bounds/indexes. Measured warm SQL fixtures are recorded with their scale and limits.
- Initial overview source-clock/stream messages no longer duplicate full read batches and exhaust the default request budget.
- PWA install uses raster icons, and immediate acceptance of an installed update handles the browser's waiting-worker transition safely.
- Mounted Kubernetes profiles pass the closed source-settings startup allowlist and full server composition tests.
- Pinned transitive dependency updates remove the verified HIGH/CRITICAL source-scan findings; exact upstream legal bytes ship in web/native/image packages.
- Go is pinned to `1.26.9`; native scans use executable-aware rootfs analysis and reject missing binary or SBOM coverage, rather than accepting an empty successful report.

### Verification

- Release candidate. Local, browser, deployment, scan and exact tagged artifact results have distinct receipts in the [active evidence plan](docs/implementation-plan.md). Publishing requires complete exact-tag checks, scan completeness, checksums and signed provenance/SBOMs.

## [0.7.0] - 2026-10-17

### Added

- One same-origin Go application image serves the UI, API, health, readiness and
  metrics endpoints; browser routes use a bounded static-asset fallback.
- Compose first-run/restart smoke gate and Helm routing to the unified app
  Service, with bilingual install guidance.

### Limits

- Exact main and tag CI passed all six jobs, including actual Compose
  setup/restart and Helm installation against external TLS PostgreSQL. The
  ingress Service route is an object check; a customer's controller, hostname,
  certificate and real HTTPS edge require deployment-specific probes.
  Native restore and upgrade/rollback constraints have separate receipts.

## [0.6.0] - 2026-10-17

### Added

- Purpose-bound recent authentication and durable, idempotent previews and
  execution records for narrowly scoped Docker and Kubernetes operations.
- Administrator settings for bounded audit retention, history cleanup and safe
  configuration export, plus personal locale and number/date preferences.
- PostgreSQL-backed operation and settings records, forward-only migrations,
  guarded provider writers, and matching English/Persian UI and API contracts.

### Limits

- Local full gate passes. Provider writes stay disabled by default; no live
  operator infrastructure or deployment is claimed.
- Exact tagged disposable Docker and Kubernetes writer integration jobs passed.
  Safe mounted-profile expansion and installation/release gates follow in later
  versions; credentials remain operator-managed references.

## [0.5.0] - 2026-10-17

### Added

- Official versioned Docker and Kubernetes clients behind bounded observation
  transports, a separate mTLS Docker observation proxy, explicit Kubernetes
  namespace authority and separately enabled cluster observation.
- Closed safe container, condition, port, mount-target, label and resource-limit
  metadata with strict storage, contract and browser validation.
- Atomic partition coverage and bounded independent retirement. Optional denied
  kinds preserve other observations; changed operator authority closes old cache
  until fresh coverage publishes. Projected Kubernetes credentials refresh safely.
- Versioned nine-resource/two-environment deterministic fixture with stable facts,
  controlled scenario steps and initial synthetic metric history.
- Explicit isolated deployment/database/directory modes and public read-only guest
  viewing, without manufactured accounts or sessions. Synthetic alert evidence
  persists through the normal engine; outbound configuration and writes are denied.
- Provider, guest, lifecycle and deployment guides in English and Persian, plus
  required real disposable Engine/cluster test jobs.

### Fixed

- Docker CPU uses a prior sample; missing/reset evidence is unavailable. Event
  history is partial unless its unfiltered retained ring proves the requested range.
- Kubernetes optional-kind permissions, previous/container log identity, stable
  bounded log pagination, byte budgets, UID recreation and rolling replica surges.
- Resource identity/detail reads survive unavailable optional health observations.
- Ordinary same-fixture restarts preserve administrator choices; isolated resets
  and fixture upgrades preserve accounts and protected audit history.
- Omitted environments cannot disclose old names through paginated cached reads.
  Current metrics respect their independent collection clock, preserve the last
  valid retained point and label observations older than five minutes as stale.
- Restricted Docker observation profiles pass source-settings startup validation
  and use the same guarded enable/disable flow as other reviewed profiles.

### Limits

- This is a development checkpoint. Stages 6–9 retain guarded actions/settings,
  installation, measured hardening and final release requirements.
- Historical live-provider logs/events remain bounded and explicitly partial
  where upstream retention, permissions or request limits cannot prove coverage.
- Local, browser, real-provider and remote evidence are recorded separately in
  the active plan; test definitions alone do not prove a target deployment.

## [0.4.0] - 2026-10-17

### Added

- Paginated exploration with URL-backed inventory, time, log and topology filters;
  bounded loaded-line search, selection, copy and download, previous-container
  targeting and pause/resume. Source counts use a complete PostgreSQL aggregate.
- Relationship evidence, correct directions, grouping and keyboard graph controls,
  paginated accessible node/edge lists and independent timestamp-based metric series.
- Activity-based session checks use the actual server deadline, bounded requests
  and stale-response fences. Product pages and runtime transport guards are split
  by feature; all production text has English and Persian parity.
- Bilingual exploration guides and current stage evidence.

### Fixed

- Development proxy preserves browser authority and uses the web public origin.
- Source-wide topology and events no longer inherit a first-inventory-page filter;
  empty target reads preserve availability, and bounded selections report partial.
- Health filtering respects denied/partial observations and source capabilities.
- Exact time windows remain stable through pagination; demonstration clock anchors
  include observations at their exclusive upper boundary.
- Rule edits retain event targets and accept fractional thresholds.

### Limits

- This development checkpoint does not complete 1.0. Stages 5–9 retain provider,
  guarded action/settings, installation, performance and final release requirements.
- Log download includes only the loaded, redacted lines (at most 1,000). Graphs
  show at most 200 nodes, with paginated alternatives and explicit loaded-edge bounds.
- Real provider/container/cluster and final assistive-technology acceptance remain
  separate from local browser/DOM and PostgreSQL evidence.

## [0.3.0] - 2026-10-16

### Added

- Covered CPU/memory and unavailable-replica time-weighted windows, observed
  restart increments, complete scoped event evaluation and raw source-outcome
  evidence. Unknown/stale/partial/future evidence never fabricates clear or fire.
- Fenced fresh evaluation claims, continuous pending windows, new episode IDs,
  atomic rule-edit episode closure, and durable idempotent synthetic demo seeding.
- Committed source-scoped alert change replay across restarts, bounded SSE
  snapshots/change metadata, explicit backpressure/reset and browser refetch.
- Optional Matrix `m.notice` delivery through the same guarded HTTPS boundary,
  independent adapter/reference outbox lanes, stable retry bodies and transaction
  IDs, secret-free bilingual status and protected per-lane test delivery.
- Forward migrations 9–10, bounded alert-evidence retention, real PostgreSQL and
  disposable HTTPS regressions, deployment Secret inputs and bilingual operator
  references. The first eight released migrations remain unchanged.

### Limits

This is a development checkpoint; current proof is recorded in the evidence
plan. Full browser, real provider, container/cluster, live operator receiver,
production scale and remaining roadmap gates stay open. Matrix deduplication
assumes stable access-token/device context and transaction ID; timeout can leave
an uncertain accepted message. Source is immutable when replacing a rule; use
a new rule to move source. The replacement repository instruction prohibits push,
so local version/commit/tag does not imply new remote CI or image publication.

## [0.2.0] - 2026-10-13

### Added

- Persistent operator-owned source registry and typed PostgreSQL inventory,
  topology, health, replica, metric and event capture/read ports; migrations 7–8
  extend the immutable six-migration 0.1 baseline.
- Bounded collection jobs, capped provider-neutral aggregate capture, versioned
  generation reconciliation, reconnect backoff and cached reads. Logs remain live
  and bounded; provider bodies and credential values are not persisted.
- Administrator source toggle UI in English/Persian with exact preview,
  two-minute one-use confirmation, current-password `source.update` grant,
  version conflict checks and atomic configuration/grant/confirmation/audit.
- Fair bounded history cleanup, newest-metric protection, unchanged-health
  deduplication, synthetic fixture protection and a separate retain-all audit
  lifecycle. Audit quota/expiry controls remain planned.
- Signed query-bound keysets carrying immutable sort values, a 4,096-byte
  infrastructure cursor ceiling and separate 1,024-byte account cursor input.
- Real PostgreSQL capture/restart/upgrade/keyset/authority/retention regressions,
  reviewed disposable query plans and bilingual observation documentation.

### Corrected

- Cached reads preserve stale/partial/denied/unsupported status by source and
  optional port; an unfinished capture cannot claim a complete fresh estate.
- Repeated event revisions preserve immutable facts and first stored observation
  time. Event text uses the shared credential scrubber.
- Source authorization time is refreshed after request decoding and after the
  PostgreSQL auth lock, preventing an old prepared time from extending expiry.

### Limits

This is a development checkpoint. Namespace-scoped/partial-rights Kubernetes,
restricted production Docker access, operator audit quotas, complete historical
alert semantics and durable alert streams, live browser/provider/container/cluster
proof and the remaining roadmap stages are open. Demo alarm compatibility remains
an explicitly static fixture until the durable alert stage. Exact checks and
remote outcomes are recorded in the active evidence plan; no production claim is
made by source versioning.

Remote follow-up: main and `v0.2.0` workflows passed for implementation
`b8448bf`, including the complete real-PostgreSQL gate, Linux race tests,
image builds, Compose model and Helm gates. This proves the named checks;
container startup, cluster install and live provider/browser proof remain open.

All notable changes to Stackplore will be documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versioned releases will follow [Semantic Versioning](https://semver.org/) once release work begins.

## [Unreleased]

No later roadmap stage is complete.

## [0.1.0] - 2026-10-12

### Added

- Reviewed PostgreSQL-backed read-only baseline with secure local auth, Demo/Docker/Kubernetes adapters, product APIs/pages, bounded SSE, rule management, audit/notification reads and leased webhook delivery. Much of this implementation existed uncommitted at review entry and is integrated after verification.
- Real PostgreSQL auth/product repository parity, concurrency, ownership, migration rollback/drift, outbox, retention and HTTP tests; native backup/restore and session revocation proof on disposable local data.
- Nine-stage completion roadmap, codebase audit, current English/Persian user guides and roadmap, document index, configuration/testing/troubleshooting/upgrade/release guides; document-link and version gates.
- Versioned metadata at 0.1.0, pinned workflow action revisions and real Helm default/setup/cluster/annotation render checks.

### Fixed

- Final-administrator mutation race, migration-before-ownership, ownership loss, query/transaction bounds, undersized pools, outbox commit ordering, digest-key close races and migration-ledger read bounds.
- Invalid read input returning empty success, provider denied/outage mapping, metric reply bounds/completeness, source summary health/count truth and exact resource lookup beyond the first page.
- Bearer/structured secret log masking, repeated Kubernetes container names and per-delivery idle HTTP connection cleanup.
- Mutable frontend source races, direct resource links, URL source/search history, missing metric totals, runtime guards, predicate translations and technical log direction.
- Fresh-install setup environment/Secret gates, Nginx writable pod mounts, chart annotation YAML and forwarded HTTPS, separate edge liveness/readiness and Compose API filesystem/resource limits.
- Native jobs15-minute bound, restore ownership monitoring/public schema scope, archive sync and atomic no-overwrite publication.

### Removed

- Legacy SQLite runtime/migrations/dependencies/licenses and busy-timeout configuration after real PostgreSQL parity and native restore checks. Private runtime key/path protection remains in a focused package. Old development data is not converted automatically.

### Known limits

- This is a development checkpoint. The full 1.0 product is not complete and has no production support promise.
- Persistent discovery/source workflows, correct historical alert evidence/durable alert streams, complete paging/detail/log/topology journeys, namespace fidelity, full demo/guest isolation, guarded actions/settings/cleanup/PWA and release artifacts remain in the roadmap.
- Accepted built-web serving and vendor-client architecture need alignment before 1.0.
- Local PostgreSQL17.11 and Helm3.17.3 proof does not prove containers, browser accessibility/performance, a live provider/receiver, a cluster or a production restore. Linux race/remote CI outcomes are recorded separately in the evidence plan.

Remote follow-up: both main/tag workflows passed for the implementation revision,
including Linux race tests, real PostgreSQL, image builds, Compose model and
chart gates. This does not prove container startup or a cluster install.

## [0.0.0] - Historical foundation record

The entries below preserve the earlier phase snapshot; retired storage and planned-product descriptions are historical, not current support claims.

### Added

- Initial product specification, project guide, and phased delivery plan
- Initial architecture, security, and architecture-decision documentation
- English and Persian project overview documents
- Contribution, conduct, and security policies
- Issue forms and a phase-scoped pull request template
- pnpm workspace with exact Node.js, Corepack, pnpm, and frontend tool pins
- Strict TypeScript and React smoke screen with lint, test, and build checks
- Go API scaffold with a loopback-only listener and terse `/healthz` endpoint
- Root Make, PowerShell, POSIX shell, format, lint, type, test, and build tasks
- Reproducible development bootstrap and environment documentation
- Semantic interface tokens with light, dark, and system theme behavior
- Bundled Inter and Vazirmatn typography with shipped font license notices
- Original replaceable logo, favicon, PWA icon, wordmark, and social preview assets
- Project-owned accessible interface wrappers and an application error boundary
- Responsive route shell with desktop sidebar, top bar, mobile drawer, and
  component showcase
- Paired feature-owned English and Persian catalogs with exact parity,
  placeholder, and plural-form checks
- Persisted runtime language switching with pre-paint document language and
  direction resolution
- Locale-aware number, Persian-calendar date, and plural formatting foundations
- Direction-aware shared primitives, technical-text isolation, and complete
  bilingual shell copy
- Provider-neutral Go domain contracts with stable versioned identifiers,
  bounded validation, typed provider outcomes, and focused provider ports
- Canonical OpenAPI 3.1 schema foundation under `/api/v1` with sealed
  transport models and paths added only with tested runtime handlers
- Contract-derived TypeScript transport types plus a small same-origin browser
  client with safe problem parsing and request-ID propagation
- Reproducible contract policy, derived-type drift, client test, and root
  verification tasks
- Strict startup configuration with canonical origin, listener, trusted-proxy,
  metrics-network, logging, timeout, size, concurrency, and rate-limit bounds
- Structured redacting process logs, safe request IDs and problems, fixed
  security headers, panic containment, and bounded buffered responses
- Terse `/healthz` and `/readyz` probes, origin-and-network-guarded
  low-cardinality `/metrics`, and a deliberately closed
  `/api/v1/system/readiness` route
- Accepted-connection and in-flight bounds, per-client rate limiting for
  non-operational requests, request deadlines, and signal-driven graceful
  shutdown with a forced-stop ceiling
- The first implemented OpenAPI path and reproducibly derived browser error
  types for its closed Phase 5 behavior
- Pure-Go SQLite storage with WAL, foreign keys, a bounded busy timeout,
  exclusive process ownership, checked embedded migrations, and database-backed
  readiness
- Strict indexed schema for installation, identity, source, observation,
  alert, notification, and audit state plus bounded non-audit retention helpers
- Domain-owned metric, event, and audit repository ports with atomic bounded
  SQLite adapters and transaction handling
- Local operator command for live SQLite online backup and offline,
  integrity-checked restore with schema upgrade and restored-session revocation
- Fail-closed restore markers, maintenance locking, private local-path checks,
  second-process coverage, and a platform-aware backup and restore procedure
- Atomic first-run administrator setup with permanent closure and a short-lived,
  one-use operator proof when setup is exposed beyond loopback
- Versioned Argon2id credentials, non-enumerating durable login throttles,
  opaque server-side sessions, exact-origin CSRF checks, expiry, rotation, and
  revocation
- Administrator and viewer authorization, one-use recent-auth grants,
  final-administrator protection, password rotation and reset, and audited
  local account recovery
- Canonical authentication and user-administration HTTP contracts, derived
  browser types, setup and login screens, session-aware navigation, and a
  responsive bilingual user-management interface

### Historical project status

- The repository contains the Phase 7 local account, session, authorization,
  and user-management flows; the Phase 6 storage foundation; the Phase 5
  service foundation; provider-neutral domain and contract foundations; and a
  runnable bilingual application shell with API, browser-client, web,
  contract, and locale checks. The versioned API has protected authentication,
  user-administration, and system-readiness paths but no product data workflow.
- Product workflows, provider integrations, container images, deployment
  packages, a demo, and a versioned release do not exist yet.
