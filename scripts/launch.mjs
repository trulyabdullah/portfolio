// Local release checks. Keep all synthetic credentials and test data out of the report.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {existsSync,readdirSync,readFileSync,statSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {expect} from '@playwright/test';
import jsQR from 'jsqr';
import {getPlatformProxy} from 'wrangler';
import {route} from '../worker/index.ts';
import {candidate} from './candidate.mjs';

const root='.wrangler/rc/launch';
const configPath='.wrangler/rc/production/offline.jsonc';
const config=JSON.parse(readFileSync(configPath,'utf8'));
const origin='https://production.portfolio.invalid';
const missing='/this-page-should-not-exist/';
assert.equal(config.vars.SITE_ORIGIN,origin);
assert.equal(config.vars.APP_ENV,'production');
assert.equal(config.vars.TURNSTILE_SITEKEY,'');
assert.equal(config.vars.PAIR_ENABLED,'false');
assert.equal(config.vars.WRITES_ENABLED,'false');
assert.equal(config.workers_dev,false);
assert.equal(config.preview_urls,false);
assert.equal(config.d1_databases.length,1);
assert.equal(config.d1_databases[0].database_name,'offline-production');
assert.equal(config.d1_databases[0].remote,undefined);

function fingerprint(dir) {
  const hash=createHash('sha256');
  for (const name of readdirSync(dir,{recursive:true}).map(s=>s.replaceAll('\\','/')).sort()) {
    const file=dir+'/'+name;
    if (statSync(file).isFile()) hash.update(name+'\0').update(readFileSync(file));
  }
  return hash.digest('hex');
}
const report={
  scope:'Loopback HTTP, in-process Worker routes, local D1, simulated edge headers and Turnstile',
  startedAt:new Date().toISOString(),
  gitBase:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
  dirty:!!execFileSync('git',['status','--porcelain']).length,
  productionAssetSHA256:fingerprint(config.assets.directory),
  sourceSHA256:Object.fromEntries(['worker','shared','migrations'].map(dir=>[dir,fingerprint(dir)])),
  publicURL:null,workerVersion:null,smoke:[],checks:[],
};
let phase='initialization';
function step(name) {phase=name;console.log(name);}
function passed() {report.checks.push(phase);}

// Test the unchanged asset build and Worker on a real loopback HTTP socket.
async function smoke(server) {
  step('Production HTTP responses and content types');
  for (const [method,path,status,type] of [
    ['HEAD','/',200,'text/html'],['HEAD','/resume.pdf',200,'application/pdf'],
    ['GET','/api/health',200,'application/json'],['HEAD',missing,404,'text/html'],
  ]) {
    const res=await fetch(server.url+path,{method,redirect:'manual'});
    const contentType=res.headers.get('content-type')?.split(';')[0];
    console.log(method,path,res.status,contentType);
    assert.equal(res.status,status);
    assert.equal(contentType,type);
    if (path==='/api/health') {
      assert.equal(res.headers.get('cache-control'),'no-store');
      assert.deepEqual(await res.json(),{data:{status:'ok'}});
    }
    report.smoke.push({method,path,status:res.status,contentType});
  }
  const pdf=await fetch(server.url+'/resume.pdf',{redirect:'manual'});
  assert.equal(pdf.status,200);
  assert.ok(Buffer.from(await pdf.arrayBuffer()).equals(readFileSync('public/resume.pdf')));
  passed();
}

async function exercise(server,bindings,browser) {
  const {DB,ASSETS,WRITE_LIMIT,PAIR_LIMIT}=bindings;
  const env={...config.vars,DB,ASSETS,WRITE_LIMIT,PAIR_LIMIT};
  const rows=await DB.prepare('SELECT name FROM d1_migrations ORDER BY name').all();
  report.localMigrations=rows.results.map(r=>r.name);
  assert.deepEqual(report.localMigrations,readdirSync('migrations').filter(s=>s.endsWith('.sql')).sort());
  const feedback='Private '+randomUUID(),guest='Guest '+randomUUID();
  const sessionIds=new Set();
  const query=(sql,...values)=>DB.prepare(sql).bind(...values);
  const findTestRows=()=>query('SELECT kind,status FROM submissions WHERE body IN (?,?)',feedback,guest).all();
  const histogram={};
  let errors=0;
  // Exercise the actual production guards with the reserved HTTPS origin. The external
  // verifier is a local function. Invalid action and hostname responses must fail.
  async function verify(url,init) {
    assert.equal(url,'https://challenges.cloudflare.com/turnstile/v0/siteverify');
    assert.equal(init.method,'POST');
    assert.ok(init.body.get('secret')===env.TURNSTILE_SECRET);
    const token=init.body.get('response');
    const hostname=token==='wrong-host'?'wrong.invalid':new URL(origin).hostname;
    const action=token==='wrong-host'?'private_feedback':token.slice('local-'.length);
    return Response.json({success:token==='wrong-host'||token.startsWith('local-'),hostname,action});
  }
  async function api(path,init={}) {
    const req=new Request(origin+path,init);
    req.headers.set('CF-Connecting-IP','192.0.2.12');
    const res=await route(req,env,verify);
    assert.equal(res.headers.get('cache-control'),'no-store');
    if (path==='/api/pair/create' && res.status===201)
      sessionIds.add((await res.clone().json()).data.id);
    return res;
  }
  async function post(path,body,status,from=origin) {
    const res=await api('/api/'+path,{method:'POST',headers:{origin:from,'content-type':'application/json'},body:JSON.stringify(body)});
    assert.equal(res.status,status);
    assert.ok(!(await res.text()).includes(feedback));
  }
  async function readOnly() {
    await post('submissions',{kind:'feedback',body:feedback,token:'local-private_feedback'},503);
    await post('pair/create',{selected:'portfolio',token:'local-pair_create'},503);
    assert.equal((await api('/api/guestbook')).status,200);
    assert.equal((await findTestRows()).results.length,0);
  }
  async function publicFeeds(visible) {
    for (const path of ['/api/guestbook','/api/ama']) {
      const response=await api(path);
      assert.equal(response.status,200);
      const raw=await response.text();
      assert.ok(!raw.includes(feedback));
      assert.equal(raw.includes(guest),visible && path==='/api/guestbook');
    }
  }

  // All page requests stay in the harness. Only static files reach the loopback socket.
  async function signedOut(width,height,touch) {
    const context=await browser.newContext({baseURL:origin,viewport:{width,height},isMobile:touch,
      hasTouch:touch,reducedMotion:'reduce',serviceWorkers:'block'});
    const page=await context.newPage();
    page.setDefaultTimeout(12000);
    page.on('pageerror',()=>errors++);
    page.on('console',message=>{
      // Chromium also reports the deliberate missing page and ended sessions here.
      if (message.type()==='error' && !/^Failed to load resource: .*status of (404|410|503)\b/.test(message.text())) errors++;
    });
    page.on('response',response=>{
      const status=response.status(),path=new URL(response.url()).pathname;
      histogram[status]=(histogram[status]??0)+1;
      if (status>=400 && !(status===404 && path===missing) &&
          !(status===410 && path.startsWith('/api/pair/')) &&
          !(status===503 && path==='/api/submissions' && env.WRITES_ENABLED==='false')) {
        console.error('Unexpected response',status,path);
        errors++;
      }
    });
    await context.route('**/*',async handler=>{
      const request=handler.request();
      const url=new URL(request.url());
      // Chrome's download manager needs a reachable HTTP URL for a real file transfer.
      if (url.origin===server.url) return handler.continue();
      if (url.origin==='https://challenges.cloudflare.com' && url.pathname==='/turnstile/v0/api.js')
        return handler.fulfill({contentType:'application/javascript',body:`window.turnstile={
          render(el,options) {
            if(options.sitekey!=='offline-widget') throw Error('Unexpected site key');
            queueMicrotask(()=>options.callback('local-'+options.action));
            return 'test';
          }, remove(){}
        }`});
      if (url.origin!==origin) {errors++;return handler.abort();}
      const path=url.pathname+url.search;
      try {
        const res=url.pathname.startsWith('/api/')
          ? await api(path,{method:request.method(),headers:await request.allHeaders(),body:request.postDataBuffer()})
          : await fetch(server.url+path,{redirect:'manual',headers:{'accept-encoding':'identity'}});
        const headers=Object.fromEntries(res.headers);
        for (const h of ['content-length','content-encoding','transfer-encoding','connection']) delete headers[h];
        let body=Buffer.from(await res.arrayBuffer());
        // Populate the two empty public-key attributes in memory only.
        if (headers['content-type']?.startsWith('text/html') && env.TURNSTILE_SITEKEY)
          body=Buffer.from(body.toString().replaceAll(/data-(community|sitekey)=""/g,'data-$1="offline-widget"'));
        await handler.fulfill({status:res.status,headers,body});
      } catch {
        errors++;
        console.error('Local request failed',url.pathname);
        await handler.abort().catch(()=>{});
      }
    });
    return page;
  }

  try {
    step('Writes and pairing initially disabled, public reads available');
    await readOnly();
    passed();
    const desktop=await signedOut(1440,900,false);
    const mobile=await signedOut(390,844,true);
    report.browser={version:browser.version(),desktop:'1440x900',emulatedPhone:'390x844 touch'};
    for (const [page,name] of [[desktop,'desktop'],[mobile,'emulated phone']]) {
      step('Contact, resume and 404 game on '+name);
      assert.equal((await page.goto(server.url+'/hire/')).status(),200);
      const contact=page.locator('main a[href^="mailto:"]').first();
      await expect(contact).toBeVisible();
      assert.match(await contact.getAttribute('href'),/^mailto:[^@\s]+@[^@\s]+/);
      const download=page.locator('main a[download][href="/resume.pdf"]');
      await expect(download).toBeVisible();
      const [file]=await Promise.all([page.waitForEvent('download'),download.click()]);
      assert.equal(file.suggestedFilename(),'Abdullah-Ansari-Resume.pdf');
      assert.ok(readFileSync(await file.path()).equals(readFileSync('public/resume.pdf')));
      await file.delete();
      assert.equal((await page.goto(server.url+missing)).status(),404);
      await page.locator('[data-start]').click();
      await page.locator('[data-pause]').click();
      await expect(page.locator('[data-pause]')).toHaveText('Resume');
      await expect(page.locator('main a[href="/"]')).toBeVisible();
      passed();
    }

    step('Deck available without a widget, pairing independently disabled');
    await desktop.goto('/lab/pocket-remote/');
    await desktop.locator('#pair').click();
    await expect(desktop.locator('#pair-status')).toContainText('Pairing is off');
    Object.assign(env,{WRITES_ENABLED:'true',TURNSTILE_SITEKEY:'offline-widget',
      TURNSTILE_SECRET:randomUUID(),RATE_SALT:randomBytes(32).toString('hex')});
    await post('pair/create',{selected:'portfolio',token:'local-pair_create'},503);
    passed();
    step('Rejected cross-origin, incorrect hostname, incorrect action and failed challenge');
    env.PAIR_ENABLED='true';
    const payload={kind:'feedback',body:feedback};
    await post('submissions',{...payload,token:'local-private_feedback'},403,'https://wrong.invalid');
    for (const token of ['wrong-host','local-guest_post','rejected'])
      await post('submissions',{...payload,token},403);
    assert.equal((await findTestRows()).results.length,0);
    passed();

    step('Private feedback in local D1 and pending guest entry hidden');
    for (const [path,kind,body,message] of [
      ['/community/','feedback',feedback,'Received privately'],['/guestbook/','guest',guest,'Awaiting review'],
    ]) {
      await desktop.goto(path);
      const form=desktop.locator('[data-compose='+kind+']');
      await form.locator('textarea').fill(body);
      await form.locator('button').click();
      await expect(form.locator('.delivery')).toContainText(message);
      await expect(form.locator('textarea')).toHaveValue('');
      const row=await query('SELECT status FROM submissions WHERE kind=? AND body=?',kind,body).first();
      assert.equal(row?.status,'pending');
    }
    assert.equal((await findTestRows()).results.length,2);
    assert.equal((await api('/api/submissions')).status,405);
    assert.equal((await api('/api/feedback')).status,404);
    await publicFeeds(false);
    await mobile.goto('/guestbook/');
    await expect(mobile.locator('[data-feed] [role=status]')).not.toHaveText('Loading…');
    assert.ok(!(await mobile.locator('main').innerText()).includes(guest));
    passed();

    step('Guest approval, cross-session visibility and removal');
    const approved=await query("UPDATE submissions SET status='approved' WHERE kind='guest' AND body=? AND status='pending'",guest).run();
    assert.equal(approved.meta.changes,1);
    await publicFeeds(true);
    await mobile.reload();
    await expect(mobile.locator('[data-entries]')).toContainText(guest);
    assert.ok(!(await mobile.locator('body').innerText()).includes(feedback));
    const removed=await query("DELETE FROM submissions WHERE kind='guest' AND body=?",guest).run();
    assert.equal(removed.meta.changes,1);
    await publicFeeds(false);
    assert.equal((await findTestRows()).results.length,1);
    const cleared=await query("DELETE FROM submissions WHERE kind='feedback' AND body=?",feedback).run();
    assert.equal(cleared.meta.changes,1);
    passed();

    async function invite() {
      await desktop.bringToFront();
      await desktop.locator('#pair').click();
      const canvas=desktop.locator('.invite canvas');
      await canvas.waitFor();
      const pixels=await canvas.evaluate(c=>Array.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data));
      const code=jsQR(Uint8ClampedArray.from(pixels),400,400);
      assert.ok(code);
      const url=new URL(code.data);
      assert.ok(url.origin===origin && url.pathname==='/remote/' && !url.search && /^#[a-f0-9-]{36}\.[a-f0-9]{64}$/.test(url.hash));
      assert.ok(sessionIds.has(url.hash.slice(1,37)));
      return url;
    }
    step('QR origin, matching codes, host approval and touch selection');
    await desktop.goto('/lab/pocket-remote/');
    const url=await invite();
    await mobile.bringToFront();
    await mobile.goto(url.href);
    const code=mobile.locator('.pair-code');
    await expect(code).toHaveText(/^\d{6}$/);
    assert.ok(!new URL(mobile.url()).hash);
    await expect(mobile.locator('#controls')).toBeHidden();
    await desktop.bringToFront();
    await expect(desktop.locator('.pair-code')).toHaveText(await code.innerText(),{timeout:12000});
    await desktop.locator('#approve').click();
    await mobile.bringToFront();
    await mobile.locator('[data-project="pathfinding"]').tap();
    await expect(mobile.locator('#remote-status')).toHaveText('Selection sent.');
    await desktop.bringToFront();
    await expect(desktop.locator('.deck-stack article:visible')).toHaveAttribute('data-project','pathfinding',{timeout:12000});
    passed();
    step('Disconnect and expired invitation both deny access');
    await desktop.locator('[data-disconnect]').click();
    await expect(desktop.locator('#pair-status')).toHaveText('Disconnected.');
    assert.equal(await query('SELECT id FROM pairs WHERE id=?',url.hash.slice(1,37)).first(),null);
    await mobile.bringToFront();
    const [disconnected]=await Promise.all([
      mobile.waitForResponse(origin+'/api/pair/select'),
      mobile.locator('[data-project="window-seat"]').tap(),
    ]);
    assert.equal(disconnected.status(),410);
    await expect(mobile.locator('#remote-status')).toContainText('session has ended');
    await expect(mobile.locator('#controls')).toBeHidden();
    const expired=await invite();
    const changed=await query('UPDATE pairs SET expires_at=unixepoch()-1 WHERE id=?',expired.hash.slice(1,37)).run();
    assert.equal(changed.meta.changes,1);
    await mobile.bringToFront();
    const [denied]=await Promise.all([
      mobile.waitForResponse(origin+'/api/pair/claim'),
      mobile.goto(expired.href),
    ]);
    assert.equal(denied.status(),410);
    assert.ok(!new URL(mobile.url()).hash);
    await expect(mobile.locator('#remote-status')).toContainText('Ask for a new invitation');
    await expect(mobile.locator('#controls')).toBeHidden();
    passed();
    step('Disable writes with credentials present and confirm draft retention and public reads');
    await desktop.goto('/community/');
    const form=desktop.locator('[data-compose=feedback]');
    await form.locator('textarea').fill(feedback);
    env.WRITES_ENABLED='false';
    await form.locator('button').click();
    await expect(form.locator('.delivery')).toContainText('unavailable');
    await expect(form.locator('textarea')).toHaveValue(feedback);
    await readOnly();
    env.PAIR_ENABLED='false';
    await readOnly();
    await publicFeeds(false);
    await desktop.context().close();
    await mobile.context().close();
    assert.equal(errors,0);
    assert.equal(histogram[404],2);
    assert.ok(histogram[410]>=2);
    assert.equal(histogram[503],1);
    report.browser.responses=histogram;
    report.browser.unexpectedResponsesOrErrors=errors;
    passed();
  } finally {
    await query('DELETE FROM submissions WHERE body IN (?,?)',feedback,guest).run();
    assert.equal((await findTestRows()).results.length,0);
    for (const id of sessionIds) {
      await query('DELETE FROM pairs WHERE id=?',id).run();
      assert.equal(await query('SELECT id FROM pairs WHERE id=?',id).first(),null);
    }
    report.cleanup='Verified no matching submissions or pairing sessions remain';
  }
}

async function launch() {
  // A failed rerun must not leave an earlier success looking current.
  writeFileSync(root+'/checks.json',JSON.stringify({startedAt:report.startedAt,status:'incomplete'})+'\n');
  const server=await candidate();
  try {
    await smoke(server);
    step('Isolated D1 migration and browser setup');
    const proxy=await getPlatformProxy({configPath,persist:{path:root+'/db/v3'},remoteBindings:false});
    try {
      const installed=existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe');
      const browser=await chromium.launch({channel:installed?'chrome':undefined});
      try {await exercise(server,proxy.env,browser);}
      finally {await browser.close();}
    } finally {await proxy.dispose();}
  } finally {await server.stop();}
  assert.equal(fingerprint(config.assets.directory),report.productionAssetSHA256);
  report.status='passed locally';
  report.finishedAt=new Date().toISOString();
  writeFileSync(root+'/checks.json',JSON.stringify(report,null,2)+'\n');
  console.log('Local launch checks passed. Results in '+root+'/checks.json');
}
try {await launch();}
catch (error) {
  // Avoid printing Playwright call logs, form text, invite links and verification codes.
  console.error('Failed during',phase,error.name,error.stack?.match(/launch\.mjs:\d+:\d+/)?.[0]??'');
  process.exitCode=1;
}
