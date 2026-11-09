// A3-PR: «Əkməni sil?» on the prototype or the app: blocked (work entries after the plant date) and plain.
// Map: wiki/prototype/Plantings Loss Replant Logic.md §4.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pr/delete.mjs [proto|app] [width]
// Prototype: Quba Bağı «2-ci kvartal» Fuji (blocked: Sİ-069, Sİ-039), Golden there (plain or blocked as the data says).
// App mock: the first parcel's plantings in turn until one is blocked and one is plain.
import { chromium } from '@playwright/test';
import { open, show } from '../a3-sz/gate-s1/lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();

const read = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.getClientRects().length > 0;
    const card =
      document.querySelector('[role="alertdialog"], [role="dialog"]') ??
      [...document.querySelectorAll('.agri-modal-card')].filter(vis).at(-1);
    if (!vis(card)) return null;
    const css = (e, props) => {
      const c = getComputedStyle(e);
      const r = e.getBoundingClientRect();
      const o = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
      for (const k of props) o[k] = c[k];
      return o;
    };
    const leafs = [...card.querySelectorAll('p, div, span')].filter(
      (e) => vis(e) && e.innerText.trim() && ![...e.children].some((c) => c.innerText?.trim() === e.innerText.trim()),
    );
    const pick = (re) => {
      const e = leafs.find((x) => re.test(x.innerText.trim()));
      return e ? { text: e.innerText.trim(), ...css(e, ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderTopColor', 'borderRadius', 'paddingTop', 'paddingLeft', 'lineHeight']) } : null;
    };
    return {
      card: css(card, ['maxWidth', 'paddingTop', 'paddingLeft', 'borderTopWidth', 'borderRadius']),
      title: pick(/^Əkməni sil\?$/),
      body: pick(/əkməsi — .* silinəcək/),
      block: pick(/^Bu əkmədən sonra/),
      seasons: pick(/mövsüm qeydi bu əkməyə/),
      audit: pick(/^Silinmə Audit jurnalına/),
      buttons: [...card.querySelectorAll('button')].filter(vis).map((b) => ({
        t: b.innerText.trim(),
        ...css(b, ['backgroundColor', 'color', 'cursor', 'minHeight', 'fontSize', 'fontWeight', 'borderRadius', 'paddingLeft']),
        disabled: b.disabled,
      })),
    };
  });
const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('div, li, span, p')]
      .filter((e) => e.getClientRects().length && !e.closest('[role="dialog"], .agri-modal-card') && /(Yadda saxlanıldı|Əkmə silindi|Bu əkmədən sonra)/.test(e.innerText) && ![...e.children].some((c) => /(Yadda saxlanıldı|Bu əkmədən sonra)/.test(c.innerText)))
      .map((e) => e.innerText.trim().slice(0, 80)),
  );
const dialogOpen = async (p) => Boolean(await read(p));

/** Əkmələr → parcel → expand planting n → «Sil». Returns the planting row text. */
async function askDelete(p, parcelRe, n) {
  if (side === 'proto') {
    await p.locator('.agri-row').filter({ hasText: parcelRe }).first().click();
    await p.waitForTimeout(600);
    const members = p.locator('[data-screen-label="Kvartal detalı"] .agri-row');
    if (n >= (await members.count())) return null;
    const txt = (await members.nth(n).innerText()).replace(/\s*\n\s*/g, ' | ');
    await members.nth(n).click();
    await p.waitForTimeout(400);
    await p.getByRole('button', { name: /^Sil$/ }).last().click();
    await p.waitForTimeout(500);
    return txt;
  }
  // At phone width the list hides while a panel is open: go back to it first (regression pass 2026-11-08).
  const back = p.getByRole('button', { name: '‹ Kvartallar' });
  if (await back.count()) {
    await back.first().click();
    await p.waitForTimeout(500);
  }
  await p.getByRole('button', { name: parcelRe }).first().click();
  await p.waitForTimeout(700);
  const panel = p.getByRole('region').filter({ has: p.getByRole('button', { name: /^Sil$/ }) }).first();
  const cards = p.locator('[aria-expanded]').filter({ hasText: /\d/ });
  if (n >= (await cards.count())) return null;
  const txt = (await cards.nth(n).innerText()).replace(/\s*\n\s*/g, ' | ');
  await cards.nth(n).click();
  await p.waitForTimeout(400);
  await p.getByRole('button', { name: /^Sil$/ }).first().click();
  await p.waitForTimeout(700);
  void panel;
  return txt;
}

try {
  const p = await open(browser, side, width);
  await p.waitForTimeout(500);
  const parcelRe = side === 'proto' ? /2-ci kvartal/ : /^2-ci kvartal$/;
  let sawBlocked = false;
  let sawPlain = false;
  for (let n = 0; n < 4 && !(sawBlocked && sawPlain); n++) {
    const row = await askDelete(p, parcelRe, n);
    if (row === null) break;
    const d = await read(p);
    if (!d) {
      show(`D${n} no dialog for`, row);
      continue;
    }
    const blocked = Boolean(d.block);
    show(`D${n} ${blocked ? 'blocked' : 'plain'} «${row.slice(0, 60)}»`, d);
    if (blocked && !sawBlocked) {
      sawBlocked = true;
      await p.getByRole('button', { name: /^Sil$/ }).last().click({ force: true });
      await p.waitForTimeout(400);
      show(`D${n} grey Sil click: toasts / open`, [await toasts(p), await dialogOpen(p)]);
      await p.keyboard.press('Escape');
      await p.waitForTimeout(300);
      show(`D${n} after Escape open`, await dialogOpen(p));
    }
    if (!blocked) sawPlain = true;
    if (await dialogOpen(p)) await p.getByRole('button', { name: /^(İmtina|Ləğv)$/ }).last().click();
    await p.waitForTimeout(400);
    if (side === 'proto') {
      await p.locator('.agri-nav', { hasText: 'Əkmələr & Mövsümlər' }).click().catch(() => {});
      await p.waitForTimeout(500);
    }
  }
} finally {
  await browser.close();
}
