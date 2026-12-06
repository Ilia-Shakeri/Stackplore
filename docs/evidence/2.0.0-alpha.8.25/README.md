# Stackplore 2.0.0-alpha.8.25 hosted evidence

Tag `v2.0.0-alpha.8.25` identifies source
`e5bf7680a04e669d60dc838e2c0ea4755452e254`.
The interface checkpoint includes the chart time axis, stable dashboard
refresh, stale source recovery, document paging and keyboard focus changes.
[Product review and per-change runs](../../product-review.fa.md).

## Public preview

All eight [source jobs](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47493814874)
and all eight [exact-tag jobs](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47496226715)
passed. The [release workflow](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47496226703)
built, scanned, signed and published [39 public assets](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v2.0.0-alpha.8.25).
The independent [download and Linux amd64 startup](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47498705655)
verified the public checksums and provenance and started guest and normal
modes with the published PostgreSQL image. Verified SHA-256 values:

- Linux amd64 archive `5034904dc103ae9bf78e6c11ed4ee3b7a2db4a8a7034690d27697fd55af2b1ee`
- PostgreSQL archive `99bc7900d1b1a30d23cf3108b8678925510eeee046e3e4b366be6a28a9c4737d`

The capacity gate still failed in the separately scoped
[alpha.8.20 work](../2.0.0-alpha.8.20/README.md) and the
[isolated-client Intel experiment](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47494289538).
[Stable acceptance checklist](../../v2/stable-release-checklist.md).

## فارسی

این پیش‌انتشار پنج اصلاح رابط را دارد. هشت کار منبع و هشت کار تگ پاس شدند.
هر ۳۹ فایل انتشار عمومی ثبت شد. بررسی مستقل، هش و منشأ آرشیوهای عمومی را
تطبیق داد و راه‌اندازی مهمان و عادی را روی Linux amd64 آزمود.
پذیرش ظرفیت Intel، ارزیابی مستقل پاسخ و پایلوت هنوز بازند.
