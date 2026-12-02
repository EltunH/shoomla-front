// BG5 fix round 1, own live run of the Anbar fixes as the Sahib on Quba Bağı: G-1 (Q398 b search: no chip, no head
// count, the no-hit text), G-5 (a null line category), G-9 (purchase drawer reopen), G-10 (stocktake lost answer: new
// key, «Sistemdə» re-read), G-11 (import write refused 422 IM-rows / 423), G-34 (Escape / outside click keep the
// stocktake, transfer and bulk price dialogs). Usage: node scripts/parity/gates/bg5/fix-r1/stock.mjs [width] > <file>
import { dialog, flush, open, overflow, pickFarm, show, tr, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';
import { WRAP_INIT, calls, clearCalls, err, setStubs } from './wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const fill = (text, values) => text.replace(/\{\{(\w+)\}\}/g, (_, key) => values[key]);
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const browser = await launch();
let page;
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await setStubs(page, []).catch(() => {});
    await page.keyboard.press('Escape').catch(() => {});
    await wait(page, 500);
  }
};
const closeDialog = async () => {
  for (const name of [tr('common.actions.cancel'), 'İmtina', 'Bağla', 'Ləğv et']) {
    const b = dialog(page).getByRole('button', { name, exact: true });
    if (await b.count()) {
      await b.first().click({ timeout: 2000 }).catch(() => {});
      await wait(page, 500);
      return;
    }
  }
};
const search = () => page.getByRole('textbox', { name: tr('materials.stock.searchLabel') });
/** The toasts that appear after `fn` (older ones left out). */
const toastTexts = () =>
  page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((li) => li.innerText.replace(/\s+/g, ' ').trim()));
const newToasts = async (fn) => {
  const before = new Set(await toastTexts());
  await fn();
  await wait(page, 1500);
  return (await toastTexts()).filter((text) => !before.has(text));
};
const heads = () =>
  page.evaluate(() =>
    [...document.querySelectorAll('section h2')].map((h) => h.closest('section').querySelector('div').innerText.replace(/\s+/g, ' ').trim().slice(0, 80)),
  );
const rowButton = (name, button) =>
  page.getByRole('button', { name: new RegExp(`^${name}`) }).first().locator('..').getByRole('button', { name: button, exact: true });

try {
  console.log(`== width ${width} ==`);
  const opened = await open(browser, { email: 'sahib@shoomla.az', path: '/materials', width, init: WRAP_INIT });
  page = opened.page;
  const log = opened.log;
  await pickFarm(page, 'Quba Bağı');
  await wait(page, 1200);

  await step('G-1', async () => {
    await search().fill('parsinka');
    await wait(page, 900);
    show('G-1 «parsinka» chip count', await page.locator('[data-testid="stock-search-count"]').count());
    show('G-1 «parsinka» group heads', await heads());
    await search().fill('zzz');
    await wait(page, 900);
    show('G-1 «zzz» no-match text visible', await page.getByText(tr('materials.stock.noMatch')).isVisible());
    show('G-1 «zzz» chip / groups', { chip: await page.locator('[data-testid="stock-search-count"]').count(), groups: (await heads()).length });
    show('G-1 overflow', await overflow(page));
    await search().fill('');
    await wait(page, 700);
    show('G-1 no query heads', await heads());
  });

  await step('G-34', async () => {
    for (const [tag, openIt, title] of [
      ['stocktake', () => rowButton('Topaz 100 EC', tr('materials.stock.count')).click(), fill(tr('materials.stocktake.title'), { name: 'Topaz 100 EC' })],
      ['transfer', () => rowButton('Topaz 100 EC', tr('materials.stock.transfer')).click(), fill(tr('materials.transfer.title'), { name: 'Topaz 100 EC' })],
      ['bulk price', () => page.getByRole('button', { name: tr('materials.stock.bulkPriceButton') }).click(), tr('materials.bulkPrice.title')],
    ]) {
      await openIt();
      await page.getByRole('dialog', { name: title }).waitFor();
      await wait(page, 600);
      await page.keyboard.press('Escape');
      await wait(page, 400);
      const afterEscape = await page.getByRole('dialog', { name: title }).count();
      await page.mouse.click(4, 450);
      await wait(page, 400);
      show(`G-34 ${tag}`, { afterEscape, afterOutside: await page.getByRole('dialog', { name: title }).count() });
      await closeDialog();
    }
  });

  await step('G-10', async () => {
    const title = fill(tr('materials.stocktake.title'), { name: 'Topaz 100 EC' });
    await rowButton('Topaz 100 EC', tr('materials.stock.count')).click();
    const d = page.getByRole('dialog', { name: title });
    await d.waitFor();
    const system = () => d.getByRole('group', { name: tr('materials.stocktake.system') }).innerText();
    show('G-10 Sistemdə at open', await system());
    await d.getByLabel(new RegExp(`^${tr('materials.stocktake.counted')}`)).fill('6,5');
    await wait(page, 800);
    await d.getByLabel(new RegExp(`^${tr('materials.stocktake.reason')}`)).fill('dağılıb');
    await setStubs(page, [{ method: 'POST', re: '/v1/stocktakes$', lost: true, once: true, ...err(500, { code: 'INTERNAL' }) }]);
    await clearCalls(page);
    show('G-10 lost answer toast', await newToasts(() => d.getByRole('button', { name: tr('common.actions.save') }).click()));
    show('G-10 Sistemdə after the 500', await system());
    await d.getByLabel(new RegExp(`^${tr('materials.stocktake.counted')}`)).fill('6');
    await wait(page, 900);
    show('G-10 second save toast', await newToasts(() => d.getByRole('button', { name: tr('common.actions.save') }).click()));
    show('G-10 Topaz row after', (await page.getByRole('button', { name: /^Topaz 100 EC/ }).first().locator('..').innerText()).replace(/\s+/g, ' ').slice(0, 80));
    const posts = (await calls(page, 'stocktakes$|stocktakes ')).map((c) => JSON.parse(c.slice(c.indexOf('{'))));
    show('G-10 POST keys and lines', posts.map((p) => ({ clientUuid: p.clientUuid.slice(0, 8), lines: p.lines })));
    show('G-10 dialog open', await page.getByRole('dialog', { name: title }).count());
    await setStubs(page, []);
  });

  await step('G-9', async () => {
    const title = tr('materials.purchaseForm.title');
    const d = () => page.getByRole('dialog', { name: title });
    const field = (key) => d().getByLabel(new RegExp(`^${tr(key)}`)).first();
    await page.getByRole('button', { name: tr('materials.purchase') }).click();
    await d().waitFor();
    await wait(page, 700);
    const material = () => d().getByRole('combobox', { name: new RegExp(`^${tr('materials.purchaseForm.material')}`) });
    await material().click();
    await page.getByRole('option', { name: 'Karbamid' }).first().click();
    await field('materials.purchaseForm.kind').selectOption('EXPENSE');
    await field('materials.purchaseForm.pay').selectOption('CREDIT');
    await field('materials.purchaseForm.quantity').fill('5');
    await d().getByRole('button', { name: tr('common.actions.cancel') }).click();
    await wait(page, 600);
    await page.getByRole('button', { name: tr('materials.purchase') }).click();
    await d().waitFor();
    await wait(page, 900);
    // Every field of the reopened drawer: its label text and value.
    show(
      'G-9 reopened fields',
      await d().evaluate((root) =>
        [...root.querySelectorAll('input, select')].map((el) => {
          const label = el.labels?.[0]?.innerText ?? el.getAttribute('aria-label') ?? el.name ?? '';
          return `${label.replace(/\s+/g, ' ').trim().slice(0, 30)}=${el.value}`;
        }),
      ),
    );
    show('G-9 overflow', await overflow(page));
    await d().getByRole('button', { name: tr('common.actions.cancel') }).click();
    await wait(page, 500);
  });

  await step('G-11', async () => {
    const IMPORT = '/v1/imports/opening-stock$';
    const csv = 'Material;Miqdar;Qiymət (₼/vahid);Qeyd\nParsinka (stolba);10;7;\nAnker;9;1';
    for (const [tag, stub] of [
      ['422 IM-rows', err(422, { code: 'VALIDATION', rule: 'IM-rows', details: { errors: [{ line: 3, column: 'Miqdar', message: 'q' }] } })],
      ['423 LOCKED', err(423, { code: 'LOCKED', rule: 'R-52', details: { farmId: 'f1', lockDate: new Date().toISOString().slice(0, 10) } })],
    ]) {
      await page.getByRole('button', { name: tr('materials.import.label') }).first().click();
      await dialog(page).waitFor();
      await dialog(page).getByRole('textbox').first().fill(csv);
      await wait(page, 2200);
      const yaz = dialog(page).getByRole('button', { name: /^Yaz — / });
      show(`G-11 ${tag} before`, { yaz: await yaz.innerText(), disabled: await yaz.isDisabled() });
      await setStubs(page, [{ method: 'POST', re: IMPORT, bodyRe: '"dryRun":false', ...stub }]);
      show(`G-11 ${tag} toast`, await newToasts(() => yaz.click()));
      const list = dialog(page).getByRole('list', { name: tr('importModal.previewLabel') });
      show(`G-11 ${tag} rows`, (await list.getByRole('listitem').allInnerTexts()).map(clean));
      show(`G-11 ${tag} after`, { yaz: await yaz.innerText(), disabled: await yaz.isDisabled(), open: await dialog(page).count() });
      await setStubs(page, []);
      await closeDialog();
      await wait(page, 600);
    }
  });

  await step('G-5', async () => {
    await setStubs(page, [{ method: 'GET', re: '/v1/materials/stock\\?', patch: 'json.data.forEach((r) => { r.category = null; }); return json;' }]);
    await pickFarm(page, 'Şamaxı Bağı');
    await pickFarm(page, 'Quba Bağı');
    await wait(page, 1500);
    show('G-5 null category: retry button', await page.getByRole('button', { name: tr('common.actions.retry') }).count());
    show('G-5 null category: heads', await heads());
    await setStubs(page, []);
  });
  flush('end', log);
} finally {
  await browser.close();
}
