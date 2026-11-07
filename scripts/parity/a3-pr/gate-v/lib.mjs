// Gate A3-PR slice V (loss void dialog): open the void dialog on both sides and measure it.
// Prototype: Bağlar & Torpaq › QA-SEZON Armud «1-ci kvartal» › row 5 «İTKİ TARİXÇƏSİ» (owner data, loss 40 Konfrans).
// App: /plantings?parcel=f1k1&tab=history, trash icon n (0 = Fuji 150, 1 = Rozblov 20).
import { openProto as openProtoLib, openApp } from '../../a3-sz/gate-s1/lib.mjs';
import { protoNav, protoFarm } from '../../a3-pl/gate/h.mjs';

export const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
export const TRASH = 'Yanlış yazılmış itki qeydini sil — canlı say geri qayıdır, audit izi qalır';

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

/** Opens the page with the trash entry visible; returns { p, entry } where entry(n) is the trash locator. */
export async function openSide(browser, side, width, email) {
  if (side === 'app') {
    const p = await openApp(browser, width, email ?? 'sahib@shoomla.az', '/plantings?parcel=f1k1&tab=history');
    await p.waitForTimeout(800);
    const entry = (n = 0) => p.locator(`button[title="${TRASH}"]`).nth(n);
    return { p, entry };
  }
  const p = await openProtoLib(browser, width, { email, noNav: true });
  await protoFarm(p, 'QA-SEZON');
  await openRow(p, width, '1-ci kvartal', 'Armud', 5);
  const entry = (n = 0) => p.locator(`button[title="${TRASH}"]`).nth(n);
  return { p, entry };
}

/** The trash buttons of the page, measured. */
export const trashes = (p) =>
  p.evaluate((title) => {
    return [...document.querySelectorAll(`button[title="${title}"]`)]
      .filter((b) => b.getClientRects().length)
      .map((b) => {
        const c = getComputedStyle(b);
        const r = b.getBoundingClientRect();
        const i = b.querySelector('svg, i');
        const ir = i?.getBoundingClientRect();
        return `${Math.round(r.width)}x${Math.round(r.height)} bg ${c.backgroundColor} border ${c.borderTopWidth} ${c.borderTopColor} r ${c.borderRadius} pad ${c.paddingTop}/${c.paddingLeft} cursor ${c.cursor} icon ${ir ? `${Math.round(ir.width)}x${Math.round(ir.height)} ${getComputedStyle(i).color}` : '-'} aria ${b.getAttribute('aria-label')} line «${(b.parentElement.innerText || '').replace(/\s+/g, ' ').trim()}»`;
      });
  }, TRASH);

/** The open void card with every part measured relative to the card's top-left. null when closed. */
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
    const TXT = ['fontSize', 'fontWeight', 'color', 'lineHeight', 'fontVariantNumeric'];
    const leaf = (re) =>
      [...card.querySelectorAll('*')].find(
        (e) => vis(e) && re.test(e.innerText?.trim() ?? '') && ![...e.children].some((c) => re.test(c.innerText?.trim() ?? '')),
      );
    const title = leaf(/^İtki qeydi ləğv edilsin\?$/);
    const line = leaf(/^−\d/);
    const text = leaf(/^Yanlış yazılmış qeydlər üçündür/);
    const label = leaf(/^Səbəb \*$/);
    const star = [...card.querySelectorAll('span')].find((e) => vis(e) && e.innerText.trim() === '*');
    const input = [...card.querySelectorAll('input')].find(vis);
    const buttons = [...card.querySelectorAll('button')].filter(vis);
    const footer = buttons.find((b) => b.innerText.trim() === 'İmtina')?.parentElement;
    let header = title;
    while (header && header.parentElement !== card) header = header.parentElement;
    const sep = (e) => {
      if (!e) return null;
      const c = getComputedStyle(e);
      return `bt ${c.borderTopWidth} ${c.borderTopColor} pt ${c.paddingTop} bb ${c.borderBottomWidth} ${c.borderBottomColor} pb ${c.paddingBottom} pos ${c.position}`;
    };
    const cc = getComputedStyle(card);
    return {
      overlay: `${getComputedStyle(card.parentElement).backgroundColor} z ${getComputedStyle(card.parentElement).zIndex}`,
      card: `${Math.round(cr.width)}x${Math.round(cr.height)} pad ${cc.paddingTop}/${cc.paddingLeft}/${cc.paddingBottom} border ${cc.borderTopWidth} radius ${cc.borderRadius} maxW ${cc.maxWidth}`,
      header: header ? `${box(header)} ${sep(header)}` : null,
      title: title ? `${css(title, TXT)}` : null,
      line: line ? `${line.innerText.trim()} | ${css(line, [...TXT, 'marginBottom'])}` : null,
      text: text ? `${css(text, [...TXT, 'marginBottom'])}` : null,
      label: label ? `${css(label, TXT)}` : null,
      star: star ? getComputedStyle(star).color : null,
      input: input
        ? `type=${input.type} value=«${input.value}» ph=«${input.placeholder}» ${css(input, ['paddingTop', 'paddingLeft', 'fontSize', 'color', 'borderTopColor', 'borderRadius', 'backgroundColor', 'minHeight', 'outlineStyle'])}`
        : null,
      footer: footer ? `${css(footer, ['gap', 'justifyContent'])} ${sep(footer)}` : null,
      buttons: buttons.map((b) => {
        const c = getComputedStyle(b);
        return `${b.innerText.trim() || b.getAttribute('aria-label')} ${box(b)} bg ${c.backgroundColor} fg ${c.color} border ${c.borderTopWidth} ${c.borderTopColor} r ${c.borderRadius} pad ${c.paddingTop}/${c.paddingLeft} ${c.fontSize}/${c.fontWeight} cursor ${c.cursor}${b.disabled ? ' disabled' : ''}`;
      }),
      focus: (() => {
        const a = document.activeElement;
        return a ? `${a.tagName.toLowerCase()}${a.type ? `[${a.type}]` : ''} ${(a.innerText || a.value || a.getAttribute('aria-label') || '').trim().slice(0, 30)}` : null;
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
