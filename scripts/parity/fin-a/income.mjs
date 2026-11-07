// M4 part A: Maliyyə › Gəlir view and the «Yeni gəlir» drawer on the prototype, with the owner's data.
// Maps: wiki/prototype/Finance Income Logic.md, wiki/prototype/Finance Income Drawer Logic.md.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fin-a/income.mjs proto [width] [view|drawer|lots|roles|save|all]
import { chromium, openFin, finFarm, modal, toasts, show, st, LOGINS } from './lib.mjs';

const width = Number(process.argv[3] ?? 1280);
const part = process.argv[4] ?? 'all';
const on = (k) => part === 'all' || part === k;
const browser = await chromium.launch();
const lines = (t) => t.split('\n').map((x) => x.trim()).filter(Boolean);

/** Gəlir view: every card's text, the filter options, the table head and the first rows. */
async function readView(p, tag) {
  const v = p.locator('.agri-view').nth(1);
  const cards = await v.evaluate((root) =>
    [...root.children].map((c) => ({ text: c.innerText.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 24), radius: getComputedStyle(c).borderRadius, padding: getComputedStyle(c).padding })),
  );
  show(`${tag} cards`, cards.map((c) => [c.radius, c.padding, c.text.slice(0, 18)]));
  const sel = await v.locator('select').evaluateAll((ss) => ss.map((s) => [...s.options].map((o) => o.text)));
  show(`${tag} filter selects`, sel);
  show(`${tag} head`, await v.locator('thead th').allInnerTexts());
  const rows = await v.locator('tbody tr').evaluateAll((rs) => rs.slice(0, 4).map((r) => ({ t: r.innerText.replace(/\n+/g, ' | '), deco: getComputedStyle(r).textDecorationLine, op: getComputedStyle(r).opacity, btns: [...r.querySelectorAll('button')].map((b) => b.title) })));
  show(`${tag} rows (${await v.locator('tbody tr').count()})`, rows);
  const voidRow = v.locator('tbody tr', { hasText: 'GS-002' });
  if (await voidRow.count()) show(`${tag} void row GS-002`, await voidRow.evaluate((r) => ({ t: r.innerText.replace(/\n+/g, ' | '), deco: getComputedStyle(r).textDecorationLine, op: getComputedStyle(r).opacity, btns: [...r.querySelectorAll('button')].map((b) => b.title) })));
}

/** The drawer body text and the save button style. */
async function drawer(p, tag, filter) {
  const d = await modal(p);
  const t = d ? d.text : null;
  show(tag, filter && t ? t.filter((x) => filter.test(x)) : t);
  const b = p.getByRole('button', { name: /^Gəliri qeyd et$/ });
  if (await b.count()) show(`${tag} save`, await st(b, ['backgroundColor', 'cursor']));
}
const body = (p) => p.locator('.agri-drawer-body');
const inp = (p, ph) => body(p).locator(`input[placeholder="${ph}"]`);
async function openDrawer(p) {
  await p.getByRole('button', { name: /Yeni gəlir/ }).first().click();
  await p.waitForTimeout(600);
}
/** Items of the open search-picker dropdown in the drawer (last child may be the sticky «+ …» add row). */
const ddItems = (p) =>
  p.evaluate(() => {
    const box = [...document.querySelectorAll('.agri-drawer-body [data-selbox] div')].find((d) => getComputedStyle(d).overflowY === 'auto');
    return box ? [...box.children].map((c) => c.innerText.trim()) : [];
  });
/** Click the dropdown item whose text starts with `t`. */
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
async function pickSort(p, q) {
  await inp(p, 'sort axtar…').click();
  await p.waitForTimeout(250);
  if (q) await inp(p, 'sort axtar…').fill(q);
  await p.waitForTimeout(250);
  return ddItems(p);
}
const clickItem = (p, text) => ddPick(p, text);

try {
  if (on('view')) {
    const p = await openFin(browser, width, { tab: 'Gəlir' });
    show('header', lines(await p.locator('main').first().innerText()).slice(0, 4));
    await readView(p, 'V1 Quba');
    show('strip styles', {
      title: await st(p.getByText('Satış xülasəsi (təsdiqlənmiş)'), ['fontSize', 'fontWeight']),
      margin: await st(p.getByText('Xalis marja').locator('xpath=..'), ['backgroundColor', 'borderTopColor', 'borderRadius', 'padding']),
    });
    const q = p.locator('input[placeholder="axtar: məhsul, müştəri, partiya, məbləğ…"]');
    for (const v of ['GS-01', 'xyz-none', '1500']) {
      await q.fill(v);
      await p.waitForTimeout(400);
      show(`F search «${v}»`, { chip: await p.getByText(/qeyd$/).filter({ hasText: '/' }).first().innerText().catch(() => null), rows: await p.locator('.agri-view tbody tr').count() });
    }
    await p.getByRole('button', { name: 'Təmizlə' }).click();
    await p.waitForTimeout(300);
    show('F after Təmizlə chip shown', await p.getByRole('button', { name: 'Təmizlə' }).count());
    const from = p.locator('.agri-view input[type="date"]').first();
    const to = p.locator('.agri-view input[type="date"]').nth(1);
    await from.fill('2026-09-01'); await to.fill('2026-08-01');
    await p.waitForTimeout(400);
    show('F reversed range', { rows: await p.locator('.agri-view tbody tr').count(), chip: await p.getByText(/ qeyd$/).first().innerText().catch(() => null) });
    await p.getByRole('button', { name: 'Təmizlə' }).click();
    await p.waitForTimeout(300);
    // Sort: click «Məbləğ» twice.
    const th = p.locator('.agri-view thead th', { hasText: 'Məbləğ' });
    await th.click(); await p.waitForTimeout(300);
    show('sort 1', [await th.innerText(), (await p.locator('.agri-view tbody tr').first().innerText()).replace(/\n+/g, ' | ')]);
    await th.click(); await p.waitForTimeout(300);
    show('sort 2', [await th.innerText(), (await p.locator('.agri-view tbody tr').first().innerText()).replace(/\n+/g, ' | ')]);
    await th.click(); await p.waitForTimeout(300);
    show('sort 3', await th.innerText());
    show('th style', await st(th, ['fontSize', 'fontWeight', 'color', 'width', 'textTransform']));
    // Eye opens the record detail; × opens the void modal (only the titles here).
    const eye = p.locator('.agri-view tbody button[title="Ətraflı bax"]').first();
    if (await eye.count()) { await eye.click(); await p.waitForTimeout(500); show('eye → modal', (await modal(p))?.text.slice(0, 3)); await p.keyboard.press('Escape'); await p.waitForTimeout(300); show('eye modal after Escape', !!(await modal(p))); }
    await p.context().close();
    for (const farm of ['Bütün bağlar', 'QA-SEZON', 'Test']) {
      const p2 = await openFin(browser, width, { tab: 'Gəlir', farm });
      await readView(p2, `V1 ${farm}`);
      await p2.context().close();
    }
  }

  if (on('drawer')) {
    const p = await openFin(browser, width, { tab: 'Gəlir' });
    await openDrawer(p);
    await drawer(p, 'D0 open');
    show('D0 drawer panel', await st(p.locator('.agri-drawer-body').locator('xpath=..'), ['width', 'backgroundColor']));
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    show('D0 after Escape open', !!(await modal(p)));
    await p.mouse.click(5, 400); await p.waitForTimeout(300);
    show('D0 after outside click open', !!(await modal(p)));
    show('D1 sort items', await pickSort(p));
    await clickItem(p, 'Golden — Alma');
    await drawer(p, 'D1 after Golden', /Bu sezon|lot|Lot|Öz yığımı|əkilir/);
    await body(p).getByRole('button', { name: 'Öz yığımı' }).click(); await p.waitForTimeout(250);
    show('D1 Öz yığımı style', await st(body(p).getByRole('button', { name: 'Öz yığımı' }), ['backgroundColor', 'color', 'borderTopColor', 'minHeight']));
    const qty = body(p).locator('input[placeholder="0"]');
    const price = body(p).locator('input[placeholder="0.00"]').first();
    for (const [q, pr] of [['0', '1'], ['-5', '1'], ['2.5', '1.2'], ['1234.5', '1'], ['99999', '0.5']]) {
      await qty.fill(q); await price.fill(pr); await p.waitForTimeout(300);
      const amt = await body(p).locator('.tnum').filter({ hasText: /₼|^—$/ }).first().innerText().catch(() => null);
      show(`D2 qty «${q}» price «${pr}»`, { amount: amt, qtyShown: await qty.inputValue(), over: (await modal(p))?.text.filter((x) => /ÇOXDUR|Jurnaldakı/.test(x)) });
    }
    await qty.fill('10'); await price.fill('2');
    // Customer picker.
    const cu = inp(p, 'müştəri axtar və ya yeni ad yaz…');
    await cu.click(); await p.waitForTimeout(250);
    show('D3 customers', (await ddItems(p)).slice(0, 8));
    show('D3 last item', (await ddItems(p)).at(-1));
    await cu.fill('Zz yeni alıcı'); await p.waitForTimeout(250);
    show('D3 typed new', await ddItems(p));
    await cu.fill(''); await p.waitForTimeout(200);
    show('D3 picked', await ddPick(p, ''));
    const qb = inp(p, 'işçi axtar…');
    if (await qb.count()) { await qb.click(); await p.waitForTimeout(250); show('D4 qəbul edən items', await ddItems(p)); await p.keyboard.press('Tab'); }
    await drawer(p, 'D4 cash, no receiver', /^$/);
    if (await qb.count()) { await qb.click(); await p.waitForTimeout(200); await ddPick(p, 'Elçin'); }
    await drawer(p, 'D4b cash + receiver', /^$/);
    await body(p).locator('input[placeholder="30"]').fill('0'); await p.waitForTimeout(200);
    await drawer(p, 'D4c ship days 0', /^$/);
    await body(p).locator('input[placeholder="30"]').fill('30');
    // Nisyə: due date rules.
    await body(p).getByRole('button', { name: 'Nisyə (borc)' }).click(); await p.waitForTimeout(300);
    await drawer(p, 'D5 nisyə', /Gözlənilən|Nisyə tarixsiz|Beh|Qəbul edən/);
    const date = body(p).locator('input[type="date"]').first();
    const due = body(p).locator('input[type="date"]').nth(1);
    await date.fill('2026-10-01'); await p.waitForTimeout(250);
    show('D5 past-date chip', (await modal(p))?.text.filter((x) => /Keçmiş tarixə/.test(x)));
    await due.fill('2026-09-20'); await p.waitForTimeout(250);
    await drawer(p, 'D5 due before sale', /ödəniş tarixi|keçib/);
    await due.fill('2026-10-15'); await p.waitForTimeout(250);
    await drawer(p, 'D5 due after sale, before today', /ödəniş tarixi|keçib/);
    const why = inp(p, 'Səbəb (ən azı 5 simvol)');
    for (const v of ['abcd', 'abcde']) { await why.fill(v); await p.waitForTimeout(250); await drawer(p, `D5 reason «${v}»`, /^$/); }
    await due.fill('2026-12-30'); await p.waitForTimeout(250);
    const beh = body(p).locator('input[placeholder="0.00"]').nth(1);
    for (const v of ['5', '20', '25']) { await beh.fill(v); await p.waitForTimeout(250); await drawer(p, `D6 beh «${v}» (amount 20)`, /Beh|Qəbul edən|nağd/); }
    await beh.fill('');
    await body(p).getByRole('button', { name: 'Köhnə qeyd' }).click(); await p.waitForTimeout(250);
    await drawer(p, 'D7 retro', /Qəbul edən|Gözlənilən|Beh/);
    await body(p).getByRole('button', { name: 'İxrac' }).click(); await p.waitForTimeout(250);
    await drawer(p, 'D8 İxrac', /Təyinat|R-44|Bazar/);
    for (const v of ['R', 'Ru']) { await inp(p, 'ölkə/şəhər — məs. Rusiya, Dubai').fill(v); await p.waitForTimeout(250); await drawer(p, `D8 dest «${v}»`, /R-44/); }
    await body(p).getByRole('button', { name: 'Yerli' }).click();
    // Tara.
    await body(p).getByText(/Yüklə qayıdan tara getdi/).click(); await p.waitForTimeout(300);
    await drawer(p, 'D9 tara on', /Tara|tara|anbarda|Qayıd/);
    const tq = body(p).locator('input[placeholder="say"]');
    if (await tq.count()) { await tq.first().fill('99999'); await p.waitForTimeout(250); await drawer(p, 'D9 tara 99999', /Anbarda bu qədər/); await body(p).getByRole('button', { name: 'Qayıtmır' }).first().click(); await p.waitForTimeout(250); await drawer(p, 'D9 qayıtmır', /mayaya|qiymət yoxdur/); }
    await body(p).getByText(/Yüklə qayıdan tara getdi/).click(); await p.waitForTimeout(250);
    // «Digər məhsul…»
    await pickSort(p, 'Digər'); await clickItem(p, 'Digər məhsul…');
    await drawer(p, 'D10 other product', /məhsul adı|Sərbəst yazılan/);
    show('D10 product input', await inp(p, 'məhsul adı — məs. Gala alma').count());
    // Other income kind.
    await body(p).getByRole('button', { name: 'Xidmət / Digər gəlir' }).click(); await p.waitForTimeout(300);
    await drawer(p, 'D11 other kind');
    show('D11 cat options', await body(p).locator('select').nth(1).evaluate((s) => [...s.options].map((o) => o.text)));
    // Farm without plantings.
    await body(p).getByRole('button', { name: 'Məhsul satışı' }).click();
    const farmSel = body(p).locator('select').first();
    show('D12 farm options', await farmSel.evaluate((s) => [...s.options].map((o) => `${o.value}=${o.text}`)));
    await farmSel.selectOption({ label: 'Test' }); await p.waitForTimeout(400);
    show('D12 Test sort items', await pickSort(p));
    await p.keyboard.press('Tab');
    await drawer(p, 'D12 Test farm', /əkmə qeydi|kassası/);
    await p.context().close();
  }

  if (on('lots')) {
    const p = await openFin(browser, width, { tab: 'Gəlir' });
    await openDrawer(p);
    show('L0 sort items', await pickSort(p));
    await clickItem(p, 'Golden — Alma');
    await drawer(p, 'L1 Golden f1 (grown + alış lot)', /lot|Lot|Öz yığımı|Bu sezon/);
    await body(p).getByRole('button', { name: 'Lotdan' }).click(); await p.waitForTimeout(300);
    await drawer(p, 'L2 Lotdan', /lot|Lot|qalıq|R-43|Bölgü/);
    const qty = body(p).locator('input[placeholder="0"]');
    await qty.fill('150'); await p.waitForTimeout(300);
    await drawer(p, 'L3 qty 150', /lot|Lot|qalıq|R-43|Bölgü|ÇOX/);
    const lq = body(p).locator('input[placeholder="kq"]');
    if (await lq.count()) {
      await lq.first().fill('120'); await p.waitForTimeout(250); await drawer(p, 'L4 lot qty 120 > rem', /R-43|ÇOX|qalıq/);
      await lq.first().fill('50'); await p.waitForTimeout(250); await drawer(p, 'L5 lot 50 of 150', /Bölgü|qalıq/);
      show('L5 lot options', await body(p).locator('select').nth(1).evaluate((s) => [...s.options].map((o) => o.text)).catch(() => null));
    }
    await body(p).getByRole('button', { name: 'Öz yığımı' }).click(); await p.waitForTimeout(300);
    await drawer(p, 'L6 Öz yığımı', /lot|Lot|Bu sezon|ÇOX/);
    await pickSort(p, 'QA-Aport'); await clickItem(p, 'QA-Aport');
    await drawer(p, 'L7 QA-Aport f1', /lot|Lot|əkilmir|Bu sezon|R-43/);
    await qty.fill('500'); await p.waitForTimeout(300);
    await drawer(p, 'L8 QA-Aport 500', /lot|Lot|əkilmir|R-43|ÇOX/);
    // Fuji: open own-harvest lot LT-001 → hint + toggle.
    await pickSort(p, 'Fuji'); await clickItem(p, 'Fuji — Alma');
    await drawer(p, 'L9 Fuji f1', /lot|Lot|Bu sezon/);
    const tgl = body(p).getByText(/Lotdan götür \(saxlama lotu\)/);
    if (await tgl.count()) { await tgl.click(); await p.waitForTimeout(300); await drawer(p, 'L10 Fuji lot on', /lot|Lot|qalıq|Bölgü|R-43/); }
    await p.context().close();
  }

  if (on('lots2')) {
    // A fresh drawer straight on QA-Aport (not grown on Quba Bağı, alış lot LT-007): forced lot line.
    const p = await openFin(browser, width, { tab: 'Gəlir' });
    await openDrawer(p);
    await body(p).locator('input[placeholder="0"]').fill('150');
    await pickSort(p, 'QA-Aport'); await clickItem(p, 'QA-Aport');
    await drawer(p, 'M1 QA-Aport qty 150', /lot|Lot|əkilmir|R-43|Bu sezon/);
    show('M1 lot select', await body(p).locator('select').nth(1).evaluate((s) => ({ v: s.value, o: [...s.options].map((o) => o.text) })).catch(() => null));
    show('M1 lot qty', await body(p).locator('input[placeholder="kq"]').first().inputValue().catch(() => null));
    await body(p).locator('input[placeholder="0"]').fill('300'); await p.waitForTimeout(300);
    await drawer(p, 'M2 qty 300 (lot rem 50)', /R-43|əkilmir|ÇOX|qalıq/);
    await p.context().close();
  }

  if (on('roles')) {
    for (const [role, email, farm] of [['muhasib', LOGINS.muhasib], ['baxis', LOGINS.baxis, 'QA-SEZON'], ['operator', LOGINS.operator]]) {
      const p = await openFin(browser, width, { email, tab: 'Gəlir', farm });
      const navs = await p.locator('.agri-nav').allInnerTexts();
      show(`R ${role}`, {
        maliyye: navs.some((n) => /Maliyyə/.test(n)),
        newBtn: await p.getByRole('button', { name: /Yeni gəlir/ }).count(),
        banner: await p.getByText(/rolunuz yalnız baxışdır/).count(),
        xButtons: await p.locator('.agri-view tbody button[title="Ləğv et"]').count(),
        eyes: await p.locator('.agri-view tbody button[title="Ətraflı bax"]').count(),
      });
      await p.context().close();
    }
  }

  if (on('save')) {
    const p = await openFin(browser, width, { tab: 'Gəlir' });
    const before = await p.locator('.agri-view tbody tr').count();
    await openDrawer(p);
    await pickSort(p, 'Fuji'); await clickItem(p, 'Fuji — Alma');
    await body(p).locator('input[placeholder="0"]').fill('10');
    await body(p).locator('input[placeholder="0.00"]').first().fill('2');
    const cu = inp(p, 'müştəri axtar və ya yeni ad yaz…');
    await cu.click(); await p.waitForTimeout(200);
    await ddPick(p, '');
    await body(p).getByRole('button', { name: 'Nisyə (borc)' }).click();
    await body(p).locator('input[type="date"]').nth(1).fill('2026-12-30');
    await body(p).locator('input[placeholder="0.00"]').nth(1).fill('5');
    await p.waitForTimeout(250);
    const qb = inp(p, 'işçi axtar…');
    await qb.click(); await p.waitForTimeout(200);
    await ddPick(p, '');
    await drawer(p, 'S0 before save', /^$/);
    await p.getByRole('button', { name: /^Gəliri qeyd et$/ }).click();
    await p.waitForTimeout(400);
    show('S1 toasts', await toasts(p));
    show('S1 drawer open', !!(await modal(p)));
    show('S1 rows', [before, await p.locator('.agri-view tbody tr').count(), (await p.locator('.agri-view tbody tr').first().innerText()).replace(/\n+/g, ' | ')]);
    await p.context().close();
  }
} finally {
  await browser.close();
}
