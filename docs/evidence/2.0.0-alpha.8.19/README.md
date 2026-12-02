# Stackplore 2.0.0-alpha.8.19 hosted evidence

Tag `v2.0.0-alpha.8.19` identifies source
`83f3cee3ec9db5469d1653d71fee76afa3fdc2b7`.
All eight [source jobs](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46884848530)
passed, including active Compose and Helm installation checks.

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

## Lifecycle

All 100 exact-source cycles passed on ten hosted runners. Each cycle
tested status replay, cancellation, graceful restart and abrupt recovery.
The slowest cancellation closed the processor connection in 718 ms.
The slowest abrupt recovery took 31.058 seconds.
[Hosted matrix](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46888175454),
[aggregate receipt](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46888175454/artifacts/15606099421).

## فارسی

هر صد چرخهٔ بازیابی و اتصال دوباره پاس شد. آزمون بار روی AMD از
۱۰۵ به ۶۶ میلی‌ثانیه رسید و پاس شد. اجرای دوباره با همان کد روی Intel
از ۵۴ به ۸۴ میلی‌ثانیه رسید و رد شد. افت خواندن API در هر دو ثبت شد.
پذیرش بار، ارزیابی مستقل و پایلوت هنوز بازند.
