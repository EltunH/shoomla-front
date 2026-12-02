// Gate BG6 round 1, checker E: BW8j3 rows J3-5, J3-7, J3-8 (the Məsrəf state select, category select, date range and
// the query keys each sends) and J3-17 (a nisyə sale's detail from Alacaq's party detail: its farmId), sahib@, Quba.
// Usage: node scripts/parity/gates/bg6/E/E-j3b.mjs [width] > <scratch>/E-j3b-<width>.txt
import { launch } from '../lock.mjs';
import { calls, clean, flush, go, open, pickFarm, setPage, show, step, wait, watch } from './h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
try {
  console.log(`== width ${width} ==`);
  const { page, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance?tab=opex', width });
  setPage(page);
  const list = watch(page);
  await pickFarm(page, 'Quba Bağı');
  await wait(page, 1500);
  await step('J3-5 state select', async () => {
    const sel = page.getByRole('combobox', { name: 'Vəziyyət' }).or(page.locator('main select').first()).first();
    const opts = await sel.locator('option').evaluateAll((o) => o.map((x) => [x.value, x.textContent.trim()]));
    show('state options', opts);
    for (const [value] of opts.filter(([v]) => v)) {
      await sel.selectOption(value);
      await wait(page, 1200);
      show(`state ${value} rows`, (await page.locator('main table tbody tr').count()));
    }
    await sel.selectOption('');
    await wait(page, 800);
    calls('state', list, /finance\/events/);
  });
  await step('J3-7 category select, J3-8 dates', async () => {
    const sel = page.locator('main select').nth(1);
    const opts = await sel.locator('option').evaluateAll((o) => o.map((x) => [x.value, x.textContent.trim()]));
    show('category options', opts.slice(0, 14));
    await sel.selectOption(opts[1][0]);
    await wait(page, 1200);
    await sel.selectOption('');
    await wait(page, 800);
    const from = page.getByLabel(/^(Bu tarixdən|Başlanğıc|from)/i).first();
    show('from label count', await from.count());
    if (await from.count()) {
      await from.fill('2026-09-01');
      await wait(page, 1200);
      await from.fill('');
      await wait(page, 800);
    }
    calls('category / dates', list, /finance\/events/);
    flush('filters', log);
  });
  await step('J3-17 nisyə detail from Alacaq', async () => {
    await go(page, '/finance?tab=cash');
    await page.getByRole('button', { name: /^Alacaq — kənar/ }).first().click();
    await wait(page, 1200);
    await page.getByRole('button', { name: 'Aaf Meyvə MMC — detallar' }).click();
    await wait(page, 1200);
    const item = page.getByRole('dialog').last().getByRole('button', { name: /GS-\d+/ }).first();
    show('item', (await item.count()) ? await item.innerText() : 'none');
    if (await item.count()) {
      await item.click();
      await wait(page, 1500);
      show('nisyə detail', clean(await page.getByRole('dialog').last().innerText()).slice(0, 400));
    }
    calls('nisye', list, /finance\/events\/|balances\//);
    flush('nisye', log);
  });
} finally {
  await browser.close();
}
