// Gate BG3 round 2: shared helpers of the round 2 live checks (app on :5173, MSW mock in the page).
// One headless browser at a time on the machine: every script launches through ./lock.mjs (both machine locks).
import { APP_URL } from '../../../proto.mjs';

export { launch } from './lock.mjs';
export const API = 'http://localhost:3000/v1';
export const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
export const wait = (p, ms = 600) => p.waitForTimeout(ms);
export const lines = (text) => text.split('\n').map((t) => t.trim()).filter(Boolean);
export const overflow = (p) =>
  p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
export const rect = (el) => {
  const r = el.getBoundingClientRect();
  return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`;
};

/** A logged-in app page; client navigation only from here on (a goto resets the page's mock). */
export async function open(browser, path, width, email = 'sahib@shoomla.az') {
  const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
  const log = { bad: [], errors: [], auth: null };
  page.on('console', (m) => m.type() === 'error' && log.errors.push(m.text().slice(0, 160)));
  page.on('request', (r) => {
    const h = r.headers().authorization;
    if (h && r.url().startsWith(API)) log.auth = h;
  });
  page.on('response', (r) => {
    const u = new URL(r.url());
    if (u.pathname.startsWith('/v1/') && r.status() >= 400 && !/refresh/.test(u.pathname))
      log.bad.push(`${r.status()} ${r.request().method()} ${u.pathname}`);
  });
  page.on('load', () => console.log(`RELOAD (mock reset): ${page.url()}`));
  await page.goto(APP_URL + path);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForLoadState('networkidle');
  await wait(page, 900);
  return { page, log };
}

export async function go(page, path) {
  await page.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await page.waitForLoadState('networkidle');
  await wait(page, 1200);
}

/** Signs out and in as another demo user in the same page (the mock keeps its state). */
export async function relogin(page, width, email) {
  if (width < 768) {
    const menu = page.getByRole('button', { name: 'Menyunu aç' });
    if (await menu.isVisible().catch(() => false)) {
      await menu.click();
      await wait(page, 400);
    }
  }
  await page.getByRole('button', { name: 'Çıxış' }).last().click();
  await page.getByLabel('E-poçt').waitFor({ timeout: 8000 });
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForLoadState('networkidle');
  await wait(page, 1500);
}

export async function pickFarm(page, name) {
  await page.getByRole('button', { name: /^Bağ seçimi/ }).click();
  await page.getByRole('menuitemradio', { name: new RegExp(name) }).click();
  await wait(page, 1200);
}

/** A call to the page's mock API with the session's bearer (the same handlers the screens use). */
export async function api(page, auth, method, path, body) {
  return page.evaluate(
    async ([url, verb, header, payload]) => {
      const response = await fetch(url, {
        method: verb,
        headers: { Authorization: header, 'Content-Type': 'application/json' },
        ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
      });
      const text = await response.text();
      let json = null;
      try {
        json = text ? JSON.parse(text) : null;
      } catch {
        json = text.slice(0, 200);
      }
      return { status: response.status, json };
    },
    [`${API}${path}`, method, auth, body],
  );
}

/** Adds an MSW handler to the page's worker answering `path` (msw pattern) with `status` (as fix-r1-f2/f2-live.mjs). */
export async function answerWith(page, method, path, status) {
  await page.evaluate(
    async ([verb, pattern, code]) => {
      const src = await (await fetch('/src/mocks/handlers/plantings.ts')).text();
      const mswUrl = src.match(/from "(\/node_modules\/\.vite\/deps\/msw\.js\?v=[^"]+)"/)[1];
      const { http, HttpResponse } = await import(mswUrl);
      const url = performance
        .getEntriesByType('resource')
        .map((e) => e.name)
        .find((n) => n.includes('/src/mocks/browser.ts'));
      const { worker } = await import(new URL(url).pathname + new URL(url).search);
      const codes = { 404: 'NOT_FOUND', 422: 'VALIDATION_FAILED', 500: 'INTERNAL' };
      worker.use(
        http[verb](pattern, () =>
          HttpResponse.json({ error: { code: codes[code], message: 'gate r2', requestId: 'r2' } }, { status: code }),
        ),
      );
    },
    [method, path, status],
  );
}
