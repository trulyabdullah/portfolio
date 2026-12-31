import { community, guestbook, privacy, reactionBar } from './community.ts';
import { moreLinks, navigation, pagePath, shortcuts, type Page } from '../data/navigation.ts';
import { magnifier, tools } from './tools.ts';
import { profile, journey, history, projects, skills, skillSlug, toolkit } from '../data/content.ts';
import { experiments, isExperiment, projectUrl } from '../data/projects.ts';
import type { Milestone, Project } from '../data/schema.ts';
import { postcard, soon } from '../components/postcard.ts';
import { labCovers } from '../components/labCovers.ts';
import { hostDeck, phoneDeck } from './deck.ts';
import { PlaygroundShell } from './playground.ts';
import { latest } from './reading.ts';
import { nowTeaser } from './personal.ts';
import { posts } from '../data/journal.ts';
import { esc, siteOrigin } from './journal.ts';

const out = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M6 5h13v13"/></svg>';
const down = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16m-7-7 7 7 7-7"/></svg>';
const star = '<svg class="asterisk" aria-hidden="true" viewBox="0 0 16 16"><path fill="currentColor" d="M6 0h4v5l4-3 2 3-5 3 5 3-2 3-4-3v5H6v-5l-4 3-2-3 5-3-5-3 2-3 4 3z"/></svg>';
const address = esc(profile.email);
const email = `<div class="email">
  <a href="mailto:${address}">${address}</a>
  <button data-copy hidden aria-label="Copy email address" title="Copy email address">
    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V3H3v12h2"/></svg>
  </button>
  <small role="status"></small>
</div>`;
const card = postcard(address);


function date(value: string) {
  if (value.length === 4) return value;
  return new Date(value + (value.length === 7 ? '-01' : '') + 'T00:00:00Z')
    .toLocaleDateString('en-US',{ year: 'numeric', month: 'short', timeZone: 'UTC' });
}
function range(item: Milestone) {
  const start = date(item.start);
  const end = item.end ? date(item.end) : 'Present';
  return start === end ? start : start + ' – ' + end;
}
function tags(list: string[]) {
  return `<div class="tags">${list.map(s => `<a href="/about/?skill=${skillSlug(s)}#skills">${esc(s)}</a>`).join('')}</div>`;
}
function experience(item: Milestone, compact = false) {
  return `<article class="job ${compact ? 'compact' : ''}">
    <div class="company" aria-hidden="true"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">
      <rect x="14" y="6" width="32" height="52" rx="6"/><path d="M26 12h8M27 51h6"/>
      <circle cx="43" cy="32" r="13" fill="var(--blue)"/><path d="m37 32 4 4 8-9"/>
    </svg></div>
    <div class="job-copy">
      <div class="row"><h3>${esc(item.organization)}</h3><span class="dates">${range(item)}</span></div>
      <p class="job-role">${esc(item.title)}</p>
      <p>${esc(item.summary)}</p>
      ${compact ? '' : item.details.map(p=>`<p>${esc(p)}</p>`).join('')}
      ${tags(item.skills)}
      ${compact ? `<a class="text-link" href="/about/#${item.id}">See responsibilities ${out}</a>` : ''}
    </div>
  </article>`;
}

function listing(items: Project[], small = false) {
  return `<div class="listing">${items.map(p=>`<article class="entry" data-inspect="card">
    <a class="entry-link" href="${projectUrl(p)}">
      ${small ? '' : p.cover ? `<img src="${esc(p.cover)}" alt="" loading="lazy">` :
        `<span class="tile ${p.demoId ?? ''}" aria-hidden="true">${p.demoId ? labCovers[p.demoId] : esc(p.title[0]!)}</span>`}
      <div><p class="meta">${p.sample ? 'Sample project · ' : ''}${isExperiment(p) ? 'Lab experiment' : esc(p.status)} · ${date(p.date)}</p>
      <h3>${esc(p.title)}</h3>
      <p>${esc(p.summary)}</p></div><span class="go">${out}</span>
    </a>
    ${small ? '' : tags(p.skills)}
  </article>`).join('')}</div>`;
}

function projectPage(p: Project, sitekey:string) {
  const study = p.caseStudy;
  const experiment = isExperiment(p);
  const controls = p.demoId === 'window-seat'
    ? '<button id="reset" class="btn secondary" hidden>Reset to daylight</button>' : '';
  const visual = p.demoId === 'portfolio' ? `<section class="card-demo" data-demo="portfolio" data-inspect="demo" aria-label="Project card demo">
    <p class="instructions">The illustration and title open the same case study. The skill links below lead to related work.</p>
    ${listing(experiments.filter(e=>e.demoId==='window-seat'))}
    <button hidden class="btn primary" data-inspector role="switch" aria-checked="false">Inspect this card</button>
  </section>` : p.demoId && p.demoId !== 'window-seat' && p.demoId !== 'pocket-remote' ? PlaygroundShell(p.demoId) :
    p.demoId ? `<div class="study-visual" data-inspect="demo">${card}</div>` :
    p.cover ? `<img class="cover" src="${esc(p.cover)}" alt="${esc(p.title)} preview">` :
    `<div class="cover monogram" aria-hidden="true">${esc(p.title.slice(0,2))}</div>`;
  return `<article class="study">
    ${p.demoId === 'pocket-remote' ? hostDeck(sitekey) : `<div class="study-head">
      <div>
        <a class="text-link" href="${experiment ? '/lab/' : '/projects/'}">← ${experiment ? 'Lab' : 'Work'}</a>
        <p class="meta">${p.sample ? 'Sample project · ' : ''}${date(p.date)} · ${esc(p.status)} · ${esc(p.role)}</p>
        <h1>${esc(p.title)}<span>.</span></h1>
        <p>${esc(p.summary)}</p>${tags(p.skills)}
        <div class="actions">
          ${study ? `<a class="text-link" href="#hardest">Show me the hardest part ${down}</a>` : ''}
          ${p.live ? `<a class="text-link" href="${esc(p.live)}">Live demo ${out}</a>` : ''}
          ${p.source ? `<a class="text-link" href="${esc(p.source)}">Source ${out}</a>` : ''}
        </div>${controls}
      </div>
      ${visual}
    </div>`}
    ${study ? `<div class="story section">
      <h2>The problem</h2><div><p>${esc(study.problem)}</p><p>${esc(study.constraints)}</p>
      <ol class="flow">${study.flow.map(step=>`<li>${esc(step)}</li>`).join('')}</ol></div>
      <h2 id="hardest">The hardest part</h2><div><p>${esc(study.hardest)}</p><p>${esc(study.approach)}</p></div>
      <h2>What I learned</h2><div><p>${esc(study.outcome)}</p><p>${esc(study.lesson)}</p></div>
    </div>` : ''}
    ${reactionBar(p.slug,sitekey)}
  </article>`;
}

function filters(name: string, options: [string,string][]) {
  return `<div class="filters" hidden role="group" aria-label="Filter by ${name}">
    ${[['','All'], ...options].map(([key,label]) => `<button type="button" data-filter="${esc(key!)}" aria-pressed="${!key}">${esc(label!)}</button>`).join('')}
  </div><p class="count" role="status"></p>`;
}
function skillList() {
  const options: [string,string][] = [...skills].map(([key,s]) => [key,s.label]);
  return filters('skill', options) + `<div class="evidence">${journey.filter(e=>e.skills.length).map(e =>
    `<a data-match="${e.skills.map(skillSlug).join(' ')}" href="${esc(e.evidence[0] ?? '#'+e.id)}">
      <strong>${esc(e.title)} · ${esc(e.organization)}</strong><span>${esc(e.skills.join(', '))}</span>${out}
    </a>`).join('')}</div>`;
}
function timeline() {
  return filters('milestone', [['education','Education'],['experience','Experience'],['project','Projects & experiments']])
    + `<div class="timeline" data-inspect="timeline">${journey.map(m => `<details id="${m.id}" data-match="${m.kind}">
    <summary><span class="dates">${range(m)}</span><span><strong>${esc(m.title)}</strong><small>${esc(m.organization)}</small></span></summary>
    <div><p>${esc(m.summary)}</p>${m.details.map(d=>`<p>${esc(d)}</p>`).join('')}
      ${tags(m.skills)}${m.evidence.map(url=>`<a class="text-link" href="${esc(url)}">See the work ${out}</a>`).join('')}
    </div></details>`).join('')}</div>`;
}

export function renderPage(layout: string, body: string, page: Page, sitekey = '') {
  const title = page.section === '/' ? page.title : page.title + ' — ' + profile.name;
  const work = history.filter(h=>h.kind === 'experience');
  const primary = [...projects, ...experiments].filter(p => p.featured);
  const featured = (primary.length ? primary : projects).slice(0,2);
  const samples = [...new Set([...featured, ...experiments])].slice(0,2);
  const slots: Record<string, () => string> = {
    out:()=>out, down:()=>down, star:()=>star,
    title:()=>esc(title), description:()=>esc(page.summary),
    role:()=>esc(profile.role), name:()=>esc(profile.name),
    resume:()=>profile.resumePath, github:()=>esc(profile.github), bio:()=>esc(profile.bio), availability:()=>esc(profile.availability),
    navigation:()=>navigation.map(n => {
      const key = Object.entries(shortcuts).find(([,url])=>url===n.href)?.[0];
      return `<a href="${n.href}"${key ? ' data-go="'+key+'"' : ''}${page.section===n.href ? ' aria-current="page"' : ''}>${esc(n.label)}</a>`;
    }).join('') + `<details class="more-nav"><summary>More</summary><div>${moreLinks.map(n =>
      `<a href="${n.href}"${page.section===n.href?' aria-current="page"':''}>${n.label}</a>`).join('')}</div></details>`,
    community:()=>community(sitekey), guestbook:()=>guestbook(sitekey), privacy:()=>privacy(address),
    robots:()=>{
      const origin=esc(siteOrigin());
      if (page.private || page.sample) return '<meta name="robots" content="noindex">';
      const url=origin+pagePath(page);
      return `${process.env.SITE_TARGET==='production'?'':'<meta name="robots" content="noindex">'}
        <link rel="canonical" href="${url}">
        <meta property="og:url" content="${url}">
        <meta property="og:image" content="${origin}/share.png">
        <meta property="og:image:alt" content="Abdullah Ansari and an illustrated seaside studio">
        <meta name="twitter:card" content="summary_large_image">`;
    },
    route:()=>page.private ? '' : `data-route="${pagePath(page)}"`,
    tools:()=>tools, magnifier:()=>magnifier,
    postcard:()=>card, email:()=>email, soon:()=>soon,
    contact:()=>`<section class="contact"><div><p class="eyebrow"><span class="available"></span>${esc(profile.availability)}</p>
      <h2>Let’s <em>talk.</em></h2></div>${email}</section>`,
    work:()=>work.map(m=>experience(m, page.section==='/')).join(''),
    workPlain:()=>work.map(m=>experience(m,true)).join(''),
    education:()=>history.filter(m=>m.kind==='education').slice(0,1).map(m=>
      `<h3>${esc(m.title)}</h3><p>${esc(m.organization)}</p><p>${range(m)} · ${esc(m.summary)}</p>
      <a class="text-link" href="/about/#${m.id}">View timeline ${out}</a>`).join(''),
    projects:()=>listing(projects), featured:()=>listing(featured), experiments:()=>listing(experiments),
    samples:()=>listing(samples,true), timeline, skills:skillList,
    toolkit:()=>Object.entries(toolkit).map(([key,list])=>`<p><b>${key}</b> ${esc(list.join(' · '))}</p>`).join(''),
    caseStudy:()=>projectPage(page.study!,sitekey), phoneDeck,
    generated:()=>page.html!,
    feed:()=>posts.length?'<link rel="alternate" type="application/rss+xml" title="Field notes" href="/rss.xml">':'',
    journal:()=>latest||nowTeaser?`<div class="journal-links section">${nowTeaser}${latest}</div>`:'',
  };
  const source = layout.replace('{{page}}', () => body);
  return source.replace(/\{\{([\w-]+)\}\}/g, (_, key: string) => {
    if (!Object.hasOwn(slots, key)) throw Error('Unknown template value: ' + key);
    return slots[key]!();
  });
}
