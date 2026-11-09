// Gate S2 round 1 helpers: sign in, read the page's own MSW db, measure the horizontal page scroll, collect console
// errors. Scripts in this folder import it; run them with the nohmr preloader:
// node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/gate-s2/<script>.mjs [args]
import { chromium } from '@playwright/test';

export const APP = 'http://localhost:5173';

export async function open(width, path = '/field-work', height = 900) {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)));
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 200)));
  await page.goto(APP + path);
  return { browser, page, errors };
}

export async function signIn(page, email) {
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
}

/** Runs `body` (a function source taking the db module) inside the page. */
export const withDb = (page, body, arg) =>
  page.evaluate(
    async ({ body, arg }) => {
      const url = performance
        .getEntriesByType('resource')
        .map((e) => e.name)
        .find((n) => n.includes('/src/mocks/db.ts'));
      const m = await import(url);
      return new Function('m', 'arg', body)(m, arg);
    },
    { body, arg },
  );

export const hScroll = (page) =>
  page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));

export const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
