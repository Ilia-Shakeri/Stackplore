import { Bell, Search } from '@stackplore/ui/icons';
import { Link, useNavigate, useRouterState } from '@tanstack/react-router';
import { useRef, useState, type SyntheticEvent } from 'react';
import { sliceCodePoints } from '@stackplore/api-client';

import { BrandLogo } from './BrandLogo';
import { EnvironmentSelector } from './EnvironmentSelector';
import { LocaleControl } from '../../features/settings/LocaleControl';
import { MobileNav } from './MobileNav';
import { PrimaryNavigationLinks } from './NavigationLinks';
import { ThemeControl } from '../../features/settings/ThemeControl';
import { useAuth } from '../../features/auth/auth-context';
import { UserMenu } from '../../features/auth/UserMenu';
import { useProductSource, useProductView } from '../../features/product/product-context';
import {
  environmentNavigationSearch,
  readEnvironment,
} from '../../features/product/environment-navigation';
import { useLocale } from '../../i18n';

export function TopBar() {
  const [mobileNavigationOpen, setMobileNavigationOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const { selectedSource } = useProductSource();
  const view = useProductView();
  const environment = readEnvironment(view.search);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { t } = useLocale();
  const { snapshot } = useAuth();
  const role = snapshot.status === 'authenticated' ? snapshot.user.role : 'viewer';
  const searchInput = useRef<HTMLInputElement>(null);
  const submitSearch = (event: SyntheticEvent<HTMLFormElement, SubmitEvent>) => {
    event.preventDefault();
    const q = query.trim();
    if (q === '') {
      searchInput.current?.focus();
      return;
    }
    void navigate({
      to: '/search',
      search: { q, ...environmentNavigationSearch('/search', selectedSource, environment) },
    });
  };

  return (
    <header className="app-topbar">
      <div className="app-topbar__mobile-leading">
        <MobileNav
          open={mobileNavigationOpen}
          pathname={pathname}
          onOpenChange={setMobileNavigationOpen}
        />
        <BrandLogo />
      </div>
      <nav
        id="primary-navigation"
        className="shell-nav shell-tabs"
        aria-label={t('shell.navigation.primary')}
      >
        <PrimaryNavigationLinks header role={role} />
      </nav>
      <div className="app-topbar__actions">
        <form className="app-topbar__search" role="search" onSubmit={submitSearch}>
          <input
            ref={searchInput}
            aria-label={t('product.search.label')}
            maxLength={400}
            onChange={(event) => {
              setQuery(sliceCodePoints(event.target.value, 200));
            }}
            placeholder={t('shell.search.placeholder')}
            type="search"
            value={query}
          />
          <button className="ui-focus-ring" type="submit" aria-label={t('product.search.submit')}>
            <Search aria-hidden="true" size={17} />
          </button>
        </form>
        <EnvironmentSelector />
        <Link
          className="app-topbar__notification ui-focus-ring"
          to="/notifications"
          aria-label={t('shell.notifications.open')}
        >
          <Bell aria-hidden="true" size={18} />
        </Link>
        <LocaleControl />
        <ThemeControl />
        <UserMenu />
      </div>
    </header>
  );
}
