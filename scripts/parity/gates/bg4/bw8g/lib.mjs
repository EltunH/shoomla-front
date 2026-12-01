// Gate BG4 round 1, inventory bw8g (field work + attendance): shared helpers of the gate scripts.
// MSW answers in the service worker, so page.route never sees /v1 requests: failures and response edits are made by a
// window.fetch wrapper installed before the app loads (rules set per step with setRules).
import { chromium, openApp as _unused } from '../../../proto.mjs';

export { chromium };
export const APP = 'http://localhost:5173';
export const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
export const wait = (p, ms = 500) => p.waitForTimeout(ms);
export const lines = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean);

const INIT = () => {
  const real = window.fetch.bind(window);
  window.__rules = [];
  window.__log = [];
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input.url;
    const method = (init?.method ?? (typeof input === 'string' ? 'GET' : input.method) ?? 'GET').toUpperCase();
    const path = new URL(url, location.href).pathname + new URL(url, location.href).search;
    if (path.startsWith('/v1/')) {
      let body = null;
      try {
        body = init?.body ? JSON.parse(String(init.body)) : null;
      } catch {}
      window.__log.push({ method, path, body, at: Date.now() });
    }
    const rule = window.__rules.find(
      (r) => r.times !== 0 && r.method === method && new RegExp(r.path).test(path),
    );
    if (!rule) return real(input, init);
    if (rule.times > 0) rule.times -= 1;
    if (rule.delay) await new Promise((r) => setTimeout(r, rule.delay));
    if (rule.status) {
      return new Response(JSON.stringify(rule.body ?? {}), {
        status: rule.status,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    const res = await real(input, init);
    if (!rule.fn) return res;
    const json = await res.clone().json();
    // eslint-disable-next-line no-new-func
    const out = new Function('json', 'path', rule.fn)(json, path) ?? json;
    return new Response(JSON.stringify(out), { status: res.status, headers: res.headers });
  };
};

/** A page signed in as `email` with the fetch wrapper installed; lands on `path`. */
export async function openStubbed(browser, path, width, email = 'sahib@shoomla.az', height = 900, rules = null) {
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addInitScript(INIT);
  if (rules) await context.addInitScript((r) => (window.__rules = r), rules);
  const page = await context.newPage();
  page.__bad = [];
  page.on('console', (m) => {
    if (m.type() === 'error') page.__bad.push(`console: ${m.text().slice(0, 160)}`);
  });
  await page.goto(APP + path);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForLoadState('networkidle');
  await wait(page, 1200);
  return page;
}

export const setRules = (p, rules) => p.evaluate((r) => (window.__rules = r), rules);
export const takeLog = async (p) => {
  const log = await p.evaluate(() => window.__log.splice(0));
  return log;
};
export const err = (code, message, rule, details) => ({
  error: { code, message, ...(rule ? { rule } : {}), ...(details ? { details } : {}), requestId: 'gate' },
});
export const overflow = (p) =>
  p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
export const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[aria-live=polite] [role=alert], [aria-live=polite] [role=status]')].map((t) =>
      t.innerText.replace(/\s+/g, ' ').trim(),
    ),
  );
/** Dismisses the shown toasts with their own close buttons (never removes React-owned nodes). */
export const clearToasts = async (p) => {
  const close = p.locator('[aria-live=polite] button');
  for (let i = (await close.count()) - 1; i >= 0; i -= 1) await close.nth(i).click({ timeout: 1000 }).catch(() => {});
  await p.waitForTimeout(300);
};
/** Visible error / alert texts inside a container (role=alert and aria-invalid described-by texts). */
export const alertsIn = (loc) =>
  loc.evaluate((root) =>
    [...root.querySelectorAll('[role=alert], .text-danger, [id$="-error"], p[class*="danger"], p[class*="error"]')]
      .filter((n) => n.offsetParent !== null)
      .map((n) => {
        const r = n.getBoundingClientRect();
        return `${n.innerText.replace(/\s+/g, ' ').trim()} [x${Math.round(r.left)}-${Math.round(r.right)}]`;
      })
      .filter((s) => !s.startsWith(' ')),
  );
export const go = async (p, path) => {
  await p.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(p, 1500);
};
export const pickFarm = async (p, name) => {
  await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 1500);
};
export const clearFilters = async (p) => {
  const clear = p.getByRole('button', { name: 'Təmizlə', exact: true });
  if (await clear.count()) await clear.first().click();
  await wait(p, 1200);
};
export const keysOf = (o) => (o && typeof o === 'object' ? Object.keys(o).toSorted() : o);
