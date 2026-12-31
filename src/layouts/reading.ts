import { posts, notes, thoughts, backlinks } from '../data/journal.ts';
import { esc, stamp, heading, copy, subnav, page, siteOrigin } from './journal.ts';
import type { Page } from '../data/navigation.ts';

type Post = typeof posts[number];
type Note = typeof notes[number];
const perPage = 3;
const postsURL = (n:number) => n===1 ? '/blog/' : '/blog/page/'+n+'/';
const readingTime = (p:Post) => Math.ceil(p.body.trim().split(/\s+/).length/200)+' min read';
const intro = (p:Post | Note) => p.body.split('\n')[0]!;
const topics = (e:Post | Note) => e.tags.map(t => e.kind==='post'
  ? `<a href="/blog/tag/${t}/">#${t}</a>` : `<a href="/garden/#${t}">#${t}</a>`).join(' ');
export const postURL = (p:Post) => '/blog/'+p.slug+'/';
export const noteURL = (n:Note) => '/garden/'+n.slug+'/';
const postRow = (p:Post)=>`<article class="post-row">
  <p class="meta">${stamp(p.publishedAt)} · ${readingTime(p)}</p>
  <div><h2><a href="${postURL(p)}">${esc(p.title)} ↗</a></h2>
  <p>${esc(intro(p))}</p><div class="topics">${topics(p)}</div></div></article>`;
const noteRow = (n:Note)=>`<a class="note-row" href="${noteURL(n)}"><strong>${esc(n.title)}</strong>
  <small>${esc(n.maturity)} · ${stamp(n.updatedAt)} ↗</small></a>`;

// A deliberately small format. Treat all body text and code as untrusted plain text.
export function prose(body:string) {
  let index=0;
  const parts=body.split(/^\x60{3}[^\n]*$/m);
  if (parts.length%2===0) throw Error('Unclosed code fence');
  return parts.map((part,i)=>{
    if(i%2) return `<pre tabindex="0" aria-label="Code example"><code>${esc(part.trimEnd().replace(/^\n/,''))}</code></pre>`;
    return part.trim().split(/\n\s*\n/).filter(Boolean).map(block=>{
      if(!block.startsWith('## ')) return '<p>'+esc(block)+'</p>';
      const id='section-'+(++index);
      return `<h2 id="${id}"><a href="#${id}">${esc(block.slice(3))} <span>#</span></a></h2>`;
    }).join('');
  }).join('');
}
const links = [
  ...(posts.length?[['/blog/','Blog']]:[]),
  ...(thoughts.length?[['/thoughts/','Thoughts']]:[]),
  ...(notes.length?[['/garden/','Garden']]:[]),
  ...(posts.length?[['/rss.xml','RSS ↗']]:[]),
];
export const writingRoot=links[0]?.[0];
export const readingPages:Page[]=[];
function add(url:string,title:string,summary:string,active:string,body:string,sample:boolean) {
  readingPages.push(page(url,title,summary,writingRoot!,subnav('Writing',links,active)+body,sample));
}
const blogIntro='Notes from building things for the browser, with occasional detours into books and games.';
for(let i=0;i<posts.length;i+=perPage) {
  const n=i/perPage+1, batch=posts.slice(i,i+perPage);
  add(postsURL(n),n===1?'Blog':'Blog · '+n,blogIntro,'/blog/',
    heading('Field','notes.',blogIntro)+batch.map(postRow).join('')+
    `<div class="pager">${n>1?`<a href="${postsURL(n-1)}">← Newer</a>`:''}
      <span>Page ${n} of ${Math.ceil(posts.length/perPage)}</span>
      ${i+perPage<posts.length?`<a href="${postsURL(n+1)}">Older →</a>`:''}</div>`,batch.some(p=>p.sample));
}
for(const tag of new Set(posts.flatMap(p=>p.tags))) {
  const batch=posts.filter(p=>p.tags.includes(tag));
  add('/blog/tag/'+tag+'/', '#'+tag, 'Posts about '+tag,'/blog/',heading('Tagged','#'+tag,batch.length+' posts')+
    batch.map(postRow).join(''),batch.some(p=>p.sample));
}
for(const p of posts) {
  add(postURL(p),p.title,intro(p),'/blog/',`<article class="reading">
    <div class="meta">${stamp(p.publishedAt)} · ${readingTime(p)} ${copy(postURL(p))}</div>
    <h1>${esc(p.title)}</h1><div class="topics">${topics(p)}</div>
    <div data-prose>${prose(p.body)}</div>
    <a class="text-link" href="/blog/">← All posts</a></article>`,p.sample);
}

if(thoughts.length) add('/thoughts/','Thoughts','Short observations, in order of appearance.','/thoughts/',
  heading('Small','thoughts.','A place for the things that fit in the margin.')+
  thoughts.map(t=>`<article class="thought" id="${t.slug}"><div><a class="meta" href="#${t.slug}">${stamp(t.publishedAt)}</a>
  ${copy('/thoughts/#'+t.slug)}</div><p>${esc(t.body)}</p></article>`).join(''),thoughts.some(t=>t.sample));

if(notes.length){
  const tags=[...new Set(notes.flatMap(n=>n.tags))].sort();
  add('/garden/','Digital garden','Working notes connected by topic.','/garden/',
    heading('Digital','garden.','Small ideas I keep coming back to. Follow the links to see how they grow.')+
    `<div class="topics">${tags.map(t=>`<a href="#${t}">#${t}</a>`).join('')}</div>
    <div class="garden">${tags.map(t=>`<section id="${t}"><h2>#${t}</h2>
      ${notes.filter(n=>n.tags.includes(t)).map(noteRow).join('')}</section>`).join('')}</div>`,
    notes.some(n=>n.sample));
}
for(const n of notes) {
  const linked=n.related.map(slug=>notes.find(note=>note.slug===slug)!);
  const incoming=backlinks.get(n.slug)!;
  add(noteURL(n),n.title,intro(n),'/garden/',`<article class="reading">
    <div class="meta">${esc(n.maturity)} · Updated ${stamp(n.updatedAt)} ${copy(noteURL(n))}</div>
    <h1>${esc(n.title)}</h1><div class="topics">${topics(n)}</div>
    <div data-prose>${prose(n.body)}</div>
    ${linked.length?'<h2>Related notes</h2>'+linked.map(noteRow).join(''):''}
    <h2>What links here?</h2>${incoming.length?incoming.map(noteRow).join(''):'<p>No incoming links yet.</p>'}
    <a class="text-link" href="/garden/">← All notes</a></article>`,n.sample);
}

export const latest = posts[0] ? `<a class="journal-teaser" href="${postURL(posts[0])}">
  <span class="meta">Latest post · ${stamp(posts[0].publishedAt)}${posts[0].sample?' · Sample':''}</span>
  <strong>${esc(posts[0].title)} ↗</strong></a>` : '';

export function rssFeed(base?:string) {
  if(!posts.length) return;
  const origin=esc(base || siteOrigin());
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>Abdullah Ansari · Field notes</title><link>${origin}/blog/</link>
<description>${esc(blogIntro)}</description>${posts.map(p=>{
    const url=origin+postURL(p);
    return `<item><title>${p.sample?'[Sample] ':''}${esc(p.title)}</title><link>${url}</link><guid>${url}</guid>
      <pubDate>${new Date(p.publishedAt+'T12:00:00+05:30').toUTCString()}</pubDate>
      <description>${esc(prose(p.body))}</description></item>`;
  }).join('')}</channel></rss>`;
}
