import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { indiaDate, yearDraft } from '../src/data/years.ts';
import { personal } from '../src/data/journal.ts';
import { loadProjects } from '../src/data/projects.ts';

const arg=process.argv[2] ?? '';
const today=indiaDate();
if (!/^\d{4}$/.test(arg) || Number(arg)<1900 || arg>today.slice(0,4)) {
  console.error('Choose a four-digit year up to '+today.slice(0,4));
  process.exit(1);
}
const dir='src/data/years';
const file=dir+'/'+arg+'.json';
if(existsSync(file)) {
  console.error(file+' already exists. No changes made.');
  process.exit(1);
}
const draft=yearDraft(Number(arg),arg===today.slice(0,4)?today:arg+'-12-31',loadProjects(),personal?.sample?undefined:personal);
mkdirSync(dir,{recursive:true});
writeFileSync(file,JSON.stringify(draft,null,2)+'\n',{flag:'wx'});
console.log('Created '+file+'. Check counts and sources, add reflections, then set draft to false. Unknowns can stay null.');
