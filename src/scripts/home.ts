import { times, type Daylight } from '../../shared/scene.ts';

const art = document.querySelector<HTMLElement>('.coast')!;
const caption = document.querySelector('figcaption')!;
const next = document.querySelector<HTMLButtonElement>('#next-time')!;
const reset = document.querySelector<HTMLButtonElement>('#reset');

const look = { day: 'in daylight', sunset: 'at sunset', night: 'at night' };
let current: Daylight = 'day';

function show(time: Daylight) {
  current = time;
  art.dataset.time = time;
  art.setAttribute('aria-label', `Pixel art of a cat watching the sea ${look[time]}`);
  caption.textContent = 'Seaside ' + look[time];
  next.querySelector('span')!.textContent = { day: 'Daylight', sunset: 'Sunset', night: 'Night' }[time];
  next.setAttribute('aria-label',next.querySelector('span')!.textContent+' · Change time of day');
}
function cycle() {
  show(times[(times.indexOf(current)+1)%times.length]!);
}
next.hidden = false;
next.addEventListener('click', cycle);
if (reset) {
  reset.hidden = false;
  reset.addEventListener('click', () => show('day'));
}

const card = document.querySelector<HTMLElement>('.postcard')!;
const front = card.querySelector<HTMLElement>('.card-front')!;
const back = card.querySelector<HTMLElement>('.card-back')!;
const pet = card.querySelector<HTMLButtonElement>('.pet')!;
pet.hidden = false;
let petTimer: number;
pet.addEventListener('click', () => {
  clearTimeout(petTimer);
  pet.classList.add('loved');
  caption.textContent = 'Purr! The cat liked that.';
  petTimer = window.setTimeout(() => pet.classList.remove('loved'), 1250);
});
for (const button of card.querySelectorAll<HTMLButtonElement>('.flip')) {
  button.hidden = false;
  button.addEventListener('click', () => {
    const flipped = card.classList.toggle('flipped');
    back.inert = !flipped;
    front.inert = flipped;
    (flipped ? back : front).querySelector<HTMLButtonElement>('.flip')!.focus({ preventScroll: true });
  });
}
card.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !back.inert) back.querySelector<HTMLButtonElement>('.flip')!.click();
});
const pointer = matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)');
card.addEventListener('pointermove', e => {
  if (!pointer.matches || document.documentElement.dataset.still) return;
  const bounds = card.getBoundingClientRect();
  card.style.setProperty('--rx', (0.5 - (e.clientY-bounds.top)/bounds.height)*8 + 'deg');
  card.style.setProperty('--ry', ((e.clientX-bounds.left)/bounds.width-0.5)*11 + 'deg');
});
card.addEventListener('pointerleave', () => {
  card.style.removeProperty('--rx');
  card.style.removeProperty('--ry');
});
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(([entry]) => card.classList.toggle('offscreen', !entry?.isIntersecting));
  observer.observe(card);
}
