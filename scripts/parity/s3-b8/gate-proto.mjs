// S3 B8a gate round 1, prototype side: the edge set of the sale lot block «Lotdan götür» (R-43) on the owner data.
// Parts: toggle (switch prefill, off/on keep), sort (sort change with lines), forced (QA-Aport), choice (Golden),
// nolot (a line without a lot), save (2.5 kq from LT-001, then the remainder on the next sale), roles.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b8/gate-proto.mjs [width] [part]
import { chromium, openFin, modal, show, toasts, LOGINS, finTab } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'toggle';
const browser = await chromium.launch();

const body = (p) => p.locator('.agri-drawer-body');
const inp = (p, ph) => body(p).locator(`input[placeholder="${ph}"]`);
const ddPick = async (p, t) => {
  const got = await p.evaluate((t) => {
    const box = [...document.querySelectorAll('.agri-drawer-body [data-selbox] div')].find((d) => getComputedStyle(d).overflowY === 'auto');
    const c = box && [...box.children].find((x) => x.innerText.trim().startsWith(t));
    if (c) c.click();
    return c ? c.innerText.trim() : null;
  }, t);
  await p.waitForTimeout(400);
  return got;
};
const openDrawer = async (p) => { await p.getByRole('button', { name: /Yeni gəlir/ }).first().click(); await p.waitForTimeout(600); };
const pickSort = async (p, label) => { await inp(p, 'sort axtar…').fill(''); await inp(p, 'sort axtar…').click(); await p.waitForTimeout(250); return ddPick(p, label); };
const sw = (p) => body(p).getByText(/^Lotdan götür \(saxlama lotu\)/);
const qty = (p) => body(p).locator('input[placeholder="0"]').first();
const lq = (p) => body(p).locator('input[placeholder="kq"]');
const state = async (p) => {
  const m = await modal(p);
  return {
    text: (m?.text ?? []).filter((x) => /lot|Lot|LT-|ÇOXDUR|Bölgü|R-43|Öz yığımı|əkilir|əkilmir|qalıq|anbardan|Bu sezon/.test(x) && !/kassası/.test(x)),
    lots: await body(p).locator('select').evaluateAll((ss) => ss.filter((s) => [...s.options].some((o) => o.text === '— lot seç')).map((s) => s.value)),
    kq: await lq(p).evaluateAll((ii) => ii.map((i) => i.value)),
    save: m?.buttons.at(-1),
  };
};
const fill = async (p, loc, v) => { await loc.fill(v); await p.waitForTimeout(350); };
const open = async (email = LOGINS.sahib) => { const p = await openFin(browser, width, { email, tab: 'Gəlir' }); return p; };

try {
  if (part === 'toggle') {
    const p = await open();
    await openDrawer(p);
    await pickSort(p, 'Fuji');
    await fill(p, qty(p), '50');
    await sw(p).click(); await p.waitForTimeout(400);
    show('T1 qty 50 then switch on (fresh)', await state(p));
    await fill(p, lq(p).first(), '20');
    await sw(p).click(); await p.waitForTimeout(400);
    show('T2 switch off', await state(p));
    await sw(p).click(); await p.waitForTimeout(400);
    show('T3 switch on again', await state(p));
    await sw(p).dblclick(); await p.waitForTimeout(400);
    show('T4 switch double click', await state(p));
    if (!(await lq(p).count())) { await sw(p).click(); await p.waitForTimeout(400); }
    const add = body(p).getByText('Lot sətri', { exact: false }).first();
    await add.dblclick(); await p.waitForTimeout(400);
    show('T5 «Lot sətri» double click', await state(p));
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    show('T6 Escape', { open: !!(await modal(p)), ...(await state(p)) });
    await fill(p, qty(p), '');
    show('T7 sale qty emptied', await state(p));
    await fill(p, qty(p), '0');
    show('T8 sale qty 0', await state(p));
    await fill(p, lq(p).first(), '-5');
    show('T9 line -5', await state(p));
    const st = await body(p).evaluate((b) => {
      const s = [...b.querySelectorAll('select')].find((x) => [...x.options].some((o) => o.text === '— lot seç'));
      const row = s.parentElement;
      const r = (e) => { const q = e.getBoundingClientRect(); return `${Math.round(q.x)},${Math.round(q.y)} ${Math.round(q.width)}x${Math.round(q.height)}`; };
      const cs = (e, k) => k.map((x) => getComputedStyle(e)[x]).join(' ');
      return {
        row: [...row.children].map((c) => `${c.tagName} ${r(c)} ${cs(c, ['fontSize', 'fontWeight', 'color', 'padding', 'borderRadius', 'borderTopColor', 'backgroundColor'])}`),
        add: (() => { const a = [...b.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Lot sətri'); return a ? `${r(a)} ${cs(a, ['fontSize', 'fontWeight', 'color', 'padding', 'borderRadius', 'borderTopColor'])} svg=${!!a.querySelector('svg')}` : null; })(),
        help: (() => { const h = [...b.querySelectorAll('div')].find((x) => x.innerText.startsWith('Satış bir neçə lotdan') && x.children.length === 0); return h ? `${r(h)} ${cs(h, ['fontSize', 'color', 'marginTop'])}` : null; })(),
        swRow: (() => { const t = [...b.querySelectorAll('span')].find((x) => x.innerText.startsWith('Lotdan götür (saxlama')); return t ? `${r(t)} ${cs(t, ['fontSize', 'fontWeight', 'color', 'lineHeight'])}` : null; })(),
        docW: document.documentElement.scrollWidth,
      };
    });
    show('T10 styles', st);
    await p.context().close();
  }
  if (part === 'sort') {
    const p = await open();
    await openDrawer(p);
    await pickSort(p, 'Fuji');
    await fill(p, qty(p), '50');
    await sw(p).click(); await p.waitForTimeout(400);
    await fill(p, lq(p).first(), '20');
    show('S1 Fuji on, line 20', await state(p));
    await pickSort(p, 'Golden');
    show('S2 then sort Golden', await state(p));
    await pickSort(p, 'Gala');
    show('S3 then sort Gala (no lots)', await state(p));
    await pickSort(p, 'Fuji');
    show('S4 back to Fuji', await state(p));
    await p.context().close();
  }
  if (part === 'forced') {
    const p = await open();
    await openDrawer(p);
    await pickSort(p, 'QA-Aport');
    show('F0 picked', await state(p));
    await fill(p, qty(p), '30');
    show('F1 qty 30', await state(p));
    await fill(p, qty(p), '80');
    show('F2 qty 80', await state(p));
    await body(p).locator('button[title="Sətri sil"]').first().click(); await p.waitForTimeout(400);
    show('F3 × the only line', await state(p));
    await fill(p, lq(p).first(), '20');
    show('F4 line 20 of 80', await state(p));
    const add = body(p).getByText('Lot sətri', { exact: false }).first();
    await add.click(); await p.waitForTimeout(300);
    const s = body(p).locator('select').filter({ hasText: '— lot seç' });
    await s.nth(1).selectOption({ index: 1 }); await p.waitForTimeout(400);
    show('F5 same lot twice', await state(p));
    await p.context().close();
  }
  if (part === 'choice') {
    const p = await open();
    await openDrawer(p);
    await pickSort(p, 'Golden');
    show('C0 picked', await state(p));
    await fill(p, qty(p), '150');
    await body(p).getByRole('button', { name: 'Lotdan', exact: true }).click(); await p.waitForTimeout(400);
    show('C1 Lotdan, qty 150', await state(p));
    const s = body(p).locator('select').filter({ hasText: '— lot seç' });
    show('C1b options', await s.first().evaluate((x) => [...x.options].map((o) => o.text)));
    await body(p).getByRole('button', { name: 'Öz yığımı', exact: true }).click(); await p.waitForTimeout(400);
    show('C2 Öz yığımı', await state(p));
    await body(p).getByRole('button', { name: 'Lotdan', exact: true }).click(); await p.waitForTimeout(400);
    await body(p).locator('button[title="Sətri sil"]').first().click(); await p.waitForTimeout(400);
    show('C3 Lotdan then × the line', await state(p));
    const st = await body(p).evaluate((b) => {
      const btn = [...b.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Öz yığımı');
      const box = btn.parentElement.parentElement;
      const r = (e) => { const q = e.getBoundingClientRect(); return `${Math.round(q.width)}x${Math.round(q.height)}`; };
      const c = getComputedStyle(box), cb = getComputedStyle(btn.parentElement), t = getComputedStyle(box.children[0]);
      return { box: `${r(box)} ${c.padding} ${c.borderRadius} ${c.backgroundColor} ${c.borderTopColor} gap ${c.gap}`, row: `gap ${cb.gap}`, btn: `${r(btn)} ${getComputedStyle(btn).fontSize}`, text: `${t.fontSize} ${t.color} ${t.lineHeight}` };
    });
    show('C4 styles', st);
    await p.context().close();
  }
  if (part === 'nolot') {
    const p = await open();
    await openDrawer(p);
    await pickSort(p, 'Fuji');
    await fill(p, qty(p), '50');
    await sw(p).click(); await p.waitForTimeout(400);
    await body(p).getByText('Lot sətri', { exact: false }).first().click(); await p.waitForTimeout(300);
    await fill(p, lq(p).nth(1), '10');
    show('N1 second line no lot, kq 10', await state(p));
    const s = body(p).locator('select').filter({ hasText: '— lot seç' });
    await s.first().selectOption(''); await p.waitForTimeout(300);
    show('N2 first line lot cleared', await state(p));
    await fill(p, lq(p).first(), '0');
    await s.first().selectOption({ index: 1 }); await p.waitForTimeout(300);
    show('N3 first line kq 0 then lot picked (refill?)', await state(p));
    await p.context().close();
  }
  if (part === 'save') {
    const p = await open();
    await openDrawer(p);
    await pickSort(p, 'Fuji');
    await fill(p, qty(p), '10');
    await fill(p, body(p).locator('input[placeholder="0.00"]').first(), '2');
    await sw(p).click(); await p.waitForTimeout(400);
    await fill(p, lq(p).first(), '2.5');
    await inp(p, 'müştəri axtar və ya yeni ad yaz…').click(); await p.waitForTimeout(300);
    show('V0 customer', await p.evaluate(() => {
      const box = [...document.querySelectorAll('.agri-drawer-body [data-selbox] div')].find((d) => getComputedStyle(d).overflowY === 'auto');
      const c = box && box.children[0]; if (c) c.click(); return c?.innerText.trim();
    }));
    await p.waitForTimeout(300);
    await inp(p, 'işçi axtar…').click(); await p.waitForTimeout(300);
    show('V0 receiver', await ddPick(p, 'Elçin'));
    show('V1 before save', await state(p));
    await body(p).locator('..').getByText('Gəliri qeyd et').last().click(); await p.waitForTimeout(500);
    show('V2 toast', await toasts(p));
    await finTab(p, 'Saxlama lotları');
    show('V2b lot list', await p.evaluate(() => [...document.querySelectorAll('tr')].map((r) => r.innerText.replace(/\s+/g, ' ').trim()).filter((t) => /LT-0/.test(t))));
    await finTab(p, 'Gəlir');
    await openDrawer(p);
    await pickSort(p, 'Fuji');
    await sw(p).click(); await p.waitForTimeout(400);
    show('V3 next sale, Fuji on', await state(p));
    await fill(p, qty(p), '1000');
    await fill(p, lq(p).first(), '797.5');
    show('V4 line 797.5 (the rest)', await state(p));
    await fill(p, lq(p).first(), '798');
    show('V5 line 798', await state(p));
    await p.context().close();
  }
  if (part === 'roles') {
    for (const [k, email] of Object.entries({ muhasib: LOGINS.muhasib, baxis: LOGINS.baxis, operator: LOGINS.operator })) {
      const p = await open(email);
      const btn = p.getByRole('button', { name: /Yeni gəlir/ });
      show(`R ${k}`, { url: p.url(), newIncome: await btn.count(), nav: await p.locator('.agri-nav', { hasText: 'Maliyyə' }).count() });
      await p.context().close();
    }
  }
} finally {
  await browser.close();
}
