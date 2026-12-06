import { Card } from '@stackplore/ui';
import type { ReactNode } from 'react';

interface AuthPanelProps {
  readonly children: ReactNode;
  readonly live?: 'polite';
}

export function AuthPanel({ children, live }: AuthPanelProps) {
  return (
    <div className="auth-page auth-panel" aria-live={live}>
      <div className="auth-panel__art" aria-hidden="true">
        <img
          src="/brand/stackplore-mark-512.webp"
          width="512"
          height="512"
          alt=""
          decoding="async"
          loading="lazy"
        />
      </div>
      <Card className="auth-card" tone="raised">
        {children}
      </Card>
    </div>
  );
}
