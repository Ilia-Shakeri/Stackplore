(() => {
  const storageKey = 'stackplore.theme';
  let preference = 'system';

  try {
    const stored = globalThis.localStorage.getItem(storageKey);
    if (stored === 'light' || stored === 'dark' || stored === 'system') {
      preference = stored;
    }
  } catch {
    preference = 'system';
  }

  const systemIsDark = globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  const resolved = preference === 'system' ? (systemIsDark ? 'dark' : 'light') : preference;
  const root = globalThis.document.documentElement;

  root.dataset.theme = resolved;
  root.dataset.themePreference = preference;
  root.style.colorScheme = resolved;

  try {
    const palette = globalThis.localStorage.getItem('stackplore.palette');
    root.dataset.palette = ['pastel', 'ocean', 'sage'].includes(palette) ? palette : 'mono';
  } catch {
    root.dataset.palette = 'mono';
  }

  const themeColor = globalThis.document.querySelector('meta[name="theme-color"]');
  themeColor?.setAttribute('content', resolved === 'dark' ? '#0b0b0b' : '#efefed');
})();
