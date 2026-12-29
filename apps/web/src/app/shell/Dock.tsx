import { IconButton, Tooltip } from '@stackplore/ui';
import { PanelLeftClose, PanelLeftOpen } from '@stackplore/ui/icons';

import { CommandPalette } from './CommandPalette';
import { NavigationLinks } from './NavigationLinks';
import { developmentNavigation, getDockNavigation, getSecondaryNavigation } from './navigation';
import { useAuth } from '../../features/auth/auth-context';
import { useLocale } from '../../i18n';

interface DockProps {
  collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
}

/** Floating tool dock: a side rail on wide screens and a bottom bar on narrow ones. */
export function Dock({ collapsed, onCollapsedChange }: DockProps) {
  const { snapshot } = useAuth();
  const { direction, t } = useLocale();
  const collapseLabel = collapsed ? t('shell.sidebar.expand') : t('shell.sidebar.collapse');
  const CollapseIcon = collapsed ? PanelLeftOpen : PanelLeftClose;
  const role = snapshot.status === 'authenticated' ? snapshot.user.role : 'viewer';

  return (
    <aside className="app-dock" data-collapsed={collapsed || undefined}>
      <CommandPalette />
      <nav className="shell-nav app-dock__nav" aria-label={t('shell.navigation.workspace')}>
        <NavigationLinks collapsed={collapsed} items={getDockNavigation(role)} />
        <NavigationLinks collapsed={collapsed} items={getSecondaryNavigation(role)} />
        {import.meta.env.DEV ? (
          <NavigationLinks collapsed={collapsed} items={[developmentNavigation]} />
        ) : null}
      </nav>
      <Tooltip content={collapseLabel} side={direction === 'rtl' ? 'left' : 'right'}>
        <IconButton
          className="app-dock__collapse"
          variant="ghost"
          aria-label={collapseLabel}
          aria-expanded={!collapsed}
          onClick={() => {
            onCollapsedChange(!collapsed);
          }}
        >
          <CollapseIcon data-ui-mirror-inline aria-hidden="true" />
        </IconButton>
      </Tooltip>
    </aside>
  );
}
