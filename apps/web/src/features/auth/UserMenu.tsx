import {
  Button,
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownLabel,
  DropdownSeparator,
  DropdownTrigger,
  TechnicalText,
  useToast,
} from '@stackplore/ui';
import { ChevronDown, KeyRound, LogOut, UserRound } from '@stackplore/ui/icons';
import { useRouter } from '@tanstack/react-router';
import { useId, useRef, useState } from 'react';

import { PasswordChangeDialog } from './PasswordChangeDialog';
import { useAuth } from './auth-context';
import { useLocale } from '../../i18n';

export function UserMenu() {
  const { logout, snapshot } = useAuth();
  const { notify } = useToast();
  const { t } = useLocale();
  const router = useRouter();
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const accountNameId = useId();

  if (snapshot.status === 'guest_demo')
    return <span className="guest-demo-badge">{t('demo.mode.guest')}</span>;

  if (snapshot.status !== 'authenticated') {
    return null;
  }

  const handleLogout = async () => {
    if (submitting) {
      return;
    }
    setSubmitting(true);
    try {
      await logout();
      await router.navigate({ replace: true, to: '/login' });
      await router.invalidate();
    } catch {
      notify({
        description: t('auth.logout.errorBody'),
        title: t('auth.logout.errorTitle'),
        tone: 'danger',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const role = t(
    snapshot.user.role === 'administrator' ? 'auth.role.administrator' : 'auth.role.viewer',
  );

  return (
    <>
      <Dropdown>
        <DropdownTrigger asChild>
          <Button
            ref={triggerRef}
            className="user-menu__trigger"
            variant="ghost"
            aria-label={t('auth.userMenu.open')}
            aria-describedby={accountNameId}
            title={snapshot.user.displayName}
          >
            <span className="user-menu__avatar" aria-hidden="true">
              <UserRound />
            </span>
            <bdi id={accountNameId} className="user-menu__name" dir="auto">
              {snapshot.user.displayName}
            </bdi>
            <ChevronDown className="user-menu__chevron" aria-hidden="true" />
          </Button>
        </DropdownTrigger>
        <DropdownContent
          align="end"
          className="user-menu__content"
          onCloseAutoFocus={(event) => {
            if (passwordOpen) event.preventDefault();
          }}
        >
          <DropdownLabel>
            <span className="user-menu__identity">
              <strong>{snapshot.user.displayName}</strong>
              <TechnicalText>{snapshot.user.loginName}</TechnicalText>
              <span>{role}</span>
            </span>
          </DropdownLabel>
          <DropdownSeparator />
          <DropdownItem
            disabled={submitting}
            onSelect={() => {
              setPasswordOpen(true);
            }}
          >
            <KeyRound size={17} aria-hidden="true" />
            {t('auth.password.action')}
          </DropdownItem>
          <DropdownItem disabled={submitting} onSelect={() => void handleLogout()}>
            <LogOut size={17} data-ui-mirror-inline aria-hidden="true" />
            {submitting ? t('auth.logout.pending') : t('auth.logout.action')}
          </DropdownItem>
        </DropdownContent>
      </Dropdown>
      <PasswordChangeDialog
        open={passwordOpen}
        onReturnFocus={() => {
          const target = triggerRef.current ?? document.getElementById('main-content');
          target?.focus();
        }}
        onOpenChange={(open) => {
          setPasswordOpen(open);
        }}
      />
    </>
  );
}
