import { expect, test, type Page } from '@playwright/test';

const proof = new URL('../docs/design/afterimage/index.html', import.meta.url).href;
// Sample the actual held frames so these checks work independently of refresh rate.
test.use({ reducedMotion: 'reduce' });

async function seek(page: Page, position: number) {
  // Terrain still sits at 1. The review adds another 58% of the original run.
  await page.evaluate(p => scrollTo(0, p / 1.58 * (document.documentElement.scrollHeight - innerHeight)), position);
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

test('the first answer returns, then follows the day and the review decision', async ({page}) => {
  await page.goto(proof + '#solvesideup');
  const days = page.locator('#days');
  await expect(page.locator('#answer')).toHaveText('yesterday.');
  await expect(days).toHaveAttribute('aria-valuetext', /Day 1, estimated heat 91 /);
  await days.focus();
  for (let i = 1; i < 7; i++) await days.press('ArrowRight');
  await expect(days).toHaveAttribute('aria-valuetext', /Day 7, estimated heat 50 /);
  await expect(page.locator('#answer')).toHaveText('last week.');
  await days.press('1');
  await expect(days).toHaveValue('21');
  await expect(page.locator('#recalled')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#answer')).toHaveText('in 14 days.');
  await page.locator('#help').click();
  await expect(days).toHaveValue('8');
  await expect(page.locator('#answer')).toHaveText('tomorrow.');
  await expect(page.locator('#status')).toHaveText('Try again tomorrow');
  await page.keyboard.press('Escape');
  await expect(days).toHaveValue('1');
  await expect(page.locator('#help')).toHaveAttribute('aria-pressed', 'false');
});

test('the review stays playable after reversing to a submerged map on a phone', async ({ browser }) => {
  const page = await browser.newPage({viewport: {width: 390, height: 844}, hasTouch: true, reducedMotion: 'reduce'});
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(proof + '#terrain');
  await page.locator('#level').press('End');
  await expect(page.locator('#land')).toHaveText('0% land');
  await seek(page, 1.19);
  await expect(page.locator('#recall')).toHaveAttribute('inert', '');
  await seek(page, 1.58);
  const days = page.locator('#days');
  const box = (await days.boundingBox())!;
  await page.touchscreen.tap(box.x + box.width * 14 / 30, box.y + box.height / 2);
  await expect(days).toHaveAttribute('aria-valuetext', /Day 14, estimated heat 25 /);
  await page.locator('#help').tap();
  await expect(days).toHaveValue('8');
  await page.setViewportSize({width: 844, height: 390});
  await page.setViewportSize({width: 390, height: 844});
  await expect(page.locator('#answer')).toHaveText('tomorrow.');
  await expect(page.locator('#recall')).not.toHaveAttribute('inert', '');
  await page.locator('#step').tap();
  await expect(page.locator('#recall')).toBeHidden();
  await expect(page.locator('#level')).toHaveValue('88');
  await page.locator('#step').tap();
  await expect(page.locator('#answer')).toHaveText('yesterday.');
  await expect(days).toHaveValue('1');
  expect(errors).toEqual([]);
  await page.close();
});

test('the iris and the curve operate the same day marker', async ({page}) => {
  await page.goto(proof + '#solvesideup');
  const days = page.locator('#days');
  const dial = (await page.locator('#crown').boundingBox())!;
  await page.mouse.move(dial.x + dial.width * .5, dial.y + dial.height * .15);
  await page.mouse.down();
  await page.mouse.move(dial.x + dial.width * .85, dial.y + dial.height * .5, {steps: 8});
  await page.mouse.up();
  await expect(days).toHaveValue('10');
  await expect(page.locator('#answer')).toHaveText('10 days ago.');
  await page.locator('#recalled').hover();
  await expect(days).toHaveValue('10');
  await page.locator('#recalled').click();
  await expect(days).toHaveValue('21');
  await page.locator('#resetReview').click();
  await expect(days).toHaveValue('1');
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
