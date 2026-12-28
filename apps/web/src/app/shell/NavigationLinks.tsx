import { Tooltip } from '@stackplore/ui';
import { Link, useRouterState } from '@tanstack/react-router';

import {
  getHeaderNavigationGroups,
  getPrimaryNavigationGroups,
  type NavigationItem,
} from './navigation';
import type { UserRole } from '../../features/auth/auth-api';
import { useLocale } from '../../i18n';
import { useProductSource, useProductView } from '../../features/product/product-context';
import {
  environmentNavigationSearch,
  readEnvironment,
} from '../../features/product/environment-navigation';

interface NavigationLinksProps {
  collapsed?: boolean;
  items: readonly NavigationItem[];
  onNavigate?: () => void;
}

export function PrimaryNavigationLinks({
  header = false,
  role,
  ...options
}: Omit<NavigationLinksProps, 'items'> & { header?: boolean; role: UserRole }) {
  const { t } = useLocale();
  const groups = header ? getHeaderNavigationGroups(role) : getPrimaryNavigationGroups(role);

  return (
    <div className="shell-nav__groups">
      {groups.map(({ labelKey, items }) => (
        <div key={labelKey} role="group" aria-label={t(labelKey)}>
          {header ? null : (
            <p className="shell-nav__group-label" aria-hidden="true">
              {t(labelKey)}
            </p>
          )}
          <NavigationLinks items={items} {...options} />
        </div>
      ))}
    </div>
  );
}

export function NavigationLinks({ collapsed = false, items, onNavigate }: NavigationLinksProps) {
  const { direction, t } = useLocale();
  const pathname = useRouterState({
    select: (state) => state.location.pathname.replace(/\/$/u, ''),
  });
  const { selectedSource } = useProductSource();
  const view = useProductView();
  const environment = readEnvironment(view.search);

  return (
    <ul className="shell-nav__list">
      {items.map((item) => {
        const Icon = item.icon;
        const label = t(item.labelKey);
        const ownsSubpages = ['/assistant', '/resources', '/settings'].includes(item.to);
        const currentSection = ownsSubpages && pathname.startsWith(`${item.to}/`);
        const link = (
          <Link
            className="shell-nav__link ui-focus-ring"
            to={item.to}
            search={environmentNavigationSearch(item.to, selectedSource, environment)}
            activeOptions={{ exact: true, includeSearch: false }}
            aria-current={currentSection ? 'location' : undefined}
            onClick={onNavigate}
          >
            <Icon className="shell-nav__icon" aria-hidden="true" />
            <span className={collapsed ? 'shell-nav__label ui-sr-only' : 'shell-nav__label'}>
              {label}
            </span>
          </Link>
        );

        return (
          <li key={item.to}>
            {collapsed ? (
              <Tooltip content={label} side={direction === 'rtl' ? 'left' : 'right'}>
                {link}
              </Tooltip>
            ) : (
              link
            )}
          </li>
        );
      })}
    </ul>
  );
}
