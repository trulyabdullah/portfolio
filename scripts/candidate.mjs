import {unstable_dev} from 'wrangler';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

export async function candidate(target='production',incomplete=false) {
  assert.ok(target==='production'||target==='staging');
  if (incomplete) assert.equal(target,'staging');
  const root='.wrangler/rc/'+target;
  const config=root+(incomplete?'/incomplete.jsonc':'/offline.jsonc');
  const settings=JSON.parse(readFileSync(config,'utf8'));
  assert.equal(settings.workers_dev,false);
  assert.equal(settings.vars.WRITES_ENABLED,'false');
  assert.equal(settings.vars.SITE_ORIGIN,'https://'+target+'.portfolio.invalid');
  const server=await unstable_dev('worker/index.ts',{
    config,port:0,local:true,ip:'127.0.0.1',persistTo:root+'/db',logLevel:'error',
    experimental:{disableExperimentalWarning:true,watch:false},
  });
  return {url:'http://127.0.0.1:'+server.port,stop:()=>server.stop()};
}
