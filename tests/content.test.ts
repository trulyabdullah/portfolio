import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { profile } from '../src/data/content.ts';
import { experiments, loadProjects, projectUrl } from '../src/data/projects.ts';
import { projectsSchema, profileSchema, milestoneSchema } from '../src/data/schema.ts';
import { isDaylight, times } from '../shared/scene.ts';
import { personal, loadWriting } from '../src/data/journal.ts';
import { indiaDate, loadYears, yearDraft } from '../src/data/years.ts';
import { prose } from '../src/layouts/reading.ts';

test('reject duplicate slugs and featured work with no working demo', () => {
  const first = experiments[0]!;
  assert.ok(first);
  assert.equal(projectsSchema.safeParse([first, first]).success, false);
  assert.equal(projectsSchema.safeParse([{...first, demoId: undefined}]).success, false);
});

test('a project starts hidden and gets a detail URL when published', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'portfolio-test-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const root = join(cwd, 'src/data/projects');
  const file = join(root, 'hello-world.json');
  const create = () => execFileSync(process.execPath, [resolve('scripts/project.mjs'), 'Hello World'], { cwd, stdio: 'pipe' });
  create();
  assert.deepEqual(loadProjects(root), []);
  const draft = JSON.parse(readFileSync(file, 'utf8'));
  assert.equal(draft.draft, true);
  assert.throws(create, /already exists/);
  const entry = { ...draft, draft: false, skills: ['SQL'], role: 'Developer', summary: 'A small project',
    caseStudy: undefined, source: 'https://example.org/source' };
  writeFileSync(file, JSON.stringify(entry));
  const projects = loadProjects(root);
  assert.equal(projects.length, 1);
  assert.equal(projectUrl(projects[0]!), '/projects/hello-world/');
  assert.equal(loadProjects(root, 'production').length, 1);
  writeFileSync(file, JSON.stringify({ ...entry, sample: true }));
  assert.equal(loadProjects(root, 'local')[0]?.sample, true);
  assert.deepEqual(loadProjects(root, 'staging'), []);
  assert.deepEqual(loadProjects(root, 'production'), []);
  writeFileSync(file, JSON.stringify({ ...entry, source: 'javascript:alert(1)' }));
  assert.throws(() => loadProjects(root));
});

test('validate dates, public links and the scene allowlist', () => {
  assert.equal(profileSchema.safeParse({...profile, github: 'data:text/html,unsafe'}).success, false);
  assert.equal(milestoneSchema.safeParse({
    id: 'work', kind: 'experience', title: 'Role', organization: 'Test',
    start: '2026-02-01', end: '2026-01-01', summary: 'Example', evidence: [],
  }).success, false);
  assert.equal(times.every(isDaylight), true);
  assert.equal(isDaylight('other'), false);
});

test('public writing excludes drafts and samples, rejects broken links and escapes HTML',()=>{
  const entry={kind:'post',slug:'one',title:'Test',tags:['web'],body:'Content',
    publishedAt:'2026-12-01',updatedAt:'2026-12-01',draft:false,sample:false};
  const data=loadWriting([entry,{...entry,draft:true,slug:'draft-only'},{...entry,sample:true,slug:'example'}],false);
  assert.equal(data.posts.length,1);
  assert.equal(data.notes.length,0);
  const note={...entry,kind:'note',related:['missing'],maturity:'Seed'};
  assert.throws(()=>loadWriting([note]),/Invalid note link/);
  assert.match(prose('<script>bad()</script>'),/&lt;script&gt;/);
});

test('year drafts distinguish missing totals, respect IST, deduplicate completions and skip samples',()=>{
  assert.equal(indiaDate(new Date('2026-12-31T19:00:00Z')),'2027-01-01');
  const draft=yearDraft(2026,'2026-12-01',[],{...personal!,activity:[
    {date:'2025-12-22',episodes:40},{date:'2026-01-10',episodes:0,completed:['celeste']},
    {date:'2026-11-01',completed:['celeste']},{date:'2026-12-12',chapters:42},
  ]});
  assert.deepEqual(draft.games,['celeste']);
  assert.equal(draft.chapters,null);
  assert.equal(draft.episodes,0);
  assert.equal(draft.draft,true);
  assert.ok(loadYears(undefined,false).every(y=>!y.sample));
});

test('year command never overwrites existing work or imports sample activity',t=>{
  const cwd=mkdtempSync(join(tmpdir(),'portfolio-year-'));
  t.after(()=>rmSync(cwd,{recursive:true,force:true}));
  const data=join(cwd,'src/data');
  mkdirSync(data,{recursive:true});
  for(const file of ['personal.json','writing.json']) copyFileSync('src/data/'+file,join(data,file));
  const create=()=>execFileSync(process.execPath,[resolve('scripts/year.mjs'),'2025'],{cwd,stdio:'pipe'});
  create();
  const record=JSON.parse(readFileSync(join(data,'years/2025.json'),'utf8'));
  assert.equal(record.episodes,null);
  assert.equal(record.through,'2025-12-31');
  assert.equal(record.draft,true);
  assert.throws(create,/already exists/);
});
