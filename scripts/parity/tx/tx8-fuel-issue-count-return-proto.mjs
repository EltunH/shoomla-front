// Group TX slice TX8 (inventory): fuel issue, count and return of the prototype, live, beyond the map run tx0 D6 / F3 ..
// F6: modal looks, target chips, focus and Tab order, the machine list with aqreqats and an issue saved to an aqreqat,
// the work-entry link and the kvartal box, the kvartal search, the save rule at 0 / negative / decimal / one letter /
// exactly the balance, a count equal to / above / below the expected with the surplus batch, a return of the whole debt
// with a double click and its detail. Writes stay in the throw-away browser context.
// Map: `wiki/prototype/Machinery Fuel Logic.md` §2, §9 .. §11.
// Usage: SHOOMLA_OWNER_DATA=<file> timeout 280 node scripts/parity/tx/tx8-fuel-issue-count-return-proto.mjs [width]
//   env TX_ONLY=<regex>: only the steps whose tag matches.
import { LOGINS, openAs, nav, show, wait, toasts, modal, mainLines } from '../s3-lf/lf-lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';
import { step, inp, btn, tab, isOpen, main, fields, look, state, tabWalk, closeAll, selItems, pickSel } from './tx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const open = async (p, re) => { await closeAll(p); await p.locator('main button', { hasText: re }).first().click(); await wait(p, 300); };
const detail0 = async (p) => { await p.locator('main div.agri-row[title="Detala bax"]').first().click(); await wait(p, 300); const t = (await modal(p))?.text; await btn(p, 'Bağla').click(); await wait(p, 200); return t; };

const browser = await launch();
try {
  const p = await openAs(browser, width, LOGINS.sahib);
  p.setDefaultTimeout(8000);
  await nav(p, width, 'Texnika');
  await tab(p, /^Yanacaq$/);
  await step('I1 issue look + chips + Tab', async () => {
    await open(p, /^Verilmə$/);
    show('I1 fields', await fields(p));
    show('I1 look', await look(p, ['^Verilmə PUL hərəkəti deyil', '^qalıq: ']));
    show('I1 chips', await p.evaluate(() => [...document.querySelectorAll('.agri-modal-card button')].filter((b) => /^(Texnika|Digər obyekt|Kənar şəxs)$/.test(b.innerText.trim())).map((b) => `${b.innerText.trim()}|${Math.round(b.getBoundingClientRect().width)}x${Math.round(b.getBoundingClientRect().height)}|${getComputedStyle(b).border}|${getComputedStyle(b).backgroundColor}|${getComputedStyle(b).fontSize}/${getComputedStyle(b).fontWeight}|${getComputedStyle(b).borderRadius}`)));
    show('I1 Tab walk', await tabWalk(p, 14));
  }, p);
  await step('I2 work link + kvartal', async () => {
    await open(p, /^Verilmə$/);
    const si = inp(p, 'İş qeydinə bağla'); const o = await si.locator('option').evaluateAll((x) => x.map((y) => y.value).filter(Boolean));
    await si.selectOption(o[0]); await wait(p, 200); show('I2 si picked labels', (await fields(p)).labels);
    show('I2 kvartal box look', (await look(p, ['^Kvartal: ']))?.notes);
    const m = inp(p, 'Texnika'); const mo = await m.locator('option').evaluateAll((x) => x.map((y) => `${y.value}|${y.text}`));
    await m.selectOption(mo.find((x) => /dwadwwq/.test(x)).split('|')[0]); await wait(p, 200);
    show('I2 machine changed', { labels: (await fields(p)).labels, si: (await fields(p)).controls.filter((c) => /bağlama/.test(c)) });
    const k = p.locator('.agri-modal-card input[placeholder^="kvartal axtar"]'); await k.click(); await wait(p, 300);
    show('I2 kvartal list', (await selItems(p))?.slice(0, 12)); show('I2 kvartal count', (await selItems(p))?.length);
    await k.fill('zzz'); await wait(p, 200); show('I2 kvartal zzz', await selItems(p));
    await p.keyboard.press('Escape'); await wait(p, 200); show('I2 Escape in kvartal list', { open: await isOpen(p), list: await selItems(p) });
  }, p);
  await step('I3 save rule', async () => {
    await open(p, /^Verilmə$/);
    for (const l of ['0', '-1', '0.5', '85', '85.004', '85.01']) { await inp(p, 'Litr').fill(l); await wait(p, 150); show(`I3 L «${l}»`, { main: await main(p), over: (await fields(p)).text.some((x) => /mənfi qalıq/.test(x)) }); }
    await inp(p, 'Litr').fill('2');
    await p.locator('.agri-modal-card button', { hasText: 'Digər obyekt' }).click(); await wait(p, 150);
    for (const o of ['', 'A', ' AB ']) { await inp(p, 'Obyekt').fill(o); await wait(p, 150); show(`I3 obyekt «${o}»`, await main(p)); }
    await p.locator('.agri-modal-card button', { hasText: 'Kənar şəxs' }).click(); await wait(p, 150);
    show('I3 kənar fields', (await fields(p)).labels);
    for (const o of ['A', ' AB ']) { await inp(p, 'Kənar şəxs').fill(o); await wait(p, 150); show(`I3 kənar «${o}»`, await main(p)); }
    await inp(p, 'Tarix').fill('2099-01-01'); await wait(p, 150); show('I3 date 2099', await main(p));
    await inp(p, 'Tarix').fill(''); await wait(p, 150); show('I3 date empty', await main(p));
  }, p);
  await step('I4 save to an aqreqat', async () => {
    await open(p, /^Verilmə$/);
    const m = inp(p, 'Texnika'); const mo = await m.locator('option').evaluateAll((x) => x.map((y) => `${y.value}|${y.text}`));
    await m.selectOption(mo.find((x) => /aqreqat/.test(x)).split('|')[0]); await wait(p, 200);
    await inp(p, 'Litr').fill('5');
    const n0 = (await state(p)).moves;
    await btn(p, 'Verilməni yaz').dblclick(); await wait(p, 800);
    show('I4 save', { open: await isOpen(p), toasts: await toasts(p), added: (await state(p)).moves - n0, mv: (await state(p)).lastMove, audit: (await state(p)).audit[0] });
    show('I4 detail', await detail0(p));
  }, p);
  await step('I5 object with kvartal', async () => {
    await open(p, /^Verilmə$/);
    await p.locator('.agri-modal-card button', { hasText: 'Digər obyekt' }).click(); await wait(p, 150);
    await inp(p, 'Obyekt').fill('Su nasosu'); await inp(p, 'Litr').fill('2.5');
    const k = p.locator('.agri-modal-card input[placeholder^="kvartal axtar"]'); await k.click(); await wait(p, 200); show('I5 kvartal picked', await pickSel(p, 'kvartal'));
    await btn(p, 'Verilməni yaz').click(); await wait(p, 700);
    show('I5 save', { toasts: await toasts(p), mv: (await state(p)).lastMove });
    show('I5 journal row', (await mainLines(p, 120)).filter((x) => /Su nasosu/.test(x)));
    show('I5 detail', await detail0(p));
  }, p);
  await step('C1 count', async () => {
    await open(p, /^Sayım$/);
    show('C1 look', await look(p, ['^Sayım pula toxunmur', '^Gözlənilən$']));
    const exp = (await fields(p)).text.find((x, i, a) => a[i - 1] === 'Gözlənilən'); show('C1 expected', exp);
    const e = parseFloat(String(exp).replace(/\s/g, '').replace(',', '.'));
    for (const f of [String(e), String(e + 5), String(e - 0.5), '']) {
      await inp(p, 'Faktiki qalıq').fill(f); await wait(p, 150);
      show(`C1 fact «${f}»`, { diff: await p.evaluate(() => { const c = [...document.querySelectorAll('.agri-modal-card div')].find((d) => d.innerText.trim() === 'Fərq'); const v = c?.nextElementSibling ?? c?.parentElement?.lastElementChild; return v ? `${v.innerText}|${getComputedStyle(v).color}` : null; }), main: await main(p) });
    }
    await inp(p, 'Faktiki qalıq').fill(String(e + 5));
    const n0 = (await state(p)).moves;
    await btn(p, 'Sayımı yaz').dblclick(); await wait(p, 800);
    show('C1 save surplus', { toasts: await toasts(p), added: (await state(p)).moves - n0, mv: (await state(p)).lastMove, audit: (await state(p)).audit[0] });
    show('C1 detail', await detail0(p));
    show('C1 journal + tank', (await mainLines(p, 40)).slice(7, 20));
  }, p);
  await step('R1 return', async () => {
    await closeAll(p);
    await p.locator('main button', { hasText: 'Qayıdış yaz' }).first().click(); await wait(p, 300);
    show('R1 look', await look(p, ['^kənarda: ', '^Qayıdan litr']));
    show('R1 Tab walk', await tabWalk(p, 7));
    for (const l of ['0', '0.5', '30', '30.004', '30.01', '']) { await inp(p, 'Litr').fill(l); await wait(p, 150); show(`R1 L «${l}»`, await main(p)); }
    await inp(p, 'Tarix').fill('2099-01-01'); await wait(p, 150); show('R1 date 2099', await main(p));
    await inp(p, 'Tarix').fill('2026-12-04'); await inp(p, 'Litr').fill('30');
    const n0 = (await state(p)).moves;
    await btn(p, 'Qayıdışı yaz').dblclick(); await wait(p, 800);
    show('R1 save', { toasts: await toasts(p), added: (await state(p)).moves - n0, mv: (await state(p)).lastMove, audit: (await state(p)).audit[0] });
    show('R1 kənar block after', (await mainLines(p, 60)).filter((x) => /Kənarda|Qonşu|Qayıdış yaz/.test(x)));
    show('R1 detail', await detail0(p));
  }, p);
  await p.context().close();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
} finally {
  await browser.close();
}
