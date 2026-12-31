try {
  if (localStorage.getItem('still') === 'true') document.documentElement.dataset.still = 'true';
  const mode = localStorage.getItem('appearance');
  if (mode === 'dark' || mode === 'light') document.documentElement.dataset.theme = mode;
  const accent = localStorage.getItem('accent');
  if (accent === 'forest' || accent === 'plum') document.documentElement.dataset.accent = accent;
} catch { /* CSS follows the system preference if storage is unavailable. */ }
