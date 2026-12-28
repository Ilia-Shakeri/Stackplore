import { useCallback, useSyncExternalStore } from 'react';

import { useOptionalAuthSnapshot } from '../auth/auth-context';
import {
  defaultPanelOptions,
  parsePanelOptions,
  type MetricName,
  type PanelOptions,
} from './panel-options';

type SavedPanels = Readonly<Partial<Record<string, PanelOptions>>>;
const none: SavedPanels = {};
const cache = new Map<string, SavedPanels>();
const listeners = new Set<() => void>();
const storedLimit = 32768;

function read(storageKey: string): SavedPanels {
  const cached = cache.get(storageKey);
  if (cached !== undefined) return cached;
  let panels: SavedPanels = none;
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw !== null && raw.length <= storedLimit) {
      const value: unknown = JSON.parse(raw);
      if (typeof value === 'object' && value !== null && !Array.isArray(value))
        panels = Object.fromEntries(
          Object.entries(value).flatMap(([metric, saved]) => {
            const options = parsePanelOptions(saved);
            return options === undefined ? [] : [[metric, options]];
          }),
        );
    }
  } catch {
    panels = none;
  }
  cache.set(storageKey, panels);
  return panels;
}

function subscribe(listener: () => void) {
  const refresh = () => {
    cache.clear();
    listener();
  };
  listeners.add(listener);
  window.addEventListener('storage', refresh);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', refresh);
    if (listeners.size === 0) cache.clear();
  };
}

/** Panel appearance is kept per account in this browser, like the dashboard layout. */
export function usePanelOwner() {
  const snapshot = useOptionalAuthSnapshot();
  return snapshot?.status === 'authenticated'
    ? `user.${encodeURIComponent(snapshot.user.id)}`
    : snapshot?.status === 'guest_demo'
      ? 'guest'
      : 'visitor';
}

export function usePanelOptions(metric: MetricName) {
  const storageKey = `stackplore.dashboard.panels.v1.${usePanelOwner()}`;
  const panels = useSyncExternalStore(
    subscribe,
    useCallback(() => read(storageKey), [storageKey]),
  );
  const save = useCallback(
    (options: PanelOptions | null) => {
      const next = Object.fromEntries(
        Object.entries({ ...read(storageKey), [metric]: options ?? undefined }).filter(
          ([, value]) => value !== undefined,
        ),
      );
      cache.set(storageKey, next);
      let saved = true;
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        saved = false;
      }
      for (const listener of listeners) listener();
      return saved;
    },
    [metric, storageKey],
  );
  return { options: panels[metric] ?? defaultPanelOptions(metric), save };
}
