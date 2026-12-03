import { resolve } from 'node:path';
import { config as loadEnv } from 'dotenv';
import { defineConfig } from '@playwright/test';

loadEnv({ path: resolve(import.meta.dirname, '../backend/.env'), quiet: true });

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: 'http://localhost:5173',
    browserName: 'chromium',
    channel: 'chrome',
    headless: true,
    reducedMotion: 'reduce',
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
  },
  webServer: [
    { command: 'npm.cmd run dev', cwd: resolve(import.meta.dirname, '../backend'),
      url: 'http://127.0.0.1:3333/api/health', reuseExistingServer: true, timeout: 120_000 },
    { command: 'node ./node_modules/vite/bin/vite.js --host 127.0.0.1', cwd: import.meta.dirname,
      url: 'http://localhost:5173', reuseExistingServer: true, timeout: 120_000 },
  ],
});
