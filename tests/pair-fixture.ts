import { test as base } from '@playwright/test';
import { randomBytes } from 'node:crypto';
import { unstable_dev } from 'wrangler';

// Isolate the two rate-limit bindings between scenarios.
export const test = base.extend({
  baseURL: async ({}, use) => {
    const server = await unstable_dev('tests/pair-worker.mjs', {
      config:'wrangler.jsonc', port:0, local:true, persistTo:'.wrangler/test',
      vars:{RATE_SALT:randomBytes(32).toString('hex'),TURNSTILE_SECRET:'1x0000000000000000000000000000000AA'},
      logLevel:'error', experimental:{disableExperimentalWarning:true,watch:false},
    });
    try { await use('http://127.0.0.1:'+server.port); }
    finally { await server.stop(); }
  },
});
