import { expect, type Page } from '@playwright/test';
import { test } from './pair-fixture.ts';

const snapshot=(page:Page)=>page.locator('[data-demo] canvas').evaluate((c:HTMLCanvasElement)=>c.toDataURL());
const range=(page:Page,name:string,n:number)=>page.locator('[name='+name+']').evaluate((el:HTMLInputElement,value)=>{
  el.value=String(value);
  el.dispatchEvent(new Event('input',{bubbles:true}));
},n);

test('B4 phone presets, accessible controls, reduced motion, safe defaults and resets',async({page})=>{
  test.setTimeout(60000);
  await page.setViewportSize({width:320,height:740});
  for (const [id,name,n] of [
    ['sorting','seed',88],['terrain','water',77],['particles','density',300],
    ['shader','scale',9],['illusions','guide',100],['search','weight',7],
  ] as const) {
    await page.goto('/lab/'+id+'/?'+name+'=9000&debug=untrusted');
    const demo=page.locator('[data-demo='+id+']');
    await expect(demo.locator('[data-live]')).toBeVisible();
    await expect(demo.locator('[data-tool=play]')).toBeHidden();
    const original=await demo.locator('[name='+name+']').inputValue();
    expect(Number(original)).toBeLessThan(9000);
    await range(page,name,n);
    const link=demo.locator('[data-preset]');
    await expect(link).toHaveAttribute('href',new RegExp(name+'='+n));
    expect(await link.getAttribute('href')).not.toContain('debug');
    await link.click();
    await expect(demo.locator('[data-live]')).toBeVisible();
    await expect(demo.locator('[name='+name+']')).toHaveValue(String(n));
    await demo.locator('[data-tool=reset]').click();
    await expect(demo.locator('[name='+name+']')).toHaveValue(original);
    expect(await page.evaluate(()=>document.body.scrollWidth),id).toBeLessThanOrEqual(320);
  }
});

test('L1 L2 L3 L6 step, reverse, move, flood and reveal',async({page})=>{
  const result=page.locator('[data-result]');
  await page.goto('/lab/sorting/');
  await page.locator('[data-tool=step]').click();
  await expect(result).toContainText('1 comparison ·');
  await page.selectOption('[name=method]','merge');
  await expect(result).toContainText('0 comparisons');
  await page.goto('/lab/particles/');
  await expect(result).toContainText('Attract');
  await page.locator('canvas').press('ArrowRight');
  await expect(result).toContainText('315, 165');
  await page.selectOption('[name=force]','push');
  await expect(result).toContainText('Repel');
  const paused=await snapshot(page);
  for (let i=0;i<3;i++) await page.locator('[data-tool=step]').click();
  expect(await snapshot(page)===paused).toBe(false);
  await page.goto('/lab/terrain/');
  await expect(result).toContainText('land');
  const map=await snapshot(page);
  await range(page,'water',100);
  await expect(result).toContainText('0% land');
  await page.locator('[data-tool=reset]').click();
  expect(await snapshot(page)===map).toBe(true);
  await page.goto('/lab/illusions/');
  await expect(result).toContainText('310');
  const before=await snapshot(page);
  await range(page,'guide',100);
  expect(await snapshot(page)===before).toBe(false);
  await page.selectOption('[name=scene]','light');
  const pixels=await page.locator('canvas').evaluate((c:HTMLCanvasElement)=>
    [150,300,450].map(x=>c.getContext('2d')!.getImageData(x,165,1,1).data[0]));
  expect(pixels).toEqual([136,136,136]);
});

test('L4 GL changes pixels and falls back when lost or unsupported',async({page})=>{
  const result=page.locator('[data-result]');
  await page.goto('/lab/shader/');
  await expect(result).toContainText('phase');
  const before=await snapshot(page);
  await page.locator('[data-sunset]').click();
  expect(await snapshot(page)===before).toBe(false);
  await page.locator('canvas').evaluate((canvas:HTMLCanvasElement)=>{
    const gl=canvas.getContext('webgl');
    const ext=gl?.getExtension('WEBGL_lose_context');
    if (ext) ext.loseContext();
    else canvas.dispatchEvent(new Event('webglcontextlost'));
  });
  await expect(result).toContainText('CPU approximation');
  const cpu=await snapshot(page);
  await range(page,'scale',2);
  expect(await snapshot(page)===cpu).toBe(false);
  await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype,'getContext',{value:function(type:string,...rest:unknown[]){
      return type==='webgl'?null:Reflect.apply(original,this,[type,...rest]);
    }});
  });
  await page.reload();
  await expect(result).toContainText('CPU approximation');
  await page.locator('[data-tool=step]').click();
  await expect(result).toContainText('27°');
});

test('L7 weighted postings, score, highlights, no results and clear',async({page})=>{
  await page.goto('/lab/search/');
  const top=page.locator('.matches article').first();
  await expect(top).toContainText('Moon journal');
  await expect(top.locator('mark')).toHaveCount(2);
  await range(page,'weight',5);
  await expect(top).toContainText('Orbit sketch');
  await expect(top.locator('small')).toContainText('= 5');
  await page.fill('[name=q]','unknown');
  await expect(page.locator('.matches')).toContainText('No results');
  await page.locator('[data-empty]').click();
  await expect(page.locator('[name=q]')).toHaveValue('');
  await expect(page.locator('.matches')).toBeEmpty();
});

test('B4 animated experiments pause, cancel on pagehide and remount once on return',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.setViewportSize({width:390,height:844});
  for (const id of ['sorting','particles','pathfinding','shader']) {
    await page.goto('/lab/'+id+'/');
    const play=page.locator('[data-tool=play]');
    await play.scrollIntoViewIfNeeded();
    await play.click();
    await expect(play).toHaveText('Pause');
    await page.waitForTimeout(240);
    await play.click();
    await expect(play).toHaveText('Play');
    const state=async()=>id==='pathfinding'?page.locator('[data-steps]').textContent():snapshot(page);
    const frozen=await state();
    await page.waitForTimeout(110);
    expect(await state()===frozen,id).toBe(true);
    await play.click();
    await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
    await expect(play).toHaveText('Play');
    const final=await state();
    await page.waitForTimeout(150);
    expect(await state()===final,id).toBe(true);
    await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
    await play.click();
    await expect(play).toHaveText('Pause');
    await page.emulateMedia({reducedMotion:'reduce'});
    await expect(play).toBeHidden();
    await page.emulateMedia({reducedMotion:'no-preference'});
  }
});
