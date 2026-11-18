// S3 group RC (registry catalogue tabs), slices RC3 (Məhsullar) and RC4 (Sortlar): shared prototype helpers for the
// rc3-* / rc4-* live scripts. Opens the local prototype with the owner data (SHOOMLA_OWNER_DATA, optional in-memory
// change of agriUserData.v1 via `mutate`), logs in, opens «Reyestr», picks a tab and an orchard; reads the view,
// the add / edit / detail / delete overlay, the toast stack and the stored state. Never resizes a page.
// Usage (library): import { open, tab, view, modal, toasts, state, rowByName, farm, show } from './rc3-lib.mjs'
// Map: wiki/prototype/Registry Catalog Logic.md §1-§3. Writes stay in the throw-away browser context.
import { chromium, openFin, finFarm, toasts, show } from '../fin-a/lib.mjs';

export { chromium, toasts, show };
export const EMAIL = { sahib: 'sahib@agroshefa.az', muhasib: 'test@agroshefa.az', baxis: 'qa-baxis@qa.az', operator: 'kamran@agroshefa.az' };
const TABS = { products: 'Məhsullar', varieties: 'Sortlar' };

/** New page at `width`, logged in, on Reyestr › `tabId`, orchard `farmName` (optional). */
export async function open(browser, width, { email = EMAIL.sahib, mutate, farmName, tabId = 'products' } = {}) {
  const p = await openFin(browser, width, { email, mutate, noNav: true });
  if (farmName) await finFarm(p, farmName);
  await goReg(p, width);
  await tab(p, tabId, width);
  return p;
}

export async function goReg(p, width) {
  if (width < 820) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
  await p.locator('.agri-nav', { hasText: 'Reyestr' }).click();
  await p.waitForTimeout(800);
  if (width < 820 && (await p.evaluate(() => document.querySelector('aside')?.getBoundingClientRect().x >= 0))) { await p.mouse.click(380, 450); await p.waitForTimeout(400); }
}

export async function tab(p, id, width) {
  if (width < 960) await p.locator('select').filter({ has: p.locator('option[value="customers"]') }).selectOption(id);
  else await p.locator('aside div').filter({ hasText: new RegExp(`^${TABS[id]}$`) }).last().click();
  await p.waitForTimeout(600);
}

export async function farm(p, name) { await finFarm(p, name); await p.waitForTimeout(300); }

/** Title, subtitle, header primary button, chips with styles, table header, rows (cell kinds), phone cards. */
export const view = (p, nRows = 40) => p.evaluate((nRows) => {
  const main = document.querySelector('main');
  const r = (e) => { const b = e.getBoundingClientRect(); return `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`; };
  const table = [...main.querySelectorAll('table')].at(-1);
  const kind = (td) => {
    const pal = td.querySelectorAll('span[title^="#"]');
    if (pal.length) return `palette(${pal.length}; ring=${[...pal].filter((x) => x.style.boxShadow).map((x) => x.title).join(',')})`;
    const b = td.querySelector('button');
    if (b) { const c = getComputedStyle(b); return `btn[${b.innerText.trim() || b.title}|${c.backgroundColor}|${b.offsetWidth}x${b.offsetHeight}]`; }
    return td.innerText.trim();
  };
  const rows = table ? [...table.querySelectorAll('tbody tr')] : [];
  const chipStrip = [...main.querySelectorAll('span')].find((s) => s.innerText.trim().toUpperCase() === 'KATEQORIYALAR' || s.innerText.trim() === 'Kateqoriyalar');
  const strip = chipStrip?.parentElement;
  const chips = strip ? [...strip.querySelectorAll('button')].map((b) => { const c = getComputedStyle(b); return `${b.innerText.trim() || b.title}|${r(b)}|${c.backgroundColor}|${c.color}|${c.borderTopColor} ${c.borderTopStyle}|${c.fontSize}/${c.fontWeight}|pad ${c.padding}|rad ${c.borderRadius}`; }) : null;
  const primary = [...main.querySelectorAll('button.agri-btn')].at(-1);
  const heading = main.querySelector('h1, h2') ?? main.querySelector('div');
  return {
    head: heading?.innerText.split('\n').slice(0, 2),
    primary: primary ? `${primary.innerText.trim()}|${r(primary)}` : null,
    caption: chipStrip ? (() => { const c = getComputedStyle(chipStrip); return `${chipStrip.innerText}|${c.fontSize}/${c.fontWeight}|${c.color}|ls ${c.letterSpacing}|${c.textTransform}|mr ${c.marginRight}`; })() : null,
    strip: strip ? (() => { const c = getComputedStyle(strip); return `${r(strip)}|gap ${c.gap}|mb ${c.marginBottom}|wrap ${c.flexWrap}`; })() : null,
    chips,
    th: table ? [...table.querySelectorAll('th')].map((t) => t.innerText.trim()) : [],
    rowCount: rows.length,
    rows: rows.slice(0, nRows).map((tr) => `${tr.style.opacity ? `[op ${tr.style.opacity}] ` : ''}${[...tr.querySelectorAll('td')].map(kind).join(' ¦ ')}`),
    cards: [...main.querySelectorAll('div')].filter((d) => d.style.cursor === 'pointer' && d.style.borderRadius === '12px').slice(0, nRows).map((c) => `${r(c)}|${c.style.opacity || '1'}|${c.innerText.replace(/\n+/g, ' | ')}`),
  };
}, nRows);

/** The catalogue overlay (rgba 15,23,42,.5): card box, padding, text lines, fields, buttons with colours. */
export const modal = (p) => p.evaluate(() => {
  const ov = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).backgroundColor === 'rgba(15, 23, 42, 0.5)' && e.getClientRects().length > 0).at(-1);
  if (!ov) return null;
  const card = ov.firstElementChild; const b = card.getBoundingClientRect(); const cs = getComputedStyle(card);
  return {
    box: `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}|pad ${cs.padding}|rad ${cs.borderRadius}`,
    text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    fields: [...card.querySelectorAll('input, select, textarea')].map((i) => { const c = getComputedStyle(i); const bb = i.getBoundingClientRect(); const base = i.tagName === 'SELECT' ? `select=${i.value}[${[...i.options].map((o) => o.text).join('/')}]` : `${i.type}=${i.value}|${i.placeholder}|max ${i.maxLength}`; return `${base}|${Math.round(bb.width)}x${Math.round(bb.height)}|${c.borderTopColor}|${c.backgroundColor}|${c.fontSize}`; }),
    buttons: [...card.querySelectorAll('button')].filter((x) => x.innerText.trim()).map((x) => { const c = getComputedStyle(x); const bb = x.getBoundingClientRect(); return `${x.innerText.trim()}|${c.backgroundColor}|${c.color}|${c.cursor}|${Math.round(bb.width)}x${Math.round(bb.height)}`; }),
  };
});

export const M = 'div[style*="position: fixed"]';
export const rowByName = (p, name) => p.locator('main table tbody tr').filter({ has: p.locator('td', { hasText: new RegExp(`^${name.replace(/[()]/g, '\\$&')}$`) }) }).first();
export const header = (p) => p.locator('main button.agri-btn').last();
export async function closeModal(p) { const b = p.locator('button', { hasText: /^Ləğv et$/ }).last(); if (await b.count()) await b.click(); await p.waitForTimeout(300); }
export async function saveBtn(p, label = /^(Əlavə et|Yadda saxla)$/) { await p.locator(`${M} button`, { hasText: label }).last().click(); await p.waitForTimeout(400); }

/** Stored prototype state (agriUserData.v1) keys, read back after an action. */
export const state = (p, keys) => p.evaluate((keys) => { const u = JSON.parse(localStorage.getItem('agriUserData.v1') || '{}'); return Object.fromEntries(keys.map((k) => [k, k === 'userAudit' ? (u.userAudit || []).slice(0, 3).map((a) => `${a.module}|${a.action}|${a.diff}`) : u[k]])); }, keys);

/** Wait until the toast stack is empty (toasts live ~3 s) so the next read sees only its own toast. */
export async function clearToasts(p) { for (let i = 0; i < 20; i += 1) { if (!(await toasts(p)).length) return; await p.waitForTimeout(300); } }
