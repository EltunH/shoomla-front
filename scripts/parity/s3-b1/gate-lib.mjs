// S3 B1 gate (round 1) helpers for the app side: log in as a demo role, open Maliyyə › Kassa, read the open dialog,
// the toasts and the Alacaq / Verəcək section rows. Usage: imported by the other gate-*.mjs scripts.
import { chromium } from '@playwright/test';

export { chromium };
export const show = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);

export async function openApp(browser, width = 1280, email = 'sahib@shoomla.az') {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  // MSW answers in the service worker, so page.route never sees the request: slow or fail it at `fetch` instead.
  // `window.__gate = { delay: ms, fail: status }` applies to POSTs whose URL contains «opening-balances».
  await context.addInitScript(() => {
    window.__gate = { delay: 0, fail: 0, posts: [] };
    const original = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      const method = (init?.method ?? (typeof input === 'string' ? 'GET' : input.method) ?? 'GET').toUpperCase();
      if (method === 'GET' && url.includes('opening-balances') && window.__gate.failGet) {
        return new Response('{"code":"INTERNAL","message":"gate"}', { status: window.__gate.failGet, headers: { 'content-type': 'application/json' } });
      }
      if (method === 'POST' && url.includes('opening-balances')) {
        window.__gate.posts.push(url);
        if (window.__gate.delay) await new Promise((r) => setTimeout(r, window.__gate.delay));
        if (window.__gate.fail) {
          return new Response(JSON.stringify({ code: 'INTERNAL', message: 'gate' }), {
            status: window.__gate.fail,
            headers: { 'content-type': 'application/json' },
          });
        }
      }
      return original(input, init);
    };
  });
  const p = await context.newPage();
  await p.goto('http://localhost:5173/finance?tab=cash');
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1200);
  return p;
}

export const dialogText = (p) =>
  p
    .getByRole('dialog')
    .last()
    .innerText()
    .then((t) => t.split('\n').map((x) => x.trim()).filter(Boolean))
    .catch(() => null);

export const appToasts = (p) =>
  p
    .locator('[data-toast]')
    .allInnerTexts()
    .then((all) => all.map((t) => t.replace(/\s+/g, ' ').trim()))
    .catch(() => []);

/** Set the fetch gate (see openApp): delay in ms and a failing status (0 = pass through). */
export const gate = (p, delay, fail = 0) =>
  p.evaluate(([delay, fail]) => Object.assign(window.__gate, { delay, fail }), [delay, fail]);
export const gatePosts = (p) => p.evaluate(() => window.__gate.posts.length);

/** The section card (Alacaq / Verəcək — kənar) text lines after a click on its summary card. */
export async function section(p, label) {
  await p.getByRole('button', { name: new RegExp(`^${label}`) }).first().click();
  await p.waitForTimeout(600);
  return p.locator('main').innerText().then((t) => t.split('\n').map((x) => x.trim()).filter(Boolean));
}

export const btnState = (loc) =>
  loc.first().evaluate((b) => {
    const c = getComputedStyle(b);
    return {
      text: b.innerText.trim(),
      disabled: b.disabled,
      busy: b.getAttribute('aria-busy'),
      bg: c.backgroundColor,
      cursor: c.cursor,
      spinner: !!b.querySelector('svg.animate-spin, [class*="animate-spin"]'),
    };
  });
