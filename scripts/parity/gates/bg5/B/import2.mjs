// Gate BG5 r1 checker B: BW8h3 import second pass (the first run stopped at its time limit): dry run 403, «Yaz» with a
// slow answer and a double click (H3-15), the write refused 423 / 500 / 422 IM-rows.
// Usage: SHOOMLA_OWNER_DATA=... node scripts/parity/gates/bg5/B/import2.mjs [width] > <scratchpad>/import2-<w>.txt
import { launch } from '../lock.mjs';
import { btnState, clean, err, flush, open, pickFarm, show, stub, stubHits, stubInit, takeWrites, toasts, wait } from './blib.mjs';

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
    await page.getByRole('button', { name: 'İmport', exact: true }).click();
    await dlg().waitFor();
    await wait(page, 400);
  };
  const close = async () => {
    if (await page.getByRole('dialog').count()) await dlg().getByRole('button', { name: 'Bağla' }).click().catch(() => {});
    await wait(page, 400);
  };
  const paste = async (text) => {
    await dlg().getByRole('textbox', { name: 'Cədvəl mətni' }).fill(text);
    await wait(page, 2200);
  };
  const state = async (tag) => {
    const rows = await dlg().getByRole('list', { name: 'Önizləmə' }).getByRole('listitem').allInnerTexts().catch(() => []);
    const save = dlg().getByRole('button', { name: /^Yaz — / });
    show(tag, { rows: rows.map(clean), save: `${clean(await save.innerText())} ${(await btnState(save)).disabled ? 'disabled' : 'enabled'}`, fail: clean(await dlg().getByText(/Yoxlama alınmadı/).allInnerTexts().then((a) => a.join(' | '))) });
  };
  await step('dry 403', async () => {
    await openImp();
    await stub(page, [{ method: 'POST', re: '^/v1/imports/opening-stock$', ...err(403, 'FORBIDDEN_SCOPE') }]);
    await paste(`${H}\nAnker;2;1`);
    await state('dry 403');
    await stub(page, []);
    await close();
  });
  await step('H3-15', async () => {
    await openImp();
    await paste(`${H}\nAnker;2;1\nTros;3`);
    await state('H3-15 dry');
    takeWrites(log, /./);
    await stub(page, [{ method: 'POST', re: '^/v1/imports/opening-stock$', mode: 'pass', delay: 1800, once: true }]);
    const save = dlg().getByRole('button', { name: /^Yaz — / });
    await save.dblclick();
    await wait(page, 300);
    show('H3-15 in flight', await btnState(save));
    show('H3-15 in flight close', await btnState(dlg().getByRole('button', { name: 'Bağla' })));
    await page.keyboard.press('Escape');
    await wait(page, 200);
    show('H3-15 Escape in flight keeps', (await page.getByRole('dialog').count()) > 0);
    await wait(page, 2500);
    show('H3-15 toasts', await toasts(page));
    show('H3-15 open', (await page.getByRole('dialog').count()) > 0);
    show('H3-15 writes', takeWrites(log, /opening-stock/).map((x) => x.slice(x.indexOf('{'))));
    show('H3-15 reads after', log.reqs.filter((r) => /materials\/(stock|batches)/.test(r)).length);
    await stubHits(page);
    await close();
    flush('H3-15', log);
  });
  for (const [tag, rule] of [
    ['write 423', err(423, 'LOCKED', { rule: 'R-52', details: { farmId: 'f1', lockDate: '2026-12-02' } })],
    ['write 500', err(500, 'INTERNAL')],
    ['write IM-rows', err(422, 'VALIDATION', { rule: 'IM-rows', details: { errors: [{ line: 2, column: 'Material', message: 'x' }] } })],
  ]) {
    await step(tag, async () => {
      await openImp();
      await paste(`${H}\nAnker;9;1`);
      await stub(page, [{ method: 'POST', re: '^/v1/imports/opening-stock$', ...rule, once: true }]);
      await dlg().getByRole('button', { name: /^Yaz — / }).click();
      await wait(page, 1500);
      show(`${tag} toasts`, await toasts(page));
      show(`${tag} open`, (await page.getByRole('dialog').count()) > 0);
      if (await page.getByRole('dialog').count()) await state(`${tag} after`);
      show(`${tag} stub`, (await stubHits(page)).map((h) => h.slice(0, 80)));
      await stub(page, []);
      await close();
      flush(tag, log);
    });
  }
} finally {
  await browser.close();
}
