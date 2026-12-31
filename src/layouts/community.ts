import { readFileSync } from 'node:fs';
import { palette, reactions } from '../../shared/community.ts';
import { esc } from './journal.ts';

const world = readFileSync('src/components/world.svg','utf8');
const notice = '<p data-offline><noscript>Enable JavaScript to use the community controls.</noscript></p>';
const receipt = '<div data-verify></div><p class="delivery" role="status"></p>';
const privacyLink = '<a class="text-link" href="/privacy/">Privacy &amp; removal ↗</a>';
function composer(kind:'guest'|'ama'|'feedback') {
  const guest = kind==='guest', feedback = kind==='feedback', max = feedback?1000:500;
  return `<form method="post" autocomplete="off" data-compose="${kind}">
    ${guest ? '<label>Display name (optional)<input maxlength="40" data-alias></label>' : ''}
    <label>${guest?'Message':feedback?'Private feedback':'Question'}<textarea required rows="4" maxlength="${max}"></textarea></label>
    <small>Plain text only · Up to ${max} characters. Please leave out personal information.</small>
    ${guest ? '<div class="note preview"><span class="meta">Preview</span><h3>Anonymous</h3><p>Your message will appear here.</p></div>' : ''}
    <p>${feedback?'Only I can read this inbox. I don’t ask for a name. Cloudflare processes your connection and browser information for delivery and spam prevention.':
      guest?'Your name and message can appear here after review.':'I read questions privately. Selected questions appear here with my answer.'} ${privacyLink}</p>
    <button class="btn primary" disabled>${guest?'Sign guestbook':feedback?'Send privately':'Send question'}</button>${receipt}
  </form>`;
}
function feed(name:'guestbook'|'ama') {
  return `<section data-feed="${name}"><h2>${name==='ama'?'Answered questions':'Recent notes'}</h2>
    <div data-entries></div><p role="status"></p><button class="text-link" hidden>Load more ↓</button></section>`;
}
export function guestbook(key:string) {
  return `<div class="commons" data-community="${esc(key)}"><div class="page-head">
    <a class="text-link" href="/community/">← Community</a>
    <h1>Guest<em>book.</em></h1><p>What brought you here? Leave a few words for the next visitor.</p></div>${notice}
    <div class="common-row"><section><h2>Leave a note</h2>${composer('guest')}</section>${feed('guestbook')}</div></div>`;
}
export function community(key:string) {
  return `<div class="commons" data-community="${esc(key)}">
    <div class="page-head"><p class="eyebrow">Community</p><h1>Leave a <em>mark.</em></h1>
    <p>Add one pixel to a drawing we share, or send a note from your corner of the world.</p>
    <div class="actions"><a class="btn primary" href="/guestbook/">Visit the guestbook ↗</a>
      <a class="text-link" href="#map">Map</a><a class="text-link" href="#questions">Ask me</a>
      <a class="text-link" href="#feedback">Private feedback</a></div></div>${notice}
    <section class="common-row" id="wall">
      <div><p class="meta">01 / Shared canvas</p><h2>Pixel wall</h2>
        <p>Choose a colour. Tap the board or use the arrow keys, then confirm with Place pixel. Anyone can replace a square.</p>
        <div class="swatches" role="group" aria-label="Pixel colour">${palette.map(([name,hex],i)=>
          `<button aria-label="${name}" title="${name}" aria-pressed="${i===1}"><svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" fill="${hex}"/></svg></button>`).join('')}</div>
        <p data-selection id="board-count" aria-live="polite"></p>
        <div class="actions"><button class="btn primary" data-place disabled>Place pixel</button>
        <button class="text-link" data-refresh disabled>Refresh</button><button class="text-link" data-zoom aria-pressed="false">Zoom 2×</button></div>
        ${receipt}<p data-board-status role="status"></p>${privacyLink}
      </div>
      <div class="board-frame"><canvas width="768" height="768" tabindex="0" role="application" aria-label="32 by 32 pixel wall. Use arrow keys to select a cell." aria-describedby="board-count"></canvas>
      </div></section>
    <section class="common-row" id="map">
      <div><p class="meta">02 / Visitor atlas</p><h2>Country contributions</h2>
        <p>Each visit can add a count. Countries appear at five contributions. A VPN can change the estimate.</p>
        <form method="post"><label class="consent"><input type="checkbox" required> I agree to add my approximate network country to this public count.</label>
        <button class="btn primary" disabled>Add my country</button>${receipt}</form>${privacyLink}</div>
      <div>${world}<p data-map-status role="status"></p><ol aria-label="Country contributions"></ol><button data-retry class="text-link" hidden>Retry map</button>
        <small>Map from <a class="text-link" href="https://www.naturalearthdata.com/about/terms-of-use/">Natural Earth</a></small></div>
    </section>
    <div class="common-row" id="questions"><section><p class="meta">03 / Mailbag</p><h2>Ask me anything</h2>${composer('ama')}</section>${feed('ama')}</div>
    <section class="common-row" id="feedback"><div><p class="meta">04 / Just between us</p><h2>Anonymous feedback</h2>
      <p>Something broken? Something you’d like to see? Send me a private note.</p></div>${composer('feedback')}</section></div>`;
}
export function reactionBar(slug:string,key:string) {
  return `<section class="reactions" data-community="${esc(key)}" data-reaction-project="${esc(slug)}">
    <h2>What stood out?</h2><p>Informal feedback · One choice per project each day. ${privacyLink}</p>${notice}
    <div class="actions">${reactions.map(name=>`<button class="btn secondary" disabled data-vote="${name}">${name[0]!.toUpperCase()+name.slice(1)} <span>–</span></button>`).join('')}</div>
    ${receipt}<button data-retry class="text-link" hidden>Retry totals</button></section>`;
}
export function privacy(address:string) {
  return `<article class="commons privacy" data-community=""><div class="page-head"><p class="eyebrow">Site notes</p><h1>Privacy<em>.</em></h1>
    <p>To report a post or pixel, or ask me to remove something, email <a href="mailto:${address}">${address}</a>. Include the page and date, pixel coordinates or your receipt. Please keep private text out of the subject.</p></div>
    <h2>On this device</h2><p>This site remembers recent pages, colour, motion, shortcuts, effects, badges, the retro unlock and cat visits or dismissal. A daily random value helps avoid duplicate votes. A short timer limits repeat country submissions. Pairing credentials stay in memory for up to two minutes of access. Anyone with a pairing link can request control, subject to your approval.</p>
    ${notice}<button class="btn secondary" disabled data-clear-local>Clear local data</button><p role="status"></p>
    <p>Clearing these settings leaves submitted content, browser history and other tabs’ in-memory state in place. Shared Lab links include your settings in the URL. Keep private text out of them.</p>
    <h2>What people can see</h2><p>Approved guestbook notes and optional names, selected questions with answers, and the current pixel at each position are public until removed or replaced. Anonymous feedback stays private to my inbox. Avoid identifying details. Reactions are public totals.</p>
    <p>The map counts contributions, including repeats. Only if you opt in, I add one to a country total based on Cloudflare’s network estimate. Only totals of five or more appear. I store no individual location record and request no GPS access. Aggregate counts are kept indefinitely.</p>
    <h2>Delivery and retention</h2><p>Cloudflare serves these pages and hosts the database. Its network and security logs may include IP addresses, request paths and timestamps. When you submit or start pairing, <a href="https://developers.cloudflare.com/turnstile/reference/turnstile-privacy-addendum/">Turnstile</a> processes browser and network signals. I use a daily keyed value for abuse limits and don’t save your raw IP in the app database.</p>
    <p>Hourly cleanup removes expired pairs and vote digests older than 48 hours. It removes rejected messages after seven days and pending messages including private feedback after 30 days from submission. Provider logs have separate retention. Deleted database records may remain in <a href="https://developers.cloudflare.com/d1/reference/time-travel/">Cloudflare recovery history</a> for up to seven days on Free or 30 days on Paid.</p>
    <a class="text-link" href="/community/">Back to community ↗</a></article>`;
}
