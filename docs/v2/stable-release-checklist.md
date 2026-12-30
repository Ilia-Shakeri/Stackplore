# Version 2 release acceptance

Apply [Level A](../adr/0027-release-acceptance.md) to 2.x candidates and
stable releases. Bind each result to its source SHA, version and corpus digest
where applicable. For downloads, record the tag, release ID and archive SHA-256.
Obtain [explicit approval](../adr/0026-integration-releases.md) before a
candidate, a merge to `main` or a stable release. Record outstanding
independent review and pilot work in every 2.x release note.

For the 2.x workload, use the [absolute limits](stage9-preparation.md#current-workload-rule)
and publish the off, idle and active p95 values. The balanced profile missed
the former 10% limit on both [Intel](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52502480901)
and [AMD](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52506918015).
The earlier measurements below keep their original verdicts.

Stable 3.0 also requires Level B, with 200 pairs, 1,000 adversarial cases,
a sealed holdout, two independent reviewers, at least 95% grounding and 95%
correct abstention per language, and a real pilot. These checks remain open.

| Evidence | Work to verify | Current status |
| --- | --- | --- |
| Quality and security | Require at least 60 distinct English/Persian pairs and 200 adversarial cases. Verify every automated case, every security-critical check and the validity and authorization of every citation. Review telemetry and new policy/runtime coverage. | [Candidate measurements](evaluation.md#measuring-all-60-public-scenarios) cover 60 pairs. The seed retains its original 12. Verify assertion outcomes, authorization and all 200 adversarial cases separately. |
| Installed app | Test native, Compose and Helm with the feature off and on. Record engine/profile, access restrictions, provider coverage, quotas, stop switch and graceful cleanup. | Hosted Compose and Helm passed with the feature off and with the profile enabled during a processor outage at `6014a27`. Real processing passed outside the installed containers. Hosted Compose and Helm both passed active processing at 3509352. The alpha.8.17 jobs passed both installations with fully qualified processor image references. Both active installation checks passed again on the [alpha.8.19 tag](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46888524103). Earlier Helm lookup failures remain in the Stage 9 record. Pilot evidence is pending. |
| Upgrade and recovery | Verify the matching archive and backup, each interrupted upgrade boundary, rollback to a separate target and current-schema restore. Check the expected restore generation and old-session revocation. | The branch-built Linux archive at `3472da6` passed the interruption before migration 18 commit, upgrade, rollback and schema 22 restore. The alpha.8.12 branch-built Linux archive repeated the migration 18 and schema 22 checks successfully. The alpha.8.17 Linux amd64 rehearsal passed every pending pre-commit boundary from migration 18 through 22, plus upgrade, rollback and current-schema restore. The published archive digest matches the rehearsal archive. |
| Load and lifecycle | Match CPU allocation, database and workload for the off/on comparison. Record p95, waits and memory. Complete the 60-minute test and 100 real cancel/reconnect/restart cycles. | At `3472da6`, the one-hour read/interface soak and 100 real transport cycles passed. The alpha.8.5 tag at `6014a27` measured 32/57 ms off/on, outside the limit. An alpha.8.6 run at eda5601 measured 47/70 ms with disjoint CPU sets and also missed the limit. Alpha.8.10 measured 44/60 ms and alpha.8.13 measured 28/36 ms. Both missed the ceiling. The alpha.8.16 attempt measured 25/36 ms and also missed the ceiling. Bilingual browser reconnect passed at dab57a7. The alpha.8.6 one-hour rerun completed 100 interface cycles and all 8,000 reads. The alpha.8.11 hosted matrix passed all 100 cancellation, replay, graceful restart and abrupt restart cycles. Both alpha.8.18 load attempts lacked a complete result after the Persian deadline. The alpha.8.19 lifecycle rerun passed 100/100, and its separate one-hour read and interface soak completed 100 cycles, 8,000 reads and 200 health checks. Its worst per-cycle read p95 was 191 ms. Its three-core load measurements were 105/66 ms on AMD and 54/84 ms on Intel. The Intel run missed the 10% ceiling. API-only p95 increased in both runs. See the [capacity receipts](../evidence/2.0.0-alpha.8.19/README.md). See the Stage 9 evidence for exact timings. |
| Pilot for stable 3.0 | Record the opted-in environment, supported providers, profile settings, limits, both desktop languages, recovery and operator sign-off. | No opted-in pilot or sign-off is available. |
| Release candidate and stable | Freeze support scope and operational docs. Verify CI, signed provenance, vulnerabilities and licenses for each source. Test the actual stable downloads independently, including native recovery on the declared platforms. | Hosted verifiers passed against the published alpha.8.19 Linux amd64 archive and PostgreSQL image, including checksums, provenance and native startup in guest and normal modes. See the [release evidence](../evidence/2.0.0-alpha.8.19/README.md). Release candidate and stable artifact acceptance are pending. |

## December 5 follow-up

The [published alpha.8.20](../evidence/2.0.0-alpha.8.20/README.md)
passed exact-tag browser, Compose, Helm, package and independent Linux
amd64 startup checks. On Intel Xeon 6975P-C the exact tagged source
measured 48 ms off and 67 ms busy. The separate browser-core experiment
on that processor measured 28 ms off and 43 ms busy. Both failed the
unchanged 10 percent gate. The two one-hour read and interface soaks
completed across the recorded development revisions. The 100-cycle real
lifecycle matrix passed on the replay change. Independent response quality,
capacity, pilot and stable artifact evidence remain open.

- [Exact alpha.8.20 Intel load](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47490282843)
- [Isolated-client Intel load](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47494289538)
- [Lifecycle matrix](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47489147281)
- [Read and interface soak with replay change](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47489482839)

The five interface corrections have individually passed full source CI
and have matching preview tags from `v2.0.0-alpha.8.21` through
`v2.0.0-alpha.8.25`. See the [review follow-up](../product-review.fa.md)
for each run. Their successful source tests do not change the capacity
or independent acceptance gates above.

The Intel Xeon 6975P-C follow-up at `583f97b` collected all planned
reads and measured 22 ms feature off and 40 ms during active generation.
The API measured 11 ms and 20 ms respectively. This failed the unchanged
10 percent gate. The worker transaction changes and CPU environment
diagnostics are evaluated against the same workload and threshold.
[Follow-up load](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47516944924).

The three-CPU follow-up on Intel Xeon Platinum 8573C at `307c98d`
measured 63 ms off and 68 ms generating, a 7.94 percent increase below
the 10 percent ceiling. All 80 busy reads overlapped active generation
and both languages passed. API handler p95 was 35 ms off and 44 ms busy.
The different Intel model and the 124 ms enabled-idle diagnostic warrant
keeping the 6975P-C repeat open. [Full receipt](../evidence/2.0.0-alpha.8.28/README.md).

The one-thread `read-priority` experiment at `25c5278` passed the specified
feature-off/active capacity gate on Intel Xeon 6975P-C. End-to-end p95 was
29 ms off and 27 ms busy with full overlap. The separate enabled-idle
diagnostic measured 24/27 ms and exceeded 10 percent. At that checkpoint
the supported installation profile, independent review and pilot were
outstanding. [Exact receipt](../evidence/2.0.0-alpha.8.31/README.md).

Both new one-hour soak jobs passed. On `583f97b` and `307c98d`, each
completed 100 cycles, 8,000 reads and 200 health checks with the application,
PostgreSQL and processor running. The worst cycle read p95 values were
211 ms and 139 ms respectively. [Soak receipts](../evidence/2.0.0-alpha.8.28/README.md#one-hour-read-and-interface-soak).

The alpha.8.32 exact-tag foreground-priority run on Intel Xeon 6975P-C
measured 36 ms off and 25 ms active, below the 10 percent ceiling.
A balanced allocation on the same model measured 23/50 ms and failed.
A separate one-hour soak on the alpha.8.32 browser capture source passed
100 cycles, 8,000 reads and 200 health checks. The corresponding public
alpha.8.32 archive and PostgreSQL image passed independent checksums,
provenance and native Linux amd64 startup.
[Alpha.8.32 receipts](../evidence/2.0.0-alpha.8.32/README.md).

## December 6 frontend checkpoint

The balanced load run from `fa758a9` used four logical CPUs on an AMD EPYC
9V74. The English path completed 80 reads in each state, with full busy
overlap. End-to-end p95 was 32 ms off, 34 ms idle and 43 ms generating.
The 34.38 percent off-to-active increase exceeded the 10 percent ceiling.
The Persian incident path hit its 40-second processor deadline. The full
bilingual gate failed before emitting a formal workload verdict.
[Hosted run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47638832503) · [Sanitized load receipt](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47638832503/artifacts/15983567683)

The read-priority run at `eae0602` used a different runner, an AMD EPYC
9V45 with four logical CPUs and two visible SMT cores. The processor used
one thread on CPU 0, the API and PostgreSQL CPUs 1–2, and Chromium CPU 3.
End-to-end p95 was 56 ms off, 124 ms enabled idle and 26 ms generating.
The API measured 13, 27 and 19 ms. The end-to-end comparison met the
10 percent gate. It completed 80 reads per state, all busy reads
overlapped one real generation, and both signed browser languages passed.
The result applies to the reported allocation. The independent quality
review and field pilot remain open.
[Hosted run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47641124952) · [Read-priority receipt](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47641124952/artifacts/15984447694)

The one-hour soak from `fa758a9` passed on Intel Xeon Platinum 8573C.
It ran for 3,600,016 ms, completed 100 interface cycles, 8,000 reads and
200 health checks, and cleared 100 views. The worst cycle read p95 was
164 ms. The application, PostgreSQL and processor remained running.
This run measured sustained reads and interface resets. [Soak receipt](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47638832503/artifacts/15985602914)

## December 29 follow-up

[Preview 8.37](../evidence/2.0.0-alpha.8.37/README.md) passed independent
Linux startup, exact-tag verification, lifecycle and the separate read soak.
The next [balanced run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52388182387)
on Intel Xeon 6975P-C at `26df3e4` measured 21 ms off and 30 ms active
across 160 reads with full overlap. This exceeds the 10% ceiling.
Keep independent evaluation, pilot and stable artifact acceptance open.

## December 30 follow-up

[Preview 8.44 installation](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52694998627)
and [recovery](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52695337337)
passed with matching Linux archive digests. Repeat both on the release source.
The [8.45 workload](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52700715309)
passed the absolute limits with 28/47/30 ms p95 off/idle/active. The
one-hour run completed 8,000 reads and 200 health checks. Its separate
98 to 126 ms idle-to-active comparison missed the former 10% limit.
The [8.45 measurements](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52700715455)
missed one required reference in English and three in Persian. Check all
findings in the [technical report](evaluation.md#reading-the-level-a-report)
before requesting approval.

## Release receipt

The release owner should record the following fields for each acceptance row.
An exact failed, blocked or skipped outcome belongs in the record alongside the
later attempt.

- Source SHA, tag if present, run URL and outcome.
- Rehearsal scope, OS, architecture and resource bounds. For a profile, record
  its pinned engine/build, model and settings plus observed counts and failures.
- For a downloaded archive, release ID, file name, SHA-256, provenance result
  and native startup or recovery outcome. Use the [release verification guide](../operations/release.md).
- For reviewed quality, corpus and rubric revisions, denominators,
  independently recorded reviewers' outcomes and holdout handling.
- For a pilot, documented environment opt-in, roles, operator sign-off and open
  issues. Keep credentials and identifying customer data out of public receipts.

Run signed-package verification against the tag before publication. After
publication, obtain a fresh independent receipt for the actual stable files and
verify the documentation commit in its own hosted run. Keep earlier source and
artifact receipts attached to their original versions.

## فارسی

طبق [تصمیم ۲۷](../adr/0027-release-acceptance.md)، سطح A برای نسخه‌های ۲
دست‌کم ۶۰ جفت سناریو، ۲۰۰ آزمون خصمانه، قبولی همهٔ آزمون‌های خودکار و
امنیتی بحرانی و استنادهای معتبر و مجاز می‌خواهد. حدهای مطلق بار ملاک‌اند.
شکست پروفایل متوازن در برابر سقف قبلی ۱۰٪ باید در گزارش بماند. در یادداشت
انتشار بنویسید که داوری مستقل و اجرای آزمایشی واقعی هنوز انجام نشده‌اند.
این دو شرط برای انتشار پایدار ۳٫۰ لازم‌اند.

رسید هر آزمون را به شناسهٔ کد و هش فایل دریافت‌شده پیوند دهید.
جدول بالا وضعیت ارزیابی، نصب، ارتقا،
بار، دوام و پایلوت را نشان می‌دهد. برای فایلِ پایدار، امضا و هش را طبق
[راهنمای انتشار](../operations/release.fa.md) بررسی کنید و تستِ اجرا و
بازیابی را روی همان فایلِ دانلودشده ثبت کنید. پذیرش پایلوت به محیط
داوطلب و تأیید بهره‌بردار نیاز دارد. نتیجهٔ ناموفق یا اجرا نشده در
کنار تلاشِ بعدی در رسید می‌ماند.
