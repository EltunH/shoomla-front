// Gate BG5 r1 checker B: the prototype side of BW8h2 / BW8h3 with the owner's data (Sahib, Quba Bağı): purchase drawer
// (fields, edges, beh, due, Köhnə qeyd, save toast, reopen), bulk price, stocktake, transfer, import. Based on
// scripts/parity/mat/modals.mjs (read only), with the BG5 lock. Never resize: one page per width.
// Usage: SHOOMLA_OWNER_DATA=... node scripts/parity/gates/bg5/B/proto.mjs [width] > <scratchpad>/proto-<w>.txt
import { launch } from '../lock.mjs';
import { openProto, protoNav, show } from './blib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const card = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.offsetParent).pop();
    if (!c) return null;
    const r = c.getBoundingClientRect();
    return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, text: c.innerText.split('\n').map((t) => t.trim()).filter(Boolean) };
  });
const drawer = (p) =>
  p.evaluate(() => {
    const b = document.querySelector('.agri-drawer-body');
    if (!b) return null;
    const panel = b.parentElement;
    const r = panel.getBoundingClientRect();
    return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, text: b.innerText.split('\n').map((t) => t.trim()).filter(Boolean), foot: [...panel.lastElementChild.querySelectorAll('button')].map((x) => [x.innerText.trim(), getComputedStyle(x).backgroundColor, getComputedStyle(x).cursor]) };
  });
const btns = (p, re) =>
  p.locator('button').evaluateAll((a, re) => a.filter((b) => b.offsetParent && new RegExp(re).test(b.innerText.trim())).map((b) => { const c = getComputedStyle(b); return [b.innerText.trim(), c.backgroundColor, c.cursor]; }), re);
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).zIndex === '130').map((e) => e.innerText.trim()).filter(Boolean));
const typeIn = async (loc, v) => { await loc.fill(String(v)); await loc.dispatchEvent('change'); await loc.page().waitForTimeout(250); };
const rowBtn = (p, name, label) => p.locator('.agri-view div.agri-row').filter({ hasText: name }).filter({ has: p.locator('button', { hasText: label }) }).first().locator('button', { hasText: label }).click();
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };

try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Materiallar & Anbar');
  show('header buttons', await btns(p, '^(Alış|İmport|İxrac|Toplu qiymət ver)$'));
  await step('buy', async () => {
    await p.locator('button', { hasText: /^Alış$/ }).click(); await p.waitForTimeout(500);
    show('B0 open', await drawer(p));
    const num = p.locator('.agri-drawer-body input[type=number]');
    for (const v of ['0', '-3', '2.5', '1e2']) { await typeIn(num.nth(0), v); show(`B1 qty «${v}» value`, { v: await num.nth(0).inputValue(), foot: (await drawer(p)).foot.at(-1) }); }
    await typeIn(num.nth(0), '10');
    for (const v of ['', '0', '5']) { await typeIn(num.nth(1), v); const d = await drawer(p); show(`B2 price «${v}»`, { persons: d.text.filter((t) => /Tapşırıq|Ödəyən|Xərc|₼$/.test(t)), foot: d.foot.at(-1) }); }
    await p.locator('.agri-drawer-body select').nth(2).selectOption('Nisyə'); await p.waitForTimeout(300);
    show('B3 Nisyə', (await drawer(p)).text);
    const beh = p.locator('.agri-drawer-body input[placeholder="0.00"]');
    for (const v of ['-1', '0', '50', '60', '99999', '5']) { await beh.fill(v); await beh.dispatchEvent('input'); await p.waitForTimeout(250); show(`B4 beh «${v}»`, { v: await beh.inputValue(), t: (await drawer(p)).text.filter((t) => /Beh |kassasında|Ödəyən|bərabər/.test(t)) }); }
    await beh.fill(''); await beh.dispatchEvent('input');
    const dates = p.locator('.agri-drawer-body input[type=date]');
    show('B5 date inputs', await dates.evaluateAll((a) => a.map((d) => [d.value, d.min, d.max])));
    await dates.nth(0).fill('2020-01-01'); await dates.nth(0).dispatchEvent('change'); await p.waitForTimeout(250);
    show('B5 due past', (await drawer(p)).text.filter((t) => /keçmişdə/.test(t)));
    await dates.nth(0).fill(''); await dates.nth(0).dispatchEvent('change');
    await dates.nth(1).fill('2030-01-01'); await dates.nth(1).dispatchEvent('change'); await p.waitForTimeout(250);
    show('B5b future purchase date', { foot: (await drawer(p)).foot.at(-1), t: (await drawer(p)).text.filter((t) => /gələcək|tarix/i.test(t)) });
    await dates.nth(1).fill(''); await dates.nth(1).dispatchEvent('change'); await p.waitForTimeout(250);
    show('B5c empty purchase date', (await drawer(p)).foot.at(-1));
    await p.locator('.agri-drawer-body select').nth(2).selectOption('Köhnə qeyd'); await p.waitForTimeout(300);
    show('B6 Köhnə qeyd', (await drawer(p)).text);
    await p.locator('.agri-drawer-body select').nth(2).selectOption('Köçürmə'); await p.waitForTimeout(300);
    show('B7 Köçürmə', (await drawer(p)).text.filter((t) => /Tapşırıq|Ödəyən|kassa/.test(t)));
    await p.keyboard.press('Escape'); await p.mouse.click(5, 450); await p.waitForTimeout(300);
    show('B8 Escape/outside open', !!(await drawer(p)));
    await p.locator('button', { hasText: /^Ləğv et$/ }).click(); await p.waitForTimeout(300);
  });
  await step('price', async () => {
    await p.locator('button', { hasText: 'Toplu qiymət ver' }).click(); await p.waitForTimeout(400);
    show('P0 open', await card(p));
    const inp = p.locator('.agri-modal-card input').first();
    show('P0b input attrs', await inp.evaluate((i) => [i.type, i.min, i.step, i.placeholder]));
    for (const v of ['0', '-2', '1e2', '0.001', '1.5']) { await typeIn(inp, v); show(`P1 price «${v}»`, { v: await inp.inputValue(), btn: await btns(p, '^Qiymətləri yadda saxla$') }); }
    await p.keyboard.press('Escape'); await p.mouse.click(5, 450); await p.waitForTimeout(300);
    show('P2 Escape/outside open', !!(await card(p)));
    await p.locator('.agri-modal-card button', { hasText: 'Bağla' }).click(); await p.waitForTimeout(300);
  });
  await step('count', async () => {
    await rowBtn(p, 'Parsinka (stolba)', 'Sayım'); await p.waitForTimeout(400);
    show('C0 open', await card(p));
    const inp = p.locator('.agri-modal-card input').first();
    show('C0b input attrs', await inp.evaluate((i) => [i.type, i.min, i.placeholder]));
    for (const v of ['', '0', '-5', '2000', '1999.5', '2010', '1e3']) { await typeIn(inp, v); show(`C1 count «${v}»`, { v: await inp.inputValue(), diff: (await card(p)).text.slice(5, 9), save: await btns(p, '^Yadda saxla$') }); }
    await typeIn(inp, '1999');
    const rs = p.locator('.agri-modal-card input').nth(1);
    for (const v of ['ab', '  ab  ', 'abc']) { await typeIn(rs, v); show(`C2 reason «${v}»`, await btns(p, '^Yadda saxla$')); }
    await p.locator('.agri-modal-card button', { hasText: 'İmtina' }).click(); await p.waitForTimeout(300);
    await rowBtn(p, 'Parsinka (stolba)', 'Sayım'); await p.waitForTimeout(300);
    show('C3 reopen fields', await p.locator('.agri-modal-card input').evaluateAll((a) => a.map((i) => i.value)));
    await typeIn(p.locator('.agri-modal-card input').first(), '2010');
    await typeIn(p.locator('.agri-modal-card input').nth(1), 'tapıldı');
    await p.locator('.agri-modal-card button', { hasText: 'Yadda saxla' }).click(); await p.waitForTimeout(400);
    show('C4 surplus toast', await toasts(p));
  });
  await step('xfer', async () => {
    await rowBtn(p, 'Parsinka (stolba)', 'Transfer'); await p.waitForTimeout(400);
    show('X0 open', await card(p));
    const qty = p.locator('.agri-modal-card input[type=number]').first();
    show('X0b qty attrs', await qty.evaluate((i) => [i.type, i.min, i.placeholder]));
    for (const v of ['', '0', '-3', '99999', '2.5', '1e1']) { await typeIn(qty, v); const c = await card(p); show(`X1 qty «${v}»`, { v: await qty.inputValue(), err: c.text.filter((t) => /Miqdar 0-dan/.test(t)), btn: await btns(p, '^Transfer et$') }); }
    const date = p.locator('.agri-modal-card input[type=date]').first();
    show('X2 date attrs', await date.evaluate((d) => [d.value, d.min, d.max]));
    await p.keyboard.press('Escape'); await p.mouse.click(5, 450); await p.waitForTimeout(300);
    show('X3 Escape/outside open', !!(await card(p)));
    await p.locator('.agri-modal-card button', { hasText: 'İmtina' }).click(); await p.waitForTimeout(300);
  });
  await step('imp', async () => {
    await p.locator('button', { hasText: /^İmport$/ }).click(); await p.waitForTimeout(400);
    show('I0 open', await card(p));
    const ta = p.locator('.agri-modal-card textarea');
    await ta.fill('Material;Miqdar;Qiymət (₼/vahid);Qeyd\nAnker;2;1\nAnker;2;1\nAnker;5;1\n;5;;\nAnker;-2;;\nAnker;2;abc;\nAnker;2;-1;');
    await ta.dispatchEvent('change'); await p.waitForTimeout(400);
    show('I1 preview', await card(p));
    show('I1b save', await btns(p, '^Yaz — '));
    await ta.fill('   '); await ta.dispatchEvent('change'); await p.waitForTimeout(300);
    show('I2 spaces', (await card(p)).text.slice(-6));
    await p.locator('.agri-modal-card button', { hasText: 'Bağla' }).click(); await p.waitForTimeout(300);
  });
} finally {
  await browser.close();
}
