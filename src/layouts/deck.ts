import { deck } from '../data/content.ts';
import { isExperiment, projectUrl } from '../data/projects.ts';
import { labCovers } from '../components/labCovers.ts';
import { esc } from './journal.ts';

const phone = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="2" width="14" height="20" rx="3"/><path d="M11 18h2"/></svg>';
const title = (index:number) => esc(deck[index]!.title);
const order = (index:number) => String(index+1).padStart(2,'0');
const actions = `<div class="deck-actions" hidden>
  <button data-move="-1" aria-label="Previous">← <span>Previous</span></button>
  <button data-details aria-expanded="false">Show details</button>
  <button data-move="1" aria-label="Next"><span>Next</span> →</button>
</div>`;
const timer = '<span class="expiry" hidden></span>';

export function hostDeck(sitekey:string) {
  return `<div class="deck-layout" id="deck" data-sitekey="${esc(sitekey)}">
    <div class="deck-intro">
      <a class="text-link" href="/lab/">← Lab</a>
      <h1>Pocket <em>Remote.</em></h1>
      <p id="deck-intro">Flip through my projects here, or pair a phone to control the deck for two minutes.</p>
      <div class="pair-area">
        <button class="btn primary" id="pair" hidden>${phone} Use my phone</button>
        <div id="challenge"></div>
        <div class="invite" hidden>
          <canvas aria-label="Single-use QR code for the project controller" role="img" hidden></canvas>
          <div><p id="scan"></p>
            <button class="text-link" id="copy-invite">Copy pairing link</button>
            <button class="text-link" id="open-remote" hidden>Open controller ↗</button>
            <input type="text" readonly hidden aria-label="Pairing link" autocomplete="off">
          </div>
        </div>
        <div class="confirm" hidden>
          <p>Do both screens show this code?</p>
          <strong class="pair-code"></strong>
          <div class="actions"><button class="btn primary" id="approve">Approve</button><button class="btn secondary" id="reject">Reject</button></div>
        </div>
        <p id="pair-status" role="status"></p>
        <div class="pair-end">${timer}<button class="text-link" data-disconnect hidden>Disconnect</button></div>
        <noscript><p>Pairing needs JavaScript. <a class="text-link" href="/projects/">Browse all work ↗</a></p></noscript>
      </div>
      <a class="text-link" href="#hardest">Show me the hardest part ↓</a>
    </div>
    <section class="deck-view" aria-label="Project deck" data-inspect="deck">
      <div class="deck-stack" aria-live="polite">${deck.map((p,i)=>{
        const detail = p.caseStudy?.hardest ?? p.role+' · '+p.skills.join(', ');
        const image = p.cover ? `<img class="deck-image" alt="" src="${esc(p.cover)}" loading="lazy">` :
          `<span class="tile ${p.demoId ?? ''}" aria-hidden="true">${p.demoId ? labCovers[p.demoId] : esc(p.title[0]!)}</span>`;
        return `<article data-project="${p.slug}" ${i?'hidden':''}>
          <div class="deck-meta meta"><span>${p.sample?'Sample project':isExperiment(p)?'Lab experiment':'Project'}</span>
            <span>${order(i)} / ${String(deck.length).padStart(2,'0')}</span></div>
          ${image}
          <h2><a href="${projectUrl(p)}">${title(i)} ↗</a></h2>
          <p>${esc(p.summary)}</p>
          <div class="deck-detail" hidden><strong>${p.caseStudy?'The hardest part':'My role'}</strong><p>${esc(detail)}</p></div>
        </article>`;
      }).join('')}</div>
      ${actions}
    </section>
  </div>`;
}

export function phoneDeck() {
  return `<section class="phone-deck">
    <p class="eyebrow">${phone} Pocket Remote ${timer}</p>
    <h1>Project <em>remote.</em></h1>
    <p role="status" id="remote-status">Scan the QR code on the project deck or open a pairing link.</p>
    <strong class="pair-code" hidden></strong>
    <div id="controls" hidden>
      <div class="project-keys" role="group" aria-label="Select a project">${deck.map((p,i)=>
        `<button data-project="${p.slug}" aria-pressed="false"><span>${order(i)}</span>${title(i)}${p.sample?' · Sample':''}</button>`
      ).join('')}</div>
      ${actions}
    </div>
    <button class="text-link" data-disconnect hidden>Disconnect</button>
    <a class="text-link" id="back-to-deck" href="/lab/pocket-remote/">Open the project deck ↗</a>
  </section>`;
}
