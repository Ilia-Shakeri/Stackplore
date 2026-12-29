# Stackplore artwork and interface palette

The mark is a stack of three layers. The layers stand for the services Stackplore
watches. The top layer is a face with two eyes, for the assistant that helps look
after them. The middle layer carries the single accent color.

The concept was generated with Higgsfield (Recraft V4.1) on 2026-12-29 and redrawn
on exact geometry. [stackplore-mark.svg](brand/stackplore-mark.svg) is the only
source. It replaces the neon artwork supplied on 2026-10-19.

| Use                                            | Asset                                                                                                                      | Delivery                                                                                            |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Navigation, mobile menu, setup and login shell | [Transparent mark](../apps/web/public/brand/stackplore-mark-192.webp)                                                      | 96/192 WebP density pair; explicit dimensions; decorative beside the named home link                |
| About, light theme                             | [Light introduction](../apps/web/public/brand/stackplore-intro-light.webp)                                                 | Dark mark and wordmark on light grey, 960×640 WebP                                    |
| About, dark theme                              | [Dark introduction](../apps/web/public/brand/stackplore-intro-dark.webp)                                                   | Light mark and wordmark on charcoal, 960×640 WebP                                                |
| Browser tab and public offline shell           | [64px PNG](../apps/web/public/brand/stackplore-favicon-64.png)                                                             | Rounded ink tile at 32/64px; no external resource request                                          |
| Installed application                          | [192px PNG](../apps/web/public/brand/stackplore-pwa-192.png), [512px PNG](../apps/web/public/brand/stackplore-pwa-512.png) | Rounded ink tile                                                            |
| Maskable application icon                      | [512px maskable PNG](../apps/web/public/brand/stackplore-maskable-512.png)                                                 | Full ink canvas, artwork inside the central safe circle                                               |
| Apple home screen                              | [180px PNG](../apps/web/public/brand/stackplore-apple-touch.png)                                                           | Opaque ink canvas                                                                                  |
| Documentation and larger mark                  | [512px WebP](../apps/web/public/brand/stackplore-mark-512.webp)                                                            | Transparent mark                                                                                    |
| Share artwork                                  | [1200×630 JPEG](../apps/web/public/brand/stackplore-social-preview.jpg)                                                    | Downloadable public artwork; deployments must use their own absolute public URL for social metadata |

`node scripts/render-brand-assets.mjs` renders all twelve files and
[assets.json](../apps/web/public/brand/assets.json), which records dimensions,
SHA-256 digests and byte counts. It needs the browser used by the browser gate.
Standard application builds use the prepared files and need no image tools.
`npm.cmd run check:brand` checks the inventory, the source digest and a
200 KiB total budget. Only the selected introduction theme loads.

The mark uses ink `#121212`, paper `#f6f6f4` and blue `#257de0`, which are the
ink, on-ink and first chart colors of the Mono palette. The transparent files
hold the light version, so place them on an ink surface. On a light surface use
an ink tile or the dark version in the light introduction. The mark keeps its
colors in the Pastel, Ocean and Sage palettes. Health, warning and danger colors
keep their own meaning and are not brand colors.

Keep focus contrast, keyboard operation, reduced motion, RTL layout and
technical-text isolation. Do not animate the logo or add glow behind reading
surfaces. Give decorative images empty alternative text when adjacent text or
the link already supplies the name; the introduction is decorative beside the
visible product name and translated page heading.

The service worker still caches only four public shell assets: offline HTML,
CSS, its fixed script and the 64px logo. Application pages, conversations,
authentication, infrastructure responses and private streams remain network
only. Replacing branding does not expand offline data storage.

## فارسی

نشان، سه لایهٔ روی هم است: لایه‌ها سرویس‌هایی هستند که Stackplore زیر نظر دارد و
لایهٔ بالا با دو چشم، دستیار هوشمندی است که به نگه‌داری سامانه کمک می‌کند. لایهٔ
میانی تنها رنگ تأکیدی را دارد.

طرح اولیه با Higgsfield ساخته و سپس با هندسهٔ دقیق بازترسیم شد. تنها فایل مرجع
[stackplore-mark.svg](brand/stackplore-mark.svg) است و دستور
`node scripts/render-brand-assets.mjs` هر دوازده خروجی را از آن می‌سازد.

رنگ‌ها: مشکی `#121212`، سفید `#f6f6f4` و آبی `#257de0`. نسخهٔ شفاف، روشن است و باید
روی زمینهٔ تیره بنشیند. رنگ خطر و سلامت معنای خود را نگه می‌دارند. کنتراست،
focus و چیدمان راست‌به‌چپ حفظ شود و لوگو حرکت نداشته باشد. حافظهٔ آفلاین همان
چهار فایل عمومی می‌ماند.
