import { roomArt } from '../components/room.ts';
import { labCovers } from '../components/labCovers.ts';
import { personal } from '../data/journal.ts';

export const stops=[
  ['monitor','Projects','On the monitor','/projects/','/projects/'],
  ['keys','Setup','At the desk','/uses/','/room/#setup'],
  ['books','Books','The top shelf','/shelf/#books','/room/#books'],
  ['console','Games','The handheld','/shelf/#games','/room/#games'],
  ['phones','Music','The headphones','/shelf/#music','/room/#music'],
  ['board','Bucket list','On the pinboard','/personal/#bucket-list','/room/#bucket-list'],
  ['camera','Gallery','Through the lens','/gallery/','/room/#gallery'],
].map(([id,label,hint,sample,project])=>({id,label:label!,hint:hint!,url:(personal?sample:project)!}));

const guide=`<section id="studio-guide"><h2>Studio <em>notes.</em></h2>
  <div class="guide-grid">
    <section id="setup"><h3>Setup</h3><p>TypeScript and Vite build the pages. The shared pixel wall and Pocket Remote use Cloudflare Workers and D1.</p><a class="text-link" href="/projects/portfolio/">Inside the portfolio ↗</a></section>
    <section id="books"><h3>Reading shelf</h3><p>A short reading list from the build. Start with a worked example of why two routes of equal length take different amounts of work to find.</p><a class="text-link" href="/lab/pathfinding/#hardest">Read the pathfinding case study ↗</a></section>
    <section id="games"><h3>Games</h3><p>Rearrange the walls to get the cat to the paper plane. Can you give it a path exactly ten steps long?</p><a class="text-link" href="/lab/pathfinding/">Try the puzzle ↗</a></section>
    <section id="music"><h3>Music in pixels</h3><p>A silent rhythm study. Read each row left to right. The blue squares mark two beats against three over the same six counts.</p>
      <svg class="beat-print" viewBox="0 0 240 72" role="img" aria-label="Two beats on counts one and four, three on one, three and five">${Array.from({length:12},(_,i)=>`<rect x="${(i%6)*40}" y="${Math.floor(i/6)*38}" width="32" height="32" rx="6" fill="${i%(i<6?3:2)?'var(--line)':'var(--blue)'}"/>`).join('')}</svg></section>
    <section id="bucket-list"><h3>Project bucket list</h3><p>Pair a real phone with a laptop across two networks. Test the controls in person and check that the old link expires after two minutes.</p><a class="text-link" href="/lab/pocket-remote/">Explore Pocket Remote ↗</a></section>
    <section id="gallery"><h3>Gallery</h3><p>Three little prints made with SVG. Open one to explore the experiment behind it.</p><div class="mini-prints">${(['terrain','particles','shader'] as const).map(slug=>`<a href="/lab/${slug}/" aria-label="${slug}">${labCovers[slug]}</a>`).join('')}</div></section>
  </div></section>`;

export function bedroom() {
  return `<article class="bedroom">
    <div class="page-head"><p class="eyebrow">Behind the postcard</p><h1>My <em>room.</em></h1>
    <p>The desk gets the afternoon sun. The cat gets the best seat. Pick a number or try the lamp.</p></div>
    <div class="studio">${roomArt()}
      ${stops.map(({id,label,url},i)=>`<a class="spot s-${id}" href="${url}" aria-label="${i+1} · ${label}" title="${label}"><span>${i+1}</span></a>`).join('')}
      <button class="spot s-lamp" hidden aria-label="Desk lamp" aria-pressed="false" title="Switch day and night"><span>☼</span></button>
    </div>
    <div class="studio-key">${stops.map(({label,hint,url},i)=>`<a href="${url}"><b>${i+1}</b><span>${label}<small>${hint}</small></span></a>`).join('')}
      <button hidden data-light aria-pressed="false">Switch to night</button></div>
    <div class="room-secrets" hidden>
      <div><h2>Under the <em>desk.</em></h2><p>A tiny controller with six arrows scratched into the wood.</p>
        <button class="btn secondary" data-trouble>Do not press</button>
        <p role="status" id="prank-note"></p>
      </div>
      <div><div class="play-pad" tabindex="0" role="group" aria-label="Room play area" aria-describedby="code-hint">
        <p id="code-hint">Focus here and use the arrow keys, or tap in this order within eight seconds.</p>
        <strong>↑ ↑ → ↓ ← ↑</strong>
        <div class="pad-keys">${['Left','Up','Down','Right'].map((dir,i)=>`<button aria-label="${dir} arrow" data-arrow="Arrow${dir}">${'←↑↓→'[i]}</button>`).join('')}</div>
        <p role="status" id="pad-result"></p>
      </div><button class="text-link" data-retro hidden>Use retro theme</button></div>
    </div>
    ${personal?'':guide}
  </article>`;
}
