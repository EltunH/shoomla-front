// Shared helpers of the TX5 .. TX8 prototype runs (the «Texnika» screen of `sources/agri FMS.dc.html`): the open modal
// card's fields and styles, labelled inputs, the main button, the stored state, the Tab walk. Helpers only; each
// tx<n>-*-proto.mjs script launches the browser through the bg5 lock and closes it in `finally`.
import { show, wait } from '../s3-lf/lf-lib.mjs';

export const step = async (tag, fn, p) => {
  if (process.env.TX_ONLY && !new RegExp(process.env.TX_ONLY).test(tag)) return;
  try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); if (p) await closeAll(p); }
};

/** Closes every open modal card through its own «İmtina» / «Bağla» (Escape and the backdrop do not close them). */
export const closeAll = (p) => p.evaluate(() => {
  for (let i = 0; i < 3; i++) {
    const card = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.getBoundingClientRect().width > 0).at(-1);
    const b = card && [...card.querySelectorAll('button')].find((x) => /^(İmtina|Bağla)$/.test(x.innerText.trim()));
    if (!b) return; b.click();
  }
}).catch(() => {});

export const inp = (p, label) => p.locator('.agri-modal-card label', { hasText: label }).first().locator('xpath=following-sibling::*[1]').locator('xpath=self::input|self::select|.//input').first();
export const btn = (p, text) => p.locator('.agri-modal-card button', { hasText: text }).last();
export const tab = async (p, re) => { await p.locator('main button', { hasText: re }).first().click(); await wait(p, 500); };
export const isOpen = (p) => p.evaluate(() => [...document.querySelectorAll('.agri-modal-card')].some((e) => e.getBoundingClientRect().width > 0));
export const main = (p) => p.evaluate(() => { const c = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.getBoundingClientRect().width > 0).at(-1); const b = c && [...c.querySelectorAll('button')].filter((x) => x.offsetParent).at(-1); return b ? `${b.innerText.trim()}|${getComputedStyle(b).backgroundColor}|${getComputedStyle(b).cursor}` : null; });

/** Every label / control / text line of the open card, its box and the main button. */
export const fields = (p) => p.evaluate(() => {
  const card = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.getBoundingClientRect().width > 0).at(-1);
  if (!card) return null;
  const ctl = (e) => (e.tagName === 'SELECT' ? `select=${e.value} [${[...e.options].map((o) => o.text).join(' / ')}]` : `${e.tagName.toLowerCase()} ${e.type}=${e.value}|ph=${e.placeholder}`);
  const btns = [...card.querySelectorAll('button')].filter((b) => b.offsetParent);
  return {
    box: `${Math.round(card.getBoundingClientRect().width)}x${Math.round(card.getBoundingClientRect().height)}`,
    labels: [...card.querySelectorAll('label')].map((l) => l.innerText.trim().replace(/\s+/g, ' ')),
    controls: [...card.querySelectorAll('select, input')].filter((e) => e.offsetParent).map(ctl),
    text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    main: btns.length ? `${btns.at(-1).innerText.trim()}|${getComputedStyle(btns.at(-1)).backgroundColor}|${getComputedStyle(btns.at(-1)).cursor}` : null,
  };
});

/** Styles of the open card: overlay, card, title, tile, notes / boxes (by a text pattern), buttons, focus. */
export const look = (p, notes = []) => p.evaluate((notes) => {
  const card = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.getBoundingClientRect().width > 0).at(-1);
  if (!card) return null;
  const cs = (e, k) => (e ? k.map((x) => `${x} ${getComputedStyle(e)[x]}`).join('; ') : null);
  const bx = (e) => (e ? `${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}` : null);
  const leaf = (re) => [...card.querySelectorAll('div, span, p')].find((d) => new RegExp(re).test(d.innerText.trim()) && ![...d.children].some((c) => new RegExp(re).test((c.innerText || '').trim())));
  const tile = [...card.querySelectorAll('svg')][0]?.parentElement;
  return {
    overlay: cs(card.parentElement, ['backgroundColor', 'zIndex', 'padding']),
    card: `${bx(card)}|${cs(card, ['borderRadius', 'padding', 'maxWidth'])}`,
    tile: tile ? `${bx(tile)}|${cs(tile, ['backgroundColor', 'borderRadius'])}|${[...tile.querySelectorAll('svg')].map((s) => `${s.getAttribute('class')} ${getComputedStyle(s).color}`).join(',')}` : null,
    title: (() => { const t = card.querySelector('div[style*="font-weight: 700"], div[style*="font-weight:700"]'); return t ? `${t.innerText.trim().split('\n')[0]}|${cs(t, ['fontSize', 'fontWeight', 'color'])}` : null; })(),
    notes: notes.map((re) => { const d = leaf(re); return d ? `${d.innerText.trim().slice(0, 40)}|${bx(d)}|${cs(d, ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'border', 'borderRadius', 'padding'])}` : `${re}: none`; }),
    buttons: [...card.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => `${(b.innerText.trim() || b.title).slice(0, 24)}|${bx(b)}|${cs(b, ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'border', 'borderRadius', 'padding'])}`),
    focus: (() => { const a = document.activeElement; return a ? `${a.tagName}|${(a.placeholder || a.innerText || a.value || '').trim().slice(0, 24)}|${a.closest('.agri-modal-card') ? 'in' : 'OUT'}` : null; })(),
  };
}, notes);

/** Stored state (localStorage of the prototype runtime). */
export const state = (p) => p.evaluate(() => {
  const d = JSON.parse(localStorage.getItem('agriUserData.v1') || '{}');
  return {
    machines: (d.userMachines || []).length, svc: (d.userMachineService || []).length, tanks: (d.userFuelTanks || []).length, moves: (d.userFuelMoves || []).length,
    lastSvc: (d.userMachineService || [])[0], lastMove: (d.userFuelMoves || []).at(-1), lastTank: (d.userFuelTanks || []).at(-1),
    fin0: d.userFin?.[0] && { docNo: d.userFin[0].docNo, amount: d.userFin[0].amount, paid: d.userFin[0].paid, odeyen: d.userFin[0].odeyen, tapsiran: d.userFin[0].tapsiran, party: d.userFin[0].party, note: d.userFin[0].note },
    audit: (d.userAudit || []).slice(0, 2).map((a) => `${a.module} · ${a.action} · ${a.diff}`),
    lock: d.cfgLock ?? d.cfgLockDate ?? null,
  };
});

export const tabWalk = async (p, n) => {
  const out = [];
  for (let i = 0; i < n; i++) {
    await p.keyboard.press('Tab');
    out.push(await p.evaluate(() => { const a = document.activeElement; return `${a.tagName}|${(a.placeholder || a.innerText || a.value || a.title || '').trim().split('\n')[0].slice(0, 24)}|${a.closest('.agri-modal-card') ? 'in' : a.closest('main') ? 'main' : 'OUT'}`; }));
  }
  return out;
};

/** Machine row heads (P:2541), marked for a click. */
export const openRow = async (p, name) => {
  await p.evaluate((name) => { const h = [...document.querySelectorAll('main div')].filter((d) => d.style.padding === '12px 16px' && d.style.cursor === 'pointer' && d.offsetParent); h.forEach((d) => d.toggleAttribute('data-tx-head', d.innerText.split('\n')[0] === name)); }, name);
  await p.locator('[data-tx-head]').first().click(); await wait(p, 500);
};

/** Picks the first visible item of the open searchable list (mkSel) whose text matches. */
export const pickSel = (p, re) => p.evaluate((re) => { const it = [...document.querySelectorAll('.agri-modal-card div[data-selbox] div')].find((d) => d.style.cursor === 'pointer' && d.offsetParent && new RegExp(re).test(d.innerText)); it?.click(); return it ? it.innerText.trim() : null; }, re);
export const selItems = (p) => p.evaluate(() => [...document.querySelectorAll('.agri-modal-card div[data-selbox]')].at(-1)?.innerText.split('\n').map((t) => t.trim()).filter(Boolean));
