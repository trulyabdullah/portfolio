const root = document.documentElement;
const toggle = document.querySelector<HTMLButtonElement>('#theme')!;
const system = matchMedia('(prefers-color-scheme: dark)');

function reflectTheme() {
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : system.matches;
  toggle.toggleAttribute('data-dark', dark);
  toggle.setAttribute('aria-label', dark ? 'Use light theme' : 'Use dark theme');
}
toggle.addEventListener('click', () => {
  root.dataset.theme = toggle.hasAttribute('data-dark') ? 'light' : 'dark';
  try { localStorage.setItem('appearance', root.dataset.theme); } catch { /* Session only. */ }
  reflectTheme();
});
system.addEventListener('change', reflectTheme);
reflectTheme();
toggle.hidden = false;

const clock = document.querySelector<HTMLElement>('.clock')!;
const time = clock.querySelector('time')!;
const india = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true,
});
function updateClock() {
  const now = new Date();
  time.dateTime = now.toISOString();
  time.textContent = india.format(now) + ' IST';
}
updateClock();
clock.hidden = false;
setInterval(updateClock, 15_000);

if (location.pathname === '/') {
  const links = document.querySelectorAll('nav a');
  const work = document.querySelector('#work')!;
  const about = document.querySelector('#about')!;
  const highlight = () => {
    const atEnd = window.innerHeight + scrollY >= root.scrollHeight - 3;
    const id = atEnd || about.getBoundingClientRect().top < innerHeight * .45
      ? '#about' : work.getBoundingClientRect().top < innerHeight * .45 ? '#work' : '';
    links.forEach(link => {
      if (link.getAttribute('href') === '/' + id) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  };
  highlight();
  addEventListener('scroll', highlight, { passive: true });
  addEventListener('resize', highlight);
}
