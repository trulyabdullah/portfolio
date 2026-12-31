import { expect, test, type Page } from '@playwright/test';

const proof = new URL('../docs/design/afterimage/index.html', import.meta.url).href;
// Sample the actual held frames so these checks work independently of refresh rate.
test.use({ reducedMotion: 'reduce' });

async function seek(page: Page, position: number) {
  await page.evaluate(p => scrollTo(0, p * (document.documentElement.scrollHeight - innerHeight)), position);
  await page.evaluate(() => new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
}

test('the graphite stays registered while the same torn edge moves across the print', async ({ page }) => {
  await page.goto(proof);
  await expect(page.locator('#frame')).toBeVisible();
  const cut = () => page.locator('#peel').evaluate(el => {
    const offset = (node: Element) => new DOMMatrix(getComputedStyle(node).transform).e;
    return { mask: getComputedStyle(el).clipPath, x: offset(el), imageX: offset(el) + offset(el.querySelector('img')!) };
  });
  await seek(page, .085);
  const first = await cut();
  expect(first.mask).not.toBe('none');
  await seek(page, .15);
  const held = await cut();
  expect(held.x).toBeGreaterThan(first.x);
  expect(held.mask).toBe(first.mask);
  expect(held.imageX).toBeCloseTo(0);
  await seek(page, .21);
  const returning = await cut();
  expect(returning.x).toBeLessThan(held.x);
  expect(returning.imageX).toBeCloseTo(0);
  await seek(page, .085);
  expect(await cut()).toEqual(first);
  await seek(page, 0);
  expect((await cut()).mask).toBe('none');
});

test('the printed contours catch up with fast changes of tide and viewport', async ({ page }) => {
  await page.goto(proof);
  await expect(page.locator('#frame')).toBeVisible();
  const ink = () => page.locator('#paper').evaluate((sheet: HTMLCanvasElement) => {
    const pixels = sheet.getContext('2d')!.getImageData(0, 0, sheet.width, sheet.height).data;
    let dark = 0;
    for (let i = 0; i < pixels.length; i += 16) if (pixels[i]! < 176) dark++;
    return dark * 16 / pixels.length;
  });
  for (const size of [{width: 1240, height: 710}, {width: 390, height: 844}]) {
    await page.setViewportSize(size);
    await seek(page, 1);
    await expect(page.locator('#level')).toBeVisible();
    for (const [level, land, min, max] of [[20, 86, .15, .45], [88, 0, 0, .01], [58, 39, .04, .15]] as const) {
      await page.locator('#level').evaluate(async (dial: HTMLInputElement, target) => {
        for (const n of [55, 72, 36, 67, target]) {
          dial.value = String(n);
          dial.dispatchEvent(new Event('input'));
          await new Promise(requestAnimationFrame);
        }
      }, level);
      await expect(page.locator('#land')).toHaveText(land + '% land');
      await expect.poll(async () => {
        const fraction = await ink();
        return fraction >= min && fraction < max;
      }).toBe(true);
    }
  }
});
