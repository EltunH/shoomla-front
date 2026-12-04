// Group NT slice NT1 (docs/inventory/drafts/nt-gate-nits.md NT-1, NT-10, NT-11): live prototype measurements with the
// owner data. Read only in the owner's real data (a throw-away browser context; nothing is saved).
//   pick   - NT-1: Tara «Yeni tara qəbzi» › alış › «Təchizatçı» picker (P:6255, mkSel P:7767-7782) typed «zzz».
//   banner - NT-10: the read-only banner (P:285-287) on every module a Baxış user opens: frame, icon, gaps around it.
//   modal  - NT-11: confirm cards (`.agri-modal-card`): each direct child's box, margins, paddings, border-bottom.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/nt/nt1-proto.mjs [width] [part] > scripts/parity/nt/out/nt1-proto-<part>-<width>.txt
import { chromium, LOGINS, openAs, nav, navs, show, wait } from '../s3-lf/lf-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const browser = await chromium.launch();
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };

/** Box, margins, paddings and every border side of an element. */
const box = (el) => {
  if (!el) return null;
  const c = getComputedStyle(el), r = el.getBoundingClientRect();
  return {
    tag: el.tagName.toLowerCase(),
    t: (el.innerText || el.placeholder || '').trim().replace(/\n/g, ' | ').slice(0, 60),
    box: `${Math.round(r.x)},${Math.round(r.y * 10) / 10} ${Math.round(r.width)}x${Math.round(r.height * 10) / 10}`,
    pad: c.padding, mar: c.margin, bt: `${c.borderTopWidth} ${c.borderTopColor}`, bb: `${c.borderBottomWidth} ${c.borderBottomColor}`,
    bs: `${c.borderLeftWidth} ${c.borderLeftColor}`, bg: c.backgroundColor, rad: c.borderTopLeftRadius, fs: c.fontSize,
    col: c.color, ai: c.alignItems, gap: c.gap, lh: c.lineHeight, disp: c.display,
  };
};
const defBox = (p) => p.evaluate((src) => { window.__B = new Function(`return ${src}`)(); }, box.toString());

/** The top modal card: the card and each direct child. */
const card = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.getBoundingClientRect().width > 0).at(-1);
    if (!c) return null;
    const kids = [...c.children].map((k, i) => {
      const prev = c.children[i - 1];
      const gap = prev ? Math.round((k.getBoundingClientRect().y - prev.getBoundingClientRect().bottom) * 10) / 10 : null;
      return { gapAbove: gap, ...__B(k) };
    });
    const cs = getComputedStyle(c);
    return { card: { ...__B(c), borderTop: cs.borderTopWidth, borderBottom: cs.borderBottomWidth }, kids };
  });

if (part === 'all' || part === 'pick') {
  await step('NT-1 pick', async () => {
    const p = await openAs(browser, width);
    await defBox(p);
    await nav(p, width, 'Materiallar');
    await p.getByRole('button', { name: /^Tara$/ }).first().click(); await wait(p, 800);
    await p.getByRole('button', { name: /Yeni tara qəbzi/ }).click(); await wait(p, 500);
    const kind = p.locator('div.agri-modal-card').last().locator('select').first();
    show('P kinds', await kind.locator('option').allInnerTexts());
    await kind.selectOption('alis'); await wait(p, 400);
    const ok = await p.evaluate(() => {
      const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
      const l = [...c.querySelectorAll('label')].find((x) => x.innerText.trim().startsWith('Təchizatçı'));
      if (!l) return false;
      l.parentElement.setAttribute('data-pw', 'sup');
      return true;
    });
    show('P supplier label found', ok);
    const input = p.locator('[data-pw="sup"] input').first();
    await input.click(); await wait(p, 300);
    const list = () => p.evaluate(() => {
      const sb = document.querySelector('[data-pw="sup"] [data-selbox]');
      const dd = sb && [...sb.children].find((e) => e.tagName === 'DIV');
      return dd ? { rows: [...dd.children].map((e) => (e.innerText || '').trim().replace(/\n/g, ' | ')).slice(0, 8), last: __B(dd.lastElementChild) } : null;
    });
    show('P open, empty query', await list());
    await input.fill('zzz'); await input.dispatchEvent('change'); await wait(p, 400);
    show('P typed «zzz»: dropdown children', await list());
    await input.fill('z'); await input.dispatchEvent('change'); await wait(p, 400);
    show('P typed «z» (1 char, no hit?)', await list());
    await p.context().close();
  });
}

if (part === 'all' || part === 'banner') {
  await step('NT-10 banner', async () => {
    const p = await openAs(browser, width, LOGINS.qaBaxis);
    await defBox(p);
    const items = (await navs(p)).map((t) => t.trim()).filter(Boolean);
    show('B navs', items);
    for (const label of items) {
      await step(`B ${label}`, async () => {
        await nav(p, width, label);
        const r = await p.evaluate(() => {
          const span = [...document.querySelectorAll('span')].find((e) => e.offsetParent && e.innerText.trim().startsWith('Bu modulda rolunuz yalnız baxışdır'));
          if (!span) return null;
          const b = span.parentElement;
          const prev = b.closest('sc-if')?.previousElementSibling ?? b.previousElementSibling;
          const next = (b.closest('sc-if') ?? b).nextElementSibling;
          const rb = b.getBoundingClientRect();
          const visibleTitle = [...document.querySelectorAll('main *')].filter((e) => e.offsetParent && e.children.length === 0 && e.getBoundingClientRect().bottom <= rb.top && (e.innerText || '').trim()).at(-1);
          return {
            banner: __B(b), icon: __B(b.querySelector('svg')), iconCol: getComputedStyle(b.querySelector('svg')).color, text: __B(span),
            textAbove: visibleTitle ? { t: visibleTitle.innerText.trim().slice(0, 40), bottom: Math.round(visibleTitle.getBoundingClientRect().bottom) } : null,
            gapToPrev: prev ? Math.round(rb.top - prev.getBoundingClientRect().bottom) : null,
            nextTop: next ? { t: (next.innerText || '').trim().slice(0, 40), gap: Math.round(next.getBoundingClientRect().top - rb.bottom) } : null,
          };
        });
        show(`B ${label}`, r);
      });
    }
    await p.context().close();
  });
}

if (part === 'all' || part === 'modal') {
  await step('NT-11 modal', async () => {
    const p = await openAs(browser, width);
    await defBox(p);
    await step('M1 «Tövsiyə görülüb?»', async () => {
      await nav(p, width, 'Aqronomluq');
      const btn = p.locator('main button', { hasText: /^Görülüb$/ }).first();
      show('M1 open tasks with «Görülüb»', await p.locator('main button', { hasText: /^Görülüb$/ }).count());
      await btn.click(); await wait(p, 500);
      show('M1 card', await card(p));
      await p.keyboard.press('Escape'); await wait(p, 200);
      if (await p.locator('.agri-modal-card').count()) { await p.locator('.agri-modal-card button', { hasText: 'İmtina' }).click(); await wait(p, 300); }
    });
    await step('M2 Tara type «… silinsin?»', async () => {
      await nav(p, width, 'Materiallar');
      await p.getByRole('button', { name: /^Tara$/ }).first().click(); await wait(p, 800);
      const del = p.locator('main :is(button, div, span):has(> svg.lucide-trash-2)');
      show('M2 delete buttons', await del.count());
      await del.first().click(); await wait(p, 500);
      show('M2 card', await card(p));
      const cancel = p.locator('.agri-modal-card button', { hasText: 'İmtina' });
      if (await cancel.count()) { await cancel.last().click(); await wait(p, 300); }
    });
    await step('M3 Qeydiyyat delete «Silinsin?»', async () => {
      await nav(p, width, 'Qeydiyyat');
      const del = p.locator('main :is(button, div, span):has(> svg.lucide-trash-2)');
      show('M3 delete buttons', await del.count());
      await del.first().click(); await wait(p, 500);
      show('M3 card', await card(p));
    });
    await p.context().close();
  });
}
await browser.close();
