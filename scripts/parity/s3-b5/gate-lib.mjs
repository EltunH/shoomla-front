// S3 B5 gate round 1 helpers (app side, dev server 5173 + MSW). Log in as a demo role, wrap `fetch` so a gate rule can
// delay, fail or rewrite a request body (MSW answers in the service worker, so the wrapper sits before it), count hits,
// and drive the «Yeni gəlir» drawer. A page load resets the mock DB.
// Usage: imported by the other gate-*.mjs scripts of this folder.
import { chromium } from '@playwright/test';

export { chromium };
export const show = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);

export async function login(browser, { width = 1280, email = 'sahib@shoomla.az', path = '/finance?tab=income' } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript(() => {
    window.__gate = { rules: [], hits: [], sent: [] };
    const original = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      const method = (init?.method ?? (typeof input === 'string' ? 'GET' : input.method) ?? 'GET').toUpperCase();
      const rule = window.__gate.rules.find((r) => (r.end ? url.endsWith(r.match) : url.includes(r.match)) && (!r.method || r.method === method));
      let nextInit = init;
      if (method !== 'GET') window.__gate.sent.push(`${method} ${url.replace(location.origin, '')} ${init?.body ?? ''}`);
      if (rule) {
        window.__gate.hits.push(`${method} ${url.replace(location.origin, '')}`);
        if (rule.delay) await new Promise((r) => setTimeout(r, rule.delay));
        if (rule.fail) {
          return new Response(JSON.stringify({ error: { code: 'INTERNAL', message: 'gate', requestId: 'gate' } }), {
            status: rule.fail,
            headers: { 'content-type': 'application/json' },
          });
        }
        if (rule.rewrite && typeof init?.body === 'string') {
          nextInit = { ...init, body: JSON.stringify({ ...JSON.parse(init.body), ...rule.rewrite }) };
        }
      }
      return original(input, nextInit);
    };
  });
  const p = await context.newPage();
  await p.goto(`http://localhost:5173${path}`);
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1500);
  return p;
}
export const gate = (p, rules) => p.evaluate((rules) => { window.__gate.rules = rules; window.__gate.hits = []; }, rules);
export const hits = (p) => p.evaluate(() => window.__gate.hits);
export const sent = (p) => p.evaluate(() => window.__gate.sent);

export async function pickFarm(p, name) {
  await p.getByRole('button', { name: /^Bağ seçimi/ }).click();
  await p.waitForTimeout(300);
  await p.getByRole('menuitemradio', { name: new RegExp(`^${name}`) }).first().click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1000);
}

export const drawerOf = (p) => p.getByRole('dialog', { name: 'Yeni gəlir' });
export async function openDrawer(p) {
  await p.getByRole('button', { name: /Yeni gəlir/ }).first().click();
  await drawerOf(p).waitFor();
  await p.waitForTimeout(700);
  return drawerOf(p);
}
/** Options of a SearchSelect by its label, plus the add row under the list (a button beside the listbox). */
export async function options(p, d, label) {
  const box = d.getByRole('combobox', { name: label });
  await box.click();
  await p.waitForTimeout(300);
  const items = await p.getByRole('listbox').getByRole('option').allInnerTexts();
  const add = await p.getByRole('listbox').locator('xpath=..').getByRole('button').evaluateAll((bs) =>
    bs.map((b) => `${b.innerText.trim()}${b.disabled ? ' [disabled]' : ''}`),
  ).catch(() => []);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(150);
  return { items: items.map((x) => x.trim()), add };
}
export async function pick(p, d, label, text) {
  const box = d.getByRole('combobox', { name: label });
  await box.click();
  await box.fill(text);
  await p.waitForTimeout(300);
  await p.getByRole('listbox').getByRole('option').filter({ hasText: text }).first().click();
  await p.waitForTimeout(700);
}
/** The stock line, its amber line and the warning box, as shown. */
export const watched = async (d) =>
  (await d.innerText())
    .split('\n')
    .map((x) => x.trim())
    .filter((x) => /^Bu sezon|ÇOXDUR|Jurnaldakı|Sərbəst yazılan|əkmə qeydi yoxdur|icazəsi yoxdur/.test(x));
