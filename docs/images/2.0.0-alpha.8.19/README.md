# Stackplore version 2 preview screenshots

These eight PNGs come from Chromium on GitHub Actions for tag `v2.0.0-alpha.8.19`, source `83f3cee3ec9db5469d1653d71fee76afa3fdc2b7`. The checked-in PNGs are byte-for-byte copies of the selected test outputs. [Exact-tag run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46888524103) · [Published release](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v2.0.0-alpha.8.19)

| Files | Fixture and scope | Source |
| --- | --- | --- |
| `overview-{en,fa}-1280-dark.png` | Guest desktop overview in dark mode. The checkout incident and all observed resources are synthetic. | [Browser evidence artifact](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46888524103/artifacts/15610595986) |
| `topology-{en,fa}-1280-light.png` | Guest desktop topology in light mode, with observed relationships from the same synthetic fixture. | [Browser evidence artifact](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46888524103/artifacts/15610595986) |
| `command-palette-{en,fa}-1280-dark.png` | Guest desktop navigation in dark mode. Normal role and source access can change available items. | [Browser evidence artifact](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46888524103/artifacts/15610595986) |
| `dashboard-{en,fa}-1280-light.png` | Monitoring dashboard region in light mode, captured from an isolated normal-mode administrator fixture. The hosted check hid one panel, restored all five and captured the region at a 1280-pixel viewport. | [Workspace interface artifact](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46888524103/artifacts/15609613376) · [Test source at the tag](https://github.com/Ilia-Shakeri/Stackplore/blob/v2.0.0-alpha.8.19/apps/web/tests/browser/normal-auth.spec.ts) |

GitHub-hosted artifacts can expire and may require sign-in. The checked-in copies support the illustrated guides after artifact expiry. All visible accounts, events and resource IDs are test fixtures.

## فارسی

هر هشت تصویر از Chromium روی GitHub Actions در همان تگ گرفته شده است. نمای کلی، توپولوژی و ناوبری سریع از سناریوی مهمان با دادهٔ ساختگی‌اند. داشبورد از نقش مدیر آزمایشی در نصب جدا گرفته شده است. عکس‌ها رفتار پردازشگر یا محیط مشتری را پوشش نمی‌دهند. [راهنمای تصویری](../../user-guide.fa.md)
