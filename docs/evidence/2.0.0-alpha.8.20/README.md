# Stackplore 2.0.0-alpha.8.20 hosted evidence

The immutable tag `v2.0.0-alpha.8.20` identifies
`f674659c8c40fc41d7af45a63c342b6c74c5a984`. All eight source jobs and all eight
exact-tag jobs passed. [Source CI](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47490238244) · [Exact-tag CI](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47491758881)

## Public release

Signed publication passed. The public prerelease has 39 assets and release ID
`470120194`. An independent hosted run downloaded the public Linux amd64 and
PostgreSQL archives, verified checksums and provenance, and started the
application in guest and normal modes. [Signed publication](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47491758787) · [Public release](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v2.0.0-alpha.8.20) · [Independent run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47494817019) · [Artifact 15922307116](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47494817019/artifacts/15922307116) · [Artifact 15922312168](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47494817019/artifacts/15922312168)

Verified SHA-256 values

- Linux amd64 archive `43d1ae9c4f48e669ff533650d519457e2ec3ec47b3e74d7871643ae4d3a67908`
- PostgreSQL archive `5ce5615af88c69a5f14ee79de3eaa04a29a1fab8593a7981b0a722f8489f060c`

## Intel load

The exact-source load on Intel Xeon 6975P-C exceeded the 10 percent p95
limit. End-to-end p95 rose from 48 ms with the feature off to 67 ms during
processing. API p95 rose from 23 ms to 37 ms. The English comparison completed
80 reads with the feature off and 80 busy reads, all overlapping real generation
in the busy group. The Persian processor journey passed separately. Capacity
acceptance remains open. [Exact-source load](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47490282843) · [Earlier attempts and results](../../v2/stage9-preparation.md)

## Lifecycle and soak

The application-equivalent source `699da924ccf7c90d45083c1289319cd0b9c7945e`
passed 100 real lifecycle cycles covering replay, cancellation, graceful restart
and abrupt recovery. Its separate one-hour read and interface soak passed with
100 cycles, 8,000 reads, 200 health checks and a worst per-cycle read p95 of
153 ms. The earlier source `868dc391e18fd1c28d1b2fd7ab912d1ccf25a688` also passed
a separate soak with the same counts and a worst per-cycle p95 of 192 ms.
Each result remains tied to its tested source.
[Lifecycle](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47489147281) · [699da92 soak](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47489482839) · [868dc39 soak](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47487660020)

## فارسی

هر هشت کار منبع و تگ پاس شد. انتشار امضاشده ۳۹ فایل دارد. بررسی مستقل، آرشیوهای
عمومی و اجرای مهمان و عادی را تأیید کرد.

روی Intel Xeon 6975P-C، تأخیر p95 مسیر کامل از ۴۸ به ۶۷ میلی‌ثانیه و p95
خود API از ۲۳ به ۳۷ رسید. آزمون بار از حد ۱۰ درصد گذشت و رد شد. دور زمان‌دار
انگلیسی ۸۰ خواندن در هر حالت داشت و همهٔ خواندن‌های حالت فعال هم‌زمان با
پردازش واقعی بودند. مسیر پردازش فارسی جداگانه پاس شد.

کد هم‌ارز برنامه هر ۱۰۰ چرخهٔ بازیابی و لغو را گذراند. آزمون دوام همان کد
۱۰۰ چرخه، ۸٬۰۰۰ خواندن و ۲۰۰ بررسی سلامت داشت. بیشترین p95 خواندن در یک
چرخه ۱۵۳ میلی‌ثانیه بود. برای اجرای جدا روی کد پیشین این مقدار ۱۹۲ بود.
پذیرش ظرفیت، ارزیابی مستقل و پایلوت بازند.
