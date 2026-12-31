import { expect, type Page } from '@playwright/test';
import { getPlatformProxy } from 'wrangler';
import type { D1Database } from '@cloudflare/workers-types';
import { test } from './pair-fixture.ts';

const token='XXXX.DUMMY.TOKEN.XXXX';
async function turnstile(page:Page) {
  await page.route('https://challenges.cloudflare.com/turnstile/**',route=>route.fulfill({
    contentType:'application/javascript',body:`window.turnstile={
      render(el,settings) {
        el.dataset.action=settings.action;
        queueMicrotask(()=>settings.callback('${token}'));
        return settings.action;
      },remove(){}
    }`,
  }));
}
async function localDB() {
  return getPlatformProxy<{DB:D1Database}>({
    configPath:'wrangler.jsonc',persist:{path:'.wrangler/test/v3'},remoteBindings:false,
  });
}
test('E1 E4 E6 two browsers see only approved public text, with private feedback isolated',async({page,browser,request,baseURL})=>{
  const other=await browser.newPage({baseURL});
  const proxy=await localDB(),db=proxy.env.DB;
  const tag=crypto.randomUUID();
  const headers={origin:baseURL!};
  const raw=async()=>Promise.all(['/api/guestbook','/api/ama'].map(async path=>(await request.get(path)).text()));
  try {
    await turnstile(page);
    await page.goto('/guestbook/');
    await page.fill('[data-alias]','Visitor');
    await page.fill('textarea','Hello '+tag);
    await expect(page.locator('.preview')).toContainText('Hello '+tag);
    await page.getByText('Sign guestbook').click();
    await expect(page.locator('.delivery')).toContainText('Awaiting review');
    await expect(page.locator('[data-verify]')).toHaveAttribute('data-action','guest_post');
    await page.goto('/community/');
    for (const [kind,body] of [['ama','Ask '],['feedback','Private ']] as const) {
      const form=page.locator('[data-compose='+kind+']');
      await form.locator('textarea').fill(body+tag);
      await form.locator('button').click();
      await expect(form.locator('.delivery')).toContainText(kind==='ama'?'Awaiting review':'Received privately');
      await expect(form.locator('textarea')).toHaveValue('');
      await expect(form).not.toContainText(tag);
    }
    for (const name of ['Rejected','Pending']) {
      const res=await request.post('/api/submissions',{headers,data:{token,kind:'guest',body:name+tag}});
      expect(res.status()).toBe(202);
      expect(Object.keys((await res.json()).data)).toEqual(['receipt']);
    }
    await db.prepare("UPDATE submissions SET status='rejected' WHERE body=?").bind('Rejected'+tag).run();
    expect((await raw()).join('')).not.toContain(tag);
    await other.goto('/guestbook/');
    await expect(other.locator('[data-feed] [role=status]')).not.toHaveText('Loading…');
    await expect(other.locator('main')).not.toContainText(tag);
    await db.batch([
      db.prepare("UPDATE submissions SET status='approved' WHERE body=? AND kind='guest'").bind('Hello '+tag),
      db.prepare("UPDATE submissions SET status='approved',answer='Yes' WHERE body=? AND kind='ama'").bind('Ask '+tag),
    ]);
    for (const tab of [page,other]) {
      await tab.goto('/guestbook/');
      await expect(tab.locator('[data-entries]')).toContainText('Hello '+tag);
      await tab.goto('/community/');
      await expect(tab.locator('[data-entries]')).toContainText('Ask '+tag);
      await expect(tab.locator('[data-entries]')).toContainText('Yes');
      await expect(tab.locator('body')).not.toContainText('Private '+tag);
    }
    const text=(await raw()).join('');
    for (const name of ['Pending','Rejected','Private ']) expect(text).not.toContain(name+tag);
    expect((await request.get('/api/submissions')).status()).toBe(405);
    expect((await request.get('/api/feedback')).status()).toBe(404);
    await db.prepare('DELETE FROM submissions WHERE body=?').bind('Hello '+tag).run();
    expect((await raw())[0]).not.toContain(tag);
  } finally {
    await db.prepare("DELETE FROM submissions WHERE body LIKE ?").bind('%'+tag).run();
    await proxy.dispose();
    await other.close();
  }
});

test('E2 wall confirmation, keyboard selection, two browsers, replacement and removal',async({page,browser,baseURL,request})=>{
  const other=await browser.newPage({baseURL});
  const proxy=await localDB(),db=proxy.env.DB;
  try {
    await turnstile(page);
    await page.setViewportSize({width:360,height:800});
    await page.goto('/community/');
    await page.getByRole('button',{name:'Coral'}).click();
    await page.locator('canvas').press('ArrowRight');
    await page.locator('[data-zoom]').click();
    await expect(page.locator('canvas')).toHaveClass(/zoomed/);
    await page.locator('[data-place]').click();
    await expect(page.locator('#wall .delivery')).toHaveText('Saved Coral at (16, 15).');
    await other.goto('/community/');
    await other.locator('canvas').press('ArrowRight');
    await expect(other.locator('[data-selection]')).toContainText('Coral → Blue');
    const result=await request.post('/api/pixels',{headers:{origin:baseURL!},data:{x:16,y:15,color:4,token}});
    expect(result.ok()).toBe(true);
    await other.evaluate(()=>window.dispatchEvent(new Event('focus')));
    await expect(other.locator('[data-selection]')).toContainText('Sun → Blue');
    await db.prepare('DELETE FROM pixels WHERE x=16 AND y=15').run();
    await other.locator('[data-refresh]').click();
    await expect(other.locator('[data-selection]')).toContainText('Empty → Blue');
  } finally { await proxy.dispose(); await other.close(); }
});

test('E3 only trusted countries, opt-in, threshold, local cooldown, and site-scoped clearing',async({page,request,baseURL})=>{
  const proxy=await localDB(),db=proxy.env.DB;
  const post=(data:object)=>request.post('/api/map',{headers:{origin:baseURL!},data:{token,...data}});
  try {
    await db.prepare("INSERT OR REPLACE INTO countries(code,total) VALUES('IN',4)").run();
    expect((await post({consent:false})).status()).toBe(400);
    expect((await post({consent:true,country:'GB'})).status()).toBe(400);
    expect((await (await request.get('/api/map')).json()).data).toEqual([]);
    await turnstile(page);
    await page.goto('/community/');
    await expect(page.locator('[data-map-status]')).toContainText('No countries above');
    const opt=page.locator('#map input'),add=page.locator('#map form button');
    await opt.check();
    await add.click();
    await expect(page.locator('#map .delivery')).toContainText('Contribution added');
    await expect(page.locator('#map li')).toHaveText('India · 5');
    await expect(page.locator('[data-country=IN]').first()).toHaveClass(/contributed/);
    await opt.check();
    await add.click();
    await expect(page.locator('#map .delivery')).toContainText('wait a minute');
    await page.evaluate(()=>localStorage.setItem('unrelated','preserve'));
    await page.goto('/privacy/');
    await page.locator('[data-clear-local]').click();
    expect(await page.evaluate(()=>Object.keys(localStorage))).toEqual(['unrelated']);
  } finally { await db.prepare("DELETE FROM countries WHERE code='IN'").run(); await proxy.dispose(); }
});

test('E5 project totals reflect one confirmed daily reaction per browser',async({page,request,baseURL})=>{
  const proxy=await localDB(),db=proxy.env.DB;
  try {
    const total=async()=>(await (await request.get('/api/reactions?project=sorting')).json()).data.useful;
    await turnstile(page);
    const before=await total();
    await page.goto('/lab/sorting/');
    const vote=page.locator('[data-vote=useful]');
    await vote.click();
    await expect(vote.locator('span')).toHaveText(String(before+1));
    await page.reload();
    await vote.click();
    await expect(page.locator('.delivery')).toContainText('Already counted');
    expect(await total()).toBe(before+1);
    const response=await request.post('/api/reactions',{headers:{origin:baseURL!},data:{token,project:'missing',reaction:'useful',nonce:crypto.randomUUID()}});
    expect(response.status()).toBe(400);
  } finally {
    await db.batch([db.prepare("DELETE FROM reaction_votes WHERE project='sorting'"),db.prepare("DELETE FROM reaction_totals WHERE project='sorting'")]);
    await proxy.dispose();
  }
});

test('E1 guestbook orders tied timestamps, pages without gaps and renders only text',async({page,request})=>{
  const proxy=await localDB(),db=proxy.env.DB;
  const tag=crypto.randomUUID();
  const ids=Array.from({length:21},()=>crypto.randomUUID()).sort().reverse();
  try {
    const body=(i:number)=>tag+' '+i+' <b>literal</b>';
    await db.batch(ids.map((id,i)=>db.prepare(
      "INSERT INTO submissions (id,kind,body,status,created_at) VALUES (?,'guest',?,'approved',2000000000)"
    ).bind(id,body(i))));
    const first=(await (await request.get('/api/guestbook')).json()).data;
    expect(first.items.map((item:{body:string})=>item.body)).toEqual(ids.slice(0,20).map((_,i)=>body(i)));
    const next=(await (await request.get('/api/guestbook?cursor='+first.next)).json()).data;
    expect(next.items[0].body).toBe(body(20));
    await page.goto('/guestbook/');
    const entries=page.locator('[data-entries]');
    await expect(entries.locator('article')).toHaveCount(20);
    await expect(entries.locator('b')).toHaveCount(0);
    await page.getByText('Load more').click();
    await expect(entries).toContainText(body(20));
  } finally {
    await db.prepare("DELETE FROM submissions WHERE body LIKE ?").bind(tag+'%').run();
    await proxy.dispose();
  }
});

test('E1 E6 failed reads and uncertain delivery leave the draft for deliberate retry',async({page})=>{
  await turnstile(page);
  await page.setViewportSize({width:320,height:740});
  await page.route('**/api/guestbook',route=>route.fulfill({status:503,json:{error:{message:'Offline'}}}));
  let attempts=0;
  await page.route('**/api/submissions',route=>{ attempts++; return route.abort(); });
  await page.goto('/');
  await page.locator('.more-nav summary').click();
  await page.locator('.more-nav').getByText('Guestbook').click();
  await expect(page.locator('[data-feed] button')).toHaveText('Try again');
  await page.fill('textarea','Unsent draft');
  await page.getByText('Sign guestbook').click();
  await expect(page.locator('.delivery')).toContainText('Delivery uncertain');
  await expect(page.locator('textarea')).toHaveValue('Unsent draft');
  expect(attempts).toBe(1);
  for (const path of ['guestbook','community','privacy']) {
    await page.goto('/'+path+'/');
    expect(await page.evaluate(()=>document.body.scrollWidth),path).toBe(320);
  }
});

test('E guards reject forged fields, bad origin, bad token, HTML, oversized data and rapid writes',async({request,baseURL})=>{
  const submit=(data:object,origin=baseURL!)=>request.post('/api/submissions',{headers:{origin},data:{kind:'guest',body:'test',token,...data}});
  expect((await submit({},'https://other.invalid')).status()).toBe(403);
  expect((await submit({status:'approved'})).status()).toBe(400);
  expect((await submit({kind:'feedback',alias:'x'})).status()).toBe(400);
  expect((await submit({body:'<b>hello</b>'})).status()).toBe(400);
  expect((await submit({body:'x'.repeat(9000)})).status()).toBe(413);
  expect((await submit({token:'declined'})).status()).toBe(403);
  expect((await submit({token:'wrong-action'})).status()).toBe(403);
  const res=await submit({});
  expect(res.status()).toBe(429);
  expect(res.headers()['retry-after']).toBe('60');
  expect((await request.get('/api/guestbook?cursor=bad')).status()).toBe(400);
  expect((await request.get('/api/ama?kind=feedback')).status()).toBe(400);
});
