// Gate A3-SZ S1 helpers: open «Sezonu bağla» on the prototype (owner data, optional seed changes) or the app, and read
// the dialog with computed styles. Usage from the other gate-s1 scripts.
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { protoNav } from '../../a3-pl/gate/h.mjs';

export { chromium };
const PROTO_URL = 'http://127.0.0.1:8090/agri%20FMS.dc.html';
const APP_URL = 'http://localhost:5173';
export const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);

/** Owner data as localStorage strings; `mutate(userData)` may change agriUserData.v1 first (this session only). */
function ownerStorage(mutate) {
  const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
  const out = {};
  for (const [k, v] of Object.entries(data)) {
    if (k === '_export') continue;
    let val = typeof v === 'string' ? JSON.parse(v) : v;
    if (k === 'agriUserData.v1' && mutate) mutate(val);
    out[k] = JSON.stringify(val);
  }
  return out;
}

/** Four cancelled Quba Bağı Alma work entries turned «gözləyir» (no cost effect), for check 3 and its link. */
export const pendingWork = (u) => {
  for (const w of u.fwList) if (['Sİ-071', 'Sİ-072', 'Sİ-070', 'Sİ-063'].includes(w.docNo)) w.status = 'gözləyir';
};

export async function openProto(browser, width, { email, mutate, noNav } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const seed = ownerStorage(mutate);
  await context.addInitScript((seed) => {
    if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return;
    for (const [key, value] of Object.entries(seed)) localStorage.setItem(key, value);
    sessionStorage.setItem('__seeded', '1');
  }, seed);
  const p = await context.newPage();
  await p.goto(PROTO_URL);
  if (email) await p.locator('input').first().fill(email);
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  if (noNav) return p;
  await protoNav(p, width);
  return p;
}

export async function openApp(browser, width, email = 'sahib@shoomla.az', path = '/plantings') {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const p = await context.newPage();
  await p.goto(APP_URL + path);
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(800);
  return p;
}

export async function open(browser, side, width, opts = {}) {
  return side === 'app' ? openApp(browser, width, opts.email) : openProto(browser, width, opts);
}

/** «İdarə et ›» then «Sezonu bağla» on block n (0 = first). */
export async function openClose(p, n = 0) {
  await p.getByRole('button', { name: /İdarə et/ }).first().click();
  await p.waitForTimeout(600);
  await p.getByRole('button', { name: /^Sezonu bağla$/ }).nth(n).click();
  await p.waitForTimeout(700);
}

/** The close dialog with every element and its computed style; null when it is not open. */
export const read = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.getClientRects().length > 0;
    const card =
      document.querySelector('[role="dialog"]') ??
      [...document.querySelectorAll('div')].find((e) => e.style.maxWidth === '520px' && vis(e));
    if (!vis(card)) return null;
    const box = (e) => {
      const r = e.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
    };
    const css = (e, props) => {
      if (!e) return null;
      const c = getComputedStyle(e);
      const o = box(e);
      for (const k of props) o[k] = c[k];
      return o;
    };
    const TXT = ['fontSize', 'fontWeight', 'color', 'lineHeight'];
    const leaf = (re) =>
      [...card.querySelectorAll('*')].find((e) => vis(e) && re.test(e.innerText?.trim() ?? '') && ![...e.children].some((c) => re.test(c.innerText?.trim() ?? '')));
    const overlay = card.parentElement;
    const titleEl = leaf(/sezonu bağla$/);
    const dateIn = card.querySelector('input[type="date"]');
    const dateLabel = dateIn?.closest('label');
    const nextLabel = leaf(/^Növbəti sezon avto açılır/)?.closest('div');
    const nextBox = [...card.querySelectorAll('div')].find((e) => vis(e) && /^(\d\d\.\d\d\.\d{4} →|—)$/.test(e.innerText.trim()) && !e.querySelector("div"));
    const err = leaf(/^(Son tarixi seçin\.|Son tarix sezon başlanğıcından|Gələcək tarixlə)/);
    const ta = card.querySelector('textarea');
    const note = leaf(/^Yalnız Sahib bağlayır/);
    const rowsEl = card.querySelector('ul') ? [...card.querySelectorAll('ul > li')] : [...(card.children[1]?.children ?? [])];
    const rows = rowsEl.map((r) => {
      const icon = r.children[0];
      const link = r.querySelector('button');
      return {
        ...css(r, [...TXT, 'gap', 'alignItems']),
        text: r.innerText.trim().replace(/\s+/g, ' '),
        icon: icon ? { t: icon.innerText.trim(), color: getComputedStyle(icon).color, w: getComputedStyle(icon).fontWeight } : null,
        link: link ? css(link, [...TXT, 'textDecorationLine', 'cursor', 'backgroundColor']) : null,
      };
    });
    const buttons = [...card.querySelectorAll('button')].filter(vis).filter((b) => !b.closest('li') && !(b.closest('[style*="flex:1"]') && b.innerText.trim() === 'İlk qeydi aç')).map((b) => ({
      t: b.innerText.trim() || b.getAttribute('aria-label'),
      ...css(b, ['backgroundColor', 'color', 'borderTopColor', 'borderTopWidth', 'borderRadius', 'paddingLeft', 'paddingRight', 'fontSize', 'fontWeight', 'cursor', 'minHeight']),
      disabled: b.disabled,
    }));
    // Lines that are not inputs / buttons: header and footer rules.
    const rules = [...card.querySelectorAll('div')].filter(vis).flatMap((e) => {
      const c = getComputedStyle(e);
      const out = [];
      if (parseFloat(c.borderTopWidth) > 0 && !e.querySelector('input,textarea') && !/→|—/.test(e.innerText.trim().slice(-1))) out.push(`top ${c.borderTopColor} y${Math.round(e.getBoundingClientRect().y)}`);
      if (parseFloat(c.borderBottomWidth) > 0 && !/→|—/.test(e.innerText.trim().slice(-1))) out.push(`bottom ${c.borderBottomColor} y${Math.round(e.getBoundingClientRect().bottom)}`);
      return out;
    });
    return {
      overlay: css(overlay, ['backgroundColor', 'paddingTop', 'paddingLeft', 'position']),
      card: css(card, ['backgroundColor', 'borderRadius', 'paddingTop', 'paddingLeft', 'paddingBottom', 'rowGap', 'maxHeight', 'overflowY', 'maxWidth']),
      title: titleEl ? { text: titleEl.innerText.trim(), ...css(titleEl, TXT) } : null,
      rows,
      dateLabel: css(dateLabel, [...TXT, 'rowGap']),
      date: dateIn ? { value: dateIn.value, min: dateIn.min, max: dateIn.max, ...css(dateIn, ['minHeight', 'borderRadius', 'paddingLeft', 'fontSize', 'borderTopColor', 'backgroundColor', 'color']) } : null,
      nextLabel: css(nextLabel, TXT),
      next: nextBox ? { text: nextBox.innerText.trim(), ...css(nextBox, ['minHeight', 'backgroundColor', 'borderTopColor', 'borderRadius', 'fontSize', 'color', 'paddingLeft']) } : null,
      err: err ? { text: err.innerText.trim(), ...css(err, TXT) } : null,
      reasonLabel: ta ? { text: ta.closest('label')?.innerText.trim(), ...css(ta.closest('label'), TXT) } : null,
      reason: ta ? { value: ta.value, rows: ta.rows, ph: ta.placeholder, ...css(ta, ['borderTopColor', 'backgroundColor', 'borderRadius', 'paddingTop', 'paddingLeft', 'fontSize', 'resize', 'color']) } : null,
      note: note ? { text: note.innerText.trim(), ...css(note, TXT) } : null,
      buttons,
      rules,
      focus: (() => {
        const a = document.activeElement;
        return a ? `${a.tagName.toLowerCase()}${a.type ? `[${a.type}]` : ''} ${(a.innerText || a.value || '').trim().slice(0, 30)}` : null;
      })(),
    };
  });

/** Short state: checks (icon + first 60 chars), error, next, reason shown, save button colour / cursor / disabled. */
export async function brief(p) {
  const d = await read(p);
  if (!d) return null;
  const save = d.buttons.find((b) => b.t === 'Sezonu bağla');
  return {
    checks: d.rows.map((r) => `${r.icon?.t} ${r.text.slice(r.icon?.t?.length ?? 0).trim().slice(0, 70)}`),
    err: d.err?.text ?? null,
    next: d.next?.text ?? null,
    reason: d.reason ? d.reason.value : 'hidden',
    save: save ? `${save.backgroundColor} ${save.cursor}${save.disabled ? ' disabled' : ''}` : 'none',
  };
}

export const saveBtn = (p) => p.getByRole('button', { name: /^Sezonu bağla$/ }).last();
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
