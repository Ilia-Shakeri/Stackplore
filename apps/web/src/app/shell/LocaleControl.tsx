import { Select, SelectGroup, SelectOption } from '@stackplore/ui';
import { Globe } from '@stackplore/ui/icons';

import { isLocale, useLocale } from '../../i18n';

export function LocaleControl() {
  const { locale, setLocale, t } = useLocale();

  return (
    <div className="shell-select">
      <Globe className="shell-select__glyph" aria-hidden="true" />
      <Select
        className="locale-control"
        aria-label={t('shell.locale.label')}
        title={t(`shell.locale.option.${locale}`)}
        value={locale}
        onChange={(event) => {
          const value = event.currentTarget.value;
          if (isLocale(value)) {
            setLocale(value);
          }
        }}
      >
        <SelectGroup label={t('shell.locale.label')}>
          <SelectOption value="en" lang="en" dir="ltr">
            {t('shell.locale.option.en')}
          </SelectOption>
          <SelectOption value="fa" lang="fa" dir="rtl">
            {t('shell.locale.option.fa')}
          </SelectOption>
        </SelectGroup>
      </Select>
    </div>
  );
}
