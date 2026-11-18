// Shared helpers for the group RC slices RC5 (Əməliyyatlar) and RC6 (Materiallar) prototype runs: login as a user,
// open a Reyestr tab, read the table / modal / toasts, switch the orchard. Same selectors as
// scripts/parity/shell/registry-catalog.mjs. Never resizes a page: one context per width.
// Usage: imported by scripts/parity/s3-rc/rc5-*.mjs and rc6-*.mjs (not run on its own).
import { readFileSync } from 'node:fs';
import { chromium } from '../a3-pl/gate/h.mjs';

export { chromium };
export const PROTO = 'http://127.0.0.1:8090/agri%20FMS.dc.html';
export const TABS = { tasks: 'Əməliyyatlar', materials: 'Materiallar', units: 'Vahidlər' };
export const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
export const wait = (p, ms) => p.waitForTimeout(ms);

function seed() {
  const path = process.env.SHOOMLA_OWNER_DATA;
  if (!path) return null;
  const data = JSON.parse(readFileSync(path, 'utf8'));
  return Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
}

/** A new prototype page logged in as `email` at `width` (never resized), opened on Reyestr. */
export async function openAs(browser, width, email = 'sahib@agroshefa.az', toRegistry = true) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const s = seed();
  if (s) await ctx.addInitScript((sd) => { if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return; for (const [k, v] of Object.entries(sd)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); }, s);
  // Count the prototype's saves of its data key (one `persistUser` = one write), to see per-keystroke saves.
  await ctx.addInitScript(() => { const o = Storage.prototype.setItem; window.__w = 0; Storage.prototype.setItem = function (k, v) { if (k === 'agriUserData.v1') window.__w += 1; return o.call(this, k, v); }; });
  const p = await ctx.newPage();
  p.on('dialog', (d) => d.dismiss());
  await p.goto(PROTO);
  await p.locator('input').first().fill(email);
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await wait(p, 1500);
  if (toRegistry) await nav(p, width, 'Reyestr');
  return p;
}

/** Sidebar module (phone: open the drawer first). */
export async function nav(p, width, label) {
  if (width < 820) { await p.locator('button:visible').first().click(); await wait(p, 500); }
  await p.locator('.agri-nav', { hasText: label }).first().click();
  await wait(p, 800);
  // The phone drawer stays over the page after a nav click: a click right of it closes it (as s3-im/reg-import-proto.mjs).
  if (width < 820) { await p.mouse.click(380, 600).catch(() => {}); await wait(p, 400); }
}

export async function tab(p, width, id) {
  if (width < 960) await p.locator('select').filter({ has: p.locator('option[value="customers"]') }).selectOption(id);
  else await p.locator('aside div').filter({ hasText: new RegExp(`^${TABS[id]}$`) }).last().click();
  await wait(p, 600);
}

/** Header orchard switcher (prototype): click the orchard button, then the option. */
export async function farm(p, name) {
  await p.locator('header button, button').filter({ hasText: /Quba Bağı|Şamaxı|Bütün bağlar|QA-|qa-bağ|^Test/ }).first().click();
  await wait(p, 400);
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 900);
}

export const toasts = (p) => p.evaluate(() => { const c = [...document.querySelectorAll('div')].find((e) => getComputedStyle(e).zIndex === '130' && getComputedStyle(e).position === 'fixed'); return c ? c.innerText.split('\n').map((t) => t.trim()).filter(Boolean) : []; });

/** Number of saves of the prototype data key so far. */
export const writes = (p) => p.evaluate(() => window.__w ?? 0);

/** Waits until no toast is shown (max 9 s), runs `fn`, returns the toasts shown after it (the prototype replaces a
 * toast with the next one, so a diff against an old list would hide a repeated text). */
export async function newToasts(p, fn, ms = 350) {
  for (let i = 0; i < 45 && (await toasts(p)).length; i += 1) await wait(p, 200);
  await fn();
  await wait(p, ms);
  return toasts(p);
}

/** Like newToasts, plus the number of data saves the action caused. */
export async function act(p, fn, ms = 350) {
  const w0 = await writes(p);
  const toast = await newToasts(p, fn, ms);
  return { toast, saves: (await writes(p)) - w0 };
}

/** Toast boxes with their colours (error vs success). */
export const toastStyles = (p) => p.evaluate(() => { const c = [...document.querySelectorAll('div')].find((e) => getComputedStyle(e).zIndex === '130' && getComputedStyle(e).position === 'fixed'); if (!c) return []; return [...c.children].map((t) => { const s = getComputedStyle(t); return `${t.innerText.replace(/\n+/g, ' ')}|bg ${s.backgroundColor}|color ${s.color}|border ${s.borderTopColor}`; }); });

/** The Reyestr table: header cells, rows (cell kinds), cards at phone width. */
export const view = (p, nRows = 99) => p.evaluate((nRows) => {
  const main = document.querySelector('main');
  const head = main.querySelector('div');
  const table = [...main.querySelectorAll('table')].at(-1);
  const kind = (td) => { const b = td.querySelector('button'); const i = td.querySelector('input'); if (i) return `input[${i.value}|${i.placeholder}]`; if (b) { const c = getComputedStyle(b); return `btn[${b.innerText.trim() || b.title}|${c.backgroundColor}|${c.color}|${b.offsetWidth}x${b.offsetHeight}]`; } return td.innerText.trim(); };
  const rows = table ? [...table.querySelectorAll('tbody tr')] : [];
  const tr = table?.getBoundingClientRect();
  return {
    title: head?.innerText.split('\n').slice(0, 2),
    banner: [...main.querySelectorAll('span')].filter((s) => /Norma necə|Bütün bağlar — yalnız/.test(s.innerText)).map((s) => s.innerText),
    th: table ? [...table.querySelectorAll('th')].map((t) => t.innerText.trim()) : [],
    tableVisible: Boolean(table && table.offsetParent),
    tableBox: tr ? `${Math.round(tr.x)},${Math.round(tr.y)} ${Math.round(tr.width)}x${Math.round(tr.height)}` : null,
    docScrollW: document.documentElement.scrollWidth,
    rowCount: rows.length,
    rows: rows.slice(0, nRows).map((r) => ({ op: r.style.opacity || '1', cells: [...r.querySelectorAll('td')].map(kind) })),
    cardCount: [...main.querySelectorAll('div')].filter((d) => d.style.cursor === 'pointer' && d.style.borderRadius === '12px').length,
    cards: [...main.querySelectorAll('div')].filter((d) => d.style.cursor === 'pointer' && d.style.borderRadius === '12px').slice(0, 12).map((c) => { const r = c.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} ${c.innerText.replace(/\n+/g, ' | ')}`; }),
  };
}, nRows);

/** The open modal (fixed overlay rgba(15,23,42,.5)): card size, text, fields, buttons. */
export const modal = (p) => p.evaluate(() => {
  const ov = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).backgroundColor === 'rgba(15, 23, 42, 0.5)' && e.getClientRects().length > 0).at(-1);
  if (!ov) return null;
  const card = ov.firstElementChild; const r = card.getBoundingClientRect();
  return {
    box: `${Math.round(r.width)}x${Math.round(r.height)}`,
    text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    fields: [...card.querySelectorAll('input, select, textarea')].map((i) => i.tagName === 'SELECT' ? `select=${i.value}[${[...i.options].map((o) => o.text).join('/')}]` : `${i.type || 'textarea'}(${i.inputMode || ''})=${i.value}|${i.placeholder}`),
    buttons: [...card.querySelectorAll('button')].filter((b) => b.innerText.trim()).map((b) => { const c = getComputedStyle(b); return `${b.innerText.trim()}|${c.backgroundColor}|${c.cursor}`; }),
  };
});

export const header = (p) => p.locator('main button.agri-btn').last();
export const M = (p) => p.locator('div[style*="position: fixed"]');
export async function closeModal(p) { const b = p.locator('button', { hasText: /^Ləğv et$/ }).last(); if (await b.count()) await b.click(); await wait(p, 300); }
export const rowByName = (p, name) => p.locator('main table tbody tr').filter({ has: p.locator('td', { hasText: new RegExp(`^${name.replace(/[()]/g, '\\$&')}$`) }) }).first();
export const st = (loc, props) => loc.evaluate((e, props) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); const o = { box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}` }; for (const k of props) o[k] = c[k]; return o; }, props);
