import { test as base } from '@playwright/test';
import { unstable_dev } from 'wrangler';

// Own the server lifecycle here so Windows never needs to kill a shell process tree.
export const test = base.extend<{}, { serverURL: string }>({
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
