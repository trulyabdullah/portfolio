import { personal } from '../data/journal.ts';
import { projects } from '../data/content.ts';
import { loadYears, type Recap } from '../data/years.ts';
import { page, copy, esc, stamp, heading } from './journal.ts';

export const years=loadYears();
const url=(year:number)=>'/wrapped/'+year+'/';
const section=personal?'/personal/':'/wrapped/';
const archive=(active?:number)=>`<div class="year-links">
  ${personal?'<a href="/personal/">← Personal</a>':''}
  <a href="/wrapped/">All years</a>
  ${years.map(y=>`<a ${active===y.year?'aria-current="page"':''} href="${url(y.year)}">${y.year}</a>`).join('')}</div>`;

function slides(y:Recap) {
  const list=(items?:string[])=>items?.length?'<ul>'+items.map(s=>'<li>'+s+'</li>').join('')+'</ul>':'';
  const format=(n?:number|null)=>n==null?'Not tracked':n.toLocaleString('en-US');
  const picks=(items:Recap['goals'])=>list(items?.map(t=>t.href?`<a href="${esc(t.href)}">${esc(t.name)} ↗</a>`:esc(t.name)));
  const c=y.sources.contributions;
  const ids=y.projects?.map(id=>`<a href="/projects/${id}/">${esc(projects.find(p=>p.slug===id)!.title)} ↗</a>`);
  const titles=y.games?.map(id=>esc(personal!.shelf.find(g=>g.id===id)!.title));
  return [
    ['projects','Projects shipped',format(ids?.length),list(ids),esc(y.sources.projects??'')],
    ['github','GitHub contributions',format(y.contributions),'',c?`<a href="${esc(c.url)}">${y.sample?'Example · ':''}${c.scope} profile ↗</a> · ${stamp(c.captured)}`:''],
    ['anime','Anime episodes watched',format(y.episodes),'',esc(y.sources.episodes??'')],
    ['manga','Manga chapters read',format(y.chapters),'',esc(y.sources.chapters??'')],
    ['games','Games completed',format(titles?.length),list(titles),esc(y.sources.games??'')],
    ['tech','Technologies used',format(y.technologies?.length),picks(y.technologies)],
    ['moments','Milestones',format(y.milestones?.length),list(y.milestones?.map(m=>stamp(m.date)+' · '+esc(m.name)))],
    ['finds','Discoveries',format(y.discoveries?.length),picks(y.discoveries)],
    ['lessons','Lessons from mistakes',format(y.mistakes?.length),list(y.mistakes?.map(esc))],
    ['goals','Goals for '+(y.year+1),format(y.goals?.length),picks(y.goals)],
  ].map(([id,title,stat,detail,source],i)=>`<article class="slide tone-${(i+2)%6}" id="${id}">
    <p class="slide-date">${y.year} / ${String(i+1).padStart(2,'0')} ${y.sample?'· Sample':''}</p>
    <h2>${title}</h2><strong class="${stat==='Not tracked'?'unknown':''}">${stat}</strong>
    ${detail}${source?`<small>${source}</small>`:''}<span class="burst" aria-hidden="true"></span>
  </article>`).join('');
}
const label=(y:Recap)=>y.through.endsWith('-12-31')?'Year in review':'Year so far';
export const wrappedPages=years.length ? [
  page('/wrapped/','Wrapped','A year of projects, stories and small discoveries.',section,archive()+
    heading('My','Wrapped.','Ten snapshots from each year, from the code I wrote to the stories I loved.')+
    `<div class="archives">${years.map((y,i)=>`<a class="tone-${i%6}" href="${url(y.year)}">
      <span>${label(y)}${y.sample?' · Sample':''} ↗</span><strong>${y.year}</strong><span class="burst"></span></a>`).join('')}</div>`,
    years.some(y=>y.sample)),
  ...years.map(y=>page(url(y.year),y.year+' Wrapped',label(y),section,
    archive(y.year)+`<section class="wrapped"><div class="recap-heading"><div>
      <h1>${y.year} <em>Wrapped.</em></h1><p>${label(y)} · Through ${stamp(y.through)}</p>
    </div><div><button id="view-mode" hidden>Read as list</button> ${copy(url(y.year))}</div></div>
    <div class="slides">${slides(y)}</div>
    <div class="pager" hidden><button data-prev aria-label="Previous story">← Previous</button>
      <div><progress max="10" value="1" aria-label="Story progress"></progress> <span role="status"></span></div>
      <button data-next aria-label="Next story">Next →</button></div></section>`,y.sample))
] : [];
