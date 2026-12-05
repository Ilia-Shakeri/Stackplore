# Stackplore 2.0.0-alpha.8.19 hosted evidence

Tag `v2.0.0-alpha.8.19` identifies source
`83f3cee3ec9db5469d1653d71fee76afa3fdc2b7`.
All eight [source jobs](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46884848530)
passed, including active Compose and Helm installation checks.

## Public release

All eight [exact-tag jobs](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46888524103)
passed. The [signed prerelease](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v2.0.0-alpha.8.19)
has 39 assets and release ID `466364949`.
The [publication workflow](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46888523974)
built and scanned the source, archives and images. An
[independent hosted run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46894547986)
downloaded the published Linux amd64 and PostgreSQL archives, verified
checksums and provenance, and started the application in guest and normal
modes. The verified SHA-256 values were

- Linux amd64 archive `118e236e247809e55402322ad5f4aa799bb38790eb1bd9477b074d0183e12d3c`.
- PostgreSQL archive `95ae75143a65edb7352be1e8d922a00e0eda868e9079f0c03b8863b1fdd42b09`.

## Load with three dedicated processor CPUs

Each host used the same CPU allocation in both modes. The processor used
three logical CPUs, leaving one separate logical CPU for the application,
PostgreSQL and browser. Each run completed both languages and all 160
comparison reads. The enabled reads finished during actual generation.
The end-to-end limit was 10 percent above the feature-off p95.

- AMD EPYC 9V74, 105 ms off and 66 ms on end to end. API p95 was 31 ms off
  and 43 ms on. The end-to-end gate passed. [Hosted run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46884792567).
- Intel Xeon Platinum 8370C, 54 ms off and 84 ms on end to end. API p95 was
  34 ms off and 55 ms on. The end-to-end gate failed. [Hosted repeat](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46887332714).

Capacity acceptance stays open. The earlier two-core attempts hit the
Persian processor deadline. [Stage 9 attempt trail](../../v2/stage9-preparation.md).

## One-hour read and interface soak

The [hosted soak job](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46884848512/job/143499587794)
passed on the same source revision in 3,600,022 ms. It completed 100 of 100
clear/reopen cycles, 8,000 reads and 200 health checks. The highest per-cycle
read p95 was 191 ms. The actual application, PostgreSQL and pinned processor
were running during the read and interface workload. Sustained active
generation and process restart are outside this soak's scope.
[Machine-readable receipt](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46884848512/artifacts/15617867542).

## Lifecycle

All 100 exact-source cycles passed on ten hosted runners. Each cycle
tested status replay, cancellation, graceful restart and abrupt recovery.
The slowest cancellation closed the processor connection in 718 ms.
The slowest abrupt recovery took 31.058 seconds.
[Hosted matrix](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46888175454),
[aggregate receipt](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46888175454/artifacts/15606099421).

## فارسی

دوام یک‌ساعتهٔ خواندن و رابط با ۱۰۰ چرخه، ۸٬۰۰۰ خواندن و ۲۰۰ بررسی سلامت پاس شد. هر صد چرخهٔ مستقل بازیابی و اتصال دوباره هم پاس شد. آزمون بار روی AMD از
۱۰۵ به ۶۶ میلی‌ثانیه رسید و پاس شد. اجرای دوباره با همان کد روی Intel
از ۵۴ به ۸۴ میلی‌ثانیه رسید و رد شد. افت خواندن API در هر دو ثبت شد.
پذیرش بار، ارزیابی مستقل و پایلوت هنوز بازند.
