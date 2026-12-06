import { Select, SelectGroup, SelectOption, useTheme } from '@stackplore/ui';
import { Moon, Sun } from '@stackplore/ui/icons';

import { useLocale } from '../../i18n';

export function ThemeControl() {
  const { resolvedTheme, setTheme, theme } = useTheme();
  const { t } = useLocale();
  const ThemeIcon = resolvedTheme === 'dark' ? Moon : Sun;

  return (
    <div className="shell-select">
      <ThemeIcon className="shell-select__glyph" aria-hidden="true" />
      <Select
        className="theme-control"
        aria-label={t('shell.theme.label')}
        title={t(`shell.theme.${theme}`)}
        value={theme}
        onChange={(event) => {
          const value = event.currentTarget.value;
          if (value === 'light' || value === 'dark' || value === 'system') {
            setTheme(value);
          }
        }}
      >
        <SelectGroup label={t('shell.theme.label')}>
          <SelectOption value="light">{t('shell.theme.light')}</SelectOption>
          <SelectOption value="dark">{t('shell.theme.dark')}</SelectOption>
          <SelectOption value="system">{t('shell.theme.system')}</SelectOption>
        </SelectGroup>
      </Select>
    </div>
  );
}
