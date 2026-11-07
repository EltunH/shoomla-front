// Gate A3-PR slice R (replant dialog): open the replant dialog on both sides and measure it.
// Prototype: Bağlar & Torpaq › kvartal › row detail «İTKİ TARİXÇƏSİ» (owner data): `blocked` = Quba Bağı «2-ci kvartal»
// row 3 Fuji, `open` = QA-SEZON Armud «1-ci kvartal» row 5 Konfrans. App: /plantings?parcel=f1k1&tab=history, `open` =
// Fuji (first «Yenidən əkin»), `blocked` = Rozblov (second).
import { openProto as openProtoLib, openApp } from '../../a3-sz/gate-s1/lib.mjs';
import { protoNav, protoFarm } from '../../a3-pl/gate/h.mjs';

export const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);

async function openRow(p, width, kvLabel, product, row) {
  await protoNav(p, width, 'Bağlar & Torpaq');
  const kv = p.getByText(kvLabel, { exact: true });
  for (let i = 0; i < (await kv.count()); i++) {
    const t = await kv.nth(i).evaluate((e) => {
      let n = e;
      while (n.parentElement && n.parentElement.innerText.length < 200) n = n.parentElement;
      return n.innerText;
    });
    if (t.includes(product)) {
      await kv.nth(i).click();
      break;
    }
  }
  await p.waitForTimeout(600);
  await p.locator('span', { hasText: new RegExp(`^Cərgə ${row}$`) }).first().click();
  await p.waitForTimeout(600);
}

/** Opens the page with the dialog's entry visible; returns { p, entry } where entry() is the «Yenidən əkin» locator. */
export async function openSide(browser, side, width, state, email) {
  if (side === 'app') {
    const p = await openApp(browser, width, email ?? 'sahib@shoomla.az', '/plantings?parcel=f1k1&tab=history');
    await p.waitForTimeout(800);
    const entry = () => p.getByRole('button', { name: /^Yenidən əkin$/ }).nth(state === 'blocked' ? 1 : 0);
    return { p, entry };
  }
  const p = await openProtoLib(browser, width, { email, noNav: true });
  if (state === 'blocked') await openRow(p, width, '2-ci kvartal', 'Alma', 3);
  else {
    await protoFarm(p, 'QA-SEZON');
    await openRow(p, width, '1-ci kvartal', 'Armud', 5);
  }
  const entry = () => p.getByRole('button', { name: /Yenidən əkin/ }).first();
  return { p, entry };
}

/** The open replant card with every part measured relative to the card's top-left. null when closed. */
export const measure = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.getClientRects().length > 0;
    let card = document.querySelector('[role="dialog"]');
    if (!vis(card)) {
      const ov = [...document.querySelectorAll('div')].filter((e) => {
        const c = getComputedStyle(e);
        return c.position === 'fixed' && c.backgroundColor === 'rgba(15, 23, 42, 0.44)' && e.innerText.trim();
      });
      card = ov.at(-1)?.querySelector('.agri-modal-card');
    }
    if (!vis(card)) return null;
    const cr = card.getBoundingClientRect();
    const box = (e) => {
      const r = e.getBoundingClientRect();
      return `${Math.round(r.x - cr.x)},${Math.round(r.y - cr.y)} ${Math.round(r.width)}x${Math.round(r.height)}`;
    };
    const css = (e, props) => {
      if (!e) return null;
      const c = getComputedStyle(e);
      return [box(e), ...props.map((k) => `${k}=${c[k]}`)].join(' ');
    };
    const TXT = ['fontSize', 'fontWeight', 'color', 'lineHeight'];
    const leaf = (re) =>
      [...card.querySelectorAll('*')].find(
        (e) => vis(e) && re.test(e.innerText?.trim() ?? '') && ![...e.children].some((c) => re.test(c.innerText?.trim() ?? '')),
      );
    const title = leaf(/— yenidən əkin$/);
    const header = (() => {
      let h = title;
      while (h && h.parentElement !== card && !(h.querySelector('svg, i') && h !== title)) h = h.parentElement;
      return h;
    })();
    const tile = header?.querySelector('span');
    const tileIcon = tile?.querySelector('svg');
    const info = leaf(/bağı · .* · cərgə /);
    const blocked = leaf(/^Bu cərgələrdə boş yer/);
    const blockedBox = blocked?.parentElement;
    const inputs = [...card.querySelectorAll('input')].filter(vis);
    const qtyLabel = leaf(/^Əkilən ağac sayı$/);
    const dateLabel = leaf(/^Əkin tarixi \*?$/) ?? leaf(/^Əkin tarixi/);
    const hint = leaf(/^maksimum /);
    const errs = [...card.querySelectorAll('*')].filter(
      (e) => vis(e) && /^(Maksimum .* ağac —|Əkin tarixi gələcəkdə)/.test(e.innerText?.trim() ?? '') && !e.children.length,
    );
    const note = leaf(/^İtki qeydi tarixçədə qalır/);
    const buttons = [...card.querySelectorAll('button')].filter(vis);
    const footer = buttons[0]?.parentElement;
    const sep = (e) => {
      if (!e) return null;
      const c = getComputedStyle(e);
      return `bt ${c.borderTopWidth} ${c.borderTopColor} pt ${c.paddingTop} bb ${c.borderBottomWidth} ${c.borderBottomColor} pb ${c.paddingBottom}`;
    };
    const cc = getComputedStyle(card);
    return {
      overlay: getComputedStyle(card.parentElement).backgroundColor,
      card: `${Math.round(cr.width)}x${Math.round(cr.height)} pad ${cc.paddingTop}/${cc.paddingLeft}/${cc.paddingBottom} border ${cc.borderTopWidth} radius ${cc.borderRadius} maxW ${cc.maxWidth} maxH ${cc.maxHeight} overflowY ${cc.overflowY}`,
      header: header ? `${css(header, ['gap'])} ${sep(header)}` : null,
      tile: css(tile, ['backgroundColor', 'borderRadius']),
      tileIcon: tileIcon ? `${box(tileIcon)} ${getComputedStyle(tileIcon).color}` : null,
      title: title ? `${title.innerText.trim()} | ${css(title, TXT)}` : null,
      info: info ? `${info.innerText.trim()} | ${css(info, [...TXT, 'marginBottom'])}` : null,
      blockedBox: css(blockedBox, ['backgroundColor', 'borderTopColor', 'borderRadius', 'paddingTop', 'paddingLeft', 'gap', 'marginBottom']),
      blockedIcon: blockedBox?.querySelector('svg, i') ? `${box(blockedBox.querySelector('svg, i'))} ${getComputedStyle(blockedBox.querySelector('svg, i')).color}` : null,
      blockedText: css(blocked, TXT),
      qtyLabel: css(qtyLabel, TXT),
      dateLabel: dateLabel ? `${dateLabel.innerText.trim()} | ${css(dateLabel, TXT)}` : null,
      star: (() => {
        const s = [...card.querySelectorAll('span')].find((e) => vis(e) && e.innerText.trim() === '*');
        return s ? getComputedStyle(s).color : null;
      })(),
      inputs: inputs.map(
        (i) => `${i.type}=${i.value} min=${i.min} max=${i.max} step=${i.step} ${css(i, ['paddingTop', 'paddingLeft', 'fontSize', 'color', 'borderTopColor', 'borderRadius', 'backgroundColor', 'fontVariantNumeric'])}`,
      ),
      hint: hint ? `${hint.innerText.trim()} | ${css(hint, [...TXT, 'fontVariantNumeric'])}` : null,
      errs: errs.map((e) => `${e.innerText.trim()} | ${css(e, TXT)}`),
      note: css(note, [...TXT, 'marginBottom']),
      footer: footer ? `${css(footer, ['gap', 'justifyContent'])} ${sep(footer)}` : null,
      buttons: buttons.map((b) => {
        const c = getComputedStyle(b);
        return `${b.innerText.trim()} ${box(b)} bg ${c.backgroundColor} fg ${c.color} border ${c.borderTopWidth} ${c.borderTopColor} r ${c.borderRadius} pad ${c.paddingTop}/${c.paddingLeft} ${c.fontSize}/${c.fontWeight} cursor ${c.cursor}${b.disabled ? ' disabled' : ''}${b.getAttribute('aria-disabled') ? ' aria-disabled' : ''}`;
      }),
      focus: (() => {
        const a = document.activeElement;
        return a ? `${a.tagName.toLowerCase()}${a.type ? `[${a.type}]` : ''} ${(a.innerText || a.value || '').trim().slice(0, 30)}` : null;
      })(),
    };
  });

/** Text of the visible toasts (app: sonner list items; prototype: the fixed z-index 130 box). */
export const toasts = (p) =>
  p.evaluate(() => {
    const out = [];
    for (const e of document.querySelectorAll('[data-toaster] > *')) out.push(e.innerText.replace(/\s+/g, ' ').trim());
    if (out.length) return out;
    for (const e of document.querySelectorAll('div')) {
      const c = getComputedStyle(e);
      if (c.position === 'fixed' && c.zIndex === '130' && e.innerText.trim()) out.push(e.innerText.replace(/\s+/g, ' ').trim());
    }
    return out;
  });

export const setVal = async (loc, v) => {
  await loc.fill(v);
  await loc.dispatchEvent('change');
  await loc.page().waitForTimeout(250);
};
