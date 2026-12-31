import assert from 'node:assert/strict';

export function validateConfig(config,target) {
  assert.ok(['staging','production'].includes(target));
  const {vars,assets}=config;
  const origin=new URL(vars.SITE_ORIGIN);
  assert.equal(vars.APP_ENV,target,'Worker target mismatch');
  assert.equal(origin.origin,vars.SITE_ORIGIN,'Expected a bare origin without a trailing slash');
  assert.equal(origin.protocol,'https:');
  assert.ok(/^[a-z0-9-]+$/.test(config.name) && origin.hostname.startsWith(config.name+'.') &&
    /^[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev$/.test(origin.hostname),'Expected the configured workers.dev host');
  assert.equal(config.workers_dev,true);
  assert.equal(config.preview_urls,false);
  assert.equal(config.main,'worker/index.ts');
  assert.equal(assets.binding,'ASSETS');
  assert.equal(assets.directory,'./dist');
  assert.deepEqual(assets.run_worker_first,['/api','/api/*']);
  assert.equal(assets.not_found_handling,'404-page');
  assert.deepEqual(config.triggers.crons,['17 * * * *']);
  assert.equal(config.d1_databases.length,1);
  const [db]=config.d1_databases;
  assert.equal(db.binding,'DB');
  assert.equal(db.database_name,target==='staging'?'portfolio-stage':'portfolio-prod');
  assert.match(db.database_id,/^(?!0{8}-0{4}-0{4}-0{4}-0{12}$)[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/);
  for(const [name,limit] of [['PAIR_LIMIT',120],['WRITE_LIMIT',6]]) {
    const binding=config.ratelimits.find(b=>b.name===name);
    assert.ok(binding && /^\d+$/.test(binding.namespace_id) && !['5101','5102'].includes(String(binding.namespace_id)));
    assert.deepEqual(binding.simple,{limit,period:60});
  }
  assert.equal(new Set(config.ratelimits.map(b=>String(b.namespace_id))).size,2);
  assert.ok(!/TURNSTILE_SECRET|RATE_SALT|api[_-]?token|password/i.test(JSON.stringify(config)),'Keep secrets out of configuration');
  assert.ok(/^[\w-]{12,100}$/.test(vars.TURNSTILE_SITEKEY) && !/^[123]x0{10}/.test(vars.TURNSTILE_SITEKEY),'A real public Turnstile key is required');
  for(const name of ['WRITES','PAIR','PIXELS','MAP','COMMUNITY'])
    assert.ok(['true','false'].includes(vars[name+'_ENABLED']),'Missing switch '+name);
  assert.equal(Object.keys(vars).length,8,'Unknown Worker variable');
}
export function separate(a,b) {
  for (const [x,y] of [[a.name,b.name],[a.vars.SITE_ORIGIN,b.vars.SITE_ORIGIN],
    [a.vars.TURNSTILE_SITEKEY,b.vars.TURNSTILE_SITEKEY],[a.d1_databases[0].database_id,b.d1_databases[0].database_id]]) {
    assert.ok(x!==y,'Staging and production must be isolated');
  }
  assert.equal(new Set([...a.ratelimits,...b.ratelimits].map(b=>String(b.namespace_id))).size,4,'Separate rate limits by environment');
}
