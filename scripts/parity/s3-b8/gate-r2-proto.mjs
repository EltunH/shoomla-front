// S3 B8a gate round 2, prototype side (owner data, Quba Bağı): the states the round 1 fixes and their readers need on
// the prototype. Parts: toggle0 (switch on with no qty, off, qty, on again), decimals (2.555 and other edge kq),
// nolot5 (kq 0, then the lot cleared), save (2.5 kq from LT-001, then the lot list row and the lot card), savebuy (2.5 kq
// from the Golden purchase lot LT-008 of 100 kq, under 1 t so the list and the card print kq, then the list and the card).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b8/gate-r2-proto.mjs [width] [part]
import { chromium, openFin, modal, show, toasts, finTab } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'toggle0';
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
const lotSel = (p) => body(p).locator('select').filter({ hasText: '— lot seç' });
const state = async (p) => {
  const m = await modal(p);
  return {
    text: (m?.text ?? []).filter((x) => /lot|Lot|LT-|ÇOXDUR|Bölgü|R-43|Öz yığımı|əkilir|əkilmir|qalıq|anbardan|Bu sezon/.test(x) && !/kassası|^Satış bir neçə/.test(x)),
    lots: await lotSel(p).evaluateAll((ss) => ss.map((s) => s.value)),
    kq: await lq(p).evaluateAll((ii) => ii.map((i) => i.value)),
    save: m?.buttons.at(-1),
  };
};
const fill = async (p, loc, v) => { await loc.fill(v); await p.waitForTimeout(350); };

try {
  const p = await openFin(browser, width, { tab: 'Gəlir' });
  if (part === 'toggle0') {
    await openDrawer(p);
    await pickSort(p, 'Fuji');
    await sw(p).click(); await p.waitForTimeout(400);
    show('A1 on, no sale qty', await state(p));
    await sw(p).click(); await p.waitForTimeout(400);
    await fill(p, qty(p), '50');
    await sw(p).click(); await p.waitForTimeout(400);
    show('A2 off, qty 50, on again', await state(p));
    await body(p).locator('button[title="Sətri sil"]').first().click(); await p.waitForTimeout(400);
    show('A3a × the line (switch still on)', await state(p));
    await sw(p).click(); await p.waitForTimeout(400);
    await sw(p).click(); await p.waitForTimeout(400);
    show('A3 off, on again (fresh line)', await state(p));
  }
  if (part === 'decimals') {
    await openDrawer(p);
    await pickSort(p, 'Fuji');
    await fill(p, qty(p), '50');
    await sw(p).click(); await p.waitForTimeout(400);
    for (const v of ['2.555', '2.5555', '0.0001', '49.999', '50.0001']) {
      await fill(p, lq(p).first(), v);
      show(`D line «${v}»`, await state(p));
    }
  }
  if (part === 'nolot5') {
    await openDrawer(p);
    await pickSort(p, 'Fuji');
    await fill(p, qty(p), '50');
    await sw(p).click(); await p.waitForTimeout(400);
    await fill(p, lq(p).first(), '0');
    await lotSel(p).first().selectOption(''); await p.waitForTimeout(400);
    show('N5 kq 0 then lot cleared', await state(p));
    await fill(p, lq(p).first(), 'abc').catch(() => show('N6 abc', 'type=number refuses text'));
    show('N6 kq abc', await state(p));
  }
  if (part === 'save' || part === 'savebuy') {
    const buy = part === 'savebuy';
    await openDrawer(p);
    await pickSort(p, buy ? 'Golden' : 'Fuji');
    await fill(p, qty(p), '10');
    await fill(p, body(p).locator('input[placeholder="0.00"]').first(), '2');
    if (buy) { await body(p).getByRole('button', { name: 'Lotdan', exact: true }).click(); await p.waitForTimeout(400); }
    else { await sw(p).click(); await p.waitForTimeout(400); }
    await fill(p, lq(p).first(), '2.5');
    await inp(p, 'müştəri axtar və ya yeni ad yaz…').click(); await p.waitForTimeout(300);
    await p.evaluate(() => {
      const box = [...document.querySelectorAll('.agri-drawer-body [data-selbox] div')].find((d) => getComputedStyle(d).overflowY === 'auto');
      box?.children[0]?.click();
    });
    await p.waitForTimeout(300);
    await inp(p, 'işçi axtar…').click(); await p.waitForTimeout(300);
    await ddPick(p, 'Elçin');
    show('V1 before save', await state(p));
    await body(p).locator('..').getByText('Gəliri qeyd et').last().click(); await p.waitForTimeout(500);
    show('V2 toast', await toasts(p));
    await finTab(p, 'Saxlama lotları');
    show('V6 lot list rows', await p.evaluate(() => [...document.querySelectorAll('tr')].map((r) => r.innerText.replace(/\s+/g, ' ').trim()).filter((t) => /LT-0/.test(t))));
    const lot = buy ? 'LT-008' : 'LT-001';
    await p.locator('tr').filter({ hasText: lot }).first().click(); await p.waitForTimeout(900);
    const m = await modal(p);
    show(`V7 lot card ${lot}`, m?.text.filter((x) => /qalıq|Qalıq|QALIQ|satıl|Satıl|kq|Fuji|Golden/.test(x)).slice(0, 24));
  }
  await p.context().close();
} finally {
  await browser.close();
}
