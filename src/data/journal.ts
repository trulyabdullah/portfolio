import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { writingSchema } from './schema.ts';

export const local = (process.env.SITE_TARGET ?? 'local') === 'local';
export const readJSON = (file: string): unknown => JSON.parse(readFileSync(file, 'utf8'));
export const visible = (entry: unknown, preview = local) => {
  const flags = z.object({ draft: z.boolean().optional(), sample: z.boolean().optional() }).parse(entry);
  return !flags.draft && (!flags.sample || preview);
};
const text = z.string().trim().min(1);
const date = z.iso.date();
const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const count = z.number().int().nonnegative();
export const link = z.union([z.url({protocol:/^https?$/}), z.string().regex(/^\/[a-z0-9-]+(\/[a-z0-9-]+)*\/(#[a-z0-9-]+)?$/)]);
export function unique(keys: string[]) {
  if (new Set(keys).size !== keys.length) throw Error('Duplicate content ID or date: ' + keys.join(', '));
}

const personalSchema = z.object({
  updated:date, sample:z.boolean().default(false),
  now:z.array(z.object({ date, building:text, learning:text, playing:text, watching:text, reading:text })).nonempty(),
  shelf:z.array(z.object({
    id, category:z.enum(['Anime','Books','Light novels','Manga','Manhwa','Games','Music']),
    title:text, status:text, year:z.number().int(), note:text, favourite:z.boolean(),
    done:count.optional(), total:count.positive().optional(), score:count.max(10).optional(),
    by:text.optional(), url:link.optional(), spoiler:text.optional(),
  }).refine(s => !s.total || (s.done !== undefined && s.done <= s.total), 'Check shelf progress')).nonempty(),
  gear:z.array(z.object({group:text,item:text,why:text})).nonempty(),
  goals:z.array(z.object({id,status:z.enum(['Planned','Underway','Done']),goal:text,date:date.optional(),href:link.optional()})).nonempty(),
  gallery:z.array(z.object({scene:z.enum(['sea','train','city','pines']).optional(),
    src:z.string().regex(/^\/images\/[a-z0-9_-]+\.(webp|avif|png|jpe?g)$/).optional(),caption:text,alt:text,date})
    .refine(p=>!!p.scene !== !!p.src, 'Select one gallery scene or image')).nonempty(),
  activity:z.array(z.object({date,episodes:count.optional(),chapters:count.optional(),completed:z.array(id).optional()})),
});
export type Personal = z.infer<typeof personalSchema>;
function loadPersonal() {
  const raw = readJSON('src/data/personal.json');
  if (!visible(raw)) return;
  const data = personalSchema.parse(raw);
  unique(data.now.map(s=>s.date));
  unique(data.shelf.map(s=>s.id));
  unique(data.goals.map(g=>g.id));
  data.now.sort((a,b)=>b.date.localeCompare(a.date));
  return data;
}
export const personal = loadPersonal();

export function loadWriting(raw: unknown, preview = local) {
  const items = z.array(z.unknown()).parse(raw).filter(r=>visible(r,preview)).map(r=>writingSchema.parse(r))
    .sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt));
  unique(items.map(x=>x.kind+'/'+x.slug));
  const notes = items.filter(e=>e.kind==='note');
  const backlinks = new Map(notes.map(n=>[n.slug, [] as typeof notes]));
  for (const note of notes) {
    unique(note.related);
    for (const slug of note.related) {
      if (slug===note.slug || !backlinks.has(slug)) throw Error('Invalid note link from '+note.slug+' to '+slug);
      backlinks.get(slug)!.push(note);
    }
  }
  return { notes, backlinks, posts:items.filter(e=>e.kind==='post'), thoughts:items.filter(e=>e.kind==='thought') };
}
export const {posts, notes, thoughts, backlinks} = loadWriting(readJSON('src/data/writing.json'));
