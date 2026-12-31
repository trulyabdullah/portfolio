import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync,writeFileSync,statSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {build} from 'vite';
import {validateConfig,separate} from './config.mjs';

const [, ,target,option]=process.argv;
assert.ok(['staging','production'].includes(target));
assert.ok(!option||option==='--local');
const local=option==='--local';
const read=file=>readFileSync(file,'utf8');
const json=file=>JSON.parse(read(file));
const dest=local?'.wrangler/rc/'+target+'/dist':'dist';
process.env.SITE_TARGET=target;
let origin;
if(local) {
  process.env.LOCAL_REHEARSAL='1';
  origin='https://'+target+'.portfolio.invalid';
} else {
  delete process.env.LOCAL_REHEARSAL;
  const configs=['staging','production'].map(name=>{
    const path='wrangler.'+name+'.jsonc';
    if(!existsSync(path)) throw Error('Missing '+path+'. For an isolated local build, use npm run rehearse.');
    const config=json(path);
    validateConfig(config,name);
    return config;
  });
  separate(...configs);
  origin=configs[target==='staging'?0:1].vars.SITE_ORIGIN;
}
process.env.SITE_ORIGIN=origin;
await build({logLevel:'warn',build:{outDir:dest}});
const files=readdirSync(dest,{recursive:true}).map(name=>name.replaceAll('\\','/'));
const asset=name=>read(join(dest,name));
const index=JSON.parse(asset('search-index.json'));
const deck=JSON.parse(asset('project-deck.json'));
assert.equal(deck.target,target);
assert.ok(index.every(entry=>!entry.sample&&!entry.draft),'Private data in search');
const html=files.filter(s=>s.endsWith('.html'));
const docs=new Map(html.map(name=>['/'+name.replace(/index\.html$/,''),asset(name)]));
const sitemap=target==='production'?asset('sitemap.xml'):'';
const titles=new Set();
function checkLink(href,from='/') {
  const url=new URL(href,origin+from);
  if(url.origin!==origin) return;
  const page=docs.get(url.pathname);
  assert.ok(page || files.includes(url.pathname.slice(1)),`Missing ${url.pathname} on ${from}`);
  if(page && url.hash) {
    const id=decodeURIComponent(url.hash.slice(1));
    assert.ok(page.includes('id="'+id+'"') || page.includes('data-shelf="'+id+'"'),`Missing anchor ${href} on ${from}`);
  }
}
for(const [path,page] of docs) {
  const title=page.match(/<title>(.*?)<\/title>/)?.[1];
  assert.ok(title && !titles.has(title),'Invalid title '+path);
  titles.add(title);
  const hidden=['/remote/','/search/','/404.html'].includes(path);
  assert.equal(page.includes('name="robots" content="noindex"'),target==='staging'||hidden,path);
  if(!hidden) {
    assert.ok(page.includes('rel="canonical" href="'+origin+path+'"'),path);
    assert.ok(page.includes('property="og:image" content="'+origin+'/share.png"'),path);
  }
  if(sitemap) assert.equal(sitemap.includes('<loc>'+origin+path+'</loc>'),!hidden,path);
  for(const [,href] of page.matchAll(/\s(?:href|src)="([^"]+)"/g)) checkLink(href.replaceAll('&amp;','&'),path);
}
for(const entry of index) checkLink(entry.url);
for(const path of ['/remote/','/lab/pocket-remote/'])
  assert.deepEqual([...docs.get(path).matchAll(/data-project="([^"]+)"/g)].map(m=>m[1]),deck.slugs);
for(const file of files.filter(f=>/\.(html|js|json|xml|txt|css)$/.test(f))){
  const unsafe=/TURNSTILE_SECRET|RATE_SALT|XXXX\.DUMMY\.TOKEN|[123]x0{16,}AA|Local preview · Sample content|Sample project ·|\[Sample\] |example@example\.|localhost:8787/i;
  if (unsafe.test(asset(file))) throw Error('Unexpected local content or secret marker in '+file);
}
assert.ok(asset('robots.txt').includes(target==='staging'?'Disallow: /':'Sitemap: '+origin));
assert.ok(asset('rss.xml').includes(origin+'/blog/'));
assert.ok(statSync(join(dest,'share.png')).size>1000);
assert.equal(readFileSync(join(dest,'resume.pdf')).subarray(0,5).toString(),'%PDF-');
if(local){
  // This disabled, offline-only config has no production credentials or routable public origin.
  const config=json('wrangler.jsonc');
  config.name='offline-'+target;
  config.main=resolve('worker/index.ts');
  config.assets.directory=resolve(dest);
  config.d1_databases[0].migrations_dir=resolve('migrations');
  config.d1_databases[0].database_name='offline-'+target;
  config.d1_databases[0].database_id='00000000-0000-0000-0000-00000000000'+(target==='staging'?'1':'2');
  config.vars={...config.vars,APP_ENV:target,SITE_ORIGIN:origin,TURNSTILE_SITEKEY:'',WRITES_ENABLED:'false',PAIR_ENABLED:'false'};
  delete config.$schema;
  writeFileSync(join(dest,'..','offline.jsonc'),JSON.stringify(config,null,2));
}
console.log(target,local?'isolated rehearsal':'configured build',docs.size,'pages,',index.length,'search entries,',deck.slugs.length,'project links checked');
