// Gate BG5 r1 checker B: BW8h3 stocktake (H3-1 .. H3-7) and stock transfer (H3-8, H3-9) on the app (Sahib, Quba
// Bağı, Topaz 100 EC): edge inputs, bodies, double click with a slow answer, the lost answer, preview 404, 409
// STALE_UPDATE, 422 R-12, 423, 500; transfer 404 preview / write, 409 STOCK_INSUFFICIENT, 423; Escape / outside click.
// Usage: SHOOMLA_OWNER_DATA=... node scripts/parity/gates/bg5/B/stock.mjs [width] > <scratchpad>/stock-<w>.txt
import { launch } from '../lock.mjs';
import { box, btnState, clean, err, flush, open, overflow, pickFarm, show, stub, stubHits, stubInit, takeWrites, toasts, wait } from './blib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
let page;
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await page.keyboard.press('Escape').catch(() => {});
    await wait(page, 400);
  }
};
try {
  const o = await open(browser, { email: 'sahib@shoomla.az', path: '/materials', width, init: stubInit });
  page = o.page;
  const log = o.log;
  await pickFarm(page, 'Quba Bağı');
  flush('open', log);
  const section = () => page.locator('section', { has: page.getByRole('heading', { name: 'Anbarda' }) });
  const dlg = () => page.getByRole('dialog').last();
  const rowAction = async (name, action) => {
    const row = section().getByRole('button', { name }).first().locator('xpath=..');
    await row.getByRole('button', { name: action }).click();
    await dlg().waitFor();
    await wait(page, 700);
  };
  const closeDlg = async () => {
    if (await page.getByRole('dialog').count()) await dlg().getByRole('button', { name: 'İmtina' }).click().catch(() => {});
    await wait(page, 400);
  };
  const diff = async () => clean(await dlg().locator('[aria-live=polite]').first().innerText());
  const alerts = async () => (await dlg().locator('[role=alert]').allInnerTexts()).map(clean);
  const st = async (tag) => show(tag, { diff: await diff(), reason: await dlg().getByLabel(/^Fərqin səbəbi/).count(), alerts: await alerts(), save: (await btnState(dlg().getByRole('button', { name: 'Yadda saxla' }))).disabled ? 'disabled' : 'enabled' });
  const counted = () => dlg().getByLabel(/^Fiziki sayım/);
  const reason = () => dlg().getByLabel(/^Fərqin səbəbi/);
  const saveBtn = () => dlg().getByRole('button', { name: 'Yadda saxla' });

  await step('stocktake open + edges', async () => {
    await rowAction(/^Topaz 100 EC/, 'Sayım');
    show('ST box', await box(dlg()));
    show('ST text', clean(await dlg().innerText()));
    show('ST placeholder', await counted().getAttribute('placeholder'));
    for (const v of ['', '0', '-5', 'abc', '7,5', '7.5', '  ', '6', '6,0004', '1e3']) {
      await counted().fill(v);
      await wait(page, 900);
      await st(`ST counted «${v}»`);
    }
    await counted().fill('6');
    await wait(page, 600);
    for (const r of ['ab', '  ab  ', 'abc']) {
      await reason().fill(r);
      await wait(page, 300);
      await st(`ST reason «${r}»`);
    }
    await page.keyboard.press('Escape');
    await wait(page, 400);
    show('ST after Escape open', (await page.getByRole('dialog').count()) > 0);
    if (!(await page.getByRole('dialog').count())) await rowAction(/^Topaz 100 EC/, 'Sayım');
    await page.mouse.click(5, 450);
    await wait(page, 400);
    show('ST after outside click open', (await page.getByRole('dialog').count()) > 0);
    await closeDlg();
    flush('ST edges', log);
  });
  const refuse = async (tag, rule, value = '6', why = 'dağılıb') => {
    await rowAction(/^Topaz 100 EC/, 'Sayım');
    await counted().fill(value);
    await wait(page, 500);
    if (why && (await reason().count())) await reason().fill(why);
    await wait(page, 500);
    await stub(page, [{ method: 'POST', re: '^/v1/stocktakes$', ...rule, once: true }]);
    await saveBtn().click();
    await wait(page, 1300);
    show(`${tag} open`, (await page.getByRole('dialog').count()) > 0);
    if (await page.getByRole('dialog').count()) show(`${tag} dialog`, clean(await dlg().innerText()));
    show(`${tag} toasts`, await toasts(page));
    show(`${tag} stub`, (await stubHits(page)).map((h) => h.slice(0, 300)));
    await stub(page, []);
    await closeDlg();
    flush(tag, log);
  };
  await step('H3-6 preview 404', async () => {
    await stub(page, [{ method: 'POST', re: '^/v1/stocktakes/preview$', ...err(404, 'NOT_FOUND') }]);
    await rowAction(/^Topaz 100 EC/, 'Sayım');
    await counted().fill('6');
    await wait(page, 1000);
    await st('H3-6 404 count 6');
    await counted().fill('7,5');
    await wait(page, 1000);
    await st('H3-6 404 count equal');
    await stub(page, [{ method: 'POST', re: '^/v1/stocktakes/preview$', ...err(500, 'INTERNAL') }]);
    await counted().fill('6');
    await wait(page, 1000);
    await st('H3-6 500 count 6');
    await stub(page, []);
    await closeDlg();
  });
  await step('H3-4 STALE', () => refuse('H3-4 STALE', err(409, 'STALE_UPDATE', { rule: '3.0.4-1', details: { materialId: 'x', systemMilli: 5000 } })));
  await step('H3-5 R-12', () => refuse('H3-5 R-12', err(422, 'VALIDATION', { rule: 'R-12', details: { materialId: 'x' } })));
  await step('H3-7 LOCKED', () => refuse('H3-7 LOCKED', err(423, 'LOCKED', { rule: 'R-52', details: { farmId: 'f1', lockDate: '2026-12-02', field: 'businessDate', date: '2026-12-02' } })));
  await step('ST 500', () => refuse('ST 500', err(500, 'INTERNAL')));
  await step('H3-3 lost answer', async () => {
    await rowAction(/^Topaz 100 EC/, 'Sayım');
    await counted().fill('7');
    await wait(page, 400);
    await reason().fill('dağılıb');
    await wait(page, 500);
    await stub(page, [{ method: 'POST', re: '^/v1/stocktakes$', mode: 'afterWrite', ...err(500, 'INTERNAL'), once: true }]);
    await saveBtn().click();
    await wait(page, 1500);
    show('H3-3 after 500 toasts', await toasts(page));
    show('H3-3 open', (await page.getByRole('dialog').count()) > 0);
    if (await page.getByRole('dialog').count()) show('H3-3 dialog after 500 (system re-read?)', clean(await dlg().innerText()));
    if (await page.getByRole('dialog').count()) {
      await saveBtn().click();
      await wait(page, 1500);
    }
    show('H3-3 resend toasts', await toasts(page));
    const w = takeWrites(log, /\/v1\/stocktakes( |$)/);
    show('H3-3 bodies', w.map((x) => x.slice(x.indexOf('{'))));
    show('H3-3 stub', (await stubHits(page)).length);
    await closeDlg();
    flush('H3-3', log);
  });
  await step('H3-3b lost answer, then another count', async () => {
    await rowAction(/^Topaz 100 EC/, 'Sayım');
    show('H3-3b system before', clean(await dlg().getByRole('group').first().innerText()));
    await counted().fill('6,5');
    await wait(page, 400);
    await reason().fill('dağılıb');
    await wait(page, 500);
    await stub(page, [{ method: 'POST', re: '^/v1/stocktakes$', mode: 'afterWrite', ...err(500, 'INTERNAL'), once: true }]);
    await saveBtn().click();
    await wait(page, 1500);
    show('H3-3b system after 500', clean(await dlg().getByRole('group').first().innerText()));
    await counted().fill('6');
    await wait(page, 800);
    if (await reason().count()) await reason().fill('dağılıb');
    await wait(page, 400);
    await saveBtn().click();
    await wait(page, 1500);
    show('H3-3b toasts', await toasts(page));
    const w = takeWrites(log, /\/v1\/stocktakes( |$)/);
    show('H3-3b bodies', w.map((x) => x.slice(x.indexOf('{'))));
    await stubHits(page);
    await closeDlg();
    await rowAction(/^Topaz 100 EC/, 'Sayım');
    show('H3-3b system on reopen (user asked 6)', clean(await dlg().getByRole('group').first().innerText()));
    await closeDlg();
    flush('H3-3b', log);
  });
  await step('H3-1 shortage, slow, dblclick', async () => {
    await rowAction(/^Topaz 100 EC/, 'Sayım');
    show('H3-1 system', clean(await dlg().getByRole('group').first().innerText()));
    await counted().fill('6');
    await wait(page, 400);
    await reason().fill('dağılıb');
    await wait(page, 800);
    await stub(page, [{ method: 'POST', re: '^/v1/stocktakes$', mode: 'pass', delay: 1800, once: true }]);
    await saveBtn().dblclick();
    await wait(page, 300);
    show('H3-1 in flight save', await btnState(saveBtn()));
    show('H3-1 in flight cancel', await btnState(dlg().getByRole('button', { name: 'İmtina' })));
    await page.keyboard.press('Escape');
    await wait(page, 200);
    show('H3-1 Escape in flight keeps', (await page.getByRole('dialog').count()) > 0);
    await wait(page, 2300);
    show('H3-1 toasts', await toasts(page));
    const w = takeWrites(log, /\/v1\/stocktakes( |$)/);
    show('H3-1 POST count', w.length);
    show('H3-1 bodies', w.map((x) => x.slice(x.indexOf('{'))));
    await stubHits(page);
    flush('H3-1', log);
  });
  await step('H3-2 equal', async () => {
    await rowAction(/^Topaz 100 EC/, 'Sayım');
    const sys = clean(await dlg().getByRole('group').first().innerText());
    show('H3-2 system', sys);
    await counted().fill(sys.split(' ')[0]);
    await wait(page, 1000);
    await st('H3-2 equal');
    await saveBtn().click();
    await wait(page, 1300);
    show('H3-2 toasts', await toasts(page));
    const w = takeWrites(log, /\/v1\/stocktakes( |$)/);
    show('H3-2 bodies', w.map((x) => x.slice(x.indexOf('{'))));
    flush('H3-2', log);
  });

  // ---------- transfer ----------
  const qty = () => dlg().getByLabel(/^Miqdar/);
  const tSave = () => dlg().getByRole('button', { name: 'Transfer et' });
  const pick = async (label, query, option) => {
    await dlg().getByRole('combobox', { name: label }).fill(query);
    await wait(page, 300);
    await dlg().getByRole('option', { name: option }).first().click();
  };
  const persons = async () => {
    await pick(/^İstəyən/, 'vasif', 'Vasif Məmmədov');
    await pick(/^Təhvil verən/, 'elşən', 'Elşən Quliyev');
  };
  await step('transfer open + edges', async () => {
    await rowAction(/^Topaz 100 EC/, 'Transfer');
    show('TR box', await box(dlg()));
    show('TR text', clean(await dlg().innerText()));
    show('TR target options', await dlg().locator('select').first().evaluate((s) => [...s.options].map((o) => o.text)).catch(() => null));
    await persons();
    for (const v of ['', '0', '-3', 'abc', '99999', '2,5', '2.5', '  ']) {
      await qty().fill(v);
      await wait(page, 1100);
      show(`TR qty «${v}»`, { alerts: await alerts(), save: await btnState(tSave()).then((b) => `${b.disabled ? 'disabled' : 'enabled'} ${b.bg}`) });
    }
    await qty().fill('2');
    await wait(page, 1100);
    show('TR qty 2 text', clean(await dlg().innerText()));
    await dlg().getByLabel(/^Tarix/).fill('');
    await wait(page, 400);
    show('TR date empty save', (await btnState(tSave())).disabled);
    await page.keyboard.press('Escape');
    await wait(page, 400);
    show('TR after Escape open', (await page.getByRole('dialog').count()) > 0);
    await closeDlg();
    flush('TR edges', log);
  });
  await step('H3-9 preview 404', async () => {
    await stub(page, [{ method: 'POST', re: '^/v1/stock-transfers/preview$', ...err(404, 'NOT_FOUND') }]);
    await rowAction(/^Topaz 100 EC/, 'Transfer');
    await persons();
    await qty().fill('1');
    await wait(page, 1200);
    show('H3-9 404 text', clean(await dlg().innerText()));
    show('H3-9 404 save', await btnState(tSave()));
    await stub(page, [{ method: 'POST', re: '^/v1/stock-transfers/preview$', ...err(404, 'NOT_FOUND') }, { method: 'POST', re: '^/v1/stock-transfers$', ...err(404, 'NOT_FOUND'), once: true }]);
    await tSave().click();
    await wait(page, 1300);
    show('H3-9 write 404 open', (await page.getByRole('dialog').count()) > 0);
    show('H3-9 write 404 toasts', await toasts(page));
    show('H3-9 stub', (await stubHits(page)).map((h) => h.slice(0, 400)));
    await stub(page, []);
    await closeDlg();
    flush('H3-9', log);
  });
  for (const [tag, rule] of [
    ['TR 409', err(409, 'STOCK_INSUFFICIENT', { rule: '3.7.5-stock' })],
    ['TR 423', err(423, 'LOCKED', { rule: 'R-52', details: { farmId: 'f2', lockDate: '2026-12-02', field: 'businessDate', date: '2026-12-02' } })],
    ['TR 500', err(500, 'INTERNAL')],
  ]) {
    await step(tag, async () => {
      await rowAction(/^Topaz 100 EC/, 'Transfer');
      await persons();
      await qty().fill('1');
      await wait(page, 1200);
      await stub(page, [{ method: 'POST', re: '^/v1/stock-transfers$', ...rule, once: true }]);
      await tSave().click();
      await wait(page, 1300);
      show(`${tag} open`, (await page.getByRole('dialog').count()) > 0);
      show(`${tag} toasts`, await toasts(page));
      show(`${tag} alerts`, (await page.getByRole('dialog').count()) ? await alerts() : null);
      await stubHits(page);
      await closeDlg();
      flush(tag, log);
    });
  }
  await step('H3-8 transfer, slow, dblclick', async () => {
    await rowAction(/^Topaz 100 EC/, 'Transfer');
    await persons();
    await qty().fill('1');
    await dlg().getByLabel(/^Qeyd/).fill('  test qeyd ');
    await wait(page, 1300);
    await stub(page, [{ method: 'POST', re: '^/v1/stock-transfers$', mode: 'pass', delay: 1800, once: true }]);
    await tSave().dblclick();
    await wait(page, 300);
    show('H3-8 in flight', await btnState(tSave()));
    await wait(page, 2300);
    show('H3-8 toasts', await toasts(page));
    const w = takeWrites(log, /\/v1\/stock-transfers( |$)/);
    show('H3-8 POST count', w.length);
    show('H3-8 bodies', w.map((x) => x.slice(x.indexOf('{'))));
    await stubHits(page);
    flush('H3-8', log);
  });
  show('overflow', await overflow(page));
} finally {
  await browser.close();
}
