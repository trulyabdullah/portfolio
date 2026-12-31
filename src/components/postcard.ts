import { coast } from './coast.ts';

const illustration = coast();
const stamp = `<svg class="stamp" viewBox="0 0 180 120" aria-hidden="true" fill="none" stroke="currentColor">
  <defs>
    <path id="post-waves" d="M2 55C27 37 48 72 78 51" />
    <path id="post-arc" d="M84 61a34 34 0 1 1 68 0" />
  </defs>
  <g stroke-width="2.2">
    <use href="#post-waves"/><use href="#post-waves" y="9"/><use href="#post-waves" y="18"/>
    <circle cx="118" cy="60" r="49"/><circle cx="118" cy="60" r="45" stroke-width="1"/>
    <path d="M88 65h60m-60 16h60"/>
    <path d="M100 60v-7h5m26 0h5v7m-29 0V48h5l6-6 6 6h5v12m-14 0v-6q3-5 6 0v6"/>
  </g>
  <g stroke="none" fill="currentColor" text-anchor="middle" letter-spacing="2" font-family="monospace" font-weight="bold" font-size="11">
    <text><textPath href="#post-arc" startOffset="50%">INDIA POST</textPath></text>
    <text x="119" y="77">BY AIR</text><text x="119" y="95">✦</text>
  </g>
</svg>`;

const flight = `<svg class="flight" viewBox="0 0 190 110" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7">
  <path class="trail" stroke-dasharray="5 6" d="M5 96C43 106 98 78 80 53C54 21 31 88 91 77Q121 73 148 33"/>
  <g class="plane" stroke-linejoin="round"><path fill="var(--paper)" d="m133 30 49-24-14 45-13-13-10 7-2-12z"/><path d="m143 33 39-27-27 32m-10 7 5-12 32-27" /><path fill="currentColor" d="m145 45 5-12 5 5z"/></g>
</svg>`;

export function postcard(email: string) {
  return `<figure id="window" class="postcard" data-inspect="postcard">
    ${flight}
    <div class="card-body">
      <div class="card-front">
        <div class="coast" data-time="day" role="img" aria-label="Pixel art of a black cat watching the seaside in daylight">${illustration}</div>
        ${stamp}
        <a class="lit-window" href="/room/" title="Explore my room" aria-label="Explore my room"><svg viewBox="0 0 36 36" aria-hidden="true"><path fill="#2c3b5d" d="M5 4h26v26h4v4H1v-4h4z"/><path fill="#ffdf82" d="M8 7h8v10H8zm12 0h8v10h-8zM8 20h8v10H8zm12 0h8v10h-8z"/></svg></a>
        <button class="pet" hidden aria-label="Pet the cat" title="Pet the cat"><span aria-hidden="true">♥</span></button>
        <div class="card-caption">
          <button class="next-time" id="next-time" hidden title="Change time of day" aria-label="Daylight · Change time of day">
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10a9 9 0 0 1 16-4l2 3m0-6v6h-6M21 14a9 9 0 0 1-16 4l-2-3m0 6v-6h6"/></svg>
            <span>Daylight</span>
          </button>
          <span>Somewhere by the sea</span>
          <button class="flip" hidden>Flip card <svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><path d="M6 8V4h12v5m0 6v5H6v-4M8 15c-8-1-8-6-1-7m9 0c8 1 8 6-2 7m3-3-3 3 3 3"/></svg></button>
        </div>
      </div>
      <div class="card-back" inert>
        <span class="airmail">AIR MAIL</span>
        <div class="message">
          <h3>Hey, you found the back!</h3>
          <p>I drew this coast with code. The cat has a soft spot for head pats. Give it a tap when you flip back.</p>
          <p class="signature">Abdullah</p>
        </div>
        <div class="card-caption">
          <a href="mailto:${email}">Write back ↗</a>
          <button class="flip" hidden>Flip back ↻</button>
        </div>
      </div>
    </div>
    <figcaption aria-live="polite" class="sr-only"></figcaption>
  </figure>`;
}

export const soon = `<aside class="soon">
  <svg viewBox="0 0 80 51" aria-hidden="true" shape-rendering="crispEdges">
    <g fill="currentColor">
      <path d="M8 44h64v2H8z"/>
      <path class="tail" d="M25 42h-9v-2h-5v-5h-3v-6h5v5h3v4h9z"/>
      <path d="M18 44V31h3v-4h4V12h4v3h4v3h10v-3h4v-3h4v19h-3v4h-4v9z"/>
      <path d="M48 39h5v5H36v-4h5z"/>
    </g>
    <g fill="var(--paper)" class="eyes"><path d="M32 23h3v5h-3zm12 0h3v5h-3z"/></g>
    <path fill="#f5a185" d="M37 29h4v2h-4z"/>
    <path class="paw" d="M39 35h12v4H39z" fill="currentColor"/>
    <path d="M40 42h11l5-16h17l-5 18H40z" fill="#638bfa" stroke="var(--ink)" stroke-width="1.6"/>
    <path fill="white" d="M60 32h3v2h2v2h-2v2h-3v-2h-2v-2h2z"/>
    <path class="spark" fill="#f49b3b" d="M59 8h3v5h4v2h-4v5h-3v-5h-4v-2h4zM71 4h2v3h3v2h-3v3h-2V9h-3V7h3z"/>
  </svg>
  <p>More projects on the way<span class="dots" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span></p>
</aside>`;
