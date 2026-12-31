import { expect } from '@playwright/test';
import { test } from './fixture.ts';

test('D1, B1 search, inspect, change theme and return to original focus by keyboard',async({page})=>{
  const requests:string[] = [];
  page.on('request',r=>requests.push(new URL(r.url()).pathname));
  await page.goto('/');
  expect(requests).not.toContain('/search-index.json');
  expect(requests.some(r=>r.includes('inspector-')||r.includes('pathfinding-'))).toBe(false);
  const opener = page.locator('#find');
  await opener.focus();
  await page.keyboard.press('Control+k');
  const input = page.locator('#commands');
  await expect(input).toBeFocused();
  await input.fill('postcard');
  await expect(page.getByRole('option').first()).toContainText('three skies');
  await page.keyboard.press('ArrowDown');
  await expect(input).toHaveAttribute('aria-activedescendant','choice-1');
  await page.keyboard.press('ArrowUp');
  await expect(input).toHaveAttribute('aria-activedescendant','choice-0');
  await input.fill('developer mode');
  await page.keyboard.press('Enter');
  const choose = page.getByLabel('Inspect component',{exact:true});
  await expect(choose).toBeFocused();
  await expect(page.locator('.hero')).toHaveAttribute('data-inspecting','Homepage hero');
  await expect(page.locator('#inspector .measure b')).toHaveText(/\d+ × \d+ px/);
  await page.keyboard.press('Control+k');
  await input.fill('dark theme');
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await expect(choose).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
  await expect(page.locator('[data-inspecting]')).toHaveCount(0);
  await page.keyboard.press('Meta+k');
  await input.fill('window seat');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/lab\/window-seat\/$/);
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
});

test('D2 shortcuts respect focus, typing, modifiers, composition and saved opt-out',async({page})=>{
  await page.goto('/search/');
  const input = page.locator('#query');
  await input.pressSequentially('gp?');
  await expect(input).toHaveValue('gp?');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await page.locator('#theme').focus();
  await page.keyboard.press('g');
  await page.keyboard.press('p');
  await expect(page).toHaveURL(/\/search\//);
  await page.goto('/');
  await page.locator('body').dispatchEvent('keydown',{key:'g',isComposing:true});
  await page.keyboard.press('l');
  await page.keyboard.press('Alt+g');
  await page.keyboard.press('p');
  await expect(page).toHaveURL(/\/$/);
  for (const [key,path] of [['p','/projects/'],['l','/lab/'],['h','/']] as const) {
    await page.keyboard.press('g');
    await page.keyboard.press(key);
    await expect(page).toHaveURL(path);
    // The URL changes before the destination installs keyboard shortcuts.
    await expect(page.locator('#find')).toBeVisible();
  }
  await page.keyboard.press('?');
  await expect(page.locator('#key-help')).toBeVisible();
  await page.locator('#single-keys').uncheck();
  await page.keyboard.press('Escape');
  await page.reload();
  await page.keyboard.press('g');
  await page.keyboard.press('l');
  await page.keyboard.press('?');
  await expect(page).toHaveURL('/');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await page.keyboard.press('Control+k');
  await expect(page.locator('#palette')).toBeVisible();
});

test('D3–D5, D9 appearance follows system, overrides persist and motion stays off',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  const html = page.locator('html');
  await page.emulateMedia({colorScheme:'dark'});
  await expect(page.locator('#theme')).toHaveAccessibleName('Use light theme');
  await page.locator('[data-settings]').click();
  await page.locator('[data-mode=light]').click();
  for(const color of ['blue','forest','plum']) {
    const swatch = page.locator('[data-color='+color+']');
    await swatch.click();
    await expect(swatch).toHaveAttribute('aria-pressed','true');
  }
  await page.locator('#reduce').click();
  await page.keyboard.press('Escape');
  await page.locator('.mast a[href="/lab/"]').click();
  await expect(html).toHaveAttribute('data-accent','plum');
  await expect(html).toHaveAttribute('data-theme','light');
  await expect(html).toHaveAttribute('data-still','true');
  await expect(page.locator('.page-head')).toHaveCSS('animation-name','none');
  await page.locator('[data-settings]').click();
  await page.locator('#reset-colors').click();
  await expect(page.locator('[data-mode=system]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('[data-color=blue]')).toHaveAttribute('aria-pressed','true');
  await page.keyboard.press('Escape');
  await expect(page.locator('#theme')).toHaveAccessibleName('Use light theme');
  await page.emulateMedia({colorScheme:'light'});
  await expect(page.locator('#theme')).toHaveAccessibleName('Use dark theme');
  await page.goBack();
  await expect(page).toHaveURL('/');
});

test('D6 reading progress measures only the prose and hides when it fits',async({page})=>{
  await page.setViewportSize({width:940,height:500});
  await page.goto('/blog/a-sky-in-thirty-colours/');
  const bar = page.locator('#reading-progress');
  await expect(bar).toBeVisible();
  await expect(bar).toHaveJSProperty('value',0);
  await page.locator('[data-prose]').evaluate(e=>e.scrollIntoView({block:'center'}));
  await expect.poll(()=>bar.evaluate(e=>(e as HTMLProgressElement).value)).toBeGreaterThan(35);
  await expect.poll(()=>bar.evaluate(e=>(e as HTMLProgressElement).value)).toBeLessThan(65);
  await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));
  await expect(bar).toHaveJSProperty('value',100);
  await page.setViewportSize({width:940,height:2400});
  await expect(bar).toBeHidden();
  await page.goto('/garden/motion/');
  await expect(bar).toBeHidden();
});

test('D7 history keeps eight distinct clean routes, skips private pages and clears locally',async({page})=>{
  for (const path of ['/','/lab/','/projects/','/hire/','/personal/','/shelf/','/blog/','/lab/pathfinding/','/about/?skill=typescript#skills','/lab/','/remote/','/search/?q=private','/unknown/']) {
    await page.goto(path);
  }
  const paths = await page.evaluate(()=>JSON.parse(localStorage.getItem('recent')!));
  expect(paths).toEqual(['/lab/','/about/','/lab/pathfinding/','/blog/','/shelf/','/personal/','/hire/','/projects/']);
  await page.locator('#find').click();
  await expect(page.locator('#options small').filter({hasText:/Recent/})).toHaveCount(8);
  await page.locator('#clear-recent').click();
  expect(await page.evaluate(()=>localStorage.getItem('recent'))).toBeNull();
  await expect(page.locator('#clear-recent')).toBeHidden();
});

test('D8 article, note, thought, project and experiment results, safe highlights and retry',async({page})=>{
  await page.route('**/search-index.json',r=>r.abort(),{times:1});
  await page.goto('/search/?q=three+skies');
  await page.locator('#retry').click();
  await expect(page.locator('#results a').first()).toHaveAttribute('href','/blog/a-sky-in-thirty-colours/');
  await expect(page.locator('#results strong mark').first()).toHaveText('three');
  const input = page.locator('#query');
  for(const [q,path] of [['run-length','/garden/runs/'],['last ferry','/thoughts/#ferry'],['portfolio','/projects/portfolio/'],['pathfinding','/lab/pathfinding/']] as const) {
    await input.fill(q);
    await expect(page.locator('#results a').first()).toHaveAttribute('href',path);
    expect(new URL(page.url()).searchParams.get('q')).toBe(q);
  }
  await input.fill('<img onerror=alert(1)>');
  await expect(page.locator('#result-count')).toContainText('No matches');
  await expect(page.locator('.search-page img')).toHaveCount(0);
  await input.fill('');
  await expect(page).toHaveURL('/search/');
  await expect(page.locator('#suggestions')).toBeVisible();
});

test('D1, D7 blocked storage leaves palette, controls and public content usable',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('Denied');}}));
  await page.goto('/');
  await page.locator('#theme').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await page.locator('#find').click();
  await page.locator('#commands').fill('last ferry');
  await expect(page.locator('#clear-recent')).toBeHidden();
  await page.getByRole('option').first().click();
  await expect(page).toHaveURL('/thoughts/#ferry');
});

test('A6, B1 card demo previews and resets real tokens, measures resize and cleans up',async({page})=>{
  await page.goto('/projects/portfolio/');
  const trigger = page.locator('main [data-inspector]');
  const card = page.locator('.entry');
  const title = card.locator('h3');
  await trigger.click();
  await expect(card).toHaveAttribute('data-inspecting','Project card');
  const before = await title.evaluate(e=>getComputedStyle(e).color);
  await page.locator('#ink').selectOption('Plum');
  await page.locator('#curve').selectOption('linear');
  await expect(title).not.toHaveCSS('color',before);
  await expect(card).toHaveCSS('--ease','linear');
  const size = await page.locator('.measure b').textContent();
  await page.setViewportSize({width:360,height:800});
  await expect(page.locator('.measure b')).not.toHaveText(size!);
  await page.locator('#reset-preview').click();
  await expect(title).toHaveCSS('color',before);
  await expect(card).not.toHaveAttribute('data-ink');
  await expect(card).not.toHaveCSS('--ease','linear');
  await page.locator('#inspector .panel-bar button').click();
  await expect(trigger).toBeFocused();
  await expect(card).not.toHaveAttribute('tabindex');
  await expect(page.locator('#inspector')).toHaveCount(0);
  await page.goto('/about/');
  await page.locator('footer [data-inspector]').click();
  await expect(page.locator('.timeline')).toHaveAttribute('data-inspecting','Journey timeline');
  await page.locator('#theme').focus();
  await expect(page.locator('.mast')).toHaveAttribute('data-inspecting','Site header');
  await page.keyboard.press('Escape');
  await expect(page.locator('footer [data-inspector]')).toBeFocused();
});

test('A6, L5 both searches change, step, share, handle no path and reset on a phone',async({page})=>{
  await page.setViewportSize({width:390,height:820});
  await page.goto('/lab/pathfinding/');
  const tool = (key:string) => page.locator('[data-tool="'+key+'"]');
  const steps = page.locator('[data-steps]');
  await expect(tool('astar')).toContainText('31 visited');
  await expect(tool('bfs')).toContainText('48 visited');
  await expect(steps).toHaveText('14 steps');
  await expect(tool('play')).toBeHidden();
  await tool('clear').click();
  await expect(steps).toHaveText('8 steps');
  const cells = page.locator('.route-grid button');
  await cells.nth(28).focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await expect(cells.nth(29)).toHaveAttribute('data-cell','wall');
  await expect(steps).toHaveText('10 steps');
  await tool('bfs').click();
  await tool('step').click();
  await expect(steps).toContainText('1 /');
  await page.locator('[data-preset]').click();
  await expect(tool('bfs')).toHaveAttribute('aria-pressed','true');
  await expect(cells.nth(29)).toHaveAttribute('data-cell','wall');
  for (const n of [26,34,44]) await cells.nth(n).click();
  await expect(steps).toHaveText('No path');
  await tool('reset').click();
  await expect(tool('astar')).toHaveAttribute('aria-pressed','true');
  await expect(steps).toHaveText('14 steps');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await tool('play').click();
  await expect(steps).toContainText('visited');
  await tool('play').click();
  await expect(tool('play')).toHaveText('Play');
  await tool('reset').click();
  await expect(steps).toHaveText('14 steps');
});

test('Day 4 layouts fit at phone, tablet and desktop widths',async({page})=>{
  for (const url of ['/','/lab/pathfinding/','/projects/portfolio/','/search/?q=typescript']) {
    await page.goto(url);
    await page.evaluate(()=>document.fonts.ready);
    for (const width of [320,360,390,420,741,768,816,996,1024,1231,1321,1440]) {
      await page.setViewportSize({width,height:800});
      const overflow = await page.evaluate(()=>[document.documentElement,document.querySelector('.mast')!].map(e=>e.scrollWidth-e.clientWidth));
      expect(Math.max(...overflow),url+' at '+width).toBeLessThanOrEqual(1);
    }
  }
});

test('A6 static examples and case studies remain meaningful without JavaScript',async({browser})=>{
  const page = await browser.newPage({javaScriptEnabled:false});
  try {
    await page.goto('/lab/pathfinding/');
    await expect(page.locator('[data-cell=path]')).toHaveCount(13);
    await expect(page.locator('.instructions')).toContainText('A* visits 31 squares');
    await expect(page.locator('[data-tool=step]')).toBeHidden();
    await page.goto('/projects/portfolio/');
    await expect(page.locator('.card-demo .instructions')).toContainText('skill links');
    await page.locator('.entry-link').click();
    await expect(page).toHaveURL('/lab/window-seat/');
  } finally { await page.close(); }
});

test('D4 accent text maintains contrast on light and dark paper',async({page})=>{
  await page.goto('/');
  await page.locator('[data-settings]').click();
  for (const mode of ['light','dark']) {
    await page.locator('[data-mode='+mode+']').click();
    for (const color of ['blue','forest','plum']) {
      await page.locator('[data-color='+color+']').click();
      const contrast = await page.evaluate(()=>{
        function luminance(value:string) {
          const [r,g,b] = value.match(/\d+/g)!.map(n=>Number(n)/255)
            .map(c=>c<=.04045 ? c/12.92 : ((c+.055)/1.055)**2.4);
          return .2126*r! + .7152*g! + .0722*b!;
        }
        const ink = luminance(getComputedStyle(document.querySelector('.text-link')!).color);
        const paper = luminance(getComputedStyle(document.documentElement).backgroundColor);
        return (Math.max(ink,paper)+.05)/(Math.min(ink,paper)+.05);
      });
      expect(contrast,color+' on '+mode).toBeGreaterThanOrEqual(4.5);
    }
  }
});
