import { expect, test, type Page } from '@playwright/test';

const proof = new URL('../docs/design/afterimage/index.html', import.meta.url).href;
// Sample the actual held frames so these checks work independently of refresh rate.
test.use({ reducedMotion: 'reduce' });

// Distances in screen heights. The project choreography stays the same
// length when the prelude changes.
const terrain = 9.84;
const solve = terrain + 3.89;
const vault = solve + 4.47;

async function seek(page: Page, position: number) {
  await page.evaluate(p => scrollTo(0, p * innerHeight), position);
  await page.evaluate(() => new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
}

test('the graphite stays registered while the same torn edge moves across the print', async ({ page }) => {
  await page.goto(proof);
  await expect(page.locator('#frame')).toBeVisible();
  const cut = () => page.locator('#peel').evaluate(el => {
    const offset = (node: Element) => new DOMMatrix(getComputedStyle(node).transform).e;
    return { mask: getComputedStyle(el).clipPath, x: offset(el), imageX: offset(el) + offset(el.querySelector('img')!) };
  });
  await seek(page, .74);
  const first = await cut();
  expect(first.mask).not.toBe('none');
  await seek(page, 1.55);
  const held = await cut();
  expect(held.x).toBeGreaterThan(first.x);
  expect(held.mask).toBe(first.mask);
  expect(held.imageX).toBeCloseTo(0);
  await seek(page, 2.29);
  const returning = await cut();
  expect(returning.x).toBeLessThan(held.x);
  expect(returning.imageX).toBeCloseTo(0);
  await seek(page, .74);
  expect(await cut()).toEqual(first);
  await seek(page, 0);
  expect((await cut()).mask).toBe('none');
});

test('the half-second holds between the pupil and the grips, including in reverse', async ({page}) => {
  await page.goto(proof + '#half-second');
  const half = page.locator('#half');
  await expect(half).toHaveAccessibleName('I can spend a week on half a second.');
  await expect(half).toHaveCSS('opacity', '1');
  for (const size of [{width: 1280,height: 720},{width: 390,height: 844}]) {
    await page.setViewportSize(size);
    await seek(page, 5.7);
    const bounds = (await half.locator('em').boundingBox())!;
    expect(bounds.x).toBeGreaterThan(0);
    expect(bounds.x + bounds.width).toBeLessThan(size.width * (size.width > size.height ? .49 : 1));
    await seek(page, 6.43);
    await expect(half).toBeHidden();
    await seek(page, 5.7);
    await expect(half).toBeVisible();
    await expect(half.locator('em span').nth(6)).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)');
  }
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
  await expect(page.locator('#frame')).toBeVisible();
  await page.locator('#level').press('End');
  await expect(page.locator('#land')).toHaveText('0% land');
  await seek(page, terrain + 1.27);
  await expect(page.locator('#recall')).toHaveAttribute('inert', '');
  await seek(page, solve);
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
  await seek(page, terrain);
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
  await expect(page.locator('#crown')).toBeVisible();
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

test('the bookmark follows the review and the phone retains its encrypted offline copy', async ({page}) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(proof + '#solvesideup');
  await page.locator('#help').click();
  await expect(page.locator('#answer')).toHaveText('tomorrow.');
  await seek(page, solve + 2);
  await expect(page.locator('#recall')).toHaveAttribute('inert', '');
  await seek(page, vault);
  await expect(page.locator('#vState')).toContainText('Synced rev 1');
  const seal = await page.locator('#vCipher').innerText();
  expect(seal.replace(/\s/g, '')).toMatch(/^[A-F0-9]{48}$/);
  const jack = (await page.locator('#vJack').boundingBox())!;
  const plug = {x: jack.x + jack.width / 2, y: jack.y + jack.height / 2};
  await page.mouse.move(plug.x, plug.y);
  await page.mouse.down();
  await page.mouse.move(plug.x - 36, plug.y + 55, {steps: 5});
  await page.mouse.up();
  await expect(page.locator('#vSync')).toHaveAttribute('aria-pressed', 'false');
  await page.locator('#vStar').click();
  await expect(page.locator('#vState')).toContainText('waiting');
  await expect(page.locator('#vStar')).toHaveAttribute('aria-pressed', 'true');
  const pull = (await page.locator('#vPull').boundingBox())!;
  const x = pull.x + pull.width / 2, y = pull.y + pull.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + .34 * pull.height, {steps: 6});
  await page.mouse.up();
  await expect(page.locator('#vFound')).toHaveText('Two Sum');
  await page.locator('#vNext').click();
  await expect(page.locator('#vTitle')).toHaveText('Variable fonts');
  await expect(page.locator('#vFound')).toHaveText('Two Sum');
  await page.locator('#vPrev').click();
  await page.locator('#vQuery').fill('design');
  await expect(page.locator('#vFound')).toHaveText('Variable fonts');
  await page.locator('#vMatches').click();
  await expect(page.locator('#vFound')).toHaveText('Material Symbols');
  await page.locator('#vQuery').fill('');
  await page.locator('#vSync').click();
  await expect(page.locator('#vState')).toContainText('Synced rev 2');
  await expect(page.locator('#vFound b')).toBeVisible();
  await page.locator('#vPull').press('ArrowUp');
  await expect(page.locator('#vPrivate')).toBeVisible();
  expect(await page.locator('#vCipher').innerText()).not.toBe(seal);
  await page.locator('#step').click();
  await expect(page.locator('#answer')).toHaveText('tomorrow.');
  expect(errors).toEqual([]);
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
    await seek(page, terrain);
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
