import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';

const installedChrome = process.platform === 'win32' &&
  existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe');

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  workers: 1,
  use: {
    browserName: 'chromium',
    channel: installedChrome ? 'chrome' : undefined,
    colorScheme: 'light',
    reducedMotion: 'reduce',
  },
});
