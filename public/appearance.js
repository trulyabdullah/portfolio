try {
  const mode = localStorage.getItem('appearance');
  if (mode === 'dark' || mode === 'light') document.documentElement.dataset.theme = mode;
} catch { /* CSS follows the system preference if storage is unavailable. */ }
