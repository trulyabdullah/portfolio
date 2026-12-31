import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {getPlatformProxy} from 'wrangler';
import {candidate} from './candidate.mjs';

const root='.wrangler/rc/staging';
const configPath=root+'/offline.jsonc';
const config=JSON.parse(readFileSync(configPath,'utf8'));
assert.equal(config.workers_dev,false);
assert.equal(config.vars.WRITES_ENABLED,'false');
assert.equal(config.d1_databases[0].database_name,'offline-staging');
assert.equal(config.d1_databases[0].remote,undefined);
// Keep the candidate intact. The second configuration deliberately omits Hire.
const incomplete=resolve(root,'incomplete');
mkdirSync(incomplete,{recursive:true});
for (const file of ['index.html','404.html']) copyFileSync(root+'/dist/'+file,incomplete+'/'+file);
writeFileSync(root+'/incomplete.jsonc',JSON.stringify({...config,assets:{...config.assets,directory:incomplete}}));

async function check(broken) {
  const server=await candidate('staging',broken);
  try {
    const get=path=>fetch(server.url+path);
    assert.equal((await get('/api/health')).status,200);
    const home=await get('/');
    assert.equal(home.status,200);
    assert.ok((await home.text()).includes('content="noindex"'));
    const hire=await get('/hire/');
    assert.equal(hire.status,broken?404:200);
    if (!broken) {
      assert.match(await hire.text(),/href="mailto:/);
      assert.equal((await get('/resume.pdf')).status,200);
      assert.equal((await get('/room/')).status,200);
    }
    console.log('Local staging Hire response',hire.status);
  } finally { await server.stop(); }
}
async function withDB(callback) {
  const proxy=await getPlatformProxy({configPath,persist:{path:root+'/db/v3'},remoteBindings:false});
  try {return await callback(proxy.env.DB);}
  finally {await proxy.dispose();}
}
const id=crypto.randomUUID();
await check(false);
try {
  await withDB(db=>db.prepare("INSERT INTO submissions(id,kind,status,body,created_at) VALUES (?,'feedback','pending','local rollback check',unixepoch())").bind(id).run());
  await check(true);
  await check(false);
  const item=await withDB(db=>db.prepare("SELECT status FROM submissions WHERE id=? AND kind='feedback'").bind(id).first());
  assert.equal(item?.status,'pending');
} finally {
  await withDB(db=>db.prepare("DELETE FROM submissions WHERE id=? AND kind='feedback'").bind(id).run());
}
assert.equal(await withDB(db=>db.prepare('SELECT id FROM submissions WHERE id=?').bind(id).first()),null);
console.log('Isolated local D1 state preserved. Test record removed.');
