import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const title = process.argv.slice(2).join(' ').trim();
const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
if (!slug || /^(con|prn|aux|nul|com\d|lpt\d)$/.test(slug)) {
  console.error('Give your project a name, e.g. npm run project -- "My project"');
  process.exit(1);
}
const dir = 'src/data/projects';
const file = join(dir, slug + '.json');
if (slug === 'portfolio') {
  console.error('The portfolio slug belongs to the built-in case study. Choose another title.');
  process.exit(1);
}
if (existsSync(file)) {
  console.error('This project already exists at ' + file);
  process.exit(1);
}
mkdirSync(dir, { recursive: true });
writeFileSync(file, JSON.stringify({
  draft: true, title, date: new Date().toISOString().slice(0,10), status: 'in progress',
  role: '', skills: [], summary: '',
  caseStudy: { problem: '', constraints: '', flow: [], hardest: '', approach: '', outcome: '', lesson: '' },
}, null, 2) + '\n', {flag:'wx'});
console.log(`Created ${file}. Fill in the details and at least two flow steps.
You can replace caseStudy with a live or source URL. Set draft to false and rebuild when ready.
Drafts stay out of the site, but are visible if you commit them to a public repository.`);
