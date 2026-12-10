// UPR2 gate round 1 helpers (docs/inventory/gates/upr2-user-override.md). Mock app on :5173 must be running.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { APP_URL, chromium } from '../../../proto.mjs';

export const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out');
mkdirSync(OUT, { recursive: true });
export { APP_URL, chromium };
export const save = (name, data) =>
  writeFileSync(join(OUT, name), JSON.stringify(data, null, 2));

export async function newPage(browser, width, height, selection = 'f1') {
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addInitScript((sel) => {
    if (!sessionStorage.getItem('gate-init')) {
      localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: sel }, version: 1 }));
      sessionStorage.setItem('gate-init', '1');
    }
  }, selection);
  // In-page interception of fetch (MSW's service worker hides requests from page.route): rules delay, rewrite the
  // body (stale token / money off) or answer an error; the last Authorization header is kept for direct calls.
  await context.addInitScript(() => {
    const gate = { rules: [], calls: [], auth: null };
    window.__gate = gate;
    const orig = window.fetch.bind(window);
    window.fetch = async (input, init = {}) => {
      const url = typeof input === 'string' ? input : input.url;
      const method = (init.method || (typeof input === 'string' ? 'GET' : input.method) || 'GET').toUpperCase();
      const auth = init.headers && init.headers.get ? init.headers.get('Authorization') : null;
      if (auth) gate.auth = auth;
      if (/\/users\/[^/]+\/permissions/.test(url)) gate.calls.push({ method, url, at: Date.now(), body: init.body || null });
      for (const rule of [...gate.rules]) {
        if (rule.method !== method || !new RegExp(rule.url).test(url)) continue;
        if (rule.once) gate.rules.splice(gate.rules.indexOf(rule), 1);
        if (rule.delay) await new Promise((resolve) => setTimeout(resolve, rule.delay));
        if (rule.status)
          return new Response(
            JSON.stringify({ error: { code: rule.code, message: 'gate', requestId: 'gate', ...(rule.extra || {}) } }),
            { status: rule.status, headers: { 'content-type': 'application/json' } },
          );
        if (rule.patch && init.body) {
          const body = JSON.parse(init.body);
          if (rule.patch === 'stale') body.updatedAt = '2000-01-01T00:00:00.000Z';
          if (rule.patch === 'moneyOff') {
            body.modules.finance = 'VIEW';
            body.toggles = body.toggles.map((t) =>
              t.module === 'finance' && t.key === 'SEE_MONEY' ? { ...t, on: false } : t,
            );
          }
          init = { ...init, body: JSON.stringify(body) };
        }
      }
      return orig(input, init);
    };
  });
  const page = await context.newPage();
  const log = [];
  page.on('request', (request) => {
    if (/\/v1\/users\/[^/]+\/permissions/.test(request.url()))
      log.push({ method: request.method(), url: request.url(), body: request.postData() });
  });
  return { context, page, log };
}

export async function signIn(page, email, path = '/registry/users') {
  await page.goto(`${APP_URL}${path}`);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);
}

export const toasts = async (page, wait = 500) => {
  await page.waitForTimeout(wait);
  return page
    .locator('[aria-live] [role="status"], [aria-live] [role="alert"], [data-sonner-toast]')
    .allInnerTexts();
};

export const pressed = (dialog, module) =>
  dialog.getByRole('group', { name: module }).getByRole('button', { pressed: true }).innerText();
export const level = (dialog, module, value) =>
  dialog.getByRole('group', { name: module }).getByRole('button', { name: `${module}: ${value}` });

export const addRule = (page, rule) => page.evaluate((r) => window.__gate.rules.push(r), rule);
export const calls = (page) => page.evaluate(() => window.__gate.calls.map((c) => `${c.method} ${c.url.replace(/^.*\/v1/, '')}`));
// A direct call with the app's own token (mock state stays in this page: never reload).
export const api = (page, method, path, body) =>
  page.evaluate(
    async ({ method, path, body }) => {
      const response = await fetch(`http://localhost:3000/v1${path}`, {
        method,
        headers: { Authorization: window.__gate.auth, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: body === undefined ? null : JSON.stringify(body),
      });
      return { status: response.status, body: await response.json().catch(() => null) };
    },
    { method, path, body },
  );
// Client-side navigation (a reload would reset the in-memory mock).
export const go = (page, path) =>
  page.evaluate((p) => {
    history.pushState({}, '', p);
    dispatchEvent(new PopStateEvent('popstate'));
  }, path);
