import { createMemoryHistory } from '@tanstack/react-router';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { App } from './App';
import { createAppRouter } from './router';
import { createAuthenticatedAuthStore } from '../test/auth';
import { createTestUsersApi } from '../test/users';

function renderRoute(path: string) {
  const history = createMemoryHistory({ initialEntries: [path] });
  const router = createAppRouter(
    history,
    createAuthenticatedAuthStore(),
    createTestUsersApi({
      listUsers: () => Promise.resolve({ items: [] }),
    }),
  );
  return render(<App router={router} />);
}

describe('application shell', () => {
  it.each([
    ['en', 'light'],
    ['en', 'dark'],
    ['fa', 'light'],
    ['fa', 'dark'],
  ])('keeps header controls usable with %s and %s', async (locale, theme) => {
    globalThis.localStorage.setItem('stackplore.locale', locale);
    globalThis.localStorage.setItem('stackplore.theme', theme);
    const user = userEvent.setup();
    renderRoute('/about');
    const navigationLabel = locale === 'fa' ? 'باز کردن ناوبری' : 'Open navigation';
    const trigger = await screen.findByRole('button', { name: navigationLabel });
    const hero = document.querySelector<HTMLImageElement>('.about-hero__image');
    expect(hero?.getAttribute('src')).toBe(`/brand/stackplore-intro-${theme}.webp`);
    expect(hero?.getAttribute('width')).toBe('960');
    expect(hero?.getAttribute('height')).toBe('640');
    expect(hero?.getAttribute('alt')).toBe('');
    const mark = document.querySelector<HTMLImageElement>('.brand-logo__mark');
    expect(mark?.getAttribute('src')).toBe('/brand/stackplore-mark-96.webp');
    expect(mark?.getAttribute('srcset')).toContain('/brand/stackplore-mark-192.webp 2x');
    expect(mark?.getAttribute('width')).toBe('36');
    expect(mark?.getAttribute('height')).toBe('36');
    const search = screen.getByRole('searchbox', {
      name: locale === 'fa' ? 'جست‌وجوی منابع' : 'Search resources',
    });
    await user.type(search, 'gateway');
    await user.click(trigger);
    expect(
      await screen.findByRole('dialog', { name: locale === 'fa' ? 'ناوبری' : 'Navigation' }),
    ).not.toBeNull();
    await user.keyboard('{Escape}');
    expect(document.activeElement).toBe(trigger);
    await user.click(
      screen.getByRole('button', {
        name: locale === 'fa' ? 'باز کردن منوی کاربر' : 'Open user menu',
      }),
    );
    expect(await screen.findByRole('menu')).not.toBeNull();
    await user.keyboard('{Escape}');
    const themeControl = screen.getByRole('button', {
      name: locale === 'fa' ? 'پوسته' : 'Theme',
    });
    await user.click(themeControl);
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    const themeNames =
      locale === 'fa' ? { dark: 'تیره', light: 'روشن' } : { dark: 'Dark', light: 'Light' };
    await user.click(await screen.findByRole('menuitemradio', { name: themeNames[nextTheme] }));
    expect(document.documentElement.dataset.theme).toBe(theme === 'light' ? 'dark' : 'light');
    expect(hero?.getAttribute('src')).toBe(
      `/brand/stackplore-intro-${theme === 'light' ? 'dark' : 'light'}.webp`,
    );
    const language = screen.getByRole('button', { name: locale === 'fa' ? 'زبان' : 'Language' });
    await user.click(language);
    expect(
      await screen.findByRole('menuitemradio', {
        name: locale === 'fa' ? 'فارسی' : 'English',
        checked: true,
      }),
    ).not.toBeNull();
    await user.keyboard('{Escape}');
    expect(document.activeElement).toBe(language);
    expect((search as HTMLInputElement).value).toBe('gateway');
  });

  it('redirects the root to an accessible overview shell', async () => {
    renderRoute('/');

    const main = await screen.findByRole('main');
    const heading = await screen.findByRole('heading', { level: 1, name: 'Overview' });
    const activeLink = screen.getByRole('link', { name: 'Overview' });
    const user = userEvent.setup();
    const theme = screen.getByRole('button', { name: 'Theme' });

    expect(main.contains(heading)).toBe(true);
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(activeLink.getAttribute('aria-current')).toBe('page');
    expect(document.title).toBe('Overview | Stackplore');

    await user.click(theme);
    await user.click(await screen.findByRole('menuitemradio', { name: 'Dark' }));

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(globalThis.localStorage.getItem('stackplore.theme')).toBe('dark');
  });

  it.each([
    ['/assistant/history', 'Smart Assistant'],
    ['/assistant/runbooks', 'Smart Assistant'],
    ['/resources/source_demo/demo/container/service%2Fedge', 'Resources'],
    ['/settings/connections', 'Settings'],
  ])('identifies the active section on %s', async (path, section) => {
    renderRoute(path);
    await screen.findByRole('heading', { level: 1 });
    const primary = screen.getByRole('navigation', { name: 'Primary navigation' });
    const dock = screen.getByRole('complementary');
    const link =
      within(primary).queryByRole('link', { name: section }) ??
      within(dock).getByRole('link', { name: section });

    expect(link.getAttribute('aria-current')).toBe('location');
  });

  it.each([
    ['/overview', 'Overview'],
    ['/monitoring', 'Monitoring'],
    ['/insights', 'Insights'],
    ['/assistant', 'Smart Assistant'],
    ['/help', 'Help'],
    ['/topology', 'Topology'],
    ['/resources', 'Resources'],
    ['/search?q=api', 'Search'],
    ['/logs', 'Logs'],
    ['/events', 'Events'],
    ['/alerts', 'Alerts'],
    ['/audit', 'Audit'],
    ['/settings', 'Settings'],
    ['/settings/connections', 'Connections'],
    ['/settings/users', 'Users'],
    ['/settings/notifications', 'Alert rules'],
    ['/notifications', 'Notification center'],
    ['/settings/preferences', 'Preferences'],
    ['/about', 'About'],
    ['/not-found', 'Page not found'],
  ])('renders %s at its direct URL', async (path, heading) => {
    renderRoute(path);

    expect(await screen.findByRole('heading', { level: 1, name: heading })).not.toBeNull();
  });

  it.each([
    ['/overview', 'نمای کلی'],
    ['/monitoring', 'پایش'],
    ['/insights', 'بینش‌ها'],
    ['/assistant', 'دستیار هوشمند'],
    ['/help', 'راهنما'],
    ['/topology', 'توپولوژی'],
    ['/resources', 'منابع'],
    ['/search?q=api', 'جست‌وجو'],
    ['/logs', 'گزارش‌ها'],
    ['/events', 'رویدادها'],
    ['/alerts', 'هشدارها'],
    ['/audit', 'ممیزی'],
    ['/settings', 'تنظیمات'],
    ['/settings/connections', 'اتصال‌ها'],
    ['/settings/users', 'کاربران'],
    ['/settings/notifications', 'قانون‌های هشدار'],
    ['/notifications', 'مرکز اعلان‌ها'],
    ['/settings/preferences', 'ترجیحات'],
    ['/about', 'درباره'],
    ['/not-found', 'صفحه پیدا نشد'],
  ])('renders Persian shell copy for %s', async (path, heading) => {
    globalThis.localStorage.setItem('stackplore.locale', 'fa');
    renderRoute(path);

    expect(await screen.findByRole('heading', { level: 1, name: heading })).not.toBeNull();
    expect(document.documentElement.lang).toBe('fa');
    expect(document.documentElement.dir).toBe('rtl');
  });

  it('opens global resource search from the top bar', async () => {
    const user = userEvent.setup();
    renderRoute('/overview');

    const search = await screen.findByRole('searchbox', { name: 'Search resources' });
    await user.type(search, 'gateway');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Search' })).not.toBeNull();
  });

  it('switches shell language without a reload and preserves theme state', async () => {
    renderRoute('/overview');

    const user = userEvent.setup();
    const language = await screen.findByRole('button', { name: 'Language' });
    await user.click(language);
    await user.click(await screen.findByRole('menuitemradio', { name: 'فارسی' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'نمای کلی' })).not.toBeNull();
    expect(screen.getByRole('link', { name: 'توپولوژی' })).not.toBeNull();
    expect(screen.getByRole('button', { name: 'زبان' })).not.toBeNull();
    expect(document.documentElement.lang).toBe('fa');
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.title).toBe('نمای کلی | Stackplore');
    expect(globalThis.localStorage.getItem('stackplore.locale')).toBe('fa');

    await user.click(screen.getByRole('button', { name: 'پوسته' }));
    await user.click(await screen.findByRole('menuitemradio', { name: 'تیره' }));

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(globalThis.localStorage.getItem('stackplore.locale')).toBe('fa');
  });

  it('keeps resource route parameters exact', async () => {
    renderRoute('/resources/source_demo/demo/container/service%2Fedge');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Resource detail' }),
    ).not.toBeNull();
    expect(screen.getByText('demo')).not.toBeNull();
    expect(screen.getByText('container')).not.toBeNull();
    expect(screen.getByText('service/edge')).not.toBeNull();
  });

  it('keeps technical resource identity exact and isolated in Persian', async () => {
    globalThis.localStorage.setItem('stackplore.locale', 'fa');
    renderRoute('/resources/source_demo/demo/container/service%2Fedge');

    expect(await screen.findByRole('heading', { level: 1, name: 'جزئیات منبع' })).not.toBeNull();

    for (const value of ['demo', 'container', 'service/edge']) {
      const technical = screen.getByText(value);
      expect(technical.getAttribute('dir')).toBe('ltr');
      expect(technical.hasAttribute('data-ui-technical')).toBe(true);
    }
  });

  it('routes an unknown URL to the shell not-found view', async () => {
    renderRoute('/missing-route');

    expect(await screen.findByRole('heading', { level: 1, name: 'Page not found' })).not.toBeNull();
    expect(screen.getAllByRole('main')).toHaveLength(1);
  });

  it('opens mobile navigation and restores trigger focus after Escape', async () => {
    const user = userEvent.setup();
    renderRoute('/overview');

    const trigger = await screen.findByRole('button', { name: 'Open navigation' });
    trigger.focus();
    await user.click(trigger);

    expect(await screen.findByRole('dialog', { name: 'Navigation' })).not.toBeNull();

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog', { name: 'Navigation' })).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('groups header pages and keeps dock links named while labels are collapsed', async () => {
    const user = userEvent.setup();
    renderRoute('/overview');

    const primary = await screen.findByRole('navigation', { name: 'Primary navigation' });
    const workspace = within(primary).getByRole('group', { name: 'Workspace' });
    const infrastructure = within(primary).getByRole('group', { name: 'Infrastructure' });
    expect(within(workspace).getByRole('link', { name: 'Overview' })).not.toBeNull();
    expect(within(infrastructure).getByRole('link', { name: 'Topology' })).not.toBeNull();

    const dock = screen.getByRole('complementary');
    const expand = within(dock).getByRole('button', { name: 'Expand sidebar' });
    const label = () =>
      within(within(dock).getByRole('link', { name: 'Audit' })).getByText('Audit');
    expect(expand.getAttribute('aria-expanded')).toBe('false');
    expect(label().classList.contains('ui-sr-only')).toBe(true);

    await user.click(expand);

    expect(expand.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(expand);
    expect(label().classList.contains('ui-sr-only')).toBe(false);
  });

  it('reaches every primary page from either the header or the dock', async () => {
    renderRoute('/overview');
    const primary = await screen.findByRole('navigation', { name: 'Primary navigation' });
    const dock = screen.getByRole('complementary');
    const names = [primary, dock].flatMap((region) =>
      within(region)
        .getAllByRole('link')
        .map((link) => link.textContent),
    );
    expect(new Set(names).size).toBe(names.length);
    expect(names).toEqual(
      expect.arrayContaining(
        'Overview Monitoring Insights Topology Resources Logs Events Alerts Audit Help Settings About'
          .split(' ')
          .concat('Smart Assistant'),
      ),
    );
  });

  it('closes mobile navigation and focuses main content after a route change', async () => {
    const user = userEvent.setup();
    renderRoute('/overview');

    await user.click(await screen.findByRole('button', { name: 'Open navigation' }));
    const drawer = await screen.findByRole('dialog', { name: 'Navigation' });

    await user.click(within(drawer).getByRole('link', { name: 'Topology' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Topology' })).not.toBeNull();
    expect(screen.queryByRole('dialog', { name: 'Navigation' })).toBeNull();
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByRole('main'));
    });
  });

  it('uses Persian names in mobile navigation and keeps route focus behavior', async () => {
    const user = userEvent.setup();
    globalThis.localStorage.setItem('stackplore.locale', 'fa');
    renderRoute('/overview');

    await user.click(await screen.findByRole('button', { name: 'باز کردن ناوبری' }));
    const drawer = await screen.findByRole('dialog', { name: 'ناوبری' });
    const infrastructure = within(drawer).getByRole('group', { name: 'زیرساخت' });

    await user.click(within(infrastructure).getByRole('link', { name: 'توپولوژی' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'توپولوژی' })).not.toBeNull();
    expect(screen.queryByRole('dialog', { name: 'ناوبری' })).toBeNull();
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByRole('main'));
    });
  });
});
