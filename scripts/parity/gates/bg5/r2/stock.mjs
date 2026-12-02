// Gate BG5 round 2, Anbar side: re-check of the round 1 fixes G-1 (Q398 b search, Q613 text), G-5 (null category),
// G-9 (purchase drawer keeps the last picks), G-10 (stocktake key per typed count, «Sistemdə» re-read), G-11 (import
// «Yaz» refused), G-34 (Escape / outside click on the stocktake, transfer and bulk price dialogs; import modal as is),
// plus the controls that read the changed data. Failures through the fetch wrapper (`page.route` does not see what the
// MSW worker answers). Usage: node scripts/parity/gates/bg5/r2/stock.mjs [width] > <file outside the repo>
import { dialog, flush, open, overflow, pickFarm, show, tr, wait, box } from '../lib.mjs';
import { launch } from '../lock.mjs';
import { WRAP_INIT, calls, clearCalls, err, setStubs } from '../fix-r1/wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const t0 = Date.now();
const fill = (text, values) => text.replace(/\{\{(\w+)\}\}/g, (_, key) => values[key]);
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const browser = await launch();
let page;
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await setStubs(page, []).catch(() => {});
    for (const name of ['İmtina', 'Ləğv et', 'Bağla']) {
      const b = page.getByRole('dialog').getByRole('button', { name, exact: true });
      if (await b.count()) await b.first().click({ timeout: 2000 }).catch(() => {});
    }
    await wait(page, 600);
  }
};
const search = () => page.getByRole('textbox', { name: tr('materials.stock.searchLabel') });
const toastTexts = () =>
  page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((li) => li.innerText.replace(/\s+/g, ' ').trim()));
const newToasts = async (fn, ms = 1500) => {
  const before = new Set(await toastTexts());
  await fn();
  await wait(page, ms);
  return (await toastTexts()).filter((text) => !before.has(text));
};
const heads = () =>
  page.evaluate(() =>
    [...document.querySelectorAll('section h2')].map((h) =>
      h.closest('section').querySelector('div').innerText.replace(/\s+/g, ' ').trim().slice(0, 80),
    ),
  );
const rowsShown = () =>
  page.evaluate(() =>
    [...document.querySelectorAll('section h2')].flatMap((h) =>
      [...h.closest('section').querySelectorAll('li')].map((li) => li.innerText.replace(/\s+/g, ' ').trim().slice(0, 60)),
    ),
  );
/** Any «N qeyd» text inside the search bar (the Q398 a chip). */
const searchBarCounts = () =>
  search().evaluate((input) =>
    [...input.parentElement.querySelectorAll('*')].map((e) => e.textContent.trim()).filter((x) => /\d+\s*qeyd/.test(x)),
  );
const rowButton = (name, button) =>
  page.getByRole('button', { name: new RegExp(`^${name}`) }).first().locator('..').getByRole('button', { name: button, exact: true });
const fields = (root) =>
  root.evaluate((d) =>
    [...d.querySelectorAll('input, select')].map((el) => {
      const label = el.labels?.[0]?.innerText ?? el.getAttribute('aria-label') ?? el.name ?? '';
      return `${label.replace(/\s+/g, ' ').trim().slice(0, 24)}=${el.value}`;
    }),
  );

try {
  console.log(`== width ${width} ==`);
  const opened = await open(browser, { email: 'sahib@shoomla.az', path: '/materials', width, init: WRAP_INIT });
  page = opened.page;
  const log = opened.log;
  await pickFarm(page, 'Quba Bağı');
  await wait(page, 1200);

  await step('G-1', async () => {
    const cards = async () => clean(await page.locator('main').innerText()).match(/İnventar\s*\d+|Gübrə[^\d]*\d+|Ting\s*\d+/g);
    show('G-1 cards before', await cards());
    for (const q of ['parsinka', 'anbarı', 'zzz', '   ', ' parsinka ']) {
      await search().fill(q);
      await wait(page, 900);
      const noMatch = page.getByText(tr('materials.stock.noMatch'));
      show(`G-1 «${q}»`, {
        barCounts: await searchBarCounts(),
        chip: await page.locator('[data-testid="stock-search-count"]').count(),
        heads: await heads(),
        rows: (await rowsShown()).length,
        noMatch: (await noMatch.count()) ? { box: await box(noMatch.first()), cls: await noMatch.first().getAttribute('class') } : null,
        clear: await page.getByRole('button', { name: /Təmizlə/ }).count(),
      });
    }
    show('G-1 cards while searching', await cards());
    await search().fill('zzz');
    await wait(page, 700);
    await page.getByRole('button', { name: /Təmizlə/ }).first().click();
    await wait(page, 700);
    show('G-1 after «Təmizlə»', { value: await search().inputValue(), heads: await heads() });
    show('G-1 overflow', await overflow(page));
    // The 0 material (Şamaxı «Anker», round 1 G-2): a row on screen and no «0 qeyd» chip now.
    await pickFarm(page, 'Şamaxı Bağı');
    await search().fill('Anker');
    await wait(page, 900);
    show('G-1 Şamaxı «Anker»', { barCounts: await searchBarCounts(), heads: await heads(), rows: await rowsShown(), noMatch: await page.getByText(tr('materials.stock.noMatch')).count() });
    await search().fill('');
    await pickFarm(page, 'Bütün bağlar');
    await search().fill('parsinka');
    await wait(page, 1200);
    show('G-1 «Bütün bağlar» «parsinka»', { barCounts: await searchBarCounts(), heads: await heads(), rows: await rowsShown() });
    await search().fill('');
    await pickFarm(page, 'Quba Bağı');
    await wait(page, 900);
  });

  await step('G-34', async () => {
    for (const [tag, openIt, title, closeName] of [
      ['stocktake', () => rowButton('Topaz 100 EC', tr('materials.stock.count')).click(), fill(tr('materials.stocktake.title'), { name: 'Topaz 100 EC' }), 'İmtina'],
      ['transfer', () => rowButton('Topaz 100 EC', tr('materials.stock.transfer')).click(), fill(tr('materials.transfer.title'), { name: 'Topaz 100 EC' }), 'İmtina'],
      ['bulk price', () => page.getByRole('button', { name: tr('materials.stock.bulkPriceButton') }).click(), tr('materials.bulkPrice.title'), 'Bağla'],
    ]) {
      const d = () => page.getByRole('dialog', { name: title });
      await openIt();
      await d().waitFor();
      await wait(page, 600);
      await page.keyboard.press('Escape');
      await wait(page, 400);
      const afterEscape = await d().count();
      await page.mouse.click(3, 450);
      await wait(page, 400);
      const afterOutside = await d().count();
      // The header × (`aria-label` «Bağla»); confirm dialogs have none (Modal.tsx:210).
      const x = d().locator('button[aria-label="Bağla"]');
      const hasX = await x.count();
      if (hasX) await x.first().click();
      await wait(page, 500);
      const afterX = hasX ? await d().count() : 'no ×';
      if (afterX !== 0) await d().getByRole('button', { name: closeName, exact: true }).last().click();
      else {
        await openIt();
        await d().waitFor();
        await wait(page, 400);
        await d().getByRole('button', { name: closeName, exact: true }).last().click();
      }
      await wait(page, 500);
      show(`G-34 ${tag}`, { afterEscape, afterOutside, afterX, afterButton: await d().count() });
    }
    // Import modal (left as is, owner OQ-18 / OQ-24 reading): Escape closes it.
    await page.getByRole('button', { name: tr('materials.import.label') }).first().click();
    await dialog(page).waitFor();
    await wait(page, 500);
    await page.keyboard.press('Escape');
    await wait(page, 500);
    show('G-34 import modal after Escape (count of dialogs)', await page.getByRole('dialog').count());
  });

  await step('G-10 changed count', async () => {
    const title = fill(tr('materials.stocktake.title'), { name: 'Topaz 100 EC' });
    await rowButton('Topaz 100 EC', tr('materials.stock.count')).click();
    const d = page.getByRole('dialog', { name: title });
    await d.waitFor();
    const system = () => d.getByRole('group', { name: tr('materials.stocktake.system') }).innerText();
    const counted = () => d.getByLabel(new RegExp(`^${tr('materials.stocktake.counted')}`));
    const reason = () => d.getByLabel(new RegExp(`^${tr('materials.stocktake.reason')}`));
    show('G-10 Sistemdə at open', await system());
    await counted().fill('6,5');
    await wait(page, 800);
    await reason().fill('dağılıb');
    await setStubs(page, [{ method: 'POST', re: '/v1/stocktakes$', lost: true, once: true, ...err(500, { code: 'INTERNAL' }) }]);
    await clearCalls(page);
    const r0 = log.reqs.length;
    show('G-10 lost answer toast', await newToasts(() => d.getByRole('button', { name: tr('common.actions.save') }).click()));
    show('G-10 stock re-reads after the 500', log.reqs.slice(r0).filter((r) => r.startsWith('GET /v1/materials/stock?')).length);
    show('G-10 Sistemdə after the 500', await system());
    show('G-10 difference after the 500', clean(await d.innerText()).match(/(Uyğundur|Əskik|Artıq)[^—]*—[^.]*/)?.[0] ?? null);
    await counted().fill('6');
    await wait(page, 900);
    show('G-10 reason field after change', await reason().count());
    if (await reason().count()) {
      show('G-10 reason value kept', await reason().inputValue());
    }
    show('G-10 second save toast', await newToasts(() => d.getByRole('button', { name: tr('common.actions.save') }).click()));
    const posts = (await calls(page, 'stocktakes ')).map((c) => JSON.parse(c.slice(c.indexOf('{'))));
    show('G-10 POSTs', posts.map((p) => ({ key: p.clientUuid.slice(0, 8), lines: p.lines })));
    show('G-10 Topaz row after', clean(await page.getByRole('button', { name: /^Topaz 100 EC/ }).first().locator('..').innerText()).slice(0, 80));
  });

  await step('G-10 same form retry', async () => {
    const title = fill(tr('materials.stocktake.title'), { name: 'Topaz 100 EC' });
    await rowButton('Topaz 100 EC', tr('materials.stock.count')).click();
    const d = page.getByRole('dialog', { name: title });
    await d.waitFor();
    await wait(page, 600);
    const system = () => d.getByRole('group', { name: tr('materials.stocktake.system') }).innerText();
    show('G-10b Sistemdə at open', await system());
    await d.getByLabel(new RegExp(`^${tr('materials.stocktake.counted')}`)).fill('5,5');
    await wait(page, 800);
    await d.getByLabel(new RegExp(`^${tr('materials.stocktake.reason')}`)).fill('itib');
    await setStubs(page, [{ method: 'POST', re: '/v1/stocktakes$', lost: true, once: true, ...err(500, { code: 'INTERNAL' }) }]);
    await clearCalls(page);
    show('G-10b lost answer toast', await newToasts(() => d.getByRole('button', { name: tr('common.actions.save') }).click()));
    show('G-10b Sistemdə after the 500', await system());
    show('G-10b difference shown', clean(await d.innerText()).match(/(Uyğundur|Əskik|Artıq)[^—]*—[^.]*/)?.[0] ?? null);
    show('G-10b save enabled', !(await d.getByRole('button', { name: tr('common.actions.save') }).isDisabled()));
    show('G-10b retry toast', await newToasts(() => d.getByRole('button', { name: tr('common.actions.save') }).click()));
    const posts = (await calls(page, 'stocktakes ')).map((c) => JSON.parse(c.slice(c.indexOf('{'))));
    show('G-10b POSTs', posts.map((p) => ({ key: p.clientUuid.slice(0, 8), lines: p.lines })));
    show('G-10b dialog open', await d.count());
    if (await d.count()) await d.getByRole('button', { name: 'İmtina', exact: true }).click();
    show('G-10b Topaz row after', clean(await page.getByRole('button', { name: /^Topaz 100 EC/ }).first().locator('..').innerText()).slice(0, 80));
    await setStubs(page, []);
  });

  await step('G-9', async () => {
    const d = () => page.getByRole('dialog', { name: tr('materials.purchaseForm.title') });
    const openDrawer = async () => {
      await page.getByRole('button', { name: tr('materials.purchase'), exact: true }).click();
      await d().waitFor();
      await wait(page, 900);
    };
    const pick = async (label, query, option) => {
      await d().getByRole('combobox', { name: label }).fill(query);
      await wait(page, 400);
      await d().getByRole('option', { name: option }).first().click();
      await wait(page, 300);
    };
    await openDrawer();
    show('G-9 first open', await fields(d()));
    await pick(/^Material/, 'karb', 'Karbamid');
    await d().getByLabel(/^Miqdar/).fill('5');
    await d().getByLabel(/^Alış qiyməti/).fill('2');
    await d().getByLabel(/^Tip/).selectOption('EXPENSE');
    await d().getByLabel(/^Ödəniş/).selectOption('BANK_TRANSFER');
    await wait(page, 300);
    await pick(/^Tapşırıq verən/, 'elşən', 'Elşən Quliyev');
    await pick(/^Ödəyən/, 'rauf', 'Rauf Hüseynov');
    // Close by an outside click (drawers close on it, OQ-18).
    await page.mouse.click(3, 450);
    await wait(page, 700);
    show('G-9 closed by outside click', (await d().count()) === 0);
    // At 390 the drawer covers the width (no outside): «Ləğv et» closes it instead.
    if (await d().count()) {
      await d().getByRole('button', { name: tr('common.actions.cancel') }).click();
      await wait(page, 600);
    }
    await openDrawer();
    show('G-9 reopen (outside click)', await fields(d()));
    // The persons show only with a price (Q44 a): type one to read them.
    await d().getByLabel(/^Alış qiyməti/).fill('2');
    await wait(page, 600);
    show('G-9 reopen persons (price typed)', await fields(d()));
    await d().getByRole('button', { name: tr('common.actions.cancel') }).click();
    await wait(page, 500);
    await pickFarm(page, 'Şamaxı Bağı');
    await openDrawer();
    show('G-9 other farm (Şamaxı)', await fields(d()));
    await d().getByRole('button', { name: tr('common.actions.cancel') }).click();
    await wait(page, 500);
    await pickFarm(page, 'Quba Bağı');
    await openDrawer();
    show('G-9 back on Quba (Şamaxı close was last)', await fields(d()));
    // A save keeps them too.
    await pick(/^Material/, 'topaz', 'Topaz 100 EC');
    await d().getByLabel(/^Miqdar/).fill('1');
    await d().getByLabel(/^Alış qiyməti/).fill('1');
    await d().getByLabel(/^Ödəniş/).selectOption('CASH');
    await wait(page, 300);
    await pick(/^Tapşırıq verən/, 'elşən', 'Elşən Quliyev');
    await pick(/^Ödəyən/, 'rauf', 'Rauf Hüseynov');
    await wait(page, 900);
    show('G-9 save toast', await newToasts(() => d().getByRole('button', { name: tr('common.actions.save') }).click(), 2000));
    await openDrawer();
    show('G-9 reopen after save', await fields(d()));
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
      const area = dialog(page).getByRole('textbox').first();
      await area.fill(csv);
      await wait(page, 2200);
      const yaz = dialog(page).getByRole('button', { name: /^Yaz — / });
      const list = dialog(page).getByRole('list', { name: tr('importModal.previewLabel') });
      show(`G-11 ${tag} before`, { yaz: await yaz.innerText(), disabled: await yaz.isDisabled() });
      await setStubs(page, [{ method: 'POST', re: IMPORT, bodyRe: '"dryRun":false', once: true, ...stub }]);
      await clearCalls(page);
      show(`G-11 ${tag} toast`, await newToasts(() => yaz.click(), 2200));
      show(`G-11 ${tag} rows`, (await list.getByRole('listitem').allInnerTexts()).map(clean));
      show(`G-11 ${tag} after`, { yaz: await yaz.innerText(), disabled: await yaz.isDisabled(), open: await dialog(page).count() });
      show(`G-11 ${tag} writes`, (await calls(page, 'opening-stock')).map((c) => (c.includes('"dryRun":false') ? 'write' : 'dry run')));
      // Another file text: the normal dry run again.
      await clearCalls(page);
      await area.fill(`${csv}\nKarbamid;2;1`);
      await wait(page, 2200);
      show(`G-11 ${tag} edited file`, { rows: (await list.getByRole('listitem').allInnerTexts()).map(clean), yaz: await yaz.innerText(), disabled: await yaz.isDisabled(), dryRuns: (await calls(page, 'opening-stock')).length });
      // The same file again: the refused write's verdict (no dry run sent).
      await clearCalls(page);
      await area.fill(csv);
      await wait(page, 2200);
      show(`G-11 ${tag} same file again`, { rows: (await list.getByRole('listitem').allInnerTexts()).map(clean), yaz: await yaz.innerText(), dryRuns: (await calls(page, 'opening-stock')).length });
      await setStubs(page, []);
      await dialog(page).getByRole('button', { name: 'Bağla', exact: true }).first().click();
      await wait(page, 600);
      show(`G-11 ${tag} reopen same file`, '');
      await page.getByRole('button', { name: tr('materials.import.label') }).first().click();
      await dialog(page).waitFor();
      await dialog(page).getByRole('textbox').first().fill(csv);
      await wait(page, 2200);
      show(`G-11 ${tag} after reopen`, { rows: (await dialog(page).getByRole('list', { name: tr('importModal.previewLabel') }).getByRole('listitem').allInnerTexts()).map(clean), yaz: await dialog(page).getByRole('button', { name: /^Yaz — / }).innerText() });
      await dialog(page).getByRole('button', { name: 'Bağla', exact: true }).first().click();
      await wait(page, 600);
    }
  });

  await step('G-5', async () => {
    for (const [tag, patch] of [
      ['null', 'json.data.forEach((r) => { r.category = null; }); return json;'],
      ['one null', 'json.data[0].category = null; return json;'],
      ['FOO', 'json.data[0].category = "FOO"; return json;'],
    ]) {
      await setStubs(page, [{ method: 'GET', re: '/v1/materials/stock\\?', patch }]);
      await pickFarm(page, 'Şamaxı Bağı');
      await pickFarm(page, 'Quba Bağı');
      await wait(page, 1500);
      show(`G-5 ${tag}`, {
        retry: await page.getByRole('button', { name: tr('common.actions.retry') }).count(),
        heads: await heads(),
        cards: clean(await page.locator('main').innerText()).match(/İnventar\s*\d+|Gübrə[^\d]*\d+|Ting\s*\d+/g),
      });
      await setStubs(page, []);
    }
    await pickFarm(page, 'Şamaxı Bağı');
    await pickFarm(page, 'Quba Bağı');
  });
  flush('end', log);
} finally {
  await browser.close();
  console.log(`(run ${Math.round((Date.now() - t0) / 1000)} s)`);
}
