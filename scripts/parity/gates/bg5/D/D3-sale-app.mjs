// Gate BG5 round 1, checker D (BW3a, OA7): Maliyyə › Yeni gəlir › Satış tara block as the Sahib, with the sale preview
// patched by the fetch wrapper (no `residualValueQepik`, 1234, 0, 500, slow), the retyped count, two lines, an unpriced
// type, the save body (double click), then the readers: Məsrəf «Export tarası», the sale detail load card, Tara
// journal TA-006 / TA-014 details, MS-002 void, the old `taraExpense` router state, the «Qablaşdırma» category.
// Usage: node scripts/parity/gates/bg5/D/D3-sale-app.mjs [width] > <scratchpad>/D3-<width>.txt
import { box, flush, go, open, overflow, show, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';
import { STUB_INIT, calls, clearCalls, err, setStubs } from './stub.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
let page;
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await setStubs(page, []).catch(() => {});
    await page.keyboard.press('Escape').catch(() => {});
  }
};
const toastsNow = () =>
  page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\s+/g, ' ').trim()));
const drawer = () => page.getByRole('dialog', { name: 'Yeni gəlir' });
const PREVIEW = '/v1/finance/sales/preview$';
/** The tara box: its lines (p), box, the rows' boxes. */
const tara = () =>
  drawer().evaluate((d) => {
    const sw = d.querySelector('[role=switch]');
    const blk = sw?.parentElement;
    if (!blk) return null;
    const t = (e) => e.textContent.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
    const r = (e) => { const b = e.getBoundingClientRect(); return `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`; };
    return {
      box: r(blk),
      lines: [...blk.querySelectorAll('p')].map((p) => `${t(p)} | ${r(p)} ${getComputedStyle(p).fontSize} ${getComputedStyle(p).color}`),
      rows: [...blk.querySelectorAll('select')].map((s) => r(s.parentElement)),
    };
  });
const lines = async () => ((await tara())?.lines ?? []).map((l) => l.split(' | ')[0]).filter((l) => /^(Qalıq|Kataloqda|Anbarda)/.test(l));
const openDrawer = async () => {
  await page.getByRole('button', { name: 'Yeni gəlir' }).first().click();
  await drawer().waitFor();
  await wait(page, 900);
};
const closeDrawer = async () => {
  await page.keyboard.press('Escape');
  await wait(page, 400);
  if (await drawer().count()) await drawer().getByRole('button', { name: 'İmtina' }).first().click().catch(() => {});
  await wait(page, 500);
};
const qty = (i = 0) => drawer().getByRole('spinbutton', { name: 'Say' }).nth(i);

try {
  console.log(`== width ${width} ==`);
  const opened = await open(browser, { email: 'sahib@shoomla.az', path: '/finance', width, init: STUB_INIT });
  page = opened.page;
  const log = opened.log;
  await wait(page, 800);

  await step('O1 block, residual figures', async () => {
    await openDrawer();
    await drawer().getByRole('switch').click();
    await wait(page, 900);
    show('O1 on, Qayıdır', await tara());
    show('O1 type options', await drawer().getByRole('combobox', { name: 'Tara növü' }).first().locator('option').allInnerTexts());
    await drawer().getByRole('button', { name: 'Qayıtmır' }).first().click();
    await wait(page, 900);
    show('S7-7 Qayıtmır, no count', await lines());
    await qty().fill('3');
    await wait(page, 1300);
    show('S7-1 count 3', await tara());
    await qty().fill('5');
    await wait(page, 1300);
    show('S7-2 count 5', await lines());
    await setStubs(page, [{ method: 'POST', re: PREVIEW, delay: 2500 }]);
    await qty().fill('4');
    await wait(page, 150);
    show('stale: count 4 at 150 ms (slow preview)', await lines());
    await wait(page, 1000);
    show('stale: count 4 at 1150 ms', await lines());
    await wait(page, 2500);
    show('stale: count 4 settled', await lines());
    for (const [tag, stub] of [
      ['S7-3 no residualValueQepik', { patch: 'json.data?.tara?.lines?.forEach((l) => delete l.residualValueQepik); return json;' }],
      ['S7-5 sent 1234', { patch: 'json.data?.tara?.lines?.forEach((l) => { l.residualValueQepik = 1234; }); return json;' }],
      ['S7-6 sent 0', { patch: 'json.data?.tara?.lines?.forEach((l) => { l.residualValueQepik = 0; }); return json;' }],
      ['S7-4 500', err(500, { code: 'INTERNAL' })],
    ]) {
      await setStubs(page, [{ method: 'POST', re: PREVIEW, ...stub }]);
      await qty().fill(tag.includes('500') ? '6' : '3');
      await wait(page, 1400);
      show(tag, { lines: await lines(), alerts: await drawer().locator('[role=alert]').allInnerTexts() });
    }
    await setStubs(page, []);
    await qty().fill('');
    await wait(page, 1200);
    show('S7-7 count cleared', await lines());
    await qty().fill('0');
    await wait(page, 1200);
    show('count 0', await lines());
    await qty().fill('99999');
    await wait(page, 1300);
    show('count 99999', await lines());
    await qty().fill('3');
    await drawer().getByRole('button', { name: 'Qayıdır' }).first().click();
    await wait(page, 1200);
    show('S7-9 back to Qayıdır', await lines());
    await drawer().getByRole('button', { name: 'Qayıtmır' }).first().click();
    await drawer().getByRole('button', { name: 'Tara sətri' }).click();
    await drawer().getByRole('combobox', { name: 'Tara növü' }).nth(1).selectOption({ label: 'Taxta palet' });
    await qty(1).fill('1');
    await drawer().getByRole('button', { name: 'Qayıtmır' }).nth(1).click();
    await wait(page, 1400);
    show('S7-10 two lines', await tara());
    const options = await drawer().getByRole('combobox', { name: 'Tara növü' }).nth(1).locator('option').allInnerTexts();
    show('type options', options);
    show('overflow drawer open', await overflow(page));
    await closeDrawer();
    flush('O1', log);
  });

  let docNo = '';
  await step('S7-11 / T-5 / T-8 save', async () => {
    await openDrawer();
    const pickIn = async (label, query, option) => {
      await drawer().getByRole('combobox', { name: label }).fill(query);
      await wait(page, 400);
      await page.getByRole('option', { name: option }).first().click();
      await wait(page, 400);
    };
    await pickIn(/^Məhsul & sort/, 'Fuji', /^Fuji — Alma/);
    await drawer().getByRole('textbox', { name: /^Miqdar/ }).fill('10');
    await drawer().getByRole('textbox', { name: /^Qiymət/ }).fill('2');
    await pickIn(/^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
    await pickIn(/^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
    await drawer().getByRole('switch').click();
    await wait(page, 600);
    await qty().fill('2');
    await drawer().getByRole('button', { name: 'Tara sətri' }).click();
    await drawer().getByRole('combobox', { name: 'Tara növü' }).nth(1).selectOption({ label: 'Taxta palet' });
    await qty(1).fill('1');
    await drawer().getByRole('button', { name: 'Qayıtmır' }).nth(1).click();
    await wait(page, 1500);
    show('save: before', await lines());
    await clearCalls(page);
    await drawer().getByRole('button', { name: 'Gəliri qeyd et' }).dblclick();
    await wait(page, 2000);
    const sent = await calls(page, '/v1/finance/sales ');
    show('save POSTs /finance/sales', sent.length);
    show('save body tara keys', sent.map((c) => { const b = JSON.parse(c.slice(c.indexOf('{'))); return { keys: Object.keys(b).sort(), taraLines: b.taraLines }; }));
    show('save all writes', (await calls(page, '.')).map((c) => c.slice(0, 60)));
    const shown = await toastsNow();
    show('save toasts', shown);
    docNo = /GS-\d+/.exec(shown.join(' '))?.[0] ?? '';
    flush('save', log);
  });
  await step('T-5 Məsrəf «Export tarası» / today', async () => {
    await go(page, '/finance?tab=opex');
    const search = page.locator('main input[placeholder^="axtar"]').first();
    await search.fill('Export tarası');
    await wait(page, 1200);
    show('T-5 Məsrəf rows «Export tarası»', (await page.locator('main tbody tr').allInnerTexts()).map((x) => x.replace(/\s+/g, ' ').slice(0, 160)));
    await search.fill('MS-002');
    await wait(page, 1200);
    show('T-15 MS-002 row', (await page.locator('main tbody tr').allInnerTexts()).map((x) => x.replace(/\s+/g, ' ').slice(0, 200)));
  });
  await step('T-15 MS-002 void', async () => {
    await page.getByRole('button', { name: 'MS-002 — ləğv et' }).first().click();
    await wait(page, 800);
    const d = page.locator('[role=dialog], [role=alertdialog]').last();
    show('T-15 void dialog', (await d.innerText()).replace(/\s+/g, ' ').slice(0, 300));
    await d.getByRole('textbox').first().fill('səhv yazılıb');
    await d.getByRole('button', { name: /Ləğv et|Təsdiqlə/ }).last().click();
    await wait(page, 1500);
    show('T-15 toasts', await toastsNow());
    show('T-15 dialogs after', await page.locator('[role=dialog], [role=alertdialog]').count());
  });
  await step('T-7 load card (sale detail)', async () => {
    await go(page, '/finance?tab=income');
    await page.getByRole('button', { name: `${docNo} — ətraflı bax` }).first().click();
    await wait(page, 1300);
    const lines2 = (await page.locator('[role=dialog]').last().innerText()).split('\n').map((x) => x.trim()).filter(Boolean);
    show('T-7 sale detail', lines2.filter((x) => /İstehsal|Qablaşdırma|[Tt]ara|MS-|maya|xərc|Yük|TA-/i.test(x)));
    show('T-7 overflow', await overflow(page));
    await page.keyboard.press('Escape');
    await wait(page, 500);
  });
  await step('T-7 Göndərmələr card', async () => {
    await go(page, '/finance?tab=shipments');
    await wait(page, 800);
    const row = page.locator('main tr, main li, main article').filter({ hasText: docNo }).first();
    show('T-7 shipments row', (await row.count()) ? (await row.innerText()).replace(/\s+/g, ' ').slice(0, 300) : 'none');
    if (await row.count()) {
      await row.click();
      await wait(page, 1200);
      const d = page.locator('[role=dialog]').last();
      show('T-7 shipment card', (await d.count()) ? (await d.innerText()).split('\n').map((x) => x.trim()).filter((x) => /İstehsal|Qablaşdırma|[Tt]ara|xərc|Cəm|maya/i.test(x)) : 'no dialog');
      await page.keyboard.press('Escape');
      await wait(page, 400);
    }
  });
  await step('T-17 old router state taraExpense', async () => {
    await page.evaluate(() => {
      window.history.pushState({ usr: { taraExpense: { farmId: 'f1', party: 'Bakı Marketləri ASC', amount: 300, note: 'Export tarası — 1 Plastik yeşik (TA-006)' } }, key: 'gateD', idx: 50 }, '', '/finance?tab=opex');
      window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }));
    });
    await wait(page, 1500);
    show('T-17 dialogs', await page.locator('[role=dialog]').count());
  });
  await step('T-16 «Qablaşdırma» category in «Yeni məsrəf»', async () => {
    await page.getByRole('button', { name: 'Yeni məsrəf' }).first().click();
    await wait(page, 900);
    const cat = page.getByRole('dialog', { name: 'Yeni məsrəf' }).getByRole('combobox', { name: /^Kateqoriya/ });
    await cat.click();
    await wait(page, 500);
    show('T-16 categories', (await page.getByRole('option').allInnerTexts()).filter((x) => /Qablaş|Logist/.test(x)));
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await wait(page, 400);
    if (await page.getByRole('dialog').count()) await page.getByRole('dialog').getByRole('button', { name: 'İmtina' }).first().click().catch(() => {});
  });
  await step('T-13 / T-14 receipt details', async () => {
    await go(page, '/materials');
    await page.getByRole('button', { name: 'Tara', exact: true }).click();
    await wait(page, 1500);
    for (const id of ['TA-006', 'TA-014', 'TA-007']) {
      const row = page.locator('main tr', { hasText: id }).first();
      if (!(await row.count())) { show(`${id}`, 'no row'); continue; }
      await row.click();
      await wait(page, 900);
      const d = page.locator('[role=dialog]').last();
      show(`${id} detail`, (await d.innerText()).split('\n').map((x) => x.trim()).filter(Boolean));
      show(`${id} box`, await box(d));
      await d.getByRole('button', { name: 'Bağla' }).last().click();
      await wait(page, 400);
    }
    const sale = page.locator('main tr', { hasText: docNo }).allInnerTexts();
    show('journal rows of the sale', (await sale).map((x) => x.replace(/\s+/g, ' ')));
  });
  flush('end', log);
} finally {
  await browser.close();
}
