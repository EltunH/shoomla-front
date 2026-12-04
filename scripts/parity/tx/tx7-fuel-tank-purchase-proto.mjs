// Group TX slice TX7 (inventory): tank create / edit / delete and the fuel purchase of the prototype, live, beyond the
// map run tx0 D6 / F1 / F2 / F8: modal looks, focus and Tab order, the tank name / capacity / minimum edge values, a
// duplicate name, an emptied capacity, the delete confirm's Escape / outside click and a double click; the purchase
// defaults, the «Tapşırıq verən» / «Ödəyən» lists, the save rule at 0 / decimal / one-letter supplier, CƏM rounding, a
// cash purchase saved with a double click, its finance row and detail. Writes stay in the throw-away browser context.
// Map: `wiki/prototype/Machinery Fuel Logic.md` §4 .. §8.
// Usage: SHOOMLA_OWNER_DATA=<file> timeout 280 node scripts/parity/tx/tx7-fuel-tank-purchase-proto.mjs [width]
//   env TX_ONLY=<regex>: only the steps whose tag matches.
import { LOGINS, openAs, nav, show, wait, toasts, modal, mainLines } from '../s3-lf/lf-lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';
import { step, inp, btn, tab, isOpen, main, fields, look, state, tabWalk, closeAll, selItems, pickSel } from './tx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const cardOf = (p, name) => p.locator('main div:has(> button[title="Sil"])').filter({ hasText: name }).first();
const tankLines = (p) => p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => d.style.borderRadius === '14px' && d.querySelector('button[title="Sil"]')).map((c) => c.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 5).join(' / ')));

const browser = await launch();
try {
  const p = await openAs(browser, width, LOGINS.sahib);
  p.setDefaultTimeout(8000);
  await nav(p, width, 'Texnika');
  await tab(p, /^Yanacaq$/);
  await step('T1 tank create look + rules', async () => {
    await p.locator('main button', { hasText: /^Çən$/ }).first().click(); await wait(p, 300);
    show('T1 look', await look(p, ['^Çən aktiv bağa yazılır']));
    show('T1 Tab walk', await tabWalk(p, 6));
    for (const [n, c, m] of [[' A ', '', ''], ['AB', '', ''], ['AB', '0', ''], ['AB', '-5', ''], ['AB', '1.5', '-3'], ['AB', '100', '500']]) {
      await inp(p, 'Ad').fill(n); await inp(p, 'Tutum').fill(c); await inp(p, 'Minimum').fill(m); await wait(p, 150);
      show(`T1 name «${n}» cap «${c}» min «${m}»`, await main(p));
    }
    await p.keyboard.press('Escape'); await wait(p, 200); show('T1 after Escape', await isOpen(p));
    await inp(p, 'Ad').fill('Əsas çən'); await inp(p, 'Tutum').fill('0'); await inp(p, 'Minimum').fill('500');
    const n0 = (await state(p)).tanks;
    await btn(p, 'Yarat').dblclick(); await wait(p, 700);
    show('T1 duplicate name, cap 0, min 500 save', { toasts: await toasts(p), added: (await state(p)).tanks - n0, tank: (await state(p)).lastTank, audit: (await state(p)).audit[0], cards: await tankLines(p) });
  }, p);
  await step('T2 tank edit', async () => {
    const cards = p.locator('main div:has(> button[title="Sil"])');
    await cards.last().locator('button[title="Redaktə et"]').click(); await wait(p, 300);
    show('T2 look', await look(p, ['^Qeydlər çənə ada görə']));
    await inp(p, 'Ad').fill(' A '); await wait(p, 150); show('T2 name A', await main(p));
    await inp(p, 'Ad').fill('Əsas çən 2'); await inp(p, 'Tutum').fill('1000'); await inp(p, 'Minimum').fill('');
    await btn(p, 'Yadda saxla').dblclick(); await wait(p, 600);
    show('T2 save', { open: await isOpen(p), toasts: await toasts(p), audit: (await state(p)).audit.slice(0, 2), cards: await tankLines(p) });
  }, p);
  await step('T3 tank delete confirm', async () => {
    await cardOf(p, 'Əsas çən 2').locator('button[title="Sil"]').click(); await wait(p, 300);
    show('T3 look', await look(p, ['silmək təhlükəsizdir']));
    await p.keyboard.press('Escape'); await wait(p, 200); show('T3 after Escape', await isOpen(p));
    await p.mouse.click(5, 5); await wait(p, 200); show('T3 after outside', await isOpen(p));
    show('T3 Tab walk', await tabWalk(p, 3));
    const n0 = (await state(p)).tanks;
    await btn(p, /^Sil$/).dblclick(); await wait(p, 600);
    show('T3 Sil dblclick', { open: await isOpen(p), toasts: await toasts(p), removed: n0 - (await state(p)).tanks, audit: (await state(p)).audit[0] });
  }, p);
  await closeAll(p);
  await step('P1 purchase look + lists', async () => {
    await p.locator('main button', { hasText: /^Alış \(mədaxil\)$/ }).first().click(); await wait(p, 300);
    show('P1 fields', await fields(p));
    show('P1 look', await look(p, ['kassası · qalıq', '^Pul tərəfi avtomatik', '^CƏM$']));
    show('P1 Tab walk', await tabWalk(p, 12));
    const t = p.locator('.agri-modal-card input[placeholder="işçi axtar…"]').first(); await t.click(); await wait(p, 300);
    show('P1 Tapşırıq verən list', await selItems(p));
    await t.fill('zzz'); await wait(p, 200); show('P1 Tapşırıq verən zzz', await selItems(p));
    await p.keyboard.press('Escape'); await wait(p, 200); show('P1 Escape in list', { open: await isOpen(p), list: await selItems(p) });
    const o = p.locator('.agri-modal-card input[placeholder="işçi axtar…"]').last(); await o.click(); await o.fill(''); await wait(p, 300);
    show('P1 Ödəyən list', await selItems(p));
  }, p);
  await closeAll(p);
  await step('P2 save rule', async () => {
    await p.locator('main button', { hasText: /^Alış \(mədaxil\)$/ }).first().click(); await wait(p, 300);
    const t = p.locator('.agri-modal-card input[placeholder="işçi axtar…"]').first(); await t.click(); await wait(p, 200); await pickSel(p, '.'); await wait(p, 200);
    for (const [l, pr, s] of [['0', '1.2', 'SOCAR'], ['10', '0', 'SOCAR'], ['0.5', '1.105', 'SOCAR'], ['10', '1.2', 'A'], ['10', '1.2', ' AB '], ['-5', '1.2', 'SOCAR']]) {
      await inp(p, 'Litr').fill(l); await inp(p, 'Qiymət').fill(pr); await inp(p, 'Təchizatçı').fill(s); await wait(p, 150);
      show(`P2 L «${l}» prc «${pr}» party «${s}»`, { main: await main(p), sum: (await fields(p)).text.filter((x, i, a) => a[i - 1] === 'CƏM')[0] });
    }
    await inp(p, 'Tarix').fill(''); await wait(p, 150); show('P2 date empty', await main(p));
    await inp(p, 'Tarix').fill('2099-01-01'); await wait(p, 150); show('P2 date 2099', await main(p));
    await inp(p, 'Ödəniş').selectOption('Nisyə'); await wait(p, 150); show('P2 Nisyə labels', (await fields(p)).labels);
  }, p);
  await closeAll(p);
  await step('P3 cash save + detail', async () => {
    await p.locator('main button', { hasText: /^Alış \(mədaxil\)$/ }).first().click(); await wait(p, 300);
    await inp(p, 'Litr').fill('10'); await inp(p, 'Qiymət').fill('1.2'); await inp(p, 'Təchizatçı').fill(' SOCAR ');
    const t = p.locator('.agri-modal-card input[placeholder="işçi axtar…"]').first(); await t.click(); await wait(p, 200); show('P3 taps picked', await pickSel(p, '.')); await wait(p, 200);
    show('P3 ready', (await fields(p)).text.filter((x) => /CƏM|₼|kassası/.test(x)));
    const n0 = (await state(p)).moves;
    await btn(p, 'Mədaxil et').dblclick(); await wait(p, 800);
    const s = await state(p);
    show('P3 save', { open: await isOpen(p), toasts: await toasts(p), added: s.moves - n0, mv: s.lastMove, fin0: s.fin0, audit: s.audit[0], lock: s.lock });
    await p.locator('main div.agri-row[title="Detala bax"]').first().click(); await wait(p, 300);
    show('P3 detail', (await modal(p))?.text); await btn(p, 'Bağla').click(); await wait(p, 200);
    show('P3 tank card', (await mainLines(p, 30)).slice(7, 22));
  }, p);
  await p.context().close();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
} finally {
  await browser.close();
}
