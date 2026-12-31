const root = document.documentElement;
const theme = document.querySelector<HTMLButtonElement>('#theme')!;
const system = matchMedia('(prefers-color-scheme: dark)');
export const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const motion = document.querySelector<HTMLButtonElement>('#motion')!;
const reduce = document.querySelector<HTMLButtonElement>('#reduce')!;
const modes = document.querySelectorAll<HTMLButtonElement>('[data-mode]');
const colors = document.querySelectorAll<HTMLButtonElement>('[data-color]');

export function saved(name:string) {
  try { return localStorage.getItem(name); } catch { return null; }
}
export function save(name:string, value?:string) {
  try {
    if (value) localStorage.setItem(name,value);
    else localStorage.removeItem(name);
  } catch { /* Settings still work for the current page. */ }
}
function reflect() {
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : system.matches;
  theme.toggleAttribute('data-dark', dark);
  theme.setAttribute('aria-label', dark ? 'Use light theme' : 'Use dark theme');
  modes.forEach(b => b.setAttribute('aria-pressed',String(b.dataset.mode === (root.dataset.theme || 'system'))));
  colors.forEach(b => b.setAttribute('aria-pressed',String(b.dataset.color === (root.dataset.accent || 'blue'))));
  motion.hidden = reduced.matches;
  motion.textContent = root.dataset.still ? 'Resume motion' : 'Pause motion';
  reduce.disabled = reduced.matches;
  reduce.textContent = reduced.matches ? 'Motion off on device' : motion.textContent;
}
export function setTheme(value:string) {
  if (value === 'system') delete root.dataset.theme;
  else root.dataset.theme = value;
  save('appearance', root.dataset.theme);
  reflect();
}
export function setAccent(value:string) {
  if (value === 'blue') delete root.dataset.accent;
  else root.dataset.accent = value;
  save('accent', root.dataset.accent);
  reflect();
}
export function toggleMotion() {
  if (root.dataset.still) delete root.dataset.still;
  else root.dataset.still = 'true';
  save('still', root.dataset.still);
  reflect();
  dispatchEvent(new Event('motionchange'));
}

theme.onclick = () => setTheme(theme.hasAttribute('data-dark') ? 'light' : 'dark');
theme.hidden = false;
motion.onclick = reduce.onclick = toggleMotion;
modes.forEach(b => b.onclick = () => setTheme(b.dataset.mode!));
colors.forEach(b => b.onclick = () => setAccent(b.dataset.color!));
document.querySelector<HTMLButtonElement>('#reset-colors')!.onclick = () => {
  setTheme('system');
  setAccent('blue');
};
system.addEventListener('change', reflect);
reduced.addEventListener('change', reflect);
function skipMotion(e:PageSwapEvent|PageRevealEvent) {
  if (root.dataset.still || reduced.matches) e.viewTransition?.skipTransition();
}
addEventListener('pageswap', skipMotion);
addEventListener('pagereveal', skipMotion);
addEventListener('pageshow', event => {
  if (!event.persisted) return;
  const mode = saved('appearance');
  const accent = saved('accent');
  if (mode === 'dark' || mode === 'light') root.dataset.theme = mode;
  else delete root.dataset.theme;
  if (accent === 'forest' || accent === 'plum') root.dataset.accent = accent;
  else delete root.dataset.accent;
  if (saved('still') === 'true') root.dataset.still = 'true';
  else delete root.dataset.still;
  reflect();
  dispatchEvent(new Event('motionchange'));
});
reflect();
