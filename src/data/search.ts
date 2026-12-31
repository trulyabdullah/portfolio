import { aliases, destinations, pages, pagePath } from './navigation.ts';
import { notes, posts, thoughts } from './journal.ts';
import { isExperiment } from './projects.ts';
import { noteURL, postURL } from '../layouts/reading.ts';
import type { SearchEntry } from '../scripts/search.ts';

// Use the same filtered objects as the static routes. Never read raw drafts here.
const writing = new Map<string, typeof posts[number] | typeof notes[number]>([
  ...posts.map(p => [postURL(p), p] as const),
  ...notes.map(n => [noteURL(n), n] as const),
]);
const clean = (body:string) => body.replace(/^(?:```\w*|## )/gm, '').replace(/\s+/g, ' ').trim();
export const searchIndex: SearchEntry[] = [];
for (const page of pages) {
  if (page.private) continue;
  const url = pagePath(page);
  const project = page.study;
  const article = writing.get(url);
  let kind = 'Page', tags = aliases[url] ?? [], body = page.summary;
  if (project) {
    kind = isExperiment(project) ? 'Experiment' : 'Project';
    tags = project.skills;
    const study = project.caseStudy;
    if (study) body += ' ' + [study.problem, study.constraints, ...study.flow, study.hardest, study.approach, study.outcome, study.lesson].join(' ');
  } else if (article) {
    kind = article.kind === 'post' ? 'Article' : 'Note';
    tags = article.tags;
    body = article.body;
  }
  searchIndex.push({ url, title: url === '/' ? 'Home' : page.title, kind, tags, body: clean(body),
    ...(page.sample && { sample: true }) });
}
for (const t of thoughts) {
  searchIndex.push({ url:'/thoughts/#'+t.slug, title:t.title, tags:t.tags, kind:'Thought',
    body: clean(t.body), ...(t.sample && { sample:true }) });
}
for (const link of destinations) searchIndex.push({ ...link, kind: 'Link' });
