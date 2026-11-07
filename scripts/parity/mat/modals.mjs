// M3 Anbar dialogs: stocktake «{material} — sayım», transfer «Anbarlararası transfer — {ad}», bulk price «Toplu qiymət»,
// purchase drawer «Yeni anbar elementi», header import («Anbar ilkin qalığı») and export drawer («Anbar balansı»).
// Maps: wiki/prototype/Materials Stock Dialogs Logic.md, Materials Purchase Drawer Logic.md, Materials Stock Logic.md.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/mat/modals.mjs proto [width] [part]
//   part: count | xfer | price | buy | imp | exp | all (default all). Saves go to this page's localStorage only.
import { chromium, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[3] ?? 1280);
const part = process.argv[4] ?? 'all';
const on = (x) => part === 'all' || part === x || (part === 'rest' && x !== 'count');
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

/** The top modal card (`.agri-modal-card`) or the drawer panel: size, padding and its text lines. */
const card = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.offsetParent).pop();
    if (!c) return null;
    const r = c.getBoundingClientRect();
    const s = getComputedStyle(c);
    const ov = getComputedStyle(c.parentElement);
    return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, pad: s.padding, bt: s.borderTopWidth, kids: c.children.length, ovBg: ov.backgroundColor, z: ov.zIndex, text: c.innerText.split('\n').map((t) => t.trim()).filter(Boolean) };
  });
const drawer = (p) =>
  p.evaluate(() => {
    const b = document.querySelector('.agri-drawer-body');
    if (!b) return null;
    const panel = b.parentElement;
    const r = panel.getBoundingClientRect();
    return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, head: panel.firstElementChild.innerText.split('\n'), text: b.innerText.split('\n').map((t) => t.trim()).filter(Boolean), foot: [...panel.lastElementChild.querySelectorAll('button')].map((x) => [x.innerText.trim(), getComputedStyle(x).backgroundColor, getComputedStyle(x).cursor]) };
  });
const btns = (p, re) =>
  p.locator('button').evaluateAll((a, re) => a.filter((b) => b.offsetParent && new RegExp(re).test(b.innerText.trim())).map((b) => { const c = getComputedStyle(b); const r = b.getBoundingClientRect(); return [b.innerText.trim(), c.backgroundColor, c.color, c.cursor, Math.round(r.width), Math.round(r.height)]; }), re);
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).zIndex === '130').map((e) => e.innerText.trim()).filter(Boolean));
const typeIn = async (loc, v) => { await loc.fill(String(v)); await loc.dispatchEvent('change'); await loc.page().waitForTimeout(250); };
/** Escape and a click on the overlay corner; returns whether the card is still open. */
const closeProbe = async (p) => { await p.keyboard.press('Escape'); await p.mouse.click(5, 5); await p.waitForTimeout(300); return !!(await card(p)) || !!(await drawer(p)); };
/** Click the row button `label` on the Anbarda material row `name`. */
const rowBtn = (p, name, label) => p.locator('.agri-view div.agri-row').filter({ hasText: name }).filter({ has: p.locator('button', { hasText: label }) }).first().locator('button', { hasText: label }).click();

try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Materiallar & Anbar');

  if (on('count') && part !== 'rest') {
    await rowBtn(p, 'Parsinka (stolba)', 'Sayım'); await p.waitForTimeout(400);
    show('C0 open', await card(p));
    const inp = p.locator('.agri-modal-card input').first();
    for (const v of ['', '2000', '1999.5', '2010', '0', '-5']) { await typeIn(inp, v); show(`C1 count «${v}»`, { diff: (await card(p)).text.slice(5, 9), save: await btns(p, '^Yadda saxla$') }); }
    await typeIn(inp, '1990');
    const rs = p.locator('.agri-modal-card input').nth(1);
    for (const v of ['ab', 'abc']) { await typeIn(rs, v); show(`C2 reason «${v}»`, await btns(p, '^Yadda saxla$')); }
    show('C3 Escape/outside keeps open', await closeProbe(p));
    await p.locator('.agri-modal-card button', { hasText: 'Yadda saxla' }).click(); await p.waitForTimeout(400);
    show('C4 save toast', await toasts(p));
    show('C5 row after', await p.locator('.agri-view div.agri-row').filter({ hasText: 'Parsinka (stolba)' }).allInnerTexts());
    await rowBtn(p, 'Ting (nar)', 'Sayım'); await p.waitForTimeout(300);
    show('C6 Ting (nar) 0', (await card(p)).text.slice(0, 6));
    await typeIn(p.locator('.agri-modal-card input').first(), '0');
    show('C6b equal', (await card(p)).text.slice(5, 7));
    await p.locator('.agri-modal-card button', { hasText: 'Yadda saxla' }).click(); await p.waitForTimeout(400);
    show('C7 equal toast', await toasts(p));
  }

  if (on('xfer')) {
    await rowBtn(p, 'Parsinka (stolba)', 'Transfer'); await p.waitForTimeout(400);
    show('X0 open', await card(p));
    show('X0b selects', await p.locator('.agri-modal-card select').evaluateAll((ss) => ss.map((s) => [s.value, [...s.options].map((o) => `${o.value}=${o.text}`)])));
    const qty = p.locator('.agri-modal-card input[type=number]').first();
    for (const v of ['0', '-3', '99999', '10', '600', '2.5']) { await typeIn(qty, v); const c = await card(p); show(`X1 qty «${v}»`, { lines: c.text.slice(4, 30), btn: await btns(p, '^Transfer et$') }); }
    // Persons: open each picker and list the first items.
    const pick = p.locator('.agri-modal-card input[placeholder="işçi axtar…"]');
    for (let i = 0; i < 2; i++) { await pick.nth(i).click(); await p.waitForTimeout(250); show(`X2 picker ${i}`, (await card(p)).text.filter((t) => !/^(Haradan|Haraya|Miqdar|Tarix|İstəyən|Təhvil|Qeyd)/.test(t)).slice(8, 22)); await p.keyboard.press('Tab'); }
    show('X3 Escape/outside keeps open', await closeProbe(p));
    // Fill persons with the first item of each list and save.
    for (let i = 0; i < 2; i++) { await pick.nth(i).click(); await p.waitForTimeout(250); const item = p.locator('.agri-modal-card [data-selbox] > div > div').first(); show(`X4 pick ${i}`, await item.innerText()); await item.click(); await p.waitForTimeout(250); }
    await typeIn(qty, '10');
    show('X5 ready', { btn: await btns(p, '^Transfer et$'), lines: (await card(p)).text.slice(-8) });
    await p.locator('.agri-modal-card button', { hasText: 'Transfer et' }).click(); await p.waitForTimeout(500);
    show('X6 toast', await toasts(p));
    show('X6b open after', !!(await card(p)));
  }

  if (on('price')) {
    await p.locator('button', { hasText: 'Toplu qiymət ver' }).click(); await p.waitForTimeout(400);
    show('P0 open', await card(p));
    show('P0b save', await btns(p, '^Qiymətləri yadda saxla$'));
    const inp = p.locator('.agri-modal-card input').first();
    for (const v of ['0', '-2', '1.5']) { await typeIn(inp, v); show(`P1 price «${v}»`, await btns(p, '^Qiymətləri yadda saxla$')); }
    show('P2 Escape/outside keeps open', await closeProbe(p));
    await p.locator('.agri-modal-card button', { hasText: 'Qiymətləri yadda saxla' }).click(); await p.waitForTimeout(500);
    show('P3 toast', await toasts(p));
    show('P3b banner after', await p.evaluate(() => [...document.querySelectorAll('span')].find((s) => s.offsetParent && /alış qiyməti yoxdur/.test(s.innerText))?.innerText));
  }

  if (on('buy')) {
    await p.locator('button', { hasText: /^Alış$/ }).click(); await p.waitForTimeout(500);
    show('B0 open', await drawer(p));
    show('B0b selects', await p.locator('.agri-drawer-body select').evaluateAll((ss) => ss.map((s) => [s.value, [...s.options].map((o) => o.text)])));
    const num = p.locator('.agri-drawer-body input[type=number]');
    await typeIn(num.nth(0), '10');
    show('B1 qty 10 price empty', await drawer(p));
    await typeIn(num.nth(1), '5');
    show('B2 price 5', await drawer(p));
    await typeIn(num.nth(0), '-3');
    show('B2b qty -3 value', await num.nth(0).inputValue());
    await typeIn(num.nth(0), '2.5');
    await p.locator('.agri-drawer-body select').nth(2).selectOption('Nisyə'); await p.waitForTimeout(300);
    show('B3 Nisyə', await drawer(p));
    const beh = p.locator('.agri-drawer-body input[placeholder="0.00"]');
    for (const v of ['12.5', '20', '5']) { await beh.fill(v); await beh.dispatchEvent('input'); await p.waitForTimeout(250); show(`B4 beh «${v}»`, (await drawer(p)).text.filter((t) => /Beh|kassa|Ödəyən/.test(t))); }
    await beh.fill(''); await beh.dispatchEvent('input');
    const due = p.locator('.agri-drawer-body input[type=date]').first();
    await due.fill('2020-01-01'); await due.dispatchEvent('change'); await p.waitForTimeout(250);
    show('B5 due past', (await drawer(p)).text.filter((t) => /keçmişdə/.test(t)));
    await p.locator('.agri-drawer-body select').nth(2).selectOption('Köhnə qeyd'); await p.waitForTimeout(300);
    show('B6 Köhnə qeyd', await drawer(p));
    await p.locator('.agri-drawer-body select').nth(2).selectOption('Nağd'); await p.waitForTimeout(200);
    await typeIn(num.nth(1), '9999999');
    show('B7 overdraft', (await drawer(p)).text.slice(-4));
    await typeIn(num.nth(1), '5');
    const mat = p.locator('.agri-drawer-body input[placeholder^="material axtar"]');
    await mat.click(); await p.waitForTimeout(250);
    show('B8 material list', (await drawer(p)).text.slice(2, 14));
    await mat.fill('zzzz'); await p.waitForTimeout(250);
    show('B8b none', (await drawer(p)).text.slice(2, 6));
    await p.keyboard.press('Tab');
    const party = p.locator('.agri-drawer-body input[placeholder^="təchizatçı axtar"]');
    await party.click(); await party.fill('Yeni Firma'); await p.waitForTimeout(250);
    show('B9 party quick', (await drawer(p)).text.filter((t) => /Yeni Firma|tərəf/.test(t)));
    await p.keyboard.press('Tab');
    show('B10 Escape/outside keeps open', await closeProbe(p));
    // Persons: pick the first of each picker and save a cash purchase.
    const pk = p.locator('.agri-drawer-body input[placeholder="işçi axtar…"]');
    for (let i = 0; i < (await pk.count()); i++) { await pk.nth(i).click(); await p.waitForTimeout(250); await p.locator('.agri-drawer-body [data-selbox] > div > div').first().click(); await p.waitForTimeout(250); }
    show('B11 ready', (await drawer(p)).foot);
    await p.locator('button', { hasText: /^Yadda saxla$/ }).last().click(); await p.waitForTimeout(500);
    show('B12 toast', await toasts(p));
    show('B12b drawer after', !!(await drawer(p)));
    await p.locator('button', { hasText: /^Alış$/ }).click(); await p.waitForTimeout(500);
    show('B13 reopen keeps', (await drawer(p)).text.slice(0, 16));
    await p.locator('button', { hasText: /^Ləğv et$/ }).click(); await p.waitForTimeout(300);
  }

  if (on('imp')) {
    await p.locator('button', { hasText: /^İmport$/ }).click(); await p.waitForTimeout(400);
    show('I0 open', await card(p));
    const ta = p.locator('.agri-modal-card textarea');
    await ta.fill('Material;Miqdar;Qiymət;Qeyd\nParsinka (stolba);10;7;köhnə\nYoxdur;5;;\nParsinka (stolba);0;1;\nParsinka (stolba);10;7;x\nTros;abc;;\nmeftil;3,5;;');
    await ta.dispatchEvent('change'); await p.waitForTimeout(400);
    show('I1 preview', await card(p));
    show('I1b save', await btns(p, '^Yaz — '));
    show('I2 Escape/outside keeps open', await closeProbe(p));
    await p.locator('.agri-modal-card button', { hasText: 'Bağla' }).click(); await p.waitForTimeout(300);
  }

  if (on('exp')) {
    await p.locator('button', { hasText: /^İxrac$/ }).click(); await p.waitForTimeout(400);
    show('E0 drawer', await drawer(p));
    show('E0b select', await p.locator('.agri-drawer-body select').evaluateAll((ss) => ss.map((s) => [s.value, [...s.options].map((o) => o.text)])));
    await p.locator('button', { hasText: /^Ləğv et$/ }).click(); await p.waitForTimeout(300);
  }
} finally {
  await browser.close();
}
