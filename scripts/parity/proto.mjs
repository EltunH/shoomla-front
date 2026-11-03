// Parity helpers (process guard P3, 2026-11-03): the local prototype with the owner's browser data, and the app, both
// logged in, at one viewport. The owner's data file stays outside the repo: SHOOMLA_OWNER_DATA names it (an export of
// the prototype's localStorage, e.g. `agri-data-2026-11-03.json`); without it the prototype opens on its base demo.
// Serve the prototype first: `python -I -m http.server 8090 --bind 127.0.0.1 --directory sources`; app: `npm run dev`.
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

export { chromium };
export const PROTO_URL = 'http://127.0.0.1:8090/agri%20FMS.dc.html';
export const APP_URL = 'http://localhost:5173';

function ownerStorage() {
  const path = process.env.SHOOMLA_OWNER_DATA;
  if (!path) return null;
  const data = JSON.parse(readFileSync(path, 'utf8'));
  return Object.fromEntries(
    Object.entries(data)
      .filter(([key]) => key !== '_export')
      .map(([key, value]) => [key, typeof value === 'string' ? value : JSON.stringify(value)]),
  );
}

/** A new page on the prototype, logged in. Never resize it (the prototype crashes): open a new one per width. */
export async function openProto(browser, width = 1280, height = 900) {
  const context = await browser.newContext({ viewport: { width, height } });
  const storage = ownerStorage();
  if (storage) {
    // Seed once per tab, so the prototype's own writes during a check survive its reloads.
    await context.addInitScript((seed) => {
      if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return;
      for (const [key, value] of Object.entries(seed)) localStorage.setItem(key, value);
      sessionStorage.setItem('__seeded', '1');
    }, storage);
  }
  const page = await context.newPage();
  await page.goto(PROTO_URL);
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForTimeout(1500);
  return page;
}

/** A new page on the app (MSW mock data), logged in as a demo user. */
export async function openApp(
  browser,
  path = '/',
  width = 1280,
  height = 900,
  email = 'sahib@shoomla.az',
) {
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  await page.goto(APP_URL + path);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForLoadState('networkidle');
  return page;
}
