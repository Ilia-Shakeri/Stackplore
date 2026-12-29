// Renders every file in apps/web/public/brand from the one vector mark.
// Usage: node scripts/render-brand-assets.mjs (needs the browser used by the browser gate)
import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import process from 'node:process';
import { fileURLToPath, URL } from 'node:url';

const root = new URL('../', import.meta.url);
const web = createRequire(new URL('apps/web/package.json', root));
const { chromium } = web('@playwright/test');
const sourcePath = 'docs/brand/stackplore-mark.svg';
const ink = '#121212';
const paper = '#f6f6f4';

const source = await readFile(new URL(sourcePath, root));
const reversed = source.toString('utf8');
const positive = reversed.replaceAll(paper, ink);
const font = await readFile(
  fileURLToPath(
    new URL(
      'apps/web/node_modules/@fontsource-variable/urbanist/files/urbanist-latin-wght-normal.woff2',
      root,
    ),
  ),
);

// scale is the mark height as a share of the canvas height. radius is a share of the width.
const icon = (name, size, scale, options = {}) => ({
  name,
  width: size,
  height: size,
  scale,
  mark: reversed,
  ...options,
});
const lockup = (name, width, height, scale, background, mark, text) => ({
  name,
  width,
  height,
  scale,
  background,
  mark,
  text,
});
const outputs = [
  icon('stackplore-mark-96.webp', 96, 0.8),
  icon('stackplore-mark-192.webp', 192, 0.8),
  icon('stackplore-mark-512.webp', 512, 0.8),
  icon('stackplore-favicon-32.png', 32, 0.6875, { background: ink, radius: 0.22 }),
  icon('stackplore-favicon-64.png', 64, 0.6875, { background: ink, radius: 0.22 }),
  icon('stackplore-apple-touch.png', 180, 0.56, { background: ink }),
  icon('stackplore-pwa-192.png', 192, 0.6, { background: ink, radius: 0.22 }),
  icon('stackplore-pwa-512.png', 512, 0.6, { background: ink, radius: 0.22 }),
  icon('stackplore-maskable-512.png', 512, 0.5, { background: ink }),
  lockup('stackplore-intro-dark.webp', 960, 640, 0.27, '#1d1d1d', reversed, paper),
  lockup('stackplore-intro-light.webp', 960, 640, 0.27, '#e8e8e5', positive, ink),
  lockup('stackplore-social-preview.jpg', 1200, 630, 0.3, ink, reversed, paper),
];

async function launch() {
  for (const channel of [undefined, 'chrome', 'msedge']) {
    try {
      return await chromium.launch({ channel });
    } catch {
      // Try the next installed browser.
    }
  }
  throw new Error('No Chromium browser is available to render the brand assets.');
}

const browser = await launch();
const records = [];
try {
  const page = await browser.newPage();
  await page.evaluate(async (data) => {
    const face = new globalThis.FontFace('Brand', `url(data:font/woff2;base64,${data})`, {
      weight: '100 900',
    });
    globalThis.document.fonts.add(await face.load());
  }, font.toString('base64'));
  for (const spec of outputs) {
    const type = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg' }[
      spec.name.split('.').at(-1)
    ];
    const encoded = await page.evaluate(
      async ({ spec, type }) => {
        const { width, height, scale, background, radius = 0, mark, text } = spec;
        const image = new globalThis.Image();
        image.src = `data:image/svg+xml,${encodeURIComponent(mark)}`;
        await image.decode();
        const canvas = globalThis.document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        if (background) {
          context.fillStyle = background;
          context.beginPath();
          context.roundRect(0, 0, width, height, radius * width);
          context.fill();
        }
        const markHeight = height * scale;
        const markWidth = (markHeight * 872) / 924;
        let left = (width - markWidth) / 2;
        if (text) {
          context.font = `650 ${String(markHeight * 0.72)}px Brand`;
          context.letterSpacing = `${String(markHeight * -0.018)}px`;
          context.textBaseline = 'alphabetic';
          const metrics = context.measureText('Stackplore');
          const gap = markHeight * 0.3;
          left = (width - markWidth - gap - metrics.width) / 2;
          const capital = context.measureText('S');
          const baseline =
            height / 2 + (capital.actualBoundingBoxAscent - capital.actualBoundingBoxDescent) / 2;
          context.fillStyle = text;
          context.fillText('Stackplore', left + markWidth + gap, baseline);
        }
        context.drawImage(image, left, (height - markHeight) / 2, markWidth, markHeight);
        return canvas.toDataURL(type, 0.92).split(',')[1];
      },
      { spec, type },
    );
    const data = Buffer.from(encoded, 'base64');
    await writeFile(new URL(`apps/web/public/brand/${spec.name}`, root), data);
    records.push({
      name: spec.name,
      bytes: data.length,
      sha256: createHash('sha256').update(data).digest('hex'),
      width: spec.width,
      height: spec.height,
    });
  }
} finally {
  await browser.close();
}

const manifest = {
  date: '2026-12-29',
  source: 'Concept generated with Higgsfield (Recraft V4.1), redrawn on exact geometry.',
  processing: 'Rendered from the vector mark by scripts/render-brand-assets.mjs.',
  sources: [
    {
      name: sourcePath,
      bytes: source.length,
      sha256: createHash('sha256').update(source).digest('hex'),
    },
  ],
  outputs: records,
  optimized_total_bytes: records.reduce((total, record) => total + record.bytes, 0),
  maskable_safe_artwork_fraction: 0.5,
};
await writeFile(
  new URL('apps/web/public/brand/assets.json', root),
  `${JSON.stringify(manifest, null, 2)}\n`,
);
process.stdout.write(`Rendered ${String(records.length)} brand assets.\n`);
