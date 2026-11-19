// S3 FC2 (group FC, audit D-10): the Gəlir drawer tara block «Yüklə qayıdan tara getdi …» on the prototype with the
// owner's data: switch, first row, type list, balance, qty edge values, «Qayıdır» / «Qayıtmır» texts, no price, extra /
// deleted rows, no types farm, «Xidmət / Digər gəlir», the save gate, and a save that writes the TA receipts and the
// automatic «Qablaşdırma» expense (read back on Məsrəf and Materiallar › Tara).
// Map: wiki/prototype/Finance Income Drawer Logic.md §5-§7 (P:5883-5915, P:15562-15565, P:15688-15726).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-fc/fc2-proto.mjs [width] [part]
//   part: block | edges | farms | save | roles | all (default)
// Every write stays in the throw-away browser context (seeded from the owner file once per page). Never resized.
import { chromium, openFin, finFarm, finTab, modal, toasts, show, st, LOGINS } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (x) => part === 'all' || part === x;
const browser = await chromium.launch();
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const body = (p) => p.locator('.agri-drawer-body');
const inp = (p, ph) => body(p).locator(`input[placeholder="${ph}"]`);
const TARA = /Yüklə qayıdan tara getdi/;
async function openDrawer(p) { await p.getByRole('button', { name: /Yeni gəlir/ }).first().click(); await wait(p, 600); }
const ddPick = async (p, t) => {
  const got = await p.evaluate((t) => {
    const box = [...document.querySelectorAll('.agri-drawer-body [data-selbox] div')].find((d) => getComputedStyle(d).overflowY === 'auto');
    const c = box && [...box.children].find((x) => x.innerText.trim().startsWith(t));
    if (c) c.click();
    return c ? c.innerText.trim() : null;
  }, t);
  await wait(p, 400);
  return got;
};
async function pickSort(p, q) { await inp(p, 'sort axtar…').click(); await wait(p, 250); await inp(p, 'sort axtar…').fill(q); await wait(p, 250); return ddPick(p, `${q} — `); }
/** The tara box: switch colour, every row (type value + options, qty, segment colours, balance), every message. */
const taraBox = (p) => p.evaluate(() => {
  const btn = [...document.querySelectorAll('.agri-drawer-body button')].find((b) => /Yüklə qayıdan tara getdi/.test(b.innerText));
  if (!btn) return null;
  const box = btn.parentElement;
  const sw = btn.querySelector('span');
  const rows = [...box.querySelectorAll('select')].map((s) => {
    const row = s.parentElement;
    const seg = [...row.querySelectorAll('button')].filter((b) => /Qayıd|Qayıtm/.test(b.innerText)).map((b) => `${b.innerText.trim()}:${getComputedStyle(b).backgroundColor}`);
    return { type: s.options[s.selectedIndex]?.text ?? '', opts: [...s.options].map((o) => o.text), qty: row.querySelector('input')?.value, seg, bal: [...row.querySelectorAll('span')].map((x) => x.innerText.trim()).filter((t) => /anbarda/.test(t)).join(''), del: !!row.querySelector('button[title="Sətri sil"]') };
  });
  const msgs = [...box.querySelectorAll('div')].filter((d) => d.innerText.trim() && ![...d.children].some((c) => c.tagName === 'DIV' || c.tagName === 'SELECT' || c.tagName === 'BUTTON')).map((d) => `${d.innerText.trim()}|${getComputedStyle(d).color}|${getComputedStyle(d).fontSize}`);
  const r = box.getBoundingClientRect();
  return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, sw: sw && getComputedStyle(sw).backgroundColor, rows, msgs, add: [...box.querySelectorAll('button')].some((b) => b.innerText.trim() === 'Tara sətri') };
});
const saveBtn = async (p) => { const b = p.getByRole('button', { name: /^Gəliri qeyd et$/ }); return (await b.count()) ? st(b, ['backgroundColor', 'cursor']) : null; };
const qty = (p, n = 0) => body(p).locator('input[placeholder="say"]').nth(n);
/** A full sale draft that is ok except for tara: Fuji 10 kq × 2, a customer, nisyə with a due date. */
async function fillSale(p) {
  await pickSort(p, 'Fuji');
  await body(p).locator('input[placeholder="0"]').fill('10');
  await body(p).locator('input[placeholder="0.00"]').first().fill('2');
  await inp(p, 'müştəri axtar və ya yeni ad yaz…').click(); await wait(p, 200); await ddPick(p, '');
  await body(p).getByRole('button', { name: 'Nisyə (borc)' }).click();
  await body(p).locator('input[type="date"]').nth(1).fill('2026-12-30');
  await wait(p, 300);
}

try {
  if (on('block')) {
    const p = await openFin(browser, width, { tab: 'Gəlir', farm: 'Quba Bağı' });
    await openDrawer(p);
    show('T0 off', await taraBox(p));
    await body(p).getByText(TARA).click(); await wait(p);
    show('T1 on: first row', await taraBox(p));
    await body(p).getByRole('button', { name: 'Qayıtmır' }).first().click(); await wait(p);
    show('T2 Qayıtmır, qty empty', await taraBox(p));
    await qty(p).fill('3'); await wait(p);
    show('T3 Qayıtmır 3 (Plastik yeşik 3 ₼)', await taraBox(p));
    await body(p).getByRole('button', { name: 'Qayıdır' }).first().click(); await wait(p);
    show('T4 back to Qayıdır', await taraBox(p));
    await body(p).getByRole('button', { name: 'Tara sətri' }).click(); await wait(p);
    show('T5 «Tara sətri» adds a row', await taraBox(p));
    await body(p).locator('button[title="Sətri sil"]').last().click(); await wait(p);
    await body(p).locator('button[title="Sətri sil"]').last().click(); await wait(p);
    show('T6 both rows deleted (switch on, no row)', await taraBox(p));
    await body(p).getByText(TARA).click(); await wait(p);
    show('T7 switch off', await taraBox(p));
    await body(p).getByText(TARA).click(); await wait(p);
    show('T8 switch on again: a fresh first row', await taraBox(p));
    await body(p).getByText(TARA).click(); await wait(p);
    await p.keyboard.press('Escape'); await wait(p);
    show('T9 Escape keeps the drawer', !!(await modal(p)));
    await body(p).getByRole('button', { name: /Xidmət/ }).first().click().catch(() => {}); await wait(p);
    show('T10 «Xidmət / Digər gəlir»: tara block', await taraBox(p));
    await p.context().close();
  }

  if (on('edges')) {
    const p = await openFin(browser, width, { tab: 'Gəlir', farm: 'Quba Bağı' });
    await openDrawer(p);
    await fillSale(p);
    show('E0 sale ok, tara off: save', await saveBtn(p));
    await body(p).getByText(TARA).click(); await wait(p);
    show('E1 tara on, qty empty: save', await saveBtn(p));
    for (const v of ['0', '-1', '2.5', '20', '21', '99999']) {
      await qty(p).fill(v); await wait(p, 250);
      const b = await taraBox(p);
      show(`E2 qty «${v}»`, { qty: b.rows[0]?.qty, bal: b.rows[0]?.bal, msgs: b.msgs.filter((m) => !/^«Qayıdır»/.test(m)), save: await saveBtn(p) });
    }
    await qty(p).fill('2'); await wait(p);
    const sel = body(p).locator('select').filter({ has: p.locator('option', { hasText: 'Taxta palet' }) }).first();
    for (const label of (await taraBox(p)).rows[0].opts) {
      await sel.selectOption({ label }); await wait(p, 200);
      show(`E3 type «${label}»`, (await taraBox(p)).rows[0].bal);
    }
    await p.context().close();
    // A type without a price: Plastik yeşik priced 0 in the in-memory copy only.
    const q = await openFin(browser, width, { tab: 'Gəlir', farm: 'Quba Bağı', mutate: (u) => { u.userTaraTypes = u.userTaraTypes.map((t) => (t.id === 'tt1786611740292' ? { ...t, price: 0 } : t)); } });
    await openDrawer(q);
    await body(q).getByText(TARA).click(); await wait(q);
    await body(q).getByRole('button', { name: 'Qayıtmır' }).first().click(); await qty(q).fill('2'); await wait(q);
    show('E4 Qayıtmır on a type without a price', (await taraBox(q)).msgs);
    await q.context().close();
  }

  if (on('farms')) {
    for (const farm of ['Test', 'Şamaxı Bağı', 'Bütün bağlar']) {
      const p = await openFin(browser, width, { tab: 'Gəlir' });
      await finFarm(p, farm).catch((e) => show(`F ${farm} switch`, String(e).split('\n')[0]));
      await openDrawer(p);
      const farmSel = await body(p).locator('select').first().evaluate((s) => s.options[s.selectedIndex]?.text).catch(() => null);
      await body(p).getByText(TARA).click().catch(() => {}); await wait(p);
      show(`F ${farm} (drawer farm «${farmSel}»)`, await taraBox(p));
      await p.context().close();
    }
  }

  if (on('notypes')) {
    // Quba Bağı without tara types: every f1 type removed in the in-memory copy only.
    const p = await openFin(browser, width, { tab: 'Gəlir', farm: 'Quba Bağı', mutate: (u) => { u.userTaraTypes = u.userTaraTypes.filter((t) => t.farm !== 'f1'); } });
    await openDrawer(p);
    await body(p).getByText(TARA).click(); await wait(p);
    show('N0 no types', await taraBox(p));
    await fillSale(p);
    show('N1 no types, sale ok: save', await saveBtn(p));
    await p.context().close();
  }

  if (on('save')) {
    const p = await openFin(browser, width, { tab: 'Gəlir', farm: 'Quba Bağı' });
    await openDrawer(p);
    await fillSale(p);
    await body(p).getByText(TARA).click(); await wait(p);
    await qty(p).fill('2');
    await body(p).getByRole('button', { name: 'Tara sətri' }).click(); await wait(p);
    const sel2 = body(p).locator('select').filter({ has: p.locator('option', { hasText: 'Taxta palet' }) }).nth(1);
    await sel2.selectOption({ label: 'Taxta palet' }); await qty(p, 1).fill('1');
    await body(p).getByRole('button', { name: 'Qayıtmır' }).nth(1).click(); await wait(p);
    show('S0 before save', { tara: await taraBox(p), save: await saveBtn(p) });
    await p.getByRole('button', { name: /^Gəliri qeyd et$/ }).dblclick(); await wait(p, 150);
    show('S1 toasts', await toasts(p));
    show('S1 first Gəlir row', (await p.locator('.agri-view tbody tr').first().innerText()).replace(/\n+/g, ' | '));
    await finTab(p, 'Məsrəf');
    await p.locator('main input[placeholder^="axtar"]').first().fill('Export tarası'); await wait(p, 600);
    show('S2 Məsrəf rows «Export tarası»', await p.locator('main tr.agri-row').evaluateAll((r) => r.map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 220))));
    await p.locator('.agri-nav', { hasText: 'Materiallar' }).click(); await wait(p, 800);
    await p.getByText('Tara', { exact: true }).first().click(); await wait(p, 800);
    show('S3 Tara journal lines «Satış yükü»', (await p.locator('main').first().innerText()).split('\n').filter((t) => /Satış yükü|TA-03[4-9]/.test(t)).slice(0, 8));
    await p.context().close();
  }

  if (on('roles')) {
    for (const [who, email] of [['Mühasib', LOGINS.muhasib], ['QA-S Baxış', LOGINS.baxis]]) {
      const p = await openFin(browser, width, { email, tab: 'Gəlir' });
      const b = p.getByRole('button', { name: /Yeni gəlir/ });
      show(`R ${who} «Yeni gəlir»`, await b.count());
      if (await b.count()) { await openDrawer(p); await body(p).getByText(TARA).click().catch(() => {}); await wait(p); show(`R ${who} tara`, await taraBox(p)); }
      await p.context().close();
    }
  }
} finally {
  await browser.close();
}
