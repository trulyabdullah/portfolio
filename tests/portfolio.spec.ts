import { test as base, expect } from '@playwright/test';
import { unstable_dev } from 'wrangler';

// Own the server lifecycle here so Windows never needs to kill a shell process tree.
const test = base.extend<{}, { serverURL: string }>({
  serverURL: [async ({}, use) => {
    const server = await unstable_dev('worker/index.ts', {
      config: 'wrangler.jsonc', port: 0, local: true, persistTo: '.wrangler/test',
      logLevel: 'error', experimental: { disableExperimentalWarning: true },
    });
    try {
      await use('http://127.0.0.1:' + server.port);
    } finally {
      await server.stop();
    }
  }, { scope: 'worker' }],
  baseURL: async ({ serverURL }, use) => use(serverURL),
});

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
  await expect(page.locator('#work article')).toHaveCount(2);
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
  await page.getByRole('button', { name: 'Use dark theme' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(errors).toEqual([]);
});

test('a controller in another tab updates the scene via D1 and loses access on disconnect', async ({ page }) => {
  await page.goto('/');
  const popup = page.waitForEvent('popup');
  await page.locator('#pair').click();
  const remote = await popup;
  await remote.getByRole('button', { name: 'Night' }).click();
  await expect(remote.getByRole('status')).toContainText('Night selected');
  expect(new URL(remote.url()).hash).toBe('');
  await page.bringToFront();
  await expect(page.locator('.coast')).toHaveAttribute('data-time', 'night');
  await page.getByRole('button', { name: 'Disconnect' }).click();
  await expect(page.locator('#pair-status')).toHaveText('Disconnected.');
  await remote.getByRole('button', { name: 'Day', exact: true }).click();
  await expect(remote.getByRole('status')).toContainText('session has ended');
});

test('separate clients enforce scope, input validation and origin', async ({ request, baseURL, playwright }) => {
  const origin = baseURL!;
  const denied = await request.post('/api/pair/create', { headers: { origin: 'https://example.org' } });
  expect(denied.status()).toBe(403);
  const res = await request.post('/api/pair/create', { headers: { origin } });
  expect(res.status()).toBe(201);
  const { data } = await res.json();
  const host = { 'X-Pair-ID': data.id, Authorization: 'Bearer ' + data.host, origin };
  const phone = { ...host, Authorization: 'Bearer ' + data.remote };
  const controller = await playwright.request.newContext({ baseURL });
  try {
    expect((await controller.get('/api/pair/state', { headers: phone })).status()).toBe(410);
    expect((await controller.post('/api/pair/select', { headers: { ...phone, 'X-Scene': 'invalid' } })).status()).toBe(400);
    expect((await controller.post('/api/pair/select', { headers: { ...phone, 'X-Scene': 'sunset' } })).status()).toBe(200);
    const current = await request.get('/api/pair/state', { headers: host });
    expect(await current.json()).toEqual({ data: { selected: 'sunset', seq: 1 } });
  } finally {
    await request.post('/api/pair/close', { headers: host });
    await controller.dispose();
  }
});
