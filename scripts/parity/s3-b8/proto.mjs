// S3 B8a (audit D-1, 17r-4): «Yeni gəlir» sale lot block «Lotdan götür» (R-43) on the prototype.
// Map: wiki/prototype/Finance Income Drawer Logic.md §5 (lots), wiki/prototype/Finance Lots Logic.md §6.1.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b8/proto.mjs [width] [scan|block|save|all] [farm]
import { chromium, openFin, modal, show, toasts } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const farm = process.argv[4];
const on = (k) => part === 'all' || part === k;
const browser = await chromium.launch();

const body = (p) => p.locator('.agri-drawer-body');
const inp = (p, ph) => body(p).locator(`input[placeholder="${ph}"]`);
const ddItems = (p) =>
  p.evaluate(() => {
    const box = [...document.querySelectorAll('.agri-drawer-body [data-selbox] div')].find((d) => getComputedStyle(d).overflowY === 'auto');
    return box ? [...box.children].map((c) => c.innerText.trim()) : [];
  });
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
const lotText = async (p) =>
  ((await modal(p))?.text ?? []).filter((x) => /lot|Lot|LT-|ÇOXDUR|Bölgü|R-43|Öz yığımı|əkilir|əkilmir|qalıq|anbardan|Bu sezon/.test(x));
const selects = (p) =>
  body(p).locator('select').evaluateAll((ss) => ss.map((s) => ({ value: s.value, options: [...s.options].map((o) => o.text) })));
const sw = (p) => body(p).getByText(/^Lotdan götür \(saxlama lotu\)/);

try {
  if (on('scan')) {
    const p = await openFin(browser, width, { tab: 'Gəlir', farm });
    await openDrawer(p);
    await inp(p, 'sort axtar…').click();
    await p.waitForTimeout(300);
    const items = (await ddItems(p)).filter((x) => !x.startsWith('Digər'));
    await p.keyboard.press('Escape');
    show('S0 sorts', items);
    for (const label of items) {
      await pickSort(p, label.split(' · ')[0]);
      show(`S1 «${label}»`, await lotText(p));
    }
    await p.context().close();
  }
  if (on('block')) {
    const sort = process.env.B8_SORT ?? 'Golden';
    const p = await openFin(browser, width, { tab: 'Gəlir', farm });
    await openDrawer(p);
    await pickSort(p, sort);
    const qty = body(p).locator('input[placeholder="0"]');
    show('B0 picked, no qty', await lotText(p));
    if (await sw(p).count()) {
      await sw(p).click();
      await p.waitForTimeout(400);
      show('B1 switch on, qty empty', { text: await lotText(p), selects: await selects(p), inputs: (await modal(p)).inputs });
      await sw(p).click(); await p.waitForTimeout(300);
    }
    await qty.fill('50');
    await p.waitForTimeout(300);
    if (await sw(p).count()) { await sw(p).click(); await p.waitForTimeout(400); }
    show('B2 qty 50, on', { text: await lotText(p), selects: await selects(p), inputs: (await modal(p)).inputs, save: (await modal(p)).buttons.at(-1) });
    const lq = body(p).locator('input[placeholder="kq"]');
    for (const v of ['', '0', '20', '60', '999999', '2.5']) {
      await lq.first().fill(v); await p.waitForTimeout(300);
      show(`B3 lot qty «${v}»`, { text: await lotText(p), save: (await modal(p)).buttons.at(-1) });
    }
    await lq.first().fill('20');
    const add = body(p).getByText('Lot sətri', { exact: false });
    if (await add.count()) { await add.first().click(); await p.waitForTimeout(400); }
    show('B4 second line', { text: await lotText(p), selects: await selects(p), inputs: (await modal(p)).inputs, save: (await modal(p)).buttons.at(-1) });
    const s = body(p).locator('select');
    if ((await s.count()) >= 2) {
      const first = await s.nth(0).inputValue();
      await s.nth(1).selectOption(first); await p.waitForTimeout(300);
      show('B5 same lot twice', { text: await lotText(p), save: (await modal(p)).buttons.at(-1) });
    }
    await p.context().close();
  }
} finally {
  await browser.close();
}
