/// <reference types="node" />
// tsconfig.node.json loads the node types, but a single-file lint (lint-staged) resolves tsconfig.json, which has none.
import { defineConfig, devices } from '@playwright/test';

const PORT = 5173;

// Runs against the dev server: `.env.development` turns on the MSW mock backend, so no real API is needed.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  // The default (half the cores, 8 here) timed out 8 clicks under load (Docker Desktop on, session 35); 4 ran 42/42.
  workers: 4,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  // A full load on the dev server is 589 module requests: 3.8 s for /platform alone on an idle PC (2026-12-25), over the
  // default 5 s with four workers. The module walk takes 26 s of the default 30.
  timeout: 90_000,
  expect: { timeout: 20_000 },
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    // vite directly: `npm run dev` opens a browser (--open, owner choice), the tests must not.
    command: `npx vite --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
  },
});
