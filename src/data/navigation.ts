import { profile, studies } from './content.ts';
import { isExperiment, projectUrl } from './projects.ts';
import type { Project } from './schema.ts';
import { personal } from './journal.ts';
import { personalPages } from '../layouts/personal.ts';
import { readingPages, writingRoot } from '../layouts/reading.ts';
import { wrappedPages } from '../layouts/wrapped.ts';
import { bedroom, stops } from '../layouts/room.ts';

export const navigation = [
  { label: 'Home', href: '/' },
  { label: 'Work', href: '/projects/' },
  { label: 'Lab', href: '/lab/' },
  ...(writingRoot ? [{label:'Writing', href:writingRoot}] : []),
  { label: 'About', href: '/about/' },
] as const;
export const moreLinks = [
  {label:'Room',href:'/room/'},
  {label:'Community',href:'/community/'},
  {label:'Guestbook',href:'/guestbook/'},
  {label:'Privacy',href:'/privacy/'},
  ...(personal ? [{label:'Personal',href:'/personal/'}] : wrappedPages.length ? [{label:'Wrapped',href:'/wrapped/'}] : []),
] as const;

export interface Page {
  file: string;
  title: string;
  summary: string;
  section?: string;
  private?: boolean;
  sample?: boolean;
  study?: Project;
  html?: string;
}
export const pagePath = (page: Page) => '/' + page.file.replace(/index\.html$/, '');
export const shortcuts = { p: '/projects/', l: '/lab/', h: '/' };
export const aliases: Record<string, string[]> = {
  '/room/': ['digital bedroom','studio','lamp','retro'],
  '/': ['home', 'postcard', 'cat'],
  '/projects/': ['projects', 'experience', 'internship', 'FILO'],
  '/lab/': ['experiments', 'demos'],
  '/about/': ['background', 'education'],
  '/blog/': ['writing', 'field notes'],
  '/hire/': ['contact', 'email', 'availability'],
  '/shelf/': ['anime', 'manga', 'books', 'music', 'games'],
};
export const destinations = [
  ...stops.filter(s=>s.url.includes('#') && s.id!=='board').map(s=>({url:s.url,title:s.label,tags:['room',s.hint],body:'Open '+s.label.toLowerCase()+' from the room.'})),
  { url: profile.resumePath, title: 'Résumé', tags: ['resume', 'cv'], body: 'Open the one-page PDF.' },
  { url: '/about/#skills', title: 'Skills', tags: ['stack', 'toolkit'], body: 'Find examples by technology.' },
  { url: '/about/#journey', title: 'Journey', tags: ['timeline', 'education'], body: 'Browse work and education milestones.' },
  ...(personal ? [{ url: '/personal/#bucket-list', title: 'Bucket list', tags: ['goals'], body: 'Plans and milestones.', sample: personal.sample }] : []),
];
export const pages: Page[] = [
  {file:'room/index.html',title:'My room',summary:'Explore the seaside desk, switch on the lamp and find seven links in the illustration.',section:'/room/',html:bedroom()},
  { file: 'index.html', title: profile.name + ' — ' + profile.role, summary: profile.bio, section: '/' },
  { file: 'projects/index.html', title: 'Work', summary: 'Experience, work in progress and projects by Abdullah Ansari.', section: '/projects/' },
  { file: 'about/index.html', title: 'About', summary: 'My background, skills and interactive timeline.', section: '/about/' },
  { file: 'lab/index.html', title: 'Lab', summary: 'Small experiments with pixel art, browsers and shared state.', section: '/lab/' },
  { file: 'hire/index.html', title: 'Hire me', summary: 'Full-stack development, experience and contact details.', section: '/hire/' },
  { file: 'search/index.html', title: 'Search', summary: 'Find work, experiments and writing.', private: true },
  { file: '404.html', title: 'Page not found', summary: 'Return to the portfolio.', private: true },
  { file: 'remote/index.html', title: 'Pocket Remote controller', summary: 'Control the project deck on an approved screen.', private: true },
  { file: 'community/index.html', section:'/community/', title:'Community', summary:'Place a pixel, contribute a country, ask me anything or send private feedback.' },
  { file: 'guestbook/index.html', section:'/guestbook/', title:'Guestbook', summary:'Leave a note and read messages from other visitors.' },
  { file: 'privacy/index.html', section:'/privacy/', title:'Privacy', summary:'Manage local data, report abuse or request removal.' },
  ...readingPages,
  ...(personal ? personalPages(personal) : []),
  ...wrappedPages,
  ...studies.map(study => ({
    file: projectUrl(study).slice(1) + 'index.html', title: study.title, summary: study.summary,
    section: isExperiment(study) ? '/lab/' : '/projects/', study, sample: study.sample,
  })),
];
