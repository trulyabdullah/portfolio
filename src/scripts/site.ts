import './discovery.ts';
import './effects.ts';
import { reduced } from './preferences.ts';
const root = document.documentElement;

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

if (document.querySelector('.postcard')) void import('./home.ts');
if (document.querySelector('#deck')) void import('./host.ts');
if (document.querySelector('#journey')) void import('./about.ts');
if (document.querySelector('.journal')) void import('./journal.ts');
const more = document.querySelector<HTMLDetailsElement>('.more-nav')!;
document.addEventListener('click', e=>{ if (!more.contains(e.target as Node)) more.open=false; });
document.addEventListener('keydown', e=>{
  if (e.key==='Escape' && more.open) {
    more.open=false;
    more.querySelector('summary')!.focus();
  }
});
if (document.querySelector('[data-community]')) void import('./community.ts').catch(()=>{
  document.querySelectorAll('[data-offline]').forEach(n=>n.textContent='Controls are unavailable. Reload to try again.');
});

const registry={
  pathfinding:()=>import('../demos/pathfinding.ts'),
  sorting:()=>import('../demos/sorting.ts'),
  terrain:()=>import('../demos/terrain.ts'),
  particles:()=>import('../demos/particles.ts'),
  illusions:()=>import('../demos/illusions.ts'),
  shader:()=>import('../demos/shader.ts'),
  search:()=>import('../demos/search.ts'),
};
const stage=document.querySelector<HTMLElement>('[data-demo]');
if (stage && Object.hasOwn(registry,stage.dataset.demo!)) {
  const load=registry[stage.dataset.demo as keyof typeof registry];
  let cleanup:(()=>void)|undefined;
  let active=true;
  async function start() {
    try {
      const {mount}=await load();
      if (active && !cleanup) cleanup=mount(stage!,new URLSearchParams(location.search));
    } catch {
      stage!.querySelector('.instructions')!.textContent='Static view. Reload to try the interactive version.';
    }
  }
  void start();
  addEventListener('pagehide',()=>{ active=false; cleanup?.(); cleanup=undefined; });
  addEventListener('pageshow',event=>{ if (event.persisted) { active=true; void start(); } });
}

const copy = document.querySelector<HTMLButtonElement>('[data-copy]');
if (copy) {
  const address = document.querySelector<HTMLAnchorElement>('.email a')!;
  const status = document.querySelector<HTMLElement>('.email [role=status]')!;
  let timer: number;
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(address.textContent.trim());
      status.textContent = 'Email copied!';
    } catch {
      const selection = getSelection();
      const range = document.createRange();
      range.selectNodeContents(address);
      selection?.removeAllRanges();
      selection?.addRange(range);
      status.textContent = 'Select and copy the address manually.';
    }
    timer = window.setTimeout(() => status.textContent = '', 4500);
  });
}

if (!reduced.matches && !root.dataset.still && 'IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('revealed');
      reveal.unobserve(entry.target);
    }
  }, { threshold: 0.05 });
  document.querySelectorAll('.section, .entry, .job, .soon, .contact').forEach(node=>reveal.observe(node));
}
