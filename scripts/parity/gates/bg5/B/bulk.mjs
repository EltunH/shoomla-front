// Gate BG5 r1 checker B: BW8h2 bulk price H2-14 .. H2-17 (Sahib, Quba Bağı): list, edges, 422 R-07f with the late
// reason, 423, 500, lost answer, double click; then the finance purchase void (Q45 a reader): reason edges, body,
// slow answer + double click, the Anbar after it.
// Usage: SHOOMLA_OWNER_DATA=... node scripts/parity/gates/bg5/B/bulk.mjs [width] > <scratchpad>/bulk-<w>.txt
import { launch } from '../lock.mjs';
import { box, btnState, clean, err, flush, go, open, overflow, pickFarm, show, stub, stubHits, stubInit, takeWrites, toasts, wait } from './blib.mjs';
import { financeTab } from '../../../s3-rc/rcx-lib.mjs';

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
  const dlg = () => page.getByRole('dialog').last();
  const openBp = async () => {
    if (await page.getByRole('dialog').count()) return;
    await page.getByRole('button', { name: 'Toplu qiymət ver' }).click();
    await dlg().waitFor();
    await wait(page, 1200);
  };
  const saveBtn = () => dlg().getByRole('button', { name: 'Qiymətləri yadda saxla' });
  const inputs = () => dlg().locator('li input');
  const close = async () => {
    if (await page.getByRole('dialog').count()) await dlg().getByRole('button', { name: 'Bağla' }).click().catch(() => {});
    await wait(page, 400);
  };
  await step('H3-6 stocktake preview 404 / 500 (fresh values, no cache)', async () => {
    const section = page.locator('section', { has: page.getByRole('heading', { name: 'Anbarda' }) });
    const open404 = async () => {
      await section.getByRole('button', { name: /^Topaz 100 EC/ }).first().locator('xpath=..').getByRole('button', { name: 'Sayım' }).click();
      await dlg().waitFor();
      await wait(page, 600);
    };
    await stub(page, [{ method: 'POST', re: '^/v1/stocktakes/preview$', ...err(404, 'NOT_FOUND') }]);
    await open404();
    for (const v of ['5,25', '7,5']) {
      await dlg().getByLabel(/^Fiziki sayım/).fill(v);
      await wait(page, 1200);
      show(`H3-6 404 «${v}»`, { diff: clean(await dlg().locator('[aria-live=polite]').first().innerText()), reason: await dlg().getByLabel(/^Fərqin səbəbi/).count(), save: (await btnState(dlg().getByRole('button', { name: 'Yadda saxla' }))).disabled ? 'disabled' : 'enabled' });
    }
    await dlg().getByLabel(/^Fərqin səbəbi/).count();
    await stub(page, [{ method: 'POST', re: '^/v1/stocktakes/preview$', ...err(500, 'INTERNAL') }]);
    await dlg().getByLabel(/^Fiziki sayım/).fill('4,75');
    await wait(page, 1200);
    show('H3-6 500 «4,75»', { diff: clean(await dlg().locator('[aria-live=polite]').first().innerText()), save: (await btnState(dlg().getByRole('button', { name: 'Yadda saxla' }))).disabled ? 'disabled' : 'enabled' });
    await dlg().getByLabel(/^Fərqin səbəbi/).fill('dağılıb');
    await wait(page, 300);
    show('H3-6 500 with reason save', (await btnState(dlg().getByRole('button', { name: 'Yadda saxla' }))).disabled ? 'disabled' : 'enabled');
    show('H3-6 stub hits', (await stubHits(page)).map((h) => h.slice(0, 80)));
    await stub(page, []);
    await dlg().getByRole('button', { name: 'İmtina' }).click();
    await wait(page, 400);
    flush('H3-6', log);
  });
  await step('H2-14 open', async () => {
    show('banner', clean(await page.getByText(/alış qiyməti yoxdur/).first().innerText().catch(() => 'none')));
    await openBp();
    show('BP box', await box(dlg()));
    show('BP rows', (await dlg().getByRole('listitem').allInnerTexts()).map(clean));
    show('BP labels', await inputs().evaluateAll((a) => a.map((i) => i.getAttribute('aria-label'))));
    show('BP reads', log.reqs.filter((r) => /batches|stock/.test(r)));
    show('BP save', await btnState(saveBtn()));
    for (const v of ['0', '-2', 'abc', '  ', '0,001', '0,005', '1,5', '1.5']) {
      await inputs().first().fill(v);
      await wait(page, 200);
      show(`BP price «${v}»`, (await btnState(saveBtn())).disabled ? 'disabled' : 'enabled');
    }
    await inputs().first().fill('');
    await page.keyboard.press('Escape');
    await wait(page, 400);
    show('BP after Escape open', (await page.getByRole('dialog').count()) > 0);
    await openBp();
    await page.mouse.click(5, 450);
    await wait(page, 400);
    show('BP after outside open', (await page.getByRole('dialog').count()) > 0);
    await close();
    flush('H2-14', log);
  });
  const typeFirst = async (v = '2') => {
    await openBp();
    await inputs().first().fill(v);
    await wait(page, 200);
  };
  for (const [tag, rule] of [
    ['H2-17 423', err(423, 'LOCKED', { rule: 'R-52', details: { batchIds: ['x'] } })],
    ['BP 500', err(500, 'INTERNAL')],
    ['BP 422 price', err(422, 'VALIDATION', { rule: '3.7.5-price', details: { field: 'items' } })],
    ['BP 403', err(403, 'FORBIDDEN_SCOPE')],
  ]) {
    await step(tag, async () => {
      await typeFirst();
      await stub(page, [{ method: 'POST', re: '^/v1/price-overrides$', ...rule, once: true }]);
      await saveBtn().click();
      await wait(page, 1300);
      show(`${tag} open`, (await page.getByRole('dialog').count()) > 0);
      show(`${tag} toasts`, await toasts(page));
      show(`${tag} reads after`, log.reqs.filter((r) => /batches/.test(r)).length);
      log.reqs.length = 0;
      await stubHits(page);
      await stub(page, []);
      await close();
      flush(tag, log);
    });
  }
  await step('H2-16 R-07f', async () => {
    await openBp();
    const labels = await inputs().evaluateAll((a) => a.map((i) => i.getAttribute('aria-label')));
    const parsinka = labels.findIndex((l) => /Parsinka/.test(l));
    show('H2-16 parsinka index', parsinka);
    await inputs().nth(parsinka).fill('7');
    await saveBtn().click();
    await wait(page, 1300);
    show('H2-16 first', { open: (await page.getByRole('dialog').count()) > 0, text: clean(await dlg().innerText()).slice(-400), toasts: await toasts(page) });
    for (const r of ['', 'ab', '  ab  ']) {
      await dlg().getByLabel(/^Gecikmə səbəbi/).fill(r);
      await saveBtn().click();
      await wait(page, 600);
      show(`H2-16 reason «${r}»`, { alerts: (await dlg().locator('[role=alert]').allInnerTexts()).map(clean), writes: takeWrites(log, /price-overrides/).length });
    }
    await dlg().getByLabel(/^Gecikmə səbəbi/).fill('  qaimə gec gəldi ');
    await stub(page, [{ method: 'POST', re: '^/v1/price-overrides$', mode: 'pass', delay: 1800, once: true }]);
    await saveBtn().dblclick();
    await wait(page, 300);
    show('H2-16 in flight', await btnState(saveBtn()));
    await wait(page, 2300);
    show('H2-16 toasts', await toasts(page));
    const w = takeWrites(log, /price-overrides/);
    show('H2-16 POSTs', w.map((x) => x.slice(x.indexOf('{'))));
    await stubHits(page);
    flush('H2-16', log);
  });
  await step('H2-15 lost answer then resend', async () => {
    await openBp();
    show('H2-15 rows now', (await dlg().getByRole('listitem').allInnerTexts()).map(clean));
    await inputs().first().fill('3');
    await stub(page, [{ method: 'POST', re: '^/v1/price-overrides$', mode: 'afterWrite', ...err(500, 'INTERNAL'), once: true }]);
    await saveBtn().click();
    await wait(page, 1500);
    show('H2-15 after 500', { open: (await page.getByRole('dialog').count()) > 0, toasts: await toasts(page) });
    if (await page.getByRole('dialog').count()) {
      show('H2-15 rows after 500', (await dlg().getByRole('listitem').allInnerTexts()).map(clean));
      await saveBtn().click().catch(() => {});
      await wait(page, 1500);
    }
    show('H2-15 resend toasts', await toasts(page));
    const w = takeWrites(log, /price-overrides/);
    show('H2-15 POSTs', w.map((x) => x.slice(x.indexOf('{'))));
    await stubHits(page);
    await close();
    flush('H2-15', log);
  });
  // ---------- finance purchase void (Q45 a) ----------
  await step('void', async () => {
    await page.getByRole('button', { name: 'Alış', exact: true }).click();
    const drawer = page.getByRole('dialog', { name: 'Yeni anbar elementi' });
    await drawer.waitFor();
    const pick = async (label, q, opt) => { await drawer.getByRole('combobox', { name: label }).fill(q); await wait(page, 300); await drawer.getByRole('option', { name: opt }).first().click(); };
    await pick(/^Material/, 'karb', 'Karbamid');
    await drawer.getByLabel(/^Miqdar/).fill('4');
    await drawer.getByLabel(/^Alış qiyməti/).fill('2');
    await drawer.getByLabel(/^Tip/).selectOption('EXPENSE');
    await pick(/^Tapşırıq verən/, 'elşən', 'Elşən Quliyev');
    await pick(/^Ödəyən/, 'rauf', 'Rauf Hüseynov');
    await wait(page, 800);
    await drawer.getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(page, 1500);
    const t = await toasts(page);
    const docNo = /MA-\d+/.exec(t.join(' '))?.[0];
    show('void purchase', { t, docNo });
    takeWrites(log, /x/);
    await go(page, '/finance');
    await financeTab(page, width, 'Məsrəf');
    await wait(page, 1200);
    const x = page.getByRole('button', { name: `${docNo} — ləğv et` });
    show('void × count', await x.count());
    await x.first().click();
    await wait(page, 600);
    show('void dialog', clean(await dlg().innerText()));
    const reasonBox = dlg().getByRole('textbox').first();
    const confirm = dlg().getByRole('button', { name: /Ləğv et|Təsdiqlə|Bəli/ }).last();
    for (const r of ['', 'ab', '   ']) {
      await reasonBox.fill(r);
      await wait(page, 200);
      show(`void reason «${r}»`, await btnState(confirm));
    }
    await reasonBox.fill(' səhv alış ');
    await stub(page, [{ method: 'POST', re: '^/v1/purchases/[^/]+/void$', mode: 'pass', delay: 1800, once: true }]);
    await confirm.dblclick();
    await wait(page, 300);
    show('void in flight', await btnState(confirm).catch(() => null));
    await wait(page, 2300);
    show('void toasts', await toasts(page));
    show('void writes', takeWrites(log, /void/).map((w) => w.slice(0, 300)));
    show('void row after', clean(await page.locator('tr', { hasText: docNo }).first().innerText().catch(() => 'none')));
    await stubHits(page);
    flush('void', log);
    show('void overflow', await overflow(page));
  });
  show('overflow', await overflow(page));
} finally {
  await browser.close();
}
