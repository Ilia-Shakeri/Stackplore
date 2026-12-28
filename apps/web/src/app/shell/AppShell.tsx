import { Outlet, useRouterState } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';

import { Breadcrumbs } from './Breadcrumbs';
import { Dock } from './Dock';
import { TopBar } from './TopBar';
import { useLocale } from '../../i18n';
import { GuestDemoNotice } from '../../features/demo/GuestDemoNotice';

export function AppShell() {
  const [dockCollapsed, setDockCollapsed] = useState(true);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const mainRef = useRef<HTMLElement>(null);
  const previousPath = useRef(pathname);
  const { t } = useLocale();

  useEffect(() => {
    if (previousPath.current !== pathname) {
      previousPath.current = pathname;
      mainRef.current?.focus();
    }
  }, [pathname]);

  return (
    <div
      className="app-shell min-h-dvh bg-canvas text-ink min-w-0"
      data-dock-expanded={!dockCollapsed || undefined}
    >
      <a className="skip-link" href="#main-content">
        {t('shell.skipToMain')}
      </a>
      <div className="app-shell__mesh" aria-hidden="true" />
      <Dock collapsed={dockCollapsed} onCollapsedChange={setDockCollapsed} />
      <div className="app-shell__body min-w-0">
        <TopBar />
        <GuestDemoNotice />
        <main ref={mainRef} id="main-content" className="app-shell__main" tabIndex={-1}>
          <div className="app-shell__page-frame min-w-0">
            <Breadcrumbs />
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
