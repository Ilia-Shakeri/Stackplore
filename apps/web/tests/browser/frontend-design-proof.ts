import { expect, type Page } from '@playwright/test';
import axe from 'axe-core';

export const captureHostedFrontend =
  process.env.GITHUB_ACTIONS === 'true' &&
  process.env.RUNNER_ENVIRONMENT === 'github-hosted' &&
  process.env.GITHUB_WORKFLOW === 'verify' &&
  process.env.GITHUB_JOB === 'code';

type Locale = 'en' | 'fa';
type Theme = 'dark' | 'light';
const themes = {
  en: { dark: 'Dark', light: 'Light', system: 'System' },
  fa: { dark: 'تیره', light: 'روشن', system: 'سامانه' },
};

export function themeMenuTrigger(page: Page, locale: Locale) {
  return page.getByRole('banner').getByRole('button', {
    name: locale === 'fa' ? 'پوسته' : 'Theme',
    exact: true,
  });
}

export async function chooseBrowserTheme(
  page: Page,
  locale: Locale,
  theme: keyof (typeof themes)['en'],
) {
  const trigger = themeMenuTrigger(page, locale);
  await trigger.click();
  const menu = page.getByRole('menu');
  await menu.getByRole('menuitemradio', { name: themes[locale][theme], exact: true }).click();
  await expect(menu).toBeHidden();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
}

type SignedView = 'setup' | 'login' | 'assistant-workspace' | 'preferences';

export async function captureGuestFrontend(
  page: Page,
  route: string,
  locale: string,
  theme: string,
) {
  if (!captureHostedFrontend || page.viewportSize()?.width !== 1280) return;
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  await page.screenshot({
    path: `../../.tmp/workspace-design/guest-${route}-${locale}-1280-${theme}.png`,
    animations: 'disabled',
    fullPage: true,
  });
}

export async function auditFrontendPage(page: Page, view: string, locale: Locale, theme: Theme) {
  await expect(page.locator('html')).toHaveAttribute('lang', locale);
  await expect(page.locator('html')).toHaveAttribute('dir', locale === 'fa' ? 'rtl' : 'ltr');
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
    `${view} ${locale} ${theme} viewport`,
  ).toBe(true);
  await page.evaluate(axe.source);
  const violations = await page.evaluate(async () => {
    const result = await window.axe.run(document, {
      runOnly: {
        type: 'tag',
        values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
      },
    });
    return result.violations.map(({ id, nodes }) => ({
      id,
      nodes: nodes.slice(0, 8).map(({ target }) => {
        const selector = target.at(0);
        if (typeof selector !== 'string') return 'nested';
        const element = document.querySelector(selector);
        if (element === null) return 'unresolved';
        const classes = [...element.classList]
          .filter((value) => /^(?:ui|auth|shell|brand|app|trend)-[a-z_-]{2,44}$/u.test(value))
          .slice(0, 3);
        return [element.tagName.toLowerCase(), ...classes].join('.');
      }),
    }));
  });
  expect(violations, `${view} ${locale} ${theme} accessibility`).toEqual([]);
}

export async function captureSignedFrontend(page: Page, view: SignedView, locale: Locale) {
  if (!captureHostedFrontend) return;
  const viewport = page.viewportSize();
  const html = page.locator('html');
  const currentTheme = await html.getAttribute('data-theme-preference');
  await page.setViewportSize({ width: 1280, height: 960 });
  try {
    if (view === 'setup' || view === 'login') {
      const fixtureFields = page.locator(
        'input[name="display_name"], input[name="login_name"], input[type="password"], input[name="bootstrap_proof"]',
      );
      await expect(fixtureFields.first()).toBeVisible();
      const formEmpty = await fixtureFields.evaluateAll((fields) =>
        fields.every((field) => field instanceof HTMLInputElement && field.value === ''),
      );
      expect(formEmpty, 'Capture requires a blank authentication form.').toBe(true);
    }
    for (const theme of ['dark', 'light'] as const) {
      await chooseBrowserTheme(page, locale, theme);
      await expect(html).toHaveAttribute('data-theme', theme);
      await page.evaluate(() => {
        globalThis.scrollTo(0, 0);
      });
      await page.screenshot({
        path: `../../.tmp/workspace-design/${view}-${locale}-1280-${theme}.png`,
        animations: 'disabled',
        fullPage: true,
      });
      await auditFrontendPage(page, view, locale, theme);
    }
  } finally {
    await chooseBrowserTheme(
      page,
      locale,
      currentTheme === 'dark' || currentTheme === 'system' ? currentTheme : 'light',
    );
    if (viewport !== null) await page.setViewportSize(viewport);
  }
}

export async function verifyHostedTopbarBounds(
  page: Page,
  accountMenuLabel: string,
  displayName: string,
) {
  const viewport = page.viewportSize();
  if (!captureHostedFrontend || viewport === null) return;
  const topbar = page.locator('.app-topbar');
  const account = topbar.getByRole('button', { name: accountMenuLabel, exact: true });

  const search = topbar.getByRole('searchbox');
  // Header parts animate to their new size, so measure only once every transition has ended.
  const controlsFit = async (width: number) => {
    await page.evaluate(async () => {
      const running = document
        .getAnimations()
        .filter((animation) => animation instanceof CSSTransition);
      await Promise.allSettled(running.map((animation) => animation.finished));
    });
    return topbar.evaluate((header, viewportWidth) => {
      const frame = header.getBoundingClientRect();
      const interactive = Array.from(
        header.querySelectorAll('a, button, input, select'),
        (element) => element.getBoundingClientRect(),
      ).filter((box) => box.width > 0 && box.height > 0);
      // Workspace pages are marked in the header tabs, and settings pages in the dock.
      const current = document.querySelector(
        '.shell-tabs [aria-current], .app-dock [aria-current]',
      );
      const activeItemFits =
        viewportWidth < 1024 ||
        (current !== null &&
          current.clientWidth > 0 &&
          current.scrollWidth <= current.clientWidth + 1);

      return (
        activeItemFits &&
        interactive.every(
          (box) =>
            box.left >= frame.left - 1 &&
            box.right <= frame.right + 1 &&
            box.top >= frame.top - 1 &&
            box.bottom <= frame.bottom + 1,
        ) &&
        interactive.every((left, index) =>
          interactive
            .slice(index + 1)
            .every(
              (right) =>
                left.right <= right.left + 1 ||
                right.right <= left.left + 1 ||
                left.bottom <= right.top + 1 ||
                right.bottom <= left.top + 1,
            ),
        )
      );
    }, width);
  };

  try {
    const toggle = page.locator('.app-dock__collapse');
    for (const width of [360, 1024, 1280, 1366]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(account).toHaveAccessibleDescription(displayName);
      const message = `Signed-in toolbar controls fit and stay separate at ${String(width)}px`;
      expect(await controlsFit(width), `${message}.`).toBe(true);
      await search.focus();
      expect(await controlsFit(width), `${message} with search open.`).toBe(true);
      await search.blur();
      if (width >= 1280) {
        await expect(toggle).toHaveAttribute('aria-expanded', 'false');
        await toggle.click();
        await expect(toggle).toHaveAttribute('aria-expanded', 'true');
        expect(await controlsFit(width), `${message} with the dock expanded.`).toBe(true);
        await search.focus();
        expect(await controlsFit(width), `${message} with dock and search open.`).toBe(true);
        await toggle.click();
        await expect(toggle).toHaveAttribute('aria-expanded', 'false');
        expect(await controlsFit(width), `${message} after collapsing the dock.`).toBe(true);
      }
    }
  } finally {
    await page.setViewportSize(viewport);
  }
}

export async function verifyHostedGlassFallback(page: Page, theme: string) {
  if (!captureHostedFrontend || page.viewportSize()?.width !== 1280) return undefined;
  const topbar = page.locator('.shell-tabs');
  await expect(topbar).toBeVisible();
  await expect(topbar).not.toHaveCSS('backdrop-filter', 'none');

  await page.emulateMedia({ forcedColors: 'active' });
  try {
    expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
    await expect(topbar).toBeVisible();
    await expect(topbar).toHaveCSS('backdrop-filter', 'none');
  } finally {
    await page.emulateMedia({ forcedColors: 'none' });
  }

  const session = await page.context().newCDPSession(page);
  try {
    await session.send('Emulation.setEmulatedMedia', {
      features: [
        { name: 'prefers-color-scheme', value: theme },
        { name: 'prefers-reduced-motion', value: 'reduce' },
        { name: 'prefers-reduced-transparency', value: 'reduce' },
      ],
    });
    expect(
      await page.evaluate(() => matchMedia('(prefers-reduced-transparency: reduce)').matches),
    ).toBe(true);
    await expect(topbar).toBeVisible();
    await expect(topbar).toHaveCSS('backdrop-filter', 'none');
  } finally {
    await session.detach();
    await page.emulateMedia({
      colorScheme: theme === 'dark' ? 'dark' : 'light',
      forcedColors: 'none',
      reducedMotion: 'reduce',
    });
  }

  return { forcedColors: true, reducedTransparency: true };
}
