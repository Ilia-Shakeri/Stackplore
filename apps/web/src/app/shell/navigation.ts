import {
  Activity,
  Bell,
  Boxes,
  CircleHelp,
  ClipboardCheck,
  FileText,
  Gauge,
  History,
  Info,
  LayoutDashboard,
  MessagesSquare,
  Network,
  Settings,
} from '@stackplore/ui/icons';
import type { ComponentType, SVGProps } from 'react';

import type { UserRole } from '../../features/auth/auth-api';
import type { TextMessageKey } from '../../i18n';

type NavigationIcon = ComponentType<SVGProps<SVGSVGElement>>;
type MessageTranslator = (key: TextMessageKey) => string;

export interface NavigationItem {
  icon: NavigationIcon;
  labelKey: TextMessageKey;
  to:
    | '/overview'
    | '/monitoring'
    | '/insights'
    | '/assistant'
    | '/help'
    | '/topology'
    | '/resources'
    | '/search'
    | '/logs'
    | '/events'
    | '/alerts'
    | '/notifications'
    | '/audit'
    | '/settings'
    | '/settings/preferences'
    | '/about'
    | '/design-system';
}

const workspaceNavigation = [
  { icon: LayoutDashboard, labelKey: 'route.overview.title', to: '/overview' },
  { icon: Gauge, labelKey: 'route.monitoring.title', to: '/monitoring' },
  { icon: MessagesSquare, labelKey: 'route.assistant.title', to: '/assistant' },
  { icon: Activity, labelKey: 'route.insights.title', to: '/insights' },
] as const satisfies readonly NavigationItem[];

const infrastructureNavigation = [
  { icon: Network, labelKey: 'route.topology.title', to: '/topology' },
  { icon: Boxes, labelKey: 'route.resources.title', to: '/resources' },
  { icon: FileText, labelKey: 'route.logs.title', to: '/logs' },
  { icon: History, labelKey: 'route.events.title', to: '/events' },
  { icon: Bell, labelKey: 'route.alerts.title', to: '/alerts' },
  { icon: ClipboardCheck, labelKey: 'route.audit.title', to: '/audit' },
] as const satisfies readonly NavigationItem[];

export const secondaryNavigation = [
  { icon: CircleHelp, labelKey: 'route.help.title', to: '/help' },
  { icon: Settings, labelKey: 'route.settings.title', to: '/settings' },
  { icon: Info, labelKey: 'route.about.title', to: '/about' },
] as const satisfies readonly NavigationItem[];

const viewerSecondaryNavigation = [
  { icon: CircleHelp, labelKey: 'route.help.title', to: '/help' },
  { icon: Settings, labelKey: 'route.settings.title', to: '/settings/preferences' },
  { icon: Info, labelKey: 'route.about.title', to: '/about' },
] as const satisfies readonly NavigationItem[];

export function getPrimaryNavigationGroups(role: UserRole) {
  return [
    { labelKey: 'shell.navigation.observe', items: workspaceNavigation },
    {
      labelKey: 'shell.navigation.infrastructure',
      items:
        role === 'administrator'
          ? infrastructureNavigation
          : infrastructureNavigation.filter((item) => item.to !== '/audit'),
    },
  ] as const;
}

const dockRoutes: readonly NavigationItem['to'][] = ['/assistant', '/audit'];

/** The header keeps observation pages in reach; the remaining pages live in the dock. */
export function getHeaderNavigationGroups(role: UserRole) {
  return getPrimaryNavigationGroups(role).map(({ labelKey, items }) => ({
    labelKey,
    items: items.filter((item): boolean => !dockRoutes.includes(item.to)),
  }));
}

export function getDockNavigation(role: UserRole): readonly NavigationItem[] {
  return getPrimaryNavigation(role).filter((item) => dockRoutes.includes(item.to));
}

export function getPrimaryNavigation(role: UserRole): readonly NavigationItem[] {
  return getPrimaryNavigationGroups(role).flatMap(({ items }): readonly NavigationItem[] => items);
}

export function getSecondaryNavigation(role: UserRole): readonly NavigationItem[] {
  return role === 'administrator' ? secondaryNavigation : viewerSecondaryNavigation;
}

export const developmentNavigation = {
  icon: CircleHelp,
  labelKey: 'route.designSystem.title',
  to: '/design-system',
} as const satisfies NavigationItem;

export interface BreadcrumbItem {
  label: string;
  to?: NavigationItem['to'];
}

interface BreadcrumbDefinition {
  labelKey: TextMessageKey;
  to?: NavigationItem['to'];
}

const fixedBreadcrumbs = new Map<string, readonly BreadcrumbDefinition[]>([
  ['/overview', [{ labelKey: 'route.overview.title' }]],
  ['/monitoring', [{ labelKey: 'route.monitoring.title' }]],
  ['/insights', [{ labelKey: 'route.insights.title' }]],
  ['/assistant', [{ labelKey: 'route.assistant.title' }]],
  [
    '/assistant/history',
    [
      { labelKey: 'route.assistant.title', to: '/assistant' },
      { labelKey: 'assistant.history.title' },
    ],
  ],
  [
    '/assistant/runbooks',
    [{ labelKey: 'route.assistant.title', to: '/assistant' }, { labelKey: 'runbooks.title' }],
  ],
  ['/help', [{ labelKey: 'route.help.title' }]],
  ['/topology', [{ labelKey: 'route.topology.title' }]],
  ['/resources', [{ labelKey: 'route.resources.title' }]],
  ['/search', [{ labelKey: 'route.search.title' }]],
  ['/logs', [{ labelKey: 'route.logs.title' }]],
  ['/events', [{ labelKey: 'route.events.title' }]],
  ['/alerts', [{ labelKey: 'route.alerts.title' }]],
  ['/notifications', [{ labelKey: 'route.notificationCenter.title' }]],
  ['/audit', [{ labelKey: 'route.audit.title' }]],
  ['/settings', [{ labelKey: 'route.settings.title' }]],
  [
    '/settings/connections',
    [
      { labelKey: 'route.settings.title', to: '/settings' },
      { labelKey: 'route.connections.title' },
    ],
  ],
  [
    '/settings/users',
    [{ labelKey: 'route.settings.title', to: '/settings' }, { labelKey: 'route.users.title' }],
  ],
  [
    '/settings/notifications',
    [
      { labelKey: 'route.settings.title', to: '/settings' },
      { labelKey: 'route.notifications.title' },
    ],
  ],
  [
    '/settings/preferences',
    [
      { labelKey: 'route.settings.title', to: '/settings' },
      { labelKey: 'route.preferences.title' },
    ],
  ],
  ['/about', [{ labelKey: 'route.about.title' }]],
  ['/design-system', [{ labelKey: 'route.designSystem.title' }]],
]);

function translateBreadcrumbs(
  breadcrumbs: readonly BreadcrumbDefinition[],
  t: MessageTranslator,
): readonly BreadcrumbItem[] {
  return breadcrumbs.map((item) => ({
    label: t(item.labelKey),
    ...(item.to === undefined ? {} : { to: item.to }),
  }));
}

export function getBreadcrumbs(pathname: string, t: MessageTranslator): readonly BreadcrumbItem[] {
  const fixed = fixedBreadcrumbs.get(pathname);
  if (fixed !== undefined) {
    return translateBreadcrumbs(fixed, t);
  }
  if (pathname.startsWith('/resources/')) {
    return translateBreadcrumbs(
      [
        { labelKey: 'route.resources.title', to: '/resources' },
        { labelKey: 'route.resourceDetail.title' },
      ],
      t,
    );
  }
  return [];
}

export function getPageTitle(pathname: string, t: MessageTranslator): string {
  if (pathname === '/setup') {
    return t('route.setup.title');
  }
  if (pathname === '/login') {
    return t('route.login.title');
  }
  if (pathname === '/not-found') {
    return t('route.notFound.title');
  }
  return getBreadcrumbs(pathname, t).at(-1)?.label ?? 'Stackplore';
}
