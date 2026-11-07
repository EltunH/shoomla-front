// M4 part A (Maliyyə money side) live-check helpers for the prototype logic maps `wiki/prototype/Finance * Logic.md`.
// Opens the local prototype with the owner's data (SHOOMLA_OWNER_DATA, optional in-memory changes to agriUserData.v1),
// logs in with a given e-mail (role), goes to Maliyyə and picks a sub-tab and an orchard. Browser alert / confirm
// dialogs are dismissed and logged, never accepted. Prototype served at http://127.0.0.1:8090 (see repo CLAUDE.md).
// Usage from the other fin-a scripts: `import { chromium, openFin, modal, toasts, show } from './lib.mjs'`.
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

export { chromium };
const PROTO_URL = 'http://127.0.0.1:8090/agri%20FMS.dc.html';
export const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
/** Prototype logins: Sahib, Mühasib (all orchards), Mühasib (QA-SEZON), Operator, Aqronom, custom Baxış (QA-SEZON). */
export const LOGINS = {
  sahib: 'sahib@agroshefa.az',
  muhasib: 'test@agroshefa.az',
  muhasibQa: 'qa-muhasib@qa.az',
  operator: 'kamran@agroshefa.az',
  aqronom: 'aqronom@agroshefa.az',
  baxis: 'qa-baxis@qa.az',
};

/** Owner data as localStorage strings; `mutate(userData)` may change agriUserData.v1 first (this session only). */
function ownerStorage(mutate) {
  const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
  const out = {};
  for (const [k, v] of Object.entries(data)) {
    if (k === '_export') continue;
    const val = typeof v === 'string' ? JSON.parse(v) : v;
    if (k === 'agriUserData.v1' && mutate) mutate(val);
    out[k] = JSON.stringify(val);
  }
  return out;
}

/** Click a Maliyyə sub-tab by its label; hidden ones open «Daha çox ▾» first. */
export async function finTab(p, label) {
  const tab = p.getByText(label, { exact: true });
  if (!(await tab.first().isVisible().catch(() => false))) {
    const more = p.getByText('Daha çox ▾', { exact: true });
    if (await more.count()) { await more.first().click(); await p.waitForTimeout(300); }
  }
  await p.getByText(label, { exact: true }).first().click();
  await p.waitForTimeout(700);
}

/** Header orchard switcher: open it and pick the option by its label («Quba Bağı», «Bütün bağlar», «QA-SEZON» …). */
export async function finFarm(p, name) {
  await p.locator('header button, button').filter({ hasText: /Quba Bağı|Şamaxı Bağı|Bütün bağlar|QA-|Test|qa-bağ/ }).first().click();
  await p.waitForTimeout(400);
  await p.getByText(name, { exact: true }).last().click();
  await p.waitForTimeout(800);
}

/** A new prototype page (never resized), logged in as `email`, on Maliyyə › `tab` (optional), orchard `farm` (optional). */
export async function openFin(browser, width = 1280, { email = LOGINS.sahib, mutate, tab, farm, noNav } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const seed = ownerStorage(mutate);
  await context.addInitScript((seed) => {
    if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return;
    for (const [key, value] of Object.entries(seed)) localStorage.setItem(key, value);
    sessionStorage.setItem('__seeded', '1');
  }, seed);
  const p = await context.newPage();
  p.on('dialog', async (d) => { console.log(`BROWSER ${d.type()} dismissed: ${d.message()}`); await d.dismiss(); });
  await p.goto(PROTO_URL);
  await p.locator('input').first().fill(email);
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  if (noNav) return p;
  if (farm) await finFarm(p, farm);
  if (width < 960) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
  const nav = p.locator('.agri-nav', { hasText: 'Maliyyə' });
  if (!(await nav.count())) return p;
  await nav.click();
  await p.waitForTimeout(900);
  if (tab) await finTab(p, tab);
  return p;
}

/** The top-most fixed full-screen overlay (modal or drawer): card box, text lines, inputs, buttons with colours. */
export const modal = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.offsetParent !== null;
    const ovs = [...document.querySelectorAll('div')].filter((e) => {
      const c = getComputedStyle(e);
      if (c.position !== 'fixed' || !e.innerText.trim()) return false;
      const r = e.getBoundingClientRect();
      return r.width >= innerWidth - 2 && r.height >= innerHeight - 2;
    });
    const root = ovs.at(-1);
    if (!root) return null;
    const card = [...root.children].find((c) => c.innerText.trim()) ?? root;
    const r = card.getBoundingClientRect();
    const cs = getComputedStyle(card);
    return {
      overlay: getComputedStyle(root).backgroundColor,
      z: getComputedStyle(root).zIndex,
      box: `${Math.round(r.width)}x${Math.round(r.height)}`,
      card: { bg: cs.backgroundColor, radius: cs.borderRadius, padding: cs.padding, maxWidth: cs.maxWidth },
      text: root.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      inputs: [...root.querySelectorAll('input, textarea, select')].filter(vis).map((i) => `${i.tagName === 'SELECT' ? 'select' : i.type || 'textarea'}=${i.value}|${i.placeholder || ''}`),
      buttons: [...root.querySelectorAll('button')].filter(vis).map((b) => {
        const c = getComputedStyle(b);
        return `${b.innerText.trim() || b.title} ${c.backgroundColor} ${c.color} ${c.cursor}${b.disabled ? ' disabled' : ''}`;
      }),
    };
  });

/** Toast stack texts (P:4014: the fixed column top 16 / right 16, z 130). Read right after the action. */
export const toasts = (p) =>
  p.evaluate(() => {
    const stack = [...document.querySelectorAll('div')].find((e) => { const c = getComputedStyle(e); return c.position === 'fixed' && c.zIndex === '130' && c.pointerEvents === 'none'; });
    return stack ? [...stack.children].map((e) => e.innerText.trim()).filter(Boolean) : [];
  });

/** Computed styles of the first element matching a locator. */
export const st = (loc, props) =>
  loc.first().evaluate((e, props) => {
    const c = getComputedStyle(e);
    const r = e.getBoundingClientRect();
    const o = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
    for (const k of props) o[k] = c[k];
    return o;
  }, props);
