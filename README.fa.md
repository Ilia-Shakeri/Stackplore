<div dir="rtl">

<img src="apps/web/public/brand/stackplore-pwa-192.png" alt="Stackplore" width="88">

# Stackplore

پایش و بررسی رخدادهای زیرساخت روی سرور خودتان.

[English](README.md) · [راهنمای تصویری](docs/user-guide.fa.md) · [فهرست مستندات](docs/README.md) · [انتشارها](https://github.com/Ilia-Shakeri/Stackplore/releases)

Stackplore فهرست منابع Docker و Kubernetes، نقشهٔ ارتباط‌ها، سلامت، سنجه‌ها، رخدادها و هشدارها را در یک رابط وب نشان می‌دهد. تیم از نشانهٔ خطا به منبع و شاهد همان رخداد می‌رسد. رابط فارسی و انگلیسی، تم روشن و تیره و حالت مهمان با دادهٔ ساختگی دارد.

[![صفحهٔ پایش در حالت تیره با نمودار مصرف پردازندهٔ ۹ منبع نمایشی در یک ساعت](docs/images/preview/monitoring-fa.png)](docs/user-guide.fa.md)

*پیش‌نمایش نسخهٔ ۲ · این تصویر از حالت مهمان با داده‌های ساختگی در [اجرای مرورگر Chromium](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52700715407) ثبت شده است. برای دیدن همین نمودار، در صفحهٔ «پایش» گزینهٔ «پردازنده» را انتخاب کنید.*

## کارهایی که می‌توانید انجام دهید

| بخش | کاربرد |
| --- | --- |
| منابع و توپولوژی | منابع را با محیط و منبع فیلتر کنید، رابطه‌های دیده‌شده را بخوانید و جزئیات را باز کنید. |
| پایش و هشدار | سلامت، نمونه‌های موجود، وضعیت اعلان و نتیجهٔ تحویل را ببینید. در پیش‌نمایش نسخهٔ ۲، چیدمان داشبورد را تنظیم کنید. |
| بررسی رخداد | زمان، رخدادها و شاهدهای مجاز را کنار هم بگذارید. Smart Assistant و Smart Analysis در پیش‌نمایش نسخهٔ ۲ به‌صورت اختیاری فعال می‌شوند. |
| مدیریت | منبع، حساب، ثبت رویداد مدیریتی و سیاست نصب را بررسی کنید. عملیات مجازِ تغییر زیرساخت به نقش، پیش‌نمایش و تأیید صریح نیاز دارد. |

پوشش، مجوز و عملیات قابل اجرا در Docker و Kubernetes فرق دارد. مسیر معمول بررسی، دادهٔ مشاهده‌شده را می‌خواند. دادهٔ کهنه، ناقص یا خارج از مجوز با وضعیت خودش نمایش داده می‌شود. [راهنمای Docker](docs/docker-provider.fa.md) · [راهنمای Kubernetes](docs/kubernetes-provider.fa.md) · [عملیات کنترل‌شده](docs/operations/guarded-actions.fa.md)

## انتخاب نسخه

| مسیر | نسخه | شاهد |
| --- | --- | --- |
| پایدار | [۱٫۰٫۳](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v1.0.3)، طرح پایگاه دادهٔ ۱۷ | صحت فایل‌های عمومی مستقل بررسی شده است. [رسید انتشار](docs/evidence/1.0.3/README.md) |
| پیش‌نمایش نسخهٔ ۲ | [۲٫۰٫۰ آزمایشی ۸٫۳۷](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v2.0.0-alpha.8.37)، طرح ۲۲ | تست مرورگر، نصب فعال Compose و Helm، و اسکن بسته‌ها پاس شدند. فایل‌های انتشار امضا دارند. [رسید انتشار](docs/evidence/2.0.0-alpha.8.37/README.md) |

پذیرش نسخهٔ ۲ پایدار هنوز باز است. در آزمون ۸٫۳۲ روی Intel Xeon 6975P-C، تخصیص با اولویت درخواست از سقف بار عبور نکرد. تخصیص متوازن از سقف گذشت. ارزیابی مستقل پاسخ و پایلوت هم بازند. در هر نصب باید مجوز منبع، تحویل اعلان، بازیابی و ظرفیت همان محیط جداگانه بررسی شوند. [چک‌لیست نسخهٔ پایدار](docs/v2/stable-release-checklist.md) · [شواهد بار و استقرار](docs/v2/stage9-preparation.md)

## شروع با Compose

این مسیر نسخهٔ پایدار را از منبع می‌سازد و وب را روی نشانی محلی باز می‌کند. Git، Docker با Compose نسخهٔ ۲ و دسترسی به ورودی‌های ساخت لازم است.

</div>

~~~sh
git clone --branch v1.0.3 --depth 1 https://github.com/Ilia-Shakeri/Stackplore.git
cd Stackplore
cp deploy/compose.env.example .env
~~~

<div dir="rtl">

۱. در PowerShell برای کپی از `Copy-Item deploy/compose.env.example .env` استفاده کنید. گذرواژهٔ قوی پایگاه داده را در `.env` بگذارید و شکل URL-encoded همان مقدار را در `STACKPLORE_COMPOSE_DATABASE_URL` وارد کنید.

۲. در همان پوسته، کد موقت راه‌اندازی مدیر و زمان پایان اعتبارش را بسازید. [دستورهای PowerShell و POSIX](docs/operations/account-recovery.fa.md)

</div>

~~~sh
docker compose up --build -d
docker compose ps
~~~

<div dir="rtl">

۳. پس از آماده‌شدن سرویس و پایگاه داده، `http://localhost:8080/setup` را باز کنید. با کد موقت، مدیر اول را بسازید. هر دو متغیر موقت را از پوسته پاک کنید و سپس `docker compose up -d --force-recreate api` را اجرا کنید. وارد شوید و راهنمای منبع موردنظر را دنبال کنید.

۴. برای توقف، `docker compose down` را اجرا کنید. حجم‌های پایگاه داده و کلید برنامه باقی می‌مانند. برای پشتیبان و ارتقا، هر دو را طبق راهنما حفظ کنید.

برای دیدن رابط با دادهٔ ساختگی از [دموی جدا](docs/demo.fa.md) استفاده کنید. برای TLS، Helm، بستهٔ آماده یا پایگاه دادهٔ موجود، مستندات تگ انتخابی را بخوانید. [راهنمای نصب ۱٫۰٫۳](https://github.com/Ilia-Shakeri/Stackplore/blob/v1.0.3/docs/operations/deployment.fa.md) · [ارتقا و بازگشت](docs/operations/upgrade-rollback.fa.md) · [بررسی بستهٔ انتشار](docs/operations/release.fa.md)

[تصاویر تازهٔ داشبورد دسکتاپ در دو پوسته](docs/user-guide.fa.md#پایش-و-داشبورد)
نمودارهای نسخهٔ آزمایشی ۲ را نشان می‌دهند.

## مستندات

| کار | راهنما |
| --- | --- |
| آشنایی با محصول و رابط | [معرفی محصول](docs/product-introduction.fa.md) · [راهنمای تصویری](docs/user-guide.fa.md) |
| اتصال منبع، هشدار و حساب | [تنظیم منبع](docs/observations.fa.md) · [هشدار و اعلان](docs/alerts-notifications.fa.md) · [تنظیمات](docs/settings.fa.md) |
| نصب و نگهداری | [فهرست راهنماهای اپراتور](docs/README.md#install-and-operate) · [عیب‌یابی](docs/operations/troubleshooting.fa.md) |
| توسعه و اتصال نرم‌افزار دیگر | [معماری](docs/architecture.md) · [قرارداد HTTP](contracts/openapi.yaml) · [مشارکت](CONTRIBUTING.md) |
| وضعیت انتشار و کارهای باقی‌مانده | [تغییرات نسخه‌ها](CHANGELOG.md) · [دفتر نسخهٔ ۲](docs/v2/implementation.md) · [گزارش بازبینی محصول](docs/product-review.fa.md) |

## پشتیبانی و مجوز

برای خطای معمول، [گزارش GitHub](https://github.com/Ilia-Shakeri/Stackplore/issues/new) را با نسخه، روش استقرار، نتیجهٔ مورد انتظار و گام‌های بدون دادهٔ خصوصی ثبت کنید. برای آسیب‌پذیری از [مسیر گزارش خصوصی](SECURITY.md) استفاده کنید. رمز، دادهٔ مشتری و محتوای پشتیبان را در گزارش عمومی نگذارید.

مجوز Stackplore [Apache 2.0](LICENSE) است. مجوزهای اجزای همراه در [اعلامیه‌های شخص ثالث](THIRD_PARTY_NOTICES.md) آمده‌اند.

</div>
