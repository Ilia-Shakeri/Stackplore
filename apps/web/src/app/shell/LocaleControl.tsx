import { Globe, Languages } from '@stackplore/ui/icons';

import { PreferenceMenu } from './PreferenceMenu';
import { useLocale, type Locale } from '../../i18n';

export function LocaleControl() {
  const { locale, setLocale, t } = useLocale();

  return (
    <PreferenceMenu<Locale>
      label={t('shell.locale.label')}
      icon={Languages}
      value={locale}
      options={[
        { value: 'en', label: t('shell.locale.option.en'), lang: 'en', icon: Globe },
        { value: 'fa', label: t('shell.locale.option.fa'), lang: 'fa', icon: Globe },
      ]}
      onChange={setLocale}
    />
  );
}
