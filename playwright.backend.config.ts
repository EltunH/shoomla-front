/// <reference types="node" />
import { defineConfig, devices } from '@playwright/test';

// Scenario tests on the REAL backend, no mock and no server of their own (docs/process/REAL_BACKEND.md starts both).
// Run: npm run e2e:backend   (another dev server: SHOOMLA_APP=http://localhost:5192)
export default defineConfig({
  testDir: 'e2e-backend',
  // One chain at a time: the chains lock periods and archive orchards of one organisation.
  workers: 1,
  retries: 0,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  // A chain is one long test; the cost price reads take seconds (BI-3).
  timeout: 10 * 60_000,
  expect: { timeout: 15_000 },
  use: {
    ...devices['Desktop Chrome'],
    baseURL: process.env.SHOOMLA_APP ?? 'http://localhost:5180',
    timezoneId: 'Asia/Baku',
    actionTimeout: 15_000,
    // No trace: a chain's network log is so long that the run waited five minutes after its end.
    screenshot: 'only-on-failure',
  },
});
