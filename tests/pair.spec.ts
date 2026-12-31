import { expect, type Page } from '@playwright/test';
import jsQR from 'jsqr';
import { test } from './pair-fixture.ts';

async function challenge(page:Page) {
  await page.route('https://challenges.cloudflare.com/turnstile/**',route=>route.fulfill({
    contentType:'application/javascript',
    body:`window.turnstile = {
      render(container, config) {
        if (config.action !== 'pair_create' || config.sitekey !== '1x00000000000000000000AA') throw Error();
        queueMicrotask(()=>config.callback('XXXX.DUMMY.TOKEN.XXXX'));
        return 'test';
      }, remove() {}
    }`,
  }));
}
async function invitation(page:Page) {
  await challenge(page);
  await page.goto('/lab/pocket-remote/');
  await page.locator('#pair').click();
  return readInvitation(page);
}
async function readInvitation(page:Page) {
  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible();
  const pixels = await canvas.evaluate((c:HTMLCanvasElement)=>Array.from(c.getContext('2d')!.getImageData(0,0,c.width,c.height).data));
  const qr = jsQR(Uint8ClampedArray.from(pixels),400,400);
  if (!qr) throw Error('Unreadable QR');
  const url = new URL(qr.data);
  expect(url.origin).toBe(new URL(page.url()).origin);
  expect(url.pathname).toBe('/remote/');
  expect(url.search).toBe('');
  expect(/^#[a-f0-9-]{36}\.[a-f0-9]{64}$/.test(url.hash)).toBe(true);
  return url.href;
}

test('B2 decoded QR pairs isolated browsers and controls an in-place project deck',async({page,browser,context})=>{
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  const link = await invitation(page);
  await page.locator('#copy-invite').click();
  expect(await page.evaluate(()=>navigator.clipboard.readText()) === link).toBe(true);
  const mobile = await browser.newContext({viewport:{width:360,height:800},hasTouch:true,reducedMotion:'reduce'});
  try {
    const phone = await mobile.newPage();
    let polls = 0;
    phone.on('request',r=>{if (r.url().endsWith('/pair/state')) polls++;});
    await phone.goto(link);
    await expect(phone.locator('.pair-code')).toHaveText(/^\d{6}$/);
    expect(new URL(phone.url()).hash).toBe('');
    expect(await phone.evaluate(()=>localStorage.getItem('recent'))).toBeNull();
    await expect(phone.locator('#controls')).toBeHidden();
    await page.bringToFront();
    await expect(page.locator('.pair-code')).toHaveText((await phone.locator('.pair-code').textContent())!);
    await expect(page.locator('.invite')).toBeHidden();
    await page.locator('#approve').click();
    await phone.bringToFront();
    await expect(phone.locator('#controls')).toBeVisible();
    const before = polls;
    const current = page.locator('.deck-stack article:visible');
    await phone.locator('[data-project="pathfinding"]').tap();
    await expect(phone.locator('#remote-status')).toHaveText('Selection sent.');
    await page.bringToFront();
    await expect(current).toHaveAttribute('data-project','pathfinding');
    await phone.getByRole('button',{name:'Next',exact:true}).click();
    await expect(current).toHaveAttribute('data-project','window-seat');
    await phone.getByRole('button',{name:'Previous',exact:true}).click();
    await expect(current).toHaveAttribute('data-project','pathfinding');
    await phone.locator('[data-details]').click();
    await expect(current.locator('.deck-detail')).toBeVisible();
    await page.getByRole('button',{name:'Previous',exact:true}).click();
    await expect(current).toHaveAttribute('data-project','portfolio');
    await page.waitForResponse(r=>r.url().endsWith('/pair/state'));
    await expect(current).toHaveAttribute('data-project','portfolio');
    expect(polls).toBe(before);
    await expect(page).toHaveURL('/lab/pocket-remote/');
    await page.locator('[data-disconnect]').click();
    await expect(page.locator('#pair-status')).toHaveText('Disconnected.');
    await phone.locator('[data-project="window-seat"]').click();
    await expect(phone.locator('#remote-status')).toContainText('session has ended');
    await expect(phone.locator('#controls')).toBeHidden();
    for (const width of [320,360,390,768,1440]) {
      await phone.setViewportSize({width,height:810});
      expect(await phone.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    }
  } finally {await mobile.close();}
});

test('B2 rejecting a claim closes it, and a second invitation works',async({page})=>{
  await invitation(page);
  for (const width of [320,390,768,1024,1440]) {
    await page.setViewportSize({width,height:810});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    const size = await page.locator('canvas').boundingBox();
    expect(size?.width).toBe(size?.height);
    expect(size!.width).toBeLessThanOrEqual(210);
  }
  const popup = page.waitForEvent('popup');
  await page.locator('#open-remote').click();
  const phone = await popup;
  await expect(phone.locator('.pair-code')).toBeVisible();
  await page.bringToFront();
  await page.locator('#reject').click();
  await expect(page.locator('#pair-status')).toHaveText('Connection rejected.');
  await phone.bringToFront();
  await expect(phone.locator('#remote-status')).toContainText('session has ended');
  await page.bringToFront();
  await page.locator('#pair').click();
  const next = new URL(await readInvitation(page));
  // A scanner can send a fresh fragment to the same open document.
  await phone.bringToFront();
  await phone.evaluate(hash=>{location.hash=hash;},next.hash);
  await expect(phone.locator('.pair-code')).toHaveText(/^\d{6}$/);
  expect(new URL(phone.url()).hash.length).toBe(0);
  await page.bringToFront();
  await expect(page.locator('#approve')).toBeVisible();
  await page.locator('[data-disconnect]').click();
  await expect(page.locator('#pair-status')).toHaveText('Disconnected.');
  await phone.close();
});

test('B2 blocked challenge leaves the project deck usable and does not create a pair',async({page})=>{
  let attempts = 0;
  page.on('request',r=>{if (r.url().endsWith('/pair/create')) attempts++;});
  await page.route('https://challenges.cloudflare.com/**',r=>r.abort());
  await page.goto('/lab/pocket-remote/');
  await page.locator('#pair').click();
  await expect(page.locator('#pair-status')).toContainText('Verification unavailable');
  await page.locator('[data-move="1"]').click();
  await expect(page.locator('.deck-stack article:visible')).toHaveAttribute('data-project','pathfinding');
  expect(attempts).toBe(0);
});

test('B2 hidden tabs pause reads, network errors back off and expiry stops retries',async({page})=>{
  let polls = 0;
  await page.route('**/api/pair/state',route=>{polls++;return route.abort();});
  const now = new Date();
  await page.clock.install({time:now});
  await page.clock.pauseAt(new Date(now.getTime()+60000));
  await invitation(page);
  const visibility = async (hidden:boolean)=>page.evaluate(value=>{
    Object.defineProperty(document,'hidden',{value,configurable:true});
    document.dispatchEvent(new Event('visibilitychange'));
  },hidden);
  await visibility(true);
  await page.clock.fastForward(5000);
  expect(polls).toBe(0);
  await visibility(false);
  for (const delay of [2,4,8]) {
    await expect(page.locator('#pair-status')).toContainText('Retrying in '+delay+' s.');
    const before = polls;
    await page.clock.fastForward(delay*1000-1);
    expect(polls).toBe(before);
    await page.clock.fastForward(1);
    await expect.poll(()=>polls).toBe(before+1);
  }
  await page.clock.fastForward(120000);
  await expect(page.locator('#pair-status')).toContainText('expired');
  await expect(page.locator('#pair')).toBeVisible();
  await expect(page.locator('canvas')).toBeHidden();
  const count = polls;
  await page.clock.fastForward(20000);
  expect(polls).toBe(count);
});
