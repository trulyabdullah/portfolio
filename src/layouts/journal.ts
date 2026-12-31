import type { Page } from '../data/navigation.ts';
import { local } from '../data/journal.ts';

export const esc = (s:string) => s.replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;');
export const when = (date:string) => new Date(date+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
export const stamp = (date:string) => `<time datetime="${date}">${when(date)}</time>`;
export const heading = (plain:string, accent:string, intro:string) => `<header class="journal-head">
  <h1>${esc(plain)} <em>${esc(accent)}</em></h1><p>${esc(intro)}</p></header>`;
export const copy = (url:string)=>`<button hidden class="share" data-share="${esc(url)}">Copy link</button><span class="sr-only" role="status"></span>`;
export const subnav = (name:string, links:string[][],active:string) => `<nav aria-label="${name}" class="subnav">${links.map(([href,label])=>
  `<a href="${href}"${active===href?' aria-current="page"':''}>${label}</a>`).join('')}</nav>`;
export function page(path:string,title:string,summary:string,section:string,html:string,sample:boolean):Page {
  return {file:path.slice(1)+'index.html', title,summary,section,sample,
    html:`<div class="journal">${sample?'<p class="sample-note">Local preview · Sample content</p>':''}${html}</div>`};
}

export function siteOrigin() {
  if (!local && !process.env.SITE_ORIGIN) throw Error('Set SITE_ORIGIN for the public RSS feed');
  const url=new URL(process.env.SITE_ORIGIN || 'http://localhost:8787');
  if(url.protocol!=='https:' && !(local && url.protocol==='http:')) throw Error('Invalid site origin');
  return url.origin;
}
