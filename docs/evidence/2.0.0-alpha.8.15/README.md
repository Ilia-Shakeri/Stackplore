# Stackplore 2.0.0-alpha.8.15 published evidence

The public prerelease identifies source
`47c9bbdd7b1b524d5886483e24181f911feb6c9e` and release ID `466284410`.
All 39 release assets were present. All execution ran on GitHub Actions.
[Public release](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v2.0.0-alpha.8.15).

- All eight source verification jobs passed. [Source workflow](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46877442443).
- All eight exact-tag checks passed, including active installed processing
  in Compose and Helm. [Tag workflow](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46877515825).
- The package was built, scanned, signed and published. [Release workflow](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46877515811).
- A separate run downloaded and checked the published signed manifest,
  Linux amd64 archive and PostgreSQL image. It verified guest and normal
  startup and stopped its database fixture. [Published runtime check](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46883134526).

The Linux amd64 archive SHA-256 was
`86d8536b5ea6d032b81612abd78e139b9774f7b2ba84751eb3ff7bbf6ce1dfc5`.
The PostgreSQL image archive SHA-256 was
`73dc33b03fd57104bd718674687d9706ec55ca60404fb33773da8115dcaafe55`.

## فارسی

این پیش‌انتشار ۳۹ فایل دارد. یک اجرای جدا فایل نصب لینوکس و تصویر
پایگاه داده را از همان پیش‌انتشار گرفت، هش و امضا را سنجید، و برنامه
را در حالت مهمان و کاربر واردشده بالا آورد. شرط بار و پذیرش پایلوت
در [فهرست نسخهٔ پایدار](../../v2/stable-release-checklist.md) باز است.
