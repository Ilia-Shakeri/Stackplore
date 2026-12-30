import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { expect, test, type Locator, type Page, type Request } from '@playwright/test';
import { runbookAdminJourney, runbookViewerJourney } from './runbook-journey';
import { assistantJourney } from './assistant-journey';
import { assistantLiveJourney } from './assistant-live-journey';
import { assistantGuidanceJourney } from './assistant-guidance-journey';
import { realApplicationSoak, realFeatureOffBaseline } from './hosted-workload';
import {
  auditFrontendPage,
  captureHostedFrontend,
  captureSignedFrontend,
  chooseBrowserTheme,
  themeMenuTrigger,
  verifyHostedTopbarBounds,
} from './frontend-design-proof';

const locale = process.env.SP_BROWSER_LOCALE === 'fa' ? 'fa' : 'en';
const text = Object.assign(
  {},
  ...[
    'routes/messages',
    'features/assistant/messages',
    'features/assistant/runbooks.messages',
    'features/auth/messages',
    'features/users/messages',
    'features/product/trend.messages',
    'features/product/workspace.messages',
    'features/product/exploration.messages',
  ].map(
    (path) =>
      JSON.parse(readFileSync(resolve(`src/${path}.${locale}.json`), 'utf8')) as Record<
        string,
        string
      >,
  ),
) as Record<string, string>;
const label = (key: string) => {
  const value = text[key];
  if (value === undefined) throw new Error('Browser fixture translation is unavailable.');
  return value;
};

async function privateInput(locator: Locator, value: string) {
  try {
    await locator.evaluate((element, privateValue) => {
      if (!(element instanceof HTMLInputElement)) throw new Error('Private form unavailable.');
      element.value = privateValue;
      element.dispatchEvent(new Event('input', { bubbles: true }));
      element.dispatchEvent(new Event('change', { bubbles: true }));
    }, value);
  } catch {
    throw new Error('Private browser fixture form could not be filled.');
  }
}

async function logout(page: Page) {
  await page.getByRole('button', { name: label('auth.userMenu.open') }).click();
  await page.getByRole('menuitem', { name: label('auth.logout.action'), exact: true }).click();
  await expect(page).toHaveURL(/\/login/u);
  expect((await page.request.get('/api/v1/auth/session')).status()).toBe(401);
}

async function verifyDashboardLinks(page: Page) {
  await expect(page.locator('.workspace-navigation a')).toHaveCount(6);
  const links = page.locator(
    '.workspace-navigation, .workspace-navigation a, .shell-tabs .shell-nav__link',
  );
  const delayed = await links.evaluateAll((items) =>
    items.some((item) => {
      const style = getComputedStyle(item);
      const durations = style.transitionDuration.split(',').map(Number.parseFloat);
      const delays = style.transitionDelay.split(',').map(Number.parseFloat);
      return style.transitionProperty.split(',').some((property, index) => {
        if (!['all', 'color', 'background', 'background-color'].includes(property.trim()))
          return false;
        return durations[index % durations.length] !== 0 || delays[index % delays.length] !== 0;
      });
    }),
  );
  expect(delayed, 'Dashboard link colors must switch with the navigation background').toBe(false);
}

async function verifyThemeControl(page: Page) {
  const trigger = themeMenuTrigger(page, locale);
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitemradio', { checked: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await chooseBrowserTheme(page, locale, 'dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await chooseBrowserTheme(page, locale, 'light');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await chooseBrowserTheme(page, locale, 'system');
  await expect(page.locator('html')).toHaveAttribute('data-theme-preference', 'system');
  await chooseBrowserTheme(page, locale, 'light');
}

test(`normal ${locale}: setup, recent authentication, role boundaries, history and logout`, async ({
  page,
  context,
}) => {
  const proof = process.env.SP_BROWSER_BOOTSTRAP_PROOF ?? '';
  if (proof.length !== 43) throw new Error('Private bootstrap fixture is unavailable.');
  const administratorPassword = randomBytes(24).toString('base64url');
  const viewerPassword = randomBytes(24).toString('base64url');
  const rejectedPassword = randomBytes(24).toString('base64url');
  const responses: { path: string; status: number }[] = [];
  page.on('response', (response) => {
    const path = new URL(response.url()).pathname;
    if (['/api/v1/setup', '/api/v1/auth/recent-grants', '/api/v1/users'].includes(path)) {
      responses.push({ path, status: response.status() });
    }
  });
  await page.addInitScript((locale) => {
    localStorage.setItem('stackplore.locale', locale);
    localStorage.setItem('stackplore.theme', 'light');
  }, locale);
  try {
    await page.goto('/overview');
    await expect(page).toHaveURL(/\/setup/u);
    await verifyThemeControl(page);
    await captureSignedFrontend(page, 'setup', locale);
    await page.locator('input[name="display_name"]').fill('Browser Administrator');
    await page.locator('input[name="login_name"]').fill('browser_admin');
    await privateInput(page.locator('input[name="password"]'), administratorPassword);
    await privateInput(page.locator('input[name="password_confirmation"]'), administratorPassword);
    await privateInput(page.locator('input[name="bootstrap_proof"]'), proof);
    await page.getByRole('button', { name: label('auth.setup.submit'), exact: true }).click();
    await expect(page).toHaveURL(/\/overview/u);
    await expect(page.locator('.source-card').first()).toBeVisible();
    await expect(page.locator('.trend-card')).toHaveCount(0);
    await page.goto('/monitoring?monitor=dashboard');
    const dashboard = page.getByRole('region', { name: label('dashboard.title'), exact: true });
    await expect(dashboard).toBeVisible();
    await dashboard.getByText(label('dashboard.customize'), { exact: true }).click();
    const visibility = dashboard.getByRole('button', {
      name: label('dashboard.visible'),
      exact: true,
    });
    const width = dashboard.getByRole('button', { name: label('dashboard.wide'), exact: true });
    await expect(visibility).toHaveCount(5);
    await expect(visibility.first()).toHaveAccessibleDescription(label('product.trend.cpu'));
    await expect(width.first()).toHaveAccessibleDescription(label('product.trend.cpu'));
    await expect(width.first()).toHaveAttribute('aria-pressed', 'false');
    await width.first().press('Space');
    await expect(width.first()).toHaveAttribute('aria-pressed', 'true');
    await expect(dashboard.locator('.dashboard-panel--wide')).toHaveCount(1);
    await expect(visibility.first()).toHaveAttribute('aria-pressed', 'true');
    await visibility.first().press('Space');
    await expect(visibility.first()).toHaveAttribute('aria-pressed', 'false');
    await expect(dashboard.locator('.dashboard-panel')).toHaveCount(4);
    const code = dashboard.getByRole('textbox', { name: label('dashboard.code'), exact: true });
    await expect(code).toHaveAttribute('dir', 'ltr');
    const customLayout = await code.inputValue();
    await dashboard.getByRole('button', { name: label('dashboard.reset'), exact: true }).click();
    await code.fill('v1-010-010-210-310-410');
    await code.press('Enter');
    await expect(code).toHaveAttribute('aria-invalid', 'true');
    await expect(dashboard.locator('.dashboard-panel')).toHaveCount(5);
    await code.fill(customLayout);
    await code.press('Enter');
    await expect(code).toBeFocused();
    await expect(visibility.first()).toHaveAttribute('aria-pressed', 'false');
    await expect(width.first()).toHaveAttribute('aria-pressed', 'true');
    await expect(dashboard.locator('.dashboard-panel')).toHaveCount(4);
    await dashboard.getByRole('button', { name: label('dashboard.reset'), exact: true }).click();
    await expect(dashboard.locator('.dashboard-panel')).toHaveCount(5);
    await dashboard.getByText(label('dashboard.customize'), { exact: true }).click();
    const priorViewport = page.viewportSize();
    await page.setViewportSize({ width: 1280, height: 960 });
    const trend = dashboard.locator('.trend-card').first();
    const sample = trend.getByRole('slider', { name: label('trend.inspect'), exact: true });
    await sample.press('Home');
    await expect(sample).toHaveValue('0');
    await expect(trend.locator('.trend-crosshair')).toBeVisible();
    await expect(trend.locator('.trend-observation time')).toHaveAttribute('datetime', /Z$/u);
    await sample.press('Escape');
    await expect(trend.locator('.trend-crosshair')).toHaveCount(0);
    const resource = trend.locator('.trend-legend button[title]').first();
    await resource.press('Enter');
    await expect(resource).toHaveAttribute('aria-pressed', 'true');
    await expect(trend.locator('.trend-plot-svg g[data-resource-id]')).toHaveCount(1);
    await trend.getByRole('button', { name: label('trend.allSeries'), exact: true }).press('Enter');
    await chooseBrowserTheme(page, locale, 'dark');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(trend.locator('.trend-plot-scale')).toBeVisible();
    if (captureHostedFrontend) await auditFrontendPage(page, 'dashboard', locale, 'dark');
    await verifyDashboardLinks(page);
    await page.evaluate(() => {
      globalThis.scrollTo(0, 0);
    });
    await page.screenshot({
      path: `../../.tmp/workspace-design/dashboard-${locale}-1280-dark.png`,
      animations: 'disabled',
      fullPage: true,
    });
    await chooseBrowserTheme(page, locale, 'light');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    if (captureHostedFrontend) await auditFrontendPage(page, 'dashboard', locale, 'light');
    await verifyDashboardLinks(page);
    await page.evaluate(() => {
      globalThis.scrollTo(0, 0);
    });
    await page.screenshot({
      path: `../../.tmp/workspace-design/dashboard-${locale}-1280-light.png`,
      animations: 'disabled',
      fullPage: true,
    });
    if (priorViewport !== null) await page.setViewportSize(priorViewport);
    await page.goto('/overview');
    expect(responses.some(({ path, status }) => path === '/api/v1/setup' && status === 201)).toBe(
      true,
    );
    const setupStatus = (await (await page.request.get('/api/v1/setup/status')).json()) as {
      state?: unknown;
    };
    expect(setupStatus.state === 'closed').toBe(true);
    await expect(page.locator('html')).toHaveAttribute('dir', locale === 'fa' ? 'rtl' : 'ltr');

    let workspaceAdmissions = 0;
    const observeWorkspace = (request: Request) => {
      if (
        request.method() === 'POST' &&
        new URL(request.url()).pathname === '/api/v1/assistant/runs'
      )
        workspaceAdmissions += 1;
    };
    page.on('request', observeWorkspace);
    await page.goto('/assistant');
    const choices = page.locator('.assistant-resource-choices button');
    await expect(choices.first()).toBeVisible();
    await captureSignedFrontend(page, 'assistant-workspace', locale);
    await choices.first().click();
    await expect(page.locator('#assistant-selected-resource')).toBeFocused();
    await expect(page.locator('.assistant textarea')).toBeVisible();
    const ongoingBackgroundMotion = await page
      .locator('.app-shell__mesh')
      .evaluate((mesh) =>
        mesh
          .getAnimations({ subtree: true })
          .some((animation) => animation.effect?.getTiming().iterations === Infinity),
      );
    expect(ongoingBackgroundMotion, 'The idle workspace must stop animating its background').toBe(
      false,
    );
    await page.locator('.assistant textarea').fill('Temporary browser question');
    await page
      .getByRole('button', { name: label('assistant.workspace.change'), exact: true })
      .click();
    await expect(page.locator('.assistant textarea')).toHaveCount(0);
    await expect(
      page.getByRole('textbox', { name: label('assistant.workspace.search'), exact: true }),
    ).toBeFocused();
    await expect(choices.first()).toBeVisible();
    await choices.first().click();
    await expect(page.locator('.assistant textarea')).toHaveValue('');
    expect(workspaceAdmissions).toBe(0);
    page.off('request', observeWorkspace);
    await page.goto('/overview');

    const accountMenu = page.getByRole('button', { name: label('auth.userMenu.open') });
    for (let cycle = 0; cycle < 3; cycle += 1) {
      await accountMenu.click();
      await page
        .getByRole('menuitem', { name: label('auth.password.action'), exact: true })
        .click();
      const passwordDialog = page.getByRole('dialog');
      await expect(passwordDialog.locator('input[name="current_password"]')).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(passwordDialog).toHaveCount(0);
      await expect(accountMenu).toBeFocused();
    }

    await page.goto('/settings/users');
    const addUser = page.getByRole('button', { name: label('users.page.add'), exact: true });
    await expect(addUser).toBeVisible();
    await verifyHostedTopbarBounds(page, label('auth.userMenu.open'), 'Browser Administrator');
    for (let cycle = 0; cycle < 3; cycle += 1) {
      await addUser.click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(addUser).toBeFocused();
    }
    await page.getByRole('button', { name: label('users.page.add'), exact: true }).click();
    const dialog = page.getByRole('dialog');
    await dialog.locator('input[name="display_name"]').fill('Browser Viewer');
    await dialog.locator('input[name="login_name"]').fill('browser_viewer');
    await dialog.locator('select[name="role"]').selectOption('viewer');
    await privateInput(dialog.locator('input[name="password"]'), viewerPassword);
    await privateInput(dialog.locator('input[name="password_confirmation"]'), viewerPassword);
    await privateInput(dialog.locator('input[name="current_password"]'), rejectedPassword);
    await dialog.getByRole('button', { name: label('users.create.submit'), exact: true }).click();
    await expect(dialog.getByRole('alert')).toBeVisible();
    expect(
      responses.some(({ path, status }) => path === '/api/v1/auth/recent-grants' && status === 403),
    ).toBe(true);
    expect(responses.some(({ path, status }) => path === '/api/v1/users' && status === 201)).toBe(
      false,
    );

    await privateInput(dialog.locator('input[name="password"]'), viewerPassword);
    await privateInput(dialog.locator('input[name="password_confirmation"]'), viewerPassword);
    await privateInput(dialog.locator('input[name="current_password"]'), administratorPassword);
    await dialog.getByRole('button', { name: label('users.create.submit'), exact: true }).click();
    await expect(dialog).not.toBeVisible();
    await expect(page.getByText('Browser Viewer', { exact: true })).toBeVisible();
    const notice = page.locator('.ui-toast');
    await expect(notice).toHaveCount(1);
    await expect(notice).toContainText(label('users.create.success'));
    await notice.getByRole('button').click();
    await expect(notice).toHaveCount(0);
    expect(
      responses.some(({ path, status }) => path === '/api/v1/auth/recent-grants' && status === 201),
    ).toBe(true);
    expect(responses.some(({ path, status }) => path === '/api/v1/users' && status === 201)).toBe(
      true,
    );

    await runbookAdminJourney(page, locale, administratorPassword, label, privateInput);
    await page.goto('/audit');
    await expect(page.locator('.audit-list article').first()).toBeVisible();
    expect((await page.request.get('/api/v1/audit')).status()).toBe(200);
    await page.goto('/settings');
    const settings = (await (await page.request.get('/api/v1/settings/application')).json()) as {
      mutation_mode?: {
        enabled?: unknown;
        docker_write_enabled?: unknown;
        kubernetes_write_enabled?: unknown;
      };
    };
    expect(
      settings.mutation_mode?.enabled === false &&
        settings.mutation_mode.docker_write_enabled === false &&
        settings.mutation_mode.kubernetes_write_enabled === false,
    ).toBe(true);
    if (captureHostedFrontend) {
      await page.goto('/settings/preferences');
      await verifyHostedTopbarBounds(page, label('auth.userMenu.open'), 'Browser Administrator');
      await captureSignedFrontend(page, 'preferences', locale);
    }

    await page.goto('/resources');
    await page.locator('main a[href^="/resources/"]').first().click();
    await expect(
      page.getByRole('heading', { name: label('insight.resourceHistory'), exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('table', { name: label('insight.healthHistory'), exact: true }),
    ).toBeVisible();
    await expect(
      page
        .getByRole('table', { name: label('insight.healthHistory'), exact: true })
        .locator('tbody tr')
        .first(),
    ).toBeVisible();
    if (process.env.SP_STAGE9_FEATURE_OFF === 'true') {
      await realFeatureOffBaseline(page);
      await logout(page);
      return;
    }
    if (process.env.SP_BROWSER_REAL_ASSISTANT === 'true') {
      // Four independent runs retain their existing per-run deadlines.
      test.setTimeout(480_000);
      await assistantLiveJourney(page, locale, 'administrator');
      await assistantLiveJourney(page, locale, 'administrator', 'investigate_incident');
      await assistantGuidanceJourney(page, locale, 'administrator');
    } else await assistantJourney(page, locale, 'administrator', label('insight.healthHistory'));
    await page.locator('main a[href^="/logs?"]').click();
    const pendingDownload = page.waitForEvent('download');
    await page.getByRole('button', { name: label('explore.logs.download'), exact: true }).click();
    const download = await pendingDownload;
    expect(download.suggestedFilename()).toBe('stackplore-logs.txt');
    const stream = await download.createReadStream();
    const chunks: Buffer[] = [];
    let bytes = 0;
    for await (const chunk of stream) {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as Uint8Array);
      bytes += buffer.length;
      if (bytes > 1048576) throw new Error('Browser download exceeded its public byte limit.');
      chunks.push(buffer);
    }
    expect(Buffer.concat(chunks).toString('utf8').endsWith('# stackplore-export: complete\n')).toBe(
      true,
    );
    await logout(page);

    await verifyThemeControl(page);
    await captureSignedFrontend(page, 'login', locale);
    await page.locator('input[name="login_name"]').fill('browser_viewer');
    await privateInput(page.locator('input[name="password"]'), viewerPassword);
    await page.getByRole('button', { name: label('auth.login.submit'), exact: true }).click();
    await expect(page).toHaveURL(/\/overview/u);
    await runbookViewerJourney(page, locale, label);
    expect((await page.request.get('/api/v1/users')).status()).toBe(403);
    expect((await page.request.get('/api/v1/audit')).status()).toBe(403);
    await page.goto('/settings/users');
    await expect(page).toHaveURL(/\/overview/u);
    await expect(
      page.getByRole('button', { name: label('users.page.add'), exact: true }),
    ).toHaveCount(0);
    await page.goto('/resources');
    await page.locator('main a[href^="/resources/"]').first().click();
    if (process.env.SP_BROWSER_REAL_ASSISTANT === 'true') {
      await assistantLiveJourney(page, locale, 'viewer');
      await assistantLiveJourney(page, locale, 'viewer', 'investigate_incident');
      await assistantGuidanceJourney(page, locale, 'viewer');
    } else await assistantJourney(page, locale, 'viewer', label('insight.healthHistory'));
    const cachePaths = await page.evaluate(async () => {
      const paths: string[] = [];
      for (const name of await caches.keys())
        for (const request of await (await caches.open(name)).keys())
          paths.push(new URL(request.url).pathname);
      return paths.sort();
    });
    expect(cachePaths).toEqual([
      '/brand/stackplore-favicon-64.png',
      '/offline.css',
      '/offline.html',
      '/offline.js',
    ]);
    if (process.env.SP_STAGE9_SOAK === 'true' && locale === 'en') {
      test.setTimeout(4_500_000);
      await realApplicationSoak(page, label);
    }
    await logout(page);
  } finally {
    await page
      .evaluate(() => {
        for (const input of document.querySelectorAll<HTMLInputElement>('input[type="password"]'))
          input.value = '';
      })
      .catch(() => undefined);
    await context.clearCookies();
    await page.close();
  }
});
