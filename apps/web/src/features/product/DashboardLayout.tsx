import { Button, Field, IconButton, Input } from '@stackplore/ui';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  GripHorizontal,
  Maximize,
  RotateCw,
  Settings,
  X,
} from '@stackplore/ui/icons';
import { Children, useId, useRef, useState, type ReactNode } from 'react';
import { useLocale } from '../../i18n';
import { useOptionalAuthSnapshot } from '../auth/auth-context';

const titles = [
  'product.trend.cpu',
  'product.trend.memory',
  'insight.restarts',
  'insight.receive',
  'insight.send',
] as const;
type Panel = { id: number; visible: boolean; wide: boolean };
const defaults = (): Panel[] => titles.map((_, id) => ({ id, visible: true, wide: false }));

// v1 transfers only panel IDs in display order and two flags per panel.
function layoutCode(layout: Panel[]) {
  const parts = layout.map((p) => [p.id, Number(p.visible), Number(p.wide)].join(''));
  return ['v1', ...parts].join('-');
}

function decodeLayout(code: string): Panel[] | null {
  if (code.length !== 2 + titles.length * 4 || !/^v1(?:-\d[01]{2})+$/u.test(code)) return null;
  const panels = code
    .split('-')
    .slice(1)
    .map(([id, visible, wide]) => ({
      id: Number(id),
      visible: visible === '1',
      wide: wide === '1',
    }));
  const ids = new Set(panels.map((panel) => panel.id));
  return titles.every((_, id) => ids.has(id)) ? panels : null;
}

const load = (storageKey: string | null): Panel[] => {
  try {
    if (storageKey === null) return defaults();
    const raw = localStorage.getItem(storageKey);
    if (raw === null || raw.length > 2048) return defaults();
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value) || value.length !== titles.length) return defaults();
    const seen = new Set<number>();
    for (const panel of value as unknown[]) {
      if (typeof panel !== 'object' || panel === null) return defaults();
      const item = panel as Record<string, unknown>;
      if (
        Object.keys(item).length !== 3 ||
        typeof item.id !== 'number' ||
        !Number.isInteger(item.id) ||
        item.id < 0 ||
        item.id >= titles.length ||
        seen.has(item.id) ||
        typeof item.visible !== 'boolean' ||
        typeof item.wide !== 'boolean'
      )
        return defaults();
      seen.add(item.id);
    }
    return value as Panel[];
  } catch {
    return defaults();
  }
};

export function DashboardLayout({ children }: { readonly children: ReactNode }) {
  const snapshot = useOptionalAuthSnapshot();
  const storageKey =
    snapshot?.status === 'authenticated'
      ? `stackplore.dashboard.layout.v2.user.${encodeURIComponent(snapshot.user.id)}`
      : snapshot?.status === 'guest_demo'
        ? 'stackplore.dashboard.layout.v2.guest'
        : null;
  return (
    <BrowserDashboardLayout key={storageKey ?? 'volatile'} storageKey={storageKey}>
      {children}
    </BrowserDashboardLayout>
  );
}

export function BrowserDashboardLayout({
  children,
  storageKey,
}: {
  readonly children: ReactNode;
  readonly storageKey: string | null;
}) {
  const { t } = useLocale();
  const editorId = useId();
  const [layout, setLayout] = useState(() => load(storageKey));
  const [saved, setSaved] = useState(true);
  const codeInput = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [notice, setNotice] = useState<'invalid' | 'applied' | null>(null);
  const currentCode = layoutCode(layout);
  const panels = Children.toArray(children);
  const visiblePanels = layout.filter((panel) => panel.visible);
  const update = (next: Panel[]) => {
    setDraft(null);
    setNotice(null);
    setLayout(next);
    try {
      if (storageKey === null) {
        setSaved(false);
        return;
      }
      localStorage.setItem(storageKey, JSON.stringify(next));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  };
  const [dragged, setDragged] = useState<number | null>(null);
  const [target, setTarget] = useState<number | null>(null);
  const drop = (onto: number) => {
    const from = layout.findIndex((panel) => panel.id === dragged);
    const to = layout.findIndex((panel) => panel.id === onto);
    const panel = layout[from];
    if (panel === undefined || to < 0 || from === to) return;
    const next = layout.filter((item) => item !== panel);
    next.splice(to, 0, panel);
    update(next);
  };
  const move = (index: number, direction: number) => {
    const next = [...layout];
    const target = index + direction;
    const current = next[index],
      other = next[target];
    if (current === undefined || other === undefined) return;
    next[index] = other;
    next[target] = current;
    update(next);
  };
  return (
    <section className="monitoring-dashboard" aria-label={t('dashboard.title')}>
      <header className="dashboard-heading">
        <h2>{t('dashboard.title')}</h2>
        <p role="status">
          {t('dashboard.panelCount', { count: visiblePanels.length, total: layout.length })}
        </p>
      </header>
      <details className="dashboard-editor">
        <summary>
          <Settings aria-hidden="true" />
          {t('dashboard.customize')}
        </summary>
        <p>{t('dashboard.browserOnly')}</p>
        <ul>
          {layout.map((panel, index) => (
            <li key={panel.id}>
              <strong id={`${editorId}-${String(panel.id)}`}>
                {t(titles[panel.id] ?? 'product.trend.cpu')}
              </strong>
              <IconButton
                aria-label={t('dashboard.visible')}
                aria-describedby={`${editorId}-${String(panel.id)}`}
                aria-pressed={panel.visible}
                title={t('dashboard.visible')}
                variant={panel.visible ? 'secondary' : 'outline'}
                onClick={() => {
                  update(
                    layout.map((item) =>
                      item.id === panel.id ? { ...item, visible: !item.visible } : item,
                    ),
                  );
                }}
              >
                {panel.visible ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}
              </IconButton>
              <IconButton
                aria-label={t('dashboard.wide')}
                aria-describedby={`${editorId}-${String(panel.id)}`}
                aria-pressed={panel.wide}
                title={t('dashboard.wide')}
                variant={panel.wide ? 'secondary' : 'outline'}
                onClick={() => {
                  update(
                    layout.map((item) =>
                      item.id === panel.id ? { ...item, wide: !item.wide } : item,
                    ),
                  );
                }}
              >
                <Maximize aria-hidden="true" />
              </IconButton>
              <IconButton
                variant="secondary"
                disabled={index === 0}
                onClick={() => {
                  move(index, -1);
                }}
                aria-label={`${t('dashboard.up')}: ${t(titles[panel.id] ?? 'product.trend.cpu')}`}
                title={t('dashboard.up')}
              >
                <ChevronUp aria-hidden="true" />
              </IconButton>
              <IconButton
                variant="secondary"
                disabled={index === layout.length - 1}
                onClick={() => {
                  move(index, 1);
                }}
                aria-label={`${t('dashboard.down')}: ${t(titles[panel.id] ?? 'product.trend.cpu')}`}
                title={t('dashboard.down')}
              >
                <ChevronDown aria-hidden="true" />
              </IconButton>
            </li>
          ))}
        </ul>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            update(defaults());
          }}
        >
          <RotateCw aria-hidden="true" />
          {t('dashboard.reset')}
        </Button>
        <form
          className="dashboard-transfer"
          onSubmit={(event) => {
            event.preventDefault();
            if (draft === null) return;
            const next = decodeLayout(draft);
            if (next === null) {
              setNotice('invalid');
            } else {
              update(next);
              setNotice('applied');
            }
            codeInput.current?.focus();
          }}
        >
          <Field
            label={t('dashboard.code')}
            description={t('dashboard.codeHelp')}
            error={notice === 'invalid' ? t('dashboard.codeInvalid') : undefined}
          >
            <div className="dashboard-transfer-controls">
              <Input
                dir="ltr"
                ref={codeInput}
                autoComplete="off"
                spellCheck={false}
                value={draft ?? currentCode}
                onFocus={(event) => {
                  event.currentTarget.select();
                }}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  const oversized = value.length > currentCode.length;
                  setDraft(oversized ? '' : value);
                  setNotice(oversized ? 'invalid' : null);
                }}
              />
              <IconButton
                type="submit"
                disabled={draft === null}
                aria-label={t('dashboard.codeApply')}
                title={t('dashboard.codeApply')}
              >
                <Check aria-hidden="true" />
              </IconButton>
              <IconButton
                variant="secondary"
                disabled={draft === null}
                aria-label={t('dashboard.codeCancel')}
                title={t('dashboard.codeCancel')}
                onClick={() => {
                  setDraft(null);
                  setNotice(null);
                  codeInput.current?.focus();
                }}
              >
                <X aria-hidden="true" />
              </IconButton>
            </div>
          </Field>
          {notice === 'applied' ? <p role="status">{t('dashboard.codeApplied')}</p> : null}
        </form>
      </details>
      {!saved ? <p role="status">{t('dashboard.notSaved')}</p> : null}
      {visiblePanels.length === 0 ? (
        <div role="status" className="trend-card">
          <p>{t('dashboard.empty')}</p>
          <Button
            variant="secondary"
            onClick={() => {
              update(defaults());
            }}
          >
            <RotateCw aria-hidden="true" />
            {t('dashboard.restore')}
          </Button>
        </div>
      ) : null}
      <div className="trend-grid">
        {visiblePanels.map((panel) => (
          <div
            key={panel.id}
            className={panel.wide ? 'dashboard-panel dashboard-panel--wide' : 'dashboard-panel'}
            data-dragged={dragged === panel.id || undefined}
            data-drop={(target === panel.id && dragged !== panel.id) || undefined}
            onDragOver={(event) => {
              if (dragged === null) return;
              event.preventDefault();
              setTarget(panel.id);
            }}
            onDrop={(event) => {
              if (dragged === null) return;
              event.preventDefault();
              drop(panel.id);
              setDragged(null);
              setTarget(null);
            }}
          >
            {/* The customize list offers the same reordering with buttons. */}
            <span
              className="dashboard-panel__grip"
              aria-hidden="true"
              title={t('panel.move')}
              draggable
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = 'move';
                event.dataTransfer.setData('text/plain', '');
                const card = event.currentTarget.parentElement;
                if (card !== null) event.dataTransfer.setDragImage(card, 24, 24);
                setDragged(panel.id);
              }}
              onDragEnd={() => {
                setDragged(null);
                setTarget(null);
              }}
            >
              <GripHorizontal />
            </span>
            {panels[panel.id]}
          </div>
        ))}
      </div>
    </section>
  );
}
