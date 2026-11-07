// Gate A3-PR slice D helpers: open «Əkməni sil?» on the prototype (owner data) or the app and measure every part with
// computed styles. Map: wiki/prototype/Plantings Loss Replant Logic.md §0, §4 (P:6926-6946, P:13553-13565).
import { chromium, open, show } from '../../a3-sz/gate-s1/lib.mjs';
import { protoNav, protoFarm } from '../../a3-pl/gate/h.mjs';

export { chromium, open, show, protoNav, protoFarm };

/** The delete card with every part; null when it is not open. */
export const read = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.getClientRects().length > 0;
    const card =
      document.querySelector('[role="alertdialog"], [role="dialog"]') ??
      [...document.querySelectorAll('.agri-modal-card')].filter(vis).at(-1);
    if (!vis(card)) return null;
    const box = (e) => {
      const r = e.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), b: Math.round(r.bottom) };
    };
    const css = (e, props) => {
      if (!e) return null;
      const c = getComputedStyle(e);
      const o = box(e);
      for (const k of props) o[k] = c[k];
      return o;
    };
    const TXT = ['fontSize', 'fontWeight', 'color', 'lineHeight'];
    const BOX = ['backgroundColor', 'borderTopColor', 'borderTopWidth', 'borderRadius', 'paddingTop', 'paddingLeft', 'marginBottom'];
    // Smallest visible element whose text matches; then the nearest ancestor with a background (the box).
    const leaf = (re) =>
      [...card.querySelectorAll('*')].find(
        (e) => vis(e) && re.test(e.innerText?.trim() ?? '') && ![...e.children].some((c) => re.test(c.innerText?.trim() ?? '')),
      );
    const boxOf = (e) => {
      let n = e;
      while (n && n !== card && getComputedStyle(n).backgroundColor === 'rgba(0, 0, 0, 0)') n = n.parentElement;
      return n && n !== card ? n : e;
    };
    const part = (re, withBox) => {
      const e = leaf(re);
      if (!e) return null;
      const o = { text: e.innerText.trim(), ...css(e, TXT) };
      if (withBox) o.box = css(boxOf(e), BOX);
      return o;
    };
    const overlay = card.parentElement;
    const header = card.firstElementChild;
    const footer = [...card.children].filter(vis).at(-1);
    const titleEl = leaf(/^Əkməni sil\?$/);
    const tile = header?.querySelector('span') ?? null;
    const svg = header?.querySelector('svg');
    const buttons = [...card.querySelectorAll('button')].filter(vis).map((b) => ({
      t: b.innerText.trim() || b.getAttribute('aria-label'),
      ...css(b, ['backgroundColor', 'color', 'borderTopColor', 'borderTopWidth', 'cursor', 'minHeight', 'fontSize', 'fontWeight', 'borderRadius', 'paddingLeft', 'paddingTop']),
      disabled: b.disabled,
      ariaDisabled: b.getAttribute('aria-disabled'),
    }));
    const a = document.activeElement;
    return {
      overlay: css(overlay, ['backgroundColor', 'paddingTop', 'paddingLeft', 'zIndex', 'position']),
      card: css(card, ['maxWidth', 'paddingTop', 'paddingLeft', 'borderTopWidth', 'borderBottomWidth', 'borderRadius', 'maxHeight', 'overflowY', 'backgroundColor']),
      header: css(header, ['borderBottomColor', 'borderBottomWidth', 'paddingBottom', 'marginBottom', 'columnGap', 'position', 'top']),
      tile: css(tile, ['backgroundColor', 'borderRadius']),
      icon: svg ? { ...css(svg, ['color']) } : null,
      title: titleEl ? { text: titleEl.innerText.trim(), ...css(titleEl, TXT) } : null,
      label: part(/əkməsi — .* silinəcək/, false),
      block: part(/^Bu əkmədən sonra/, true),
      seasons: part(/mövsüm qeydi bu əkməyə/, true),
      audit: part(/^Silinmə Audit jurnalına/, false),
      skeleton: Boolean(card.querySelector('[class*="animate-pulse"]')),
      footer: css(footer, ['borderTopColor', 'borderTopWidth', 'paddingTop', 'columnGap', 'justifyContent', 'position', 'bottom']),
      buttons,
      focus: a ? `${a.tagName.toLowerCase()} ${(a.innerText || '').trim().slice(0, 20)}` : null,
    };
  });

/** Toast texts outside the card. */
export const toasts = (p) =>
  p.evaluate(() => {
    const out = new Set();
    for (const e of document.querySelectorAll('[data-toaster] *, div')) {
      if (!e.getClientRects().length || e.closest('[role="dialog"], [role="alertdialog"], .agri-modal-card')) continue;
      const c = getComputedStyle(e);
      const inToaster = e.closest('[data-toaster]');
      const protoToast = c.position === 'fixed' && c.zIndex === '130';
      if ((inToaster && e.parentElement === inToaster) || protoToast) out.add(e.innerText.trim().replace(/\s+/g, ' ').slice(0, 90));
    }
    return [...out];
  });

/** Əkmələr → parcel (first row matching parcelRe) → expand planting n → «Sil». Returns the planting row text or null. */
export async function askDelete(p, side, parcelRe, n) {
  if (side === 'proto') {
    const members = p.locator('[data-screen-label="Kvartal detalı"] .agri-row');
    if (!(await members.count())) {
      await p.locator('.agri-row').filter({ hasText: parcelRe }).first().click();
      await p.waitForTimeout(600);
    }
    if (n >= (await members.count())) return null;
    const txt = (await members.nth(n).innerText()).replace(/\s*\n\s*/g, ' | ');
    if (!(await p.getByRole('button', { name: /^Sil$/ }).count())) await members.nth(n).click();
    await p.waitForTimeout(400);
    await p.getByRole('button', { name: /^Sil$/ }).last().click();
    await p.waitForTimeout(500);
    return txt;
  }
  const panelOpen = await p.locator('[aria-expanded]').filter({ hasText: /\d/ }).count();
  if (!panelOpen) {
    await p.getByRole('button', { name: parcelRe }).first().click();
    await p.waitForTimeout(700);
  }
  const cards = p.locator('[aria-expanded]').filter({ hasText: /\d/ });
  if (n >= (await cards.count())) return null;
  const txt = (await cards.nth(n).innerText()).replace(/\s*\n\s*/g, ' | ');
  if ((await cards.nth(n).getAttribute('aria-expanded')) !== 'true') await cards.nth(n).click();
  await p.waitForTimeout(400);
  const del = cards.nth(n).locator('xpath=ancestor::li[1]').getByRole('button', { name: /^Sil$/ });
  if (!(await del.count())) return `${txt} (no Sil)`;
  await del.click();
  await p.waitForTimeout(900);
  return txt;
}

export const isOpen = async (p) => Boolean(await read(p));
