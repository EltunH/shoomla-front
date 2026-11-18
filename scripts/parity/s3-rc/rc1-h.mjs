// Group RC (registry catalogue tabs), slices RC1 / RC2: shared prototype helpers for the rc1-* and rc2-* scripts.
// Opens the local prototype seeded with the owner export (SHOOMLA_OWNER_DATA), logs in as a demo e-mail, goes to
// Reyestr and a tab, and reads the list, the open modal, toasts and element geometry / computed styles.
// Usage: imported by scripts/parity/s3-rc/rc1-*.mjs and rc2-*.mjs (not run on its own).
import { readFileSync } from 'node:fs';
import { chromium, protoFarm } from '../a3-pl/gate/h.mjs';

export { chromium, protoFarm };
export const PROTO = 'http://127.0.0.1:8090/agri%20FMS.dc.html';
export const TABS = {
  products: 'Məhsullar', varieties: 'Sortlar', tasks: 'Əməliyyatlar', units: 'Vahidlər', losses: 'İtki səbəbləri',
  materials: 'Materiallar', workers: 'Günəmuzd kateqoriyaları', categories: 'Maliyyə kateqoriyaları',
};
export const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
export const wait = (p, ms = 300) => p.waitForTimeout(ms);

function seed() {
  const path = process.env.SHOOMLA_OWNER_DATA;
  if (!path) throw new Error('SHOOMLA_OWNER_DATA is not set');
  const data = JSON.parse(readFileSync(path, 'utf8'));
  return Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
}

/** A new prototype page at `width` (never resized), logged in as `email`, on Reyestr (when the role sees it). */
export async function openAs(browser, width, email = 'sahib@agroshefa.az', goReg = true) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const s = seed();
  await ctx.addInitScript((sd) => { if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return; for (const [k, v] of Object.entries(sd)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); }, s);
  const p = await ctx.newPage();
  p.on('dialog', (d) => d.dismiss());
  await p.goto(PROTO);
  await p.locator('input').first().fill(email);
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  if (goReg) await nav(p, width, 'Reyestr');
  return p;
}

/** Click a main nav item (phone: open the drawer first). Returns false when the role has no such item. */
export async function nav(p, width, label) {
  if (width < 820) { await p.locator('button:visible').first().click(); await wait(p, 500); }
  const item = p.locator('.agri-nav', { hasText: label });
  if (!(await item.count())) { if (width < 820) await p.keyboard.press('Escape'); return false; }
  await item.first().click();
  await wait(p, 800);
  // Phone: the Reyestr item keeps the drawer open (P:8605 sets no mobileNavOpen); a sub-item closes it (P:8614).
  if (width < 820 && label === 'Reyestr') { await p.locator('aside div').filter({ hasText: /^Müştərilər$/ }).last().click(); await wait(p, 500); }
  return true;
}

export async function tab(p, width, id) {
  if (width < 820) await p.locator('select').filter({ has: p.locator('option[value="customers"]') }).selectOption(id);
  else await p.locator('aside div').filter({ hasText: new RegExp(`^${TABS[id]}$`) }).last().click();
  await wait(p, 600);
}

/** Toast texts (the fixed z 130 container). */
export const toasts = (p) => p.evaluate(() => { const c = [...document.querySelectorAll('div')].find((e) => getComputedStyle(e).zIndex === '130' && getComputedStyle(e).position === 'fixed'); return c ? c.innerText.split('\n').map((t) => t.trim()).filter(Boolean) : []; });

/** Geometry and computed styles of the first element matching `sel` inside `root` (or document). */
export const box = (p, sel, props = ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderTopColor', 'borderRadius', 'padding'], rootSel = null) => p.evaluate(({ sel, props, rootSel }) => {
  const root = rootSel ? document.querySelector(rootSel) : document;
  const e = typeof sel === 'string' ? root?.querySelector(sel) : null;
  if (!e) return null;
  const c = getComputedStyle(e); const r = e.getBoundingClientRect();
  const o = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
  for (const k of props) o[k] = c[k];
  return o;
}, { sel, props, rootSel });

/** Style of an element handle. */
export const styleOf = (loc, props = ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderTopColor', 'borderRadius', 'padding', 'cursor', 'opacity']) => loc.evaluate((e, props) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); const o = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; for (const k of props) o[k] = c[k]; return o; }, props);

/** The registry list: header, banner(s), search, columns with styles, rows with cell kinds, phone cards. */
export const view = (p, nRows = 20) => p.evaluate((nRows) => {
  const main = document.querySelector('main');
  const st = (e, ks) => { if (!e) return null; const c = getComputedStyle(e); const r = e.getBoundingClientRect(); const o = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; for (const k of ks) o[k] = c[k]; return o; };
  const table = [...main.querySelectorAll('table')].at(-1);
  const visible = (e) => e && e.getClientRects().length > 0;
  const kind = (td) => { const b = td.querySelector('button'); const i = td.querySelector('input'); if (i) return `input[${i.value}|${i.placeholder}]`; if (b) { const c = getComputedStyle(b); return `btn[${b.innerText.trim() || b.title}|${c.backgroundColor}|${b.offsetWidth}x${b.offsetHeight}]`; } return td.innerText.trim(); };
  const rows = visible(table) ? [...table.querySelectorAll('tbody tr')] : [];
  const h1 = main.querySelector('h1') || [...main.querySelectorAll('div')].find((d) => getComputedStyle(d).fontSize === '24px' || getComputedStyle(d).fontSize === '22px');
  const search = main.querySelector('input[placeholder="bu siyahıda axtar…"]');
  const clear = [...main.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Təmizlə');
  const cards = [...main.querySelectorAll('div')].filter((d) => d.style.cursor === 'pointer' && d.style.borderRadius === '12px' && visible(d));
  return {
    head: main.querySelector('div')?.innerText.split('\n').slice(0, 2),
    banners: [...main.querySelectorAll('div')].filter((d) => d.style.background === 'rgb(248, 250, 252)' && d.style.borderRadius === '10px' && /yalnız baxış|Norma necə|Rolunuz/.test(d.innerText)).map((d) => d.innerText.trim()),
    search: search ? st(search, ['fontSize', 'color', 'borderTopColor', 'borderRadius', 'padding']) : null,
    searchPh: search?.placeholder ?? null,
    clear: clear ? st(clear, ['fontSize', 'fontWeight', 'color', 'borderTopColor', 'borderRadius', 'padding']) : null,
    th: visible(table) ? [...table.querySelectorAll('th')].map((t) => `${t.innerText.trim()}|${getComputedStyle(t).cursor}`) : [],
    thStyle: visible(table) ? st(table.querySelector('th'), ['fontSize', 'fontWeight', 'color', 'textTransform', 'letterSpacing', 'padding', 'backgroundColor']) : null,
    rowCount: rows.length,
    rows: rows.slice(0, nRows).map((r) => ({ op: getComputedStyle(r).opacity, cells: [...r.querySelectorAll('td')].map(kind) })),
    td0: rows[0] ? st(rows[0].querySelector('td'), ['fontSize', 'fontWeight', 'color', 'padding', 'cursor']) : null,
    td1: rows[0] && rows[0].querySelectorAll('td')[1] ? st(rows[0].querySelectorAll('td')[1], ['fontSize', 'fontWeight', 'color', 'padding', 'cursor']) : null,
    cardCount: cards.length,
    cards: cards.slice(0, nRows).map((c) => ({ text: c.innerText.replace(/\n+/g, ' | '), op: getComputedStyle(c).opacity, w: Math.round(c.getBoundingClientRect().width), h: Math.round(c.getBoundingClientRect().height) })),
    hScroll: document.documentElement.scrollWidth > window.innerWidth,
  };
}, nRows);

/** The open modal (fixed overlay rgba(15,23,42,.5), last one): overlay z, card box and styles, texts, fields, buttons. */
export const modal = (p) => p.evaluate(() => {
  const ov = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).backgroundColor === 'rgba(15, 23, 42, 0.5)' && e.getClientRects().length > 0).at(-1);
  if (!ov) return null;
  const card = ov.firstElementChild; const r = card.getBoundingClientRect(); const cc = getComputedStyle(card);
  return {
    z: getComputedStyle(ov).zIndex,
    box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
    card: { radius: cc.borderRadius, padding: cc.padding, bg: cc.backgroundColor },
    text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    fields: [...card.querySelectorAll('input, select, textarea')].map((i) => { const c = getComputedStyle(i); const rr = i.getBoundingClientRect(); return i.tagName === 'SELECT' ? `select=${i.value}[${[...i.options].map((o) => o.text).join('/')}]` : `${i.type || 'textarea'}=${i.value}|ph=${i.placeholder}|max=${i.maxLength}|mode=${i.inputMode}|${Math.round(rr.width)}x${Math.round(rr.height)}|${c.fontSize}|${c.borderTopColor}|${c.borderRadius}|${c.padding}`; }),
    buttons: [...card.querySelectorAll('button')].map((b) => { const c = getComputedStyle(b); const rr = b.getBoundingClientRect(); return `${b.innerText.trim() || b.title || '(icon)'}|${c.backgroundColor}|${c.color}|${c.cursor}|${Math.round(rr.width)}x${Math.round(rr.height)}|${c.fontSize}/${c.fontWeight}|${c.borderTopColor}|${c.borderRadius}|${c.padding}|disabled=${b.disabled}`; }),
  };
});

/** Label / title / note styles inside the open modal: every leaf text element with its font and colour. */
export const modalTexts = (p) => p.evaluate(() => {
  const ov = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).backgroundColor === 'rgba(15, 23, 42, 0.5)' && e.getClientRects().length > 0).at(-1);
  if (!ov) return null;
  const own = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  return [...ov.querySelectorAll('*')].filter((e) => own(e) && e.tagName !== 'BUTTON' && e.tagName !== 'OPTION').map((e) => { const c = getComputedStyle(e); return `${[...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ')}|${c.fontSize}/${c.fontWeight}|${c.color}|${c.backgroundColor}|${c.lineHeight}`; });
});

export const header = (p) => p.locator('main button.agri-btn').last();
export async function closeModal(p) { const b = p.locator('div[style*="position: fixed"] button', { hasText: /^Ləğv et$/ }).last(); if (await b.count()) await b.click(); await wait(p); }
export const rowByName = (p, name) => p.locator('main table tbody tr').filter({ has: p.locator('td', { hasText: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }) }).first();
export const inModal = (p, sel) => p.locator(`div[style*="position: fixed"] ${sel}`);
export const btnInModal = (p, text) => p.locator('div[style*="position: fixed"] button', { hasText: new RegExp(`^${text}$`) }).last();
export const sleepToast = (p) => p.waitForTimeout(3300);
