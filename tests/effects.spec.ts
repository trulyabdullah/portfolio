import { expect, type Page } from '@playwright/test';
import { test } from './fixture.ts';

async function command(page:Page,name:string) {
  await page.locator('#find').click();
  await page.locator('#commands').fill(name);
  await page.locator('#commands').press('Enter');
  await expect(page.locator('.secret')).toBeVisible();
}
test('B3 all room targets have matching links, day and night, and generous touch areas',async({page})=>{
  await page.goto('/');
  await page.getByRole('link',{name:'Explore my room'}).click();
  await expect(page).toHaveURL('/room/');
  const urls=async(s:string)=>page.locator(s).evaluateAll(els=>els.map(el=>el.getAttribute('href')));
  expect(await urls('a.spot')).toEqual(['/projects/','/uses/','/shelf/#books','/shelf/#games','/shelf/#music','/personal/#bucket-list','/gallery/']);
  expect(await urls('.studio-key a')).toEqual(await urls('a.spot'));
  await page.locator('.s-lamp').click();
  await expect(page.locator('.studio')).toHaveClass(/evening/);
  await page.locator('[data-light]').click();
  await expect(page.locator('.studio')).not.toHaveClass(/evening/);
  for(const width of [320,360,390,768,1440]){
    await page.setViewportSize({width,height:810});
    await page.locator('.studio').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    expect(await page.evaluate(()=>document.body.scrollWidth)).toBe(width);
    expect(await page.locator('.spot').evaluateAll(els=>els.every(e=>{
      const r=e.getBoundingClientRect();
      return r.width>=44 && r.height>=44 && e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    })), 'All room targets usable at '+width+'px').toBe(true);
  }
  await page.locator('.s-console').click();
  await expect(page.locator('[data-shelf=games]')).toHaveAttribute('aria-pressed','true');
});
test('F1 local terminal only handles its command list and restores focus',async({page})=>{
  await page.goto('/');
  await command(page,'terminal');
  const input=page.locator('.secret input'),log=page.locator('.secret [role=log]');
  const run=async(text:string)=>{await input.fill(text);await input.press('Enter');};
  await run('document.body.remove()');
  await expect(log).toContainText('Unknown command');
  await run('clear');
  await expect(log).toBeEmpty();
  for (const cmd of ['help','projects','about','theme']) await run(cmd);
  await expect(log.locator('a')).toHaveCount(2);
  await expect(log).toContainText('Theme set');
  await run('exit');
  await expect(page.locator('.secret')).toHaveCount(0);
  await expect(page.locator('#find')).toBeFocused();
});
test('F2 F7 F9 focus-only key and tap sequences, reversible theme and static prank',async({page})=>{
  await page.goto('/room/');
  const pad=page.locator('.play-pad'),root=page.locator('html');
  const sequence=['Up','Up','Right','Down','Left','Up'];
  for (const key of sequence) await page.keyboard.press('Arrow'+key);
  await expect(page.locator('#normal-theme')).toBeHidden();
  await pad.focus();
  for (const key of sequence) await page.keyboard.press('Arrow'+key);
  await expect(root).toHaveAttribute('data-retro-theme','');
  await page.keyboard.press('Escape');
  await expect(page.locator('#normal-theme')).toBeHidden();
  for(const key of sequence) await page.locator('[data-arrow=Arrow'+key+']').click();
  await page.locator('#normal-theme').click();
  await page.locator('[data-trouble]').click();
  await expect(page.locator('#prank-note')).toContainText('asleep');
  await expect(page.locator('.studio')).not.toHaveClass(/lights-out/);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.locator('[data-trouble]').click();
  await expect(page.locator('.studio')).toHaveClass(/lights-out/);
  await page.keyboard.press('Escape');
  await expect(page.locator('.studio')).not.toHaveClass(/lights-out/);
});
test('F3 F5 cat respects dismissal, badges are unique, reset and effects opt-out persist',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/room/');
  await page.getByText('Dismiss cat').click();
  await page.reload();
  await expect(page.locator('.visitor')).toHaveCount(0);
  await page.locator('footer [data-inspector]').click();
  await expect(page.locator('footer [data-inspector]')).toHaveAttribute('aria-checked','true');
  await page.keyboard.press('Escape');
  for(const id of ['terrain','terrain','sorting','particles','pathfinding','illusions','shader','search','window-seat','pocket-remote']){
    await page.goto('/lab/'+id+'/');
    await page.waitForFunction(()=>!!localStorage.getItem('badges'));
  }
  await command(page,'badges');
  await expect(page.locator('.secret li').filter({hasText:'✓'})).toHaveCount(11);
  await page.getByText('Reset badges').click();
  await expect(page.locator('.secret li').filter({hasText:'✓'})).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.locator('footer [data-settings]').click();
  await page.locator('#effects').uncheck();
  await page.keyboard.press('Escape');
  await page.goto('/room/');
  await expect(page.locator('.room-secrets')).toBeHidden();
  await expect(page.locator('.s-lamp')).toBeVisible();
  await page.goto('/privacy/');
  await page.locator('[data-clear-local]').click();
  expect(await page.evaluate(()=>Object.keys(localStorage))).toEqual([]);
});
test('F4 404 game pauses, restarts and ends at 20 seconds, without moving escape links',async({page})=>{
  await page.clock.install();
  const res=await page.goto('/definitely-unknown/');
  expect(res!.status()).toBe(404);
  const start=page.locator('[data-start]'),pause=page.locator('[data-pause]');
  await start.click();
  await page.keyboard.press('ArrowRight');
  await page.clock.fastForward(3000);
  await pause.click();
  const text=await page.locator('[data-score]').textContent();
  await page.clock.fastForward(5000);
  await expect(page.locator('[data-score]')).toHaveText(text!);
  await pause.click();
  await start.click();
  await page.clock.fastForward(20100);
  await expect(page.locator('.catch-game small')).toContainText('Time up');
  await expect(page.locator('main a[href="/"]')).toBeVisible();
  await expect(page.locator('main a[href="/search/"]')).toBeVisible();
});
test('F6 F8 bounded card copies, idle requires opt-in, movement cancels and motion settings stop both',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.clock.install();
  await page.goto('/lab/');
  await page.locator('[data-gravity]').click();
  await expect(page.locator('.falling .tile')).toHaveCount(4);
  await page.keyboard.press('Escape');
  await expect(page.locator('.falling')).toHaveCount(0);
  await page.locator('[data-gravity]').click();
  await page.clock.fastForward(8100);
  await expect(page.locator('.falling')).toHaveCount(0);
  await page.clock.fastForward(90100);
  await expect(page.locator('.idle-logo')).toHaveCount(0);
  await page.locator('[data-idle]').check();
  await page.locator('h1').click();
  await page.clock.fastForward(90100);
  await expect(page.locator('.idle-logo')).toHaveCount(1);
  await page.mouse.move(45,67);
  await expect(page.locator('.idle-logo')).toHaveCount(0);
  await page.locator('[data-gravity]').click();
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('.falling')).toHaveCount(0);
});
