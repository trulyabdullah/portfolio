import { expect } from '@playwright/test';
import { test } from './fixture.ts';

test('static HTML, not-found page and API work independently', async ({ request, browser }) => {
  const health = await request.get('/api/health');
  expect(health.status()).toBe(200);
  expect(await health.json()).toEqual({ data: { status: 'ok' } });
  expect((await request.get('/api/unknown')).status()).toBe(404);
  const page = await browser.newPage({ javaScriptEnabled: false });
  const missing = await page.goto('/not/a/real/page/');
  expect(missing?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('Lost at sea.');
  await page.getByRole('link', { name: 'Back home' }).click();
  await expect(page.locator('h1')).toContainText('Abdullah');
  await expect(page.locator('#work .job')).toHaveCount(1);
  await expect(page.locator('#work .job')).toContainText('FILO');
  await expect(page.locator('#work .soon')).toContainText('More projects on the way');
  await expect(page.locator('.hero a[href="/resume.pdf"]')).toBeVisible();
  await page.getByRole('link', { name: 'Hire me' }).click();
  await expect(page.locator('.email a')).toHaveAttribute('href', 'mailto:theabdullahcontact@gmail.com');
  await expect(page.locator('a[download]')).toHaveAttribute('href', '/resume.pdf');
  const pdf = await request.get('/resume.pdf');
  expect(pdf.status()).toBe(200);
  expect(pdf.headers()['content-type']).toContain('application/pdf');
  expect((await pdf.body()).subarray(0,4).toString()).toEqual('%PDF');
  await page.close();
});

test('the hero fits phone and desktop widths, changes time and remembers a theme', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toEqual(width);
  }
  await page.getByRole('button', { name: 'Change time of day' }).click();
  await expect(page.locator('.coast')).toHaveAttribute('data-time', 'sunset');
  await page.getByRole('button', { name: 'Flip card' }).click();
  await expect(page.getByRole('button', { name: 'Flip back' })).toBeFocused();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Pet the cat' }).click();
  await expect(page.locator('figcaption')).toContainText('Purr');
  await expect(page.locator('#motion')).toBeHidden();
  await page.getByRole('button', { name: 'Use dark theme' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(errors).toEqual([]);
});

test('motion can be paused across page loads and email can be copied', async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion:'no-preference' });
  await page.goto('/');
  await page.locator('#motion').click();
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/hire/');
  await expect(page.locator('html')).toHaveAttribute('data-still','true');
  await page.getByRole('button', { name: 'Copy email address' }).click();
  await expect(page.getByRole('status')).toHaveText('Email copied!');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toEqual('theabdullahcontact@gmail.com');
  const download = page.waitForEvent('download');
  await page.locator('a[download]').click();
  expect((await download).suggestedFilename()).toBe('Abdullah-Ansari-Resume.pdf');
});

test('skills and timeline filters support direct links and browser navigation', async ({ page }) => {
  await page.goto('/projects/');
  await page.locator('.job').getByText('Patrol', {exact:true}).click();
  await expect(page).toHaveURL(/\/about\/\?skill=patrol#skills$/);
  const evidence = page.locator('.evidence a[href="#filo"]');
  await expect(evidence).toContainText('FILO');
  await expect(evidence).toBeVisible();
  await page.locator('[data-filter="typescript"]').click();
  await expect(evidence).toBeHidden();
  await expect(page.locator('.evidence a[href="/lab/window-seat/"]')).toBeVisible();
  await page.goBack();
  await expect(evidence).toBeVisible();
  await page.locator('[data-filter="education"]').click();
  await expect(page.locator('.timeline details:visible')).toHaveCount(3);
  await expect(page.locator('#filo')).toBeHidden();
  await evidence.click();
  await expect(page.locator('#filo[open]')).toBeVisible();
  await expect(page.locator('#filo')).toContainText('VPN');
  await page.reload();
  await expect(page.locator('#filo[open]')).toBeVisible();
});

test('work, hiring, timeline and lab pages fit narrow screens', async ({ page }) => {
  for (const path of ['/projects/', '/hire/', '/about/', '/lab/', '/lab/window-seat/', '/lab/pocket-remote/']) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 820 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(width);
    }
  }
});

test('personal album, dates, shelf filters and lightbox work on a phone', async ({page})=>{
  await page.setViewportSize({width:390,height:820});
  await page.goto('/personal/');
  await expect(page.locator('.sample-note')).toContainText('Sample content');
  await page.getByRole('button',{name:'Next print'}).click();
  await expect(page.locator('.album figure:visible')).toContainText('5:17');
  await page.getByRole('link',{name:'Now',exact:true}).click();
  await page.locator('.snapshot summary').last().click();
  await expect(page.locator('.snapshot dl').last()).toBeVisible();
  await page.goto('/shelf/#games');
  await expect(page.locator('.collection article:visible')).toHaveCount(3);
  await page.getByRole('button',{name:'Anime',exact:true}).click();
  await expect(page.locator('.collection article:visible')).toHaveCount(2);
  await page.getByText('Spoiler',{exact:true}).click();
  await expect(page.locator('details[open] p')).toBeVisible();
  await page.goBack();
  await expect(page.locator('.collection article:visible')).toHaveCount(3);
  await page.goto('/gallery/');
  const first=page.locator('[data-photo]').first();
  await first.click();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#lightbox figcaption')).toContainText('5:17');
  await page.keyboard.press('Escape');
  await expect(first).toBeFocused();
});

test('the recap supports keyboard, swipe, copyable slide URLs, list mode and year changes',async({page,context})=>{
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.goto('/wrapped/');
  const years=await page.locator('.archives a').evaluateAll(links=>links.map(link=>link.getAttribute('href')));
  expect(years.length).toBeGreaterThan(0);
  await page.goto(years[0]+'#anime');
  await expect(page.locator('.slide:visible')).toHaveCount(1);
  await expect(page.locator('#anime')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL(/#manga$/);
  await page.locator('[data-share]').click();
  expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(page.url());
  const card=page.locator('.wrapped');
  await card.dispatchEvent('touchstart',{touches:[{identifier:1,clientX:250,clientY:150}]});
  await card.dispatchEvent('touchend',{changedTouches:[{identifier:1,clientX:80,clientY:150}]});
  await expect(page).toHaveURL(/#games$/);
  await page.locator('#view-mode').click();
  await expect(page.locator('.slide:visible')).toHaveCount(10);
  if(years[1]) {
    await page.locator('.year-links a[href="'+years[1]+'"]').click();
    await expect(page.locator('h1')).toContainText(years[1].split('/')[2]!);
  }
  await expect(page.locator('.slide')).toHaveCount(10);
});

test('writing links, tags, backlink navigation and RSS',async({page,request})=>{
  await page.goto('/blog/');
  await page.locator('.pager a').click();
  await expect(page).toHaveURL(/page\/2\/$/);
  await page.getByRole('link',{name:'#testing'}).first().click();
  await expect(page.locator('.post-row')).toHaveCount(2);
  await page.goto('/blog/a-sky-in-thirty-colours/');
  await expect(page.locator('pre code')).toContainText('function runs');
  await page.locator('.reading h2 a').first().click();
  await expect(page).toHaveURL(/#section-1$/);
  await page.goto('/garden/visibility/');
  await page.locator('.note-row').click();
  await expect(page).toHaveURL(/garden\/motion\/$/);
  const res=await request.get('/rss.xml');
  expect(res.status()).toBe(200);
  const feed=await res.text();
  expect(feed.match(/<item>/g)).toHaveLength(5);
  expect(feed).toContain('/blog/the-spare-card/');
});

test('all journal pages fit at small and intermediate widths', async({page})=>{
  await page.goto('/wrapped/');
  const latest=await page.locator('.archives a').first().getAttribute('href');
  for (const path of ['/personal/','/now/','/shelf/','/uses/','/blog/','/gallery/','/thoughts/','/garden/','/blog/a-sky-in-thirty-colours/','/wrapped/',latest!]) {
    const response=await page.goto(path);
    expect(response?.status(),path).toBe(200);
    await page.evaluate(()=>document.fonts.ready);
    for(const width of [320,390,741,810,1024,1160]) {
      await page.setViewportSize({width,height:820});
      expect(await page.evaluate(()=>document.documentElement.scrollWidth),path+' '+width).toEqual(width);
      expect(await page.locator('.mast').evaluate(e=>e.scrollWidth-e.clientWidth),path+' header at '+width).toBeLessThanOrEqual(1);
    }
  }
});
test('recap, gallery and writing remain readable without scripts',async({browser})=>{
  const page=await browser.newPage({ javaScriptEnabled:false });
  try {
    await page.goto('/wrapped/');
    await page.locator('.archives a').first().click();
    await expect(page.locator('.slide:visible')).toHaveCount(10);
    await expect(page.locator('#view-mode')).toBeHidden();
    await page.goto('/gallery/');
    await expect(page.locator('.prints figure').first()).toBeVisible();
    await expect(page.locator('.prints button').first()).toBeHidden();
    await page.goto('/blog/');
    await page.locator('.post-row h2 a').first().click();
    await expect(page.locator('.reading p').first()).toBeVisible();
  } finally { await page.close(); }
});
