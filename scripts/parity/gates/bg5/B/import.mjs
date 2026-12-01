// Gate BG5 r1 checker B: BW8h3 opening stock import H3-10 .. H3-15 on the app (Sahib, Quba Bağı): the dry-run body
// and CSV, the answer per line with the mock and with stubbed answers (EXISTS / REPEATED, 422 IM-rows, 423, IM-format,
// 422 csv, 500), «Yaz» with a slow answer and a double click, empty / spaces paste, Escape / outside click, template.
// Usage: SHOOMLA_OWNER_DATA=... node scripts/parity/gates/bg5/B/import.mjs [width] > <scratchpad>/import-<w>.txt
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
const H = 'Material;Miqdar;Qiymət (₼/vahid);Qeyd';
try {
  const o = await open(browser, { email: 'sahib@shoomla.az', path: '/materials', width, init: stubInit });
  page = o.page;
  const log = o.log;
  await pickFarm(page, 'Quba Bağı');
  flush('open', log);
  const dlg = () => page.getByRole('dialog').last();
  const openImp = async () => {
    if (await page.getByRole('dialog').count()) return;
    await page.getByRole('button', { name: 'İmport', exact: true }).click();
    await dlg().waitFor();
    await wait(page, 500);
  };
  const close = async () => {
    if (await page.getByRole('dialog').count()) await dlg().getByRole('button', { name: 'Bağla' }).click().catch(() => {});
    await wait(page, 400);
  };
  const paste = async (text) => {
    await dlg().getByRole('textbox', { name: 'Cədvəl mətni' }).fill(text);
    await wait(page, 2200);
  };
  const preview = async (tag) => {
    const counts = await dlg().getByText(/yeni · \d+ dəyişiksiz/).innerText().catch(() => null);
    const rows = await dlg().getByRole('list', { name: 'Önizləmə' }).getByRole('listitem').allInnerTexts().catch(() => []);
    const save = dlg().getByRole('button', { name: /^Yaz — / });
    show(`${tag}`, { counts: clean(counts), rows: rows.map(clean), save: (await save.count()) ? `${clean(await save.innerText())} ${(await btnState(save)).disabled ? 'disabled' : 'enabled'}` : null, other: clean(await dlg().getByText(/Yoxlama alınmadı|şablon|böyük/).allInnerTexts().then((a) => a.join(' | ')).catch(() => '')) });
    const w = takeWrites(log, /opening-stock/);
    show(`${tag} writes`, w.map((x) => x.slice(x.indexOf('{'))));
    show(`${tag} stub`, (await stubHits(page)).map((h) => h.slice(0, 420)));
  };

  // ---- bulk price second pass (H2-15 lost answer, Q46 a spent unpriced batch) ----
  const bp = async () => {
    await page.getByRole('button', { name: 'Toplu qiymət ver' }).click();
    await dlg().waitFor();
    await wait(page, 1200);
  };
  await step('H2-15 lost answer', async () => {
    await bp();
    await dlg().locator('li input').first().fill('3');
    await stub(page, [{ method: 'POST', re: '^/v1/price-overrides$', mode: 'afterWrite', ...err(500, 'INTERNAL'), once: true }]);
    await dlg().getByRole('button', { name: 'Qiymətləri yadda saxla' }).click();
    await wait(page, 1500);
    show('H2-15 after 500', { open: (await page.getByRole('dialog').count()) > 0, toasts: await toasts(page), rows: (await dlg().getByRole('listitem').allInnerTexts()).map(clean) });
    if ((await dlg().locator('li input').count()) > 0) {
      await dlg().getByRole('button', { name: 'Qiymətləri yadda saxla' }).click().catch(() => {});
      await wait(page, 1500);
    }
    show('H2-15 resend toasts', await toasts(page));
    const w = takeWrites(log, /price-overrides/);
    show('H2-15 POSTs', w.map((x) => x.slice(x.indexOf('{'))));
    await stubHits(page);
    if (await page.getByRole('dialog').count()) await dlg().getByRole('button', { name: 'Bağla' }).click();
    await wait(page, 500);
    flush('H2-15', log);
  });
  await step('Q46 spent unpriced batch', async () => {
    // A «Köhnə qeyd» purchase without a price of Tros, then a stocktake of Tros to 0.
    await page.getByRole('button', { name: 'Alış', exact: true }).click();
    const d = page.getByRole('dialog', { name: 'Yeni anbar elementi' });
    await d.waitFor();
    await d.getByRole('combobox', { name: /^Material/ }).fill('tros');
    await wait(page, 300);
    await d.getByRole('option').first().click();
    await d.getByLabel(/^Miqdar/).fill('2');
    await d.getByLabel(/^Ödəniş/).selectOption('RETRO');
    await wait(page, 600);
    await d.getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(page, 1500);
    show('Q46 retro toasts', await toasts(page));
    const section = page.locator('section', { has: page.getByRole('heading', { name: 'Anbarda' }) });
    await section.getByRole('button', { name: /^Tros/ }).first().locator('xpath=..').getByRole('button', { name: 'Sayım' }).click();
    await dlg().waitFor();
    await wait(page, 600);
    show('Q46 Tros system', clean(await dlg().getByRole('group').first().innerText()));
    await dlg().getByLabel(/^Fiziki sayım/).fill('0');
    await wait(page, 400);
    await dlg().getByLabel(/^Fərqin səbəbi/).fill('itib');
    await wait(page, 500);
    await dlg().getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(page, 1500);
    show('Q46 count toasts', await toasts(page));
    await bp();
    show('Q46 rows', (await dlg().getByRole('listitem').allInnerTexts()).map(clean));
    const labels = await dlg().locator('li input').evaluateAll((a) => a.map((i) => i.getAttribute('aria-label')));
    const i = labels.findIndex((l) => /Tros/.test(l));
    show('Q46 labels', labels);
    if (i >= 0) {
      await dlg().locator('li input').nth(i).fill('4');
      await dlg().getByRole('button', { name: 'Qiymətləri yadda saxla' }).click();
      await wait(page, 1500);
      show('Q46 price spent toasts', await toasts(page));
      show('Q46 writes', takeWrites(log, /price-overrides/).map((x) => x.slice(x.indexOf('{'))));
    }
    if (await page.getByRole('dialog').count()) await dlg().getByRole('button', { name: 'Bağla' }).click();
    await wait(page, 500);
    flush('Q46', log);
  });
  await step('open', async () => {
    await openImp();
    show('IMP box', await box(dlg()));
    show('IMP text', clean(await dlg().innerText()));
    const dl = page.waitForEvent('download', { timeout: 4000 }).catch(() => null);
    await dlg().getByRole('button', { name: /Nümunə şablon/ }).click().catch(async () => dlg().getByRole('link', { name: /Nümunə şablon/ }).click());
    const d = await dl;
    if (d) {
      const path = await d.path();
      const { readFileSync } = await import('node:fs');
      show('IMP template', { name: d.suggestedFilename(), text: JSON.stringify(readFileSync(path, 'utf8')) });
    } else show('IMP template', 'no download event');
    for (const t of ['', '   ', '\n\n']) {
      await paste(t);
      await preview(`IMP paste «${JSON.stringify(t)}»`);
    }
    await page.keyboard.press('Escape');
    await wait(page, 400);
    show('IMP after Escape open', (await page.getByRole('dialog').count()) > 0);
    await openImp();
    await page.mouse.click(5, 450);
    await wait(page, 400);
    show('IMP after outside click open', (await page.getByRole('dialog').count()) > 0);
    await close();
    flush('IMP open', log);
  });
  await step('H3-10 csv body', async () => {
    await openImp();
    await paste(`${H}\nParsinka (stolba);10;7;"a; b"\nAnker;3,5;0,805;qeyd "x"\nTros;1 000,0004;;\n;;;\nKarbamid;2.5;1.234;`);
    await preview('H3-10 mock dry run');
    await close();
    flush('H3-10', log);
  });
  await step('H3-12 repeated (mock)', async () => {
    await openImp();
    await paste(`${H}\nAnker;2;1\nAnker;2;1\nanker;5;1`);
    await preview('H3-12 mock');
    await close();
    flush('H3-12', log);
  });
  await step('H3-13 broken (mock)', async () => {
    await openImp();
    await paste(`${H}\nYoxdur;5\nAnker;abc\nAnker;0\nTros;2;1.5.0\n;5\nAnker;2;0,0001\nAnker;-2`);
    await preview('H3-13 mock');
    await close();
    flush('H3-13', log);
  });
  const stubbed = async (tag, rule, text = `${H}\nAnker;2;1\nTros;3\nParsinka (stolba);4;7`) => {
    await openImp();
    await stub(page, [{ method: 'POST', re: '^/v1/imports/opening-stock$', ...rule }]);
    await paste(text);
    await preview(tag);
    await stub(page, []);
    await close();
    flush(tag, log);
  };
  await step('H3-11 EXISTS', () => stubbed('H3-11 EXISTS', { status: 200, body: { data: { dryRun: true, created: 2, skipped: [{ line: 3, name: 'Tros', reason: 'EXISTS' }] } } }));
  await step('H3-13 IM-rows', () => stubbed('H3-13 IM-rows', err(422, 'VALIDATION', { rule: 'IM-rows', details: { errors: [{ line: 2, column: 'Material', message: 'material not found' }, { line: 3, column: 'Miqdar', message: 'quantity must be > 0' }, { line: 4, column: 'Qiymət (₼/vahid)', message: 'bad price' }, { line: 4, column: 'Qeyd', message: 'note too long' }] } })));
  await step('H3-14 LOCKED', () => stubbed('H3-14 LOCKED', err(423, 'LOCKED', { rule: 'R-52', details: { farmId: 'f1', lockDate: '2026-12-02' } })));
  await step('IM-format', () => stubbed('IM-format', err(422, 'VALIDATION', { rule: 'IM-format', details: { errors: [{ line: 1, message: 'header' }] } })));
  await step('422 csv', () => stubbed('422 csv', err(422, 'VALIDATION', { details: [{ field: 'csv', constraints: { maxLength: 'x' } }] })));
  await step('dry 500', () => stubbed('dry 500', err(500, 'INTERNAL')));
  await step('dry 403', () => stubbed('dry 403', err(403, 'FORBIDDEN_SCOPE')));
  await step('H3-15 write, slow, dblclick', async () => {
    await openImp();
    await paste(`${H}\nAnker;2;1\nTros;3`);
    await preview('H3-15 dry');
    await stub(page, [{ method: 'POST', re: '^/v1/imports/opening-stock$', mode: 'pass', delay: 1800, once: true }]);
    const save = dlg().getByRole('button', { name: /^Yaz — / });
    await save.dblclick();
    await wait(page, 300);
    show('H3-15 in flight', await btnState(save));
    show('H3-15 in flight close', await btnState(dlg().getByRole('button', { name: 'Bağla' })));
    await wait(page, 2500);
    show('H3-15 toasts', await toasts(page));
    show('H3-15 open', (await page.getByRole('dialog').count()) > 0);
    const w = takeWrites(log, /opening-stock/);
    show('H3-15 writes', w.map((x) => x.slice(x.indexOf('{'))));
    await stubHits(page);
    flush('H3-15', log);
  });
  await step('H3-15 write refused 423 / 500', async () => {
    for (const [tag, rule] of [['write 423', err(423, 'LOCKED', { rule: 'R-52', details: { farmId: 'f1', lockDate: '2026-12-02' } })], ['write 500', err(500, 'INTERNAL')], ['write IM-rows', err(422, 'VALIDATION', { rule: 'IM-rows', details: { errors: [{ line: 2, column: 'Material', message: 'x' }] } })]]) {
      await openImp();
      await paste(`${H}\nAnker;9;1`);
      await stub(page, [{ method: 'POST', re: '^/v1/imports/opening-stock$', ...rule, once: true }]);
      const save = dlg().getByRole('button', { name: /^Yaz — / });
      await save.click();
      await wait(page, 1500);
      show(`${tag} toasts`, await toasts(page));
      show(`${tag} open`, (await page.getByRole('dialog').count()) > 0);
      if (await page.getByRole('dialog').count()) await preview(`${tag} after`);
      await stub(page, []);
      await close();
      flush(tag, log);
    }
  });
  show('overflow', await overflow(page));
} finally {
  await browser.close();
}
