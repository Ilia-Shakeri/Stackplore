import { useCallback, useSyncExternalStore } from 'react';

export const PALETTE_STORAGE_KEY = 'stackplore.palette';
export const palettes = ['mono', 'pastel', 'ocean', 'sage'] as const;
export type Palette = (typeof palettes)[number];

const listeners = new Set<() => void>();

function isPalette(value: unknown): value is Palette {
  return palettes.some((palette) => palette === value);
}

function readPalette(): Palette {
  const current = document.documentElement.dataset.palette;
  if (isPalette(current)) return current;
  try {
    const stored = globalThis.localStorage.getItem(PALETTE_STORAGE_KEY);
    return isPalette(stored) ? stored : 'mono';
  } catch {
    return 'mono';
  }
}

function subscribe(listener: () => void) {
  const syncStored = (event: StorageEvent) => {
    if (event.key !== null && event.key !== PALETTE_STORAGE_KEY) return;
    document.documentElement.dataset.palette = isPalette(event.newValue) ? event.newValue : 'mono';
    listener();
  };
  listeners.add(listener);
  globalThis.addEventListener('storage', syncStored);
  return () => {
    listeners.delete(listener);
    globalThis.removeEventListener('storage', syncStored);
  };
}

/** The accent palette is independent of light and dark, and applies to the whole page. */
export function usePalette() {
  const palette = useSyncExternalStore(subscribe, readPalette);
  const setPalette = useCallback((next: Palette) => {
    document.documentElement.dataset.palette = next;
    let saved = true;
    try {
      globalThis.localStorage.setItem(PALETTE_STORAGE_KEY, next);
    } catch {
      saved = false;
    }
    for (const listener of listeners) listener();
    return saved;
  }, []);
  return { palette, setPalette };
}
