// Group TX slice TX5 (inventory): the service modal «{ad} — baxım qeydi» and the delete confirm «Texnikanı sil?» of the
// prototype, live, beyond the map run tx0 D3 / D4 / W4 / W5: card, tile, note, error box styles, focus and Tab order,
// the counter / next rules at an empty, decimal and lower counter, a service on an aqreqat (counter 0), a double click on
// «Baxımı yaz», the Baxım tab after it; the delete confirm look, Escape / outside click, focus, a double click on «Sil».
// Writes stay in the throw-away browser context. Map: `wiki/prototype/Machinery Logic.md` §8, §9.
// Usage: SHOOMLA_OWNER_DATA=<file> timeout 280 node scripts/parity/tx/tx5-machinery-service-delete-proto.mjs [width]
//   env TX_ONLY=<regex>: only the steps whose tag matches.
import { LOGINS, openAs, nav, show, wait, toasts, modal } from '../s3-lf/lf-lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';
import { step, inp, btn, tab, isOpen, main, fields, look, state, tabWalk, openRow, closeAll } from './tx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
try {
  const p = await openAs(browser, width, LOGINS.sahib);
  p.setDefaultTimeout(8000);
  await nav(p, width, 'Texnika');
  await step('S1 service look + focus + Tab', async () => {
    await openRow(p, 'Belarus MTZ-82');
    await p.locator('main button', { hasText: 'Baxım yaz' }).first().click(); await wait(p, 400);
    show('S1 look', await look(p, ['^Baxımın PULU']));
    show('S1 Tab walk', await tabWalk(p, 9));
  }, p);
  await step('S2 counter / next rules', async () => {
    if (!(await isOpen(p))) { await openRow(p, 'Belarus MTZ-82'); await p.locator('main button', { hasText: 'Baxım yaz' }).first().click(); await wait(p, 400); }
    await inp(p, 'Nə edildi').fill(' abc ');
    await inp(p, 'Sayğac').fill(''); await wait(p, 200); show('S2 counter empty', { t: (await fields(p)).text.filter((x) => /yazılmalıdır|böyük olmalıdır/.test(x)), main: await main(p) });
    await inp(p, 'Sayğac').fill('3100.5'); await inp(p, 'Növbəti baxım').fill(''); await wait(p, 200); show('S2 counter 3100.5 lower, next empty', { t: (await fields(p)).text.filter((x) => /yazılmalıdır|böyük olmalıdır/.test(x)), main: await main(p) });
    await inp(p, 'Növbəti baxım').fill('3208.5'); await wait(p, 200); show('S2 next = machine counter', { t: (await fields(p)).text.filter((x) => /böyük olmalıdır/.test(x)), main: await main(p) });
    show('S2 error box look', (await look(p, ['böyük olmalıdır']))?.notes);
    await inp(p, 'Növbəti baxım').fill('3400.5'); await wait(p, 200); show('S2 next 3400.5', { t: (await fields(p)).text.filter((x) => /böyük olmalıdır/.test(x)), main: await main(p) });
    await inp(p, 'Tarix').fill('2099-01-01'); await wait(p, 200); show('S2 future date', await main(p));
    await inp(p, 'Tarix').fill('2026-12-04');
    const n0 = (await state(p)).svc;
    await btn(p, 'Baxımı yaz').dblclick(); await wait(p, 800);
    const s = await state(p);
    show('S2 save dblclick', { open: await isOpen(p), toasts: await toasts(p), added: s.svc - n0, svc: s.lastSvc, audit: s.audit[0] });
    await p.locator('main button', { hasText: /^Baxım$/ }).first().click(); await wait(p, 300);
    show('S2 Baxım tab', (await p.evaluate(() => document.querySelector('main').innerText.split('\n').map((t) => t.trim()).filter(Boolean))).filter((t, i, a) => i >= a.indexOf('TARIX') && i < a.indexOf('TARIX') + 12));
  }, p);
  await step('S3 aqreqat service', async () => {
    await tab(p, /^Aqreqat ·/);
    await openRow(p, 'Test aqreqati');
    await p.locator('main button', { hasText: 'Baxım yaz' }).first().click(); await wait(p, 400);
    show('S3 open', await fields(p));
    await inp(p, 'Nə edildi').fill('disk dəyişdi'); await wait(p, 200); show('S3 note typed, counter 0', { t: (await fields(p)).text.filter((x) => /yazılmalıdır|böyük/.test(x)), main: await main(p) });
    await inp(p, 'Sayğac').fill('5'); await wait(p, 200); show('S3 counter 5', await main(p));
    await btn(p, 'Baxımı yaz').click(); await wait(p, 700);
    show('S3 save', { open: await isOpen(p), toasts: await toasts(p), svc: (await state(p)).lastSvc, audit: (await state(p)).audit[0] });
    show('S3 card after', await p.evaluate(() => document.querySelector('main').innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 30)));
  }, p);
  await closeAll(p);
  await step('D1 delete look + Escape + outside + Tab', async () => {
    await tab(p, /^Özügedən ·/);
    await openRow(p, 'dwadwwq');
    await p.locator('main button', { hasText: 'Texnikanı sil' }).first().click(); await wait(p, 400);
    show('D1 look', await look(p, ['reyestrdən silinəcək', '^Texnikanı sil\\?$']));
    await p.keyboard.press('Escape'); await wait(p, 200); show('D1 after Escape', await isOpen(p));
    await p.mouse.click(5, 5); await wait(p, 200); show('D1 after outside', await isOpen(p));
    show('D1 Tab walk', await tabWalk(p, 4));
    const n0 = (await state(p)).machines;
    await btn(p, /^Sil$/).dblclick(); await wait(p, 800);
    show('D1 Sil dblclick', { open: await isOpen(p), toasts: await toasts(p), removed: n0 - (await state(p)).machines, audit: (await state(p)).audit[0], tabs: await p.locator('main button', { hasText: /^(Özügedən|Aqreqat) ·/ }).allInnerTexts() });
  }, p);
  await step('D2 delete a machine with work entries and fuel moves', async () => {
    await openRow(p, 'Belarus MTZ-82');
    await p.locator('main button', { hasText: 'Texnikanı sil' }).first().click(); await wait(p, 400);
    show('D2 modal', (await modal(p))?.text);
    await btn(p, /^Sil$/).click(); await wait(p, 700);
    show('D2 after', { toasts: await toasts(p), machines: (await state(p)).machines });
    await tab(p, /^Yanacaq$/);
    show('D2 journal lines with the machine', (await p.evaluate(() => document.querySelector('main').innerText.split('\n').map((t) => t.trim()).filter(Boolean))).filter((t) => / L → /.test(t)).slice(0, 4));
  }, p);
  await p.context().close();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
} finally {
  await browser.close();
}
