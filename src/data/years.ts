import { existsSync, readdirSync } from 'node:fs';
import { z } from 'zod';
import { link, local, personal, readJSON, unique, visible, type Personal } from './journal.ts';
import { loadProjects } from './projects.ts';
import type { Project } from './schema.ts';

const text = z.string().trim().min(1);
const count = z.number().int().nonnegative().nullable();
const pick = z.object({ name:text, href:link.optional() });
const record = z.object({
  year:z.number().int().min(1900).max(9999), through:z.iso.date(),
  draft:z.literal(false), sample:z.boolean().default(false),
  projects:z.array(text).nullable(), games:z.array(text).nullable(),
  contributions:count, episodes:count, chapters:count,
  technologies:z.array(pick.required()).nullable(), milestones:z.array(z.object({ date:z.iso.date(), name:text })).nullable(),
  discoveries:z.array(pick).nullable(), mistakes:z.array(text).nullable(), goals:z.array(pick).nullable(),
  sources:z.object({
    contributions:z.object({url:z.url({protocol:/^https?$/}), captured:z.iso.date(),scope:z.enum(['public','private-inclusive'])}).nullable(),
    episodes:text.nullable(), chapters:text.nullable(), projects:text.nullable(), games:text.nullable(),
  }),
}).superRefine((v,ctx)=>{
  const fail = (message:string)=>ctx.addIssue({code:'custom',message});
  if (!v.through.startsWith(v.year+'-')) fail('Cutoff outside recap year');
  for (const key of ['projects','games','contributions','episodes','chapters'] as const) {
    if(v[key]!==null && !v.sources[key]) fail('Missing source for '+key);
  }
  for(const key of ['projects','games'] as const){
    const values=v[key];
    if(values && new Set(values).size!==values.length) fail('Repeated '+key);
  }
  if(v.milestones?.some(m=>!m.date.startsWith(v.year+'-')||m.date>v.through)) fail('Milestone outside recap');
});
export type Recap = z.infer<typeof record>;
export const indiaDate = (now=new Date())=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata'}).format(now);

export function yearDraft(year:number, through:string, projects:Project[], data?:Personal) {
  const inRange=(date:string)=>date.startsWith(year+'-') && date<=through;
  const events=data?.activity.filter(e=>inRange(e.date)) ?? [];
  const sum=(key:'episodes'|'chapters')=>events.some(e=>e[key]!==undefined)
    ? events.reduce((n,e)=>n+(e[key]??0),0) : null;
  const games=events.some(e=>e.completed!==undefined) ? [...new Set(events.flatMap(e=>e.completed??[]))] : null;
  const episodes=sum('episodes'), chapters=sum('chapters');
  const source='Dated entries from my activity log';
  return {year,through,draft:true, sample:false,
    projects:projects.filter(p=>!p.sample && p.status==='released' && inRange(p.date)).map(p=>p.slug),
    contributions:null, episodes, chapters, games,
    technologies:null, milestones:null, discoveries:null, mistakes:null, goals:null,
    sources:{projects:'First release dates in the project archive',contributions:null,episodes:episodes===null?null:source,
      chapters:chapters===null?null:source, games:games===null?null:source},
  };
}

export function loadYears(dir = 'src/data/years', preview = local) {
  if (!existsSync(dir)) return [];
  const projects=loadProjects();
  const files = readdirSync(dir).filter(file=>file.endsWith('.json'));
  const samples = preview && personal?.sample && existsSync(dir+'/samples')
    ? readdirSync(dir+'/samples').filter(f=>f.endsWith('.json') && !files.includes(f)) : [];
  const years = [...files,...samples].flatMap(file=>{
    const raw=readJSON(dir+(samples.includes(file)?'/samples/':'/')+file);
    if (!visible(raw,preview)) return [];
    const y=record.parse(raw);
    if (samples.includes(file) && !y.sample) throw Error('Unlabelled sample '+file);
    if(file!==y.year+'.json') throw Error('Incorrect recap filename '+file);
    for(const id of y.projects??[]) {
      if(!projects.some(p=>!p.sample && p.slug===id && p.status==='released' && p.date.startsWith(y.year+'-') && p.date<=y.through))
        throw Error('Missing released project '+id+' in '+file);
    }
    for(const id of y.games??[]) {
      if(!personal?.shelf.some(g=>g.id===id && g.category==='Games') || (personal.sample && !y.sample))
        throw Error('Missing game '+id+' in '+file);
    }
    return [y];
  });
  unique(years.map(y=>String(y.year)));
  return years.sort((a,b)=>b.year-a.year);
}
