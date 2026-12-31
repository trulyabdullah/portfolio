import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const mod='../scripts/config.mjs';
const {validateConfig,separate}=await import(mod);
function fixture(target:'staging'|'production'){
  const c=JSON.parse(readFileSync('wrangler.jsonc','utf8'));
  const stage=target==='staging';
  c.name='test-'+target;
  c.workers_dev=true;
  c.vars.APP_ENV=target;
  c.vars.SITE_ORIGIN='https://'+c.name+'.fixture.workers.dev';
  c.vars.TURNSTILE_SITEKEY='public-widget-fixture-'+target;
  c.vars.PAIR_ENABLED=c.vars.WRITES_ENABLED='false';
  c.ratelimits[0].namespace_id=stage?'9101':'9201';
  c.ratelimits[1].namespace_id=stage?'9102':'9202';
  c.d1_databases[0].database_name=stage?'portfolio-stage':'portfolio-prod';
  c.d1_databases[0].database_id=crypto.randomUUID();
  return c;
}
test('Release preflight rejects loopback, local bindings, secrets in vars and mixed targets',()=>{
  const production=fixture('production'),stage=fixture('staging');
  validateConfig(stage,'staging');
  validateConfig(production,'production');
  separate(stage,production);
  assert.throws(()=>validateConfig(stage,'production'));
  for(const invalid of [
    {SITE_ORIGIN:'http://localhost:8787'}, {SITE_ORIGIN:production.vars.SITE_ORIGIN+'/'},
    {TURNSTILE_SITEKEY:'1x00000000000000000000AA'}, {RATE_SALT:'invalid'},
    {WRITES_ENABLED:true},{PIXELS_ENABLED:undefined}
  ]) {
    assert.throws(()=>validateConfig({...production,vars:{...production.vars,...invalid}},'production'));
  }
  const shared=fixture('staging');
  shared.d1_databases[0].database_id=production.d1_databases[0].database_id;
  assert.throws(()=>separate(shared,production));
  shared.d1_databases[0].database_id=crypto.randomUUID();
  shared.ratelimits[0].namespace_id=production.ratelimits[1].namespace_id;
  assert.throws(()=>separate(shared,production));
});
