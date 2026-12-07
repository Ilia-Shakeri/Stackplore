import {
  Button,
  Dropdown,
  DropdownContent,
  DropdownRadioGroup,
  DropdownRadioItem,
  DropdownTrigger,
} from '@stackplore/ui';
import type { LucideIcon } from '@stackplore/ui/icons';
import { useId } from 'react';

import { useLocale } from '../../i18n';

interface PreferenceOption<Value extends string> {
  value: Value;
  label: string;
  lang?: string;
  icon: LucideIcon;
}

export function PreferenceMenu<Value extends string>({
  label,
  icon: Icon,
  value,
  options,
  onChange,
}: {
  label: string;
  icon: LucideIcon;
  value: Value;
  options: readonly PreferenceOption<Value>[];
  onChange: (value: Value) => void;
}) {
  const { locale } = useLocale();
  const currentId = useId();
  const current = options.find((option) => option.value === value);

  return (
    <Dropdown dir={locale === 'fa' ? 'rtl' : 'ltr'} modal={false}>
      <DropdownTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="shell-preference"
          aria-label={label}
          aria-describedby={currentId}
          title={label}
        >
          <Icon aria-hidden="true" />
          <span id={currentId} className="ui-sr-only" lang={current?.lang}>
            {current?.label}
          </span>
        </Button>
      </DropdownTrigger>
      <DropdownContent align="end" aria-label={label}>
        <DropdownRadioGroup
          value={value}
          onValueChange={(next) => {
            const option = options.find((item) => item.value === next);
            if (option !== undefined) onChange(option.value);
          }}
        >
          {options.map(({ value: option, label: name, icon: OptionIcon, lang }) => (
            <DropdownRadioItem key={option} value={option} lang={lang}>
              <OptionIcon aria-hidden="true" />
              <bdi>{name}</bdi>
            </DropdownRadioItem>
          ))}
        </DropdownRadioGroup>
      </DropdownContent>
    </Dropdown>
  );
}
