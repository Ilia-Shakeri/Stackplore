import { useTheme, type Theme } from '@stackplore/ui';
import { Monitor, Moon, Sun } from '@stackplore/ui/icons';

import { PreferenceMenu } from './PreferenceMenu';
import { useLocale } from '../../i18n';

const icons = { light: Sun, dark: Moon, system: Monitor };

export function ThemeControl() {
  const { setTheme, theme } = useTheme();
  const { t } = useLocale();

  return (
    <PreferenceMenu<Theme>
      label={t('shell.theme.label')}
      icon={icons[theme]}
      value={theme}
      options={[
        { value: 'light', label: t('shell.theme.light'), icon: Sun },
        { value: 'dark', label: t('shell.theme.dark'), icon: Moon },
        { value: 'system', label: t('shell.theme.system'), icon: Monitor },
      ]}
      onChange={setTheme}
    />
  );
}
