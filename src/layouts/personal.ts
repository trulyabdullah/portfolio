import { existsSync } from 'node:fs';
import { personal, type Personal } from '../data/journal.ts';
import { print, desk } from '../components/prints.ts';
import { esc, stamp, heading, page, subnav } from './journal.ts';
import type { Page } from '../data/navigation.ts';
import { years } from './wrapped.ts';

type Picture = Personal['gallery'][number];
function picture(p:Picture) {
  if (p.src && !existsSync('public'+p.src)) throw Error('Missing photo '+p.src);
  return p.src?`<img class="art" loading="lazy" src="${p.src}" alt="${esc(p.alt)}">`:print(p.scene!,esc(p.alt));
}
const categoryId = (cat:string)=>cat.toLowerCase().replace(' ','-');
const units = {'Games':'hours','Anime':'episodes','Books':'pages','Manga':'chapters','Manhwa':'chapters','Light novels':'volumes','Music':'tracks'};

export function personalPages(p:Personal) {
  const pages:Page[]=[];
  const paths=[['/personal/','Overview'],['/now/','Now'],['/shelf/','Shelf'],['/uses/','Setup & apps'],['/gallery/','Gallery']];
  if(years.length) paths.push(['/wrapped/','Wrapped']);
  function add(path:string,title:string,summary:string,body:string) {
    pages.push(page(path,title,summary,'/personal/',subnav('Personal',paths,path)+body,p.sample));
  }
  const current=p.now[0]!;
  const goals=['Planned','Underway','Done'].map(status=>`<div><h3>${status}</h3>
    ${p.goals.filter(g=>g.status===status).map(g=>`<article id="${g.id}">
      ${g.href?`<a href="${esc(g.href)}">${esc(g.goal)} ↗</a>`:esc(g.goal)}
      ${g.date?stamp(g.date):''}</article>`).join('')}</div>`).join('');
  const shortcuts=[
    ['/now/','What I’m up to',current.building],
    ['/shelf/','On my shelf','Anime, books, manga, games and music.'],
    ['/uses/','On my desk','The tools and apps I use every day.'],
    ['/gallery/','The gallery','Postcards from imaginary places.'],
    ['/personal/#bucket-list','Bucket list','Plans, small wins and works in progress.'],
    ...(years.length?[['/wrapped/','My Wrapped','A year in ten little stories.']]:[]),
  ];
  add('/personal/','Personal','What I’m reading, playing and learning.',`<div class="personal-intro">
    <div>${heading('After','hours.','When the editor closes, I usually have a book, a game or a sketchbook within reach.')}
    <p class="meta">Updated ${stamp(p.updated)}</p></div>
    <div class="album"><a href="/gallery/" aria-label="View gallery">${p.gallery.slice(0,4).map((g,i)=>
      `<figure ${i?'hidden':''}>${picture(g)}<figcaption>${esc(g.caption)} ↗</figcaption></figure>`).join('')}</a>
    ${p.gallery.length>1?'<button hidden class="shuffle" aria-label="Next print" title="Next print">↻</button>':''}</div>
    </div>
    <div class="shortcuts">${shortcuts.map(([href,title,summary],i)=>`<a href="${href}"><small>0${i+1}</small>
      <div><h3>${title} ↗</h3><p>${esc(summary!)}</p></div></a>`).join('')}</div>
    <section id="bucket-list" class="section"><h2>The bucket <em>list.</em></h2><div class="goals">${goals}</div></section>`);

  add('/now/','Now','A dated snapshot of life lately.',heading('Right','now.','A snapshot of the things taking up my time.')+
    p.now.map((s,i)=>`<details class="snapshot" ${!i?'open':''} id="now-${s.date}"><summary>${stamp(s.date)}${i?'':' · Latest'}</summary>
      <dl>${(['building','learning','reading','watching','playing'] as const).map(k=>`<div><dt>${k}</dt><dd>${esc(s[k])}</dd></div>`).join('')}</dl></details>`).join(''));

  const filters = ['All', 'Favourites', ...new Set(p.shelf.map(s=>s.category))];
  add('/shelf/','The shelf','My favourite stories, games and albums.',heading('On my','shelf.','The stories, records and games I keep coming back to.')+
    `<p class="meta">Updated ${stamp(p.updated)}</p>
    <div class="filters" id="shelf-filters" hidden>${filters.map(f=>`<button data-shelf="${categoryId(f)}">${f}</button>`).join('')}</div>
    <p role="status" id="shelf-count"></p><div class="collection">
    ${p.shelf.map((s,i)=>`<article id="item-${s.id}" data-category="${categoryId(s.category)}" ${s.favourite?'data-favourite':''}>
      <div class="jacket tone-${i%6}" aria-hidden="true"><small>${esc(s.category)} / ${s.year}</small><span>${esc(s.title)}</span>
        <i></i>${s.favourite?'<b>★</b>':''}</div>
      <div><h3>${esc(s.title)}${s.favourite?'<span class="sr-only"> · Favourite</span>':''}</h3>
      <p class="shelf-info">${esc(s.category)} · ${s.year} · ${esc(s.status)}${s.score!==undefined?' · '+s.score+'/10':''}</p>
      ${s.by?`<p>${esc(s.by)}</p>`:''}
      ${s.done!==undefined?`<p class="shelf-info">${s.done}${s.total?' / '+s.total:''} ${units[s.category]}</p>`:''}
      ${s.total?`<progress value="${s.done}" max="${s.total}" aria-label="Reading or viewing progress"></progress>`:''}
      <p>${esc(s.note)}</p>
      ${s.spoiler?`<details><summary>Spoiler</summary><p>${esc(s.spoiler)}</p></details>`:''}
      ${s.url?`<a class="text-link" href="${esc(s.url)}">Open ${esc(s.status.toLowerCase())} ↗</a>`:''}</div>
    </article>`).join('')}</div>`);

  add('/uses/','Setup & apps','Hardware, editor, extensions and everyday apps.',
    `<div class="personal-intro"><div>${heading('On my','desk.','My everyday setup, from the laptop stand to the tools in my editor.')}
    <p class="meta">Updated ${stamp(p.updated)}</p></div>${desk}</div>
    <div class="gear">${p.gear.map(g=>`<article><span class="meta">${esc(g.group)}</span><h3>${esc(g.item)}</h3>
    <p>${esc(g.why)}</p></article>`).join('')}</div>`);

  add('/gallery/','Gallery','A small collection of prints.',heading('Little','escapes.','A collection of places I’ve drawn from memory and imagination.')+
    `<div class="prints">${p.gallery.map((g,i)=>`<figure><div>${picture(g)}</div>
      <figcaption>${esc(g.caption)} ${stamp(g.date)}</figcaption>
      <button hidden data-photo="${i}" aria-label="Enlarge ${esc(g.caption)}"></button></figure>`).join('')}</div>
    <dialog id="lightbox" aria-label="Gallery viewer"><figure></figure>
      <div class="pager"><button data-prev>← Previous</button><button data-close>Close</button><button data-next>Next →</button></div>
    </dialog>`);
  return pages;
}
export const nowTeaser=personal?`<a class="journal-teaser" href="/now/">
  <span class="meta">Now · ${stamp(personal.now[0]!.date)}${personal.sample?' · Sample':''}</span>
  <strong>${esc(personal.now[0]!.building)} ↗</strong></a>`:'';
