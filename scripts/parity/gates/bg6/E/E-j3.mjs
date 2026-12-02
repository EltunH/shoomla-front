// Gate BG6 round 1, checker E: BW8j3 rows J3-1 .. J3-20 on the app: the record list reads (query keys against
// `GET /v1/finance/events` openapi: page, limit, farmId, kind, payment, status, categoryId, from, to; pending q / state /
// group / channel / sort / order), the state chips, search, date range, the detail read with farmId, the category
// pickers (`/v1/fin-categories`), Sərmayə / Gəlir / other income, the summary 404 «—», «Bütün bağlar», Menecer / Baxış.
// Usage: node scripts/parity/gates/bg6/E/E-j3.mjs [width] > <scratch>/E-j3-<width>.txt
import { launch } from '../lock.mjs';
import { calls, clean, err, flush, go, inject, open, overflow, pickFarm, reset, setPage, show, step, wait, watch } from './h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const rowsOf = async (page, n = 4) => (await page.locator('main table tbody tr').allInnerTexts()).slice(0, n).map((r) => clean(r).slice(0, 170));
try {
  console.log(`== width ${width} ==`);
  const { page, log, context } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance?tab=opex', width });
  setPage(page);
  const list = watch(page);
  await pickFarm(page, 'Quba Bağı');
  await wait(page, 1500);
  show('reads at sign-in', [...new Set(log.reqs.filter((r) => /finance\/(events|summary|other)|fin-categories|parties|employees|cash-persons|varieties/.test(r)))]);
  await step('J3-1 / J3-2 / J3-3 Məsrəf rows', async () => {
    show('headings', (await page.locator('main h2, main h3').allInnerTexts()).map(clean).slice(0, 10));
    show('rows', await rowsOf(page, 6));
    show('summary cards', clean(await page.locator('main').innerText()).slice(0, 400));
  });
  await step('J3-5 state chips, J3-6 search, J3-8 dates', async () => {
    for (const chip of ['Ləğv', 'Köhnə qeyd', 'Qismən', 'Ödənilib']) {
      const b = page.getByRole('button', { name: chip, exact: true }).first();
      if (!(await b.count())) {
        show(`chip ${chip}`, 'absent');
        continue;
      }
      await b.click();
      await wait(page, 1000);
      show(`chip ${chip} rows`, (await rowsOf(page, 2)).length);
      await b.click();
      await wait(page, 700);
    }
    const s = page.getByRole('textbox', { name: 'Məsrəflərdə axtar' });
    await s.fill('gübrə');
    await wait(page, 1300);
    await s.fill('');
    await wait(page, 900);
    calls('chips / search', list, /finance\/events/);
  });
  await step('J3-16 open a record (detail read)', async () => {
    const b = page.getByRole('button', { name: /— ətraflı bax$/ }).first();
    show('detail button', await b.getAttribute('aria-label'));
    await b.click();
    await wait(page, 1500);
    show('detail', clean(await page.getByRole('dialog').first().innerText()).slice(0, 600));
    calls('detail', list, /finance\/events\//);
    await page.keyboard.press('Escape');
    await wait(page, 500);
  });
  await step('J3-15 the Məsrəf category picker read', async () => {
    await page.getByRole('button', { name: 'Yeni məsrəf' }).click();
    await wait(page, 1500);
    const cat = page.getByRole('dialog').last().getByRole('combobox', { name: /^Kateqoriya/ }).first();
    await cat.click();
    await wait(page, 600);
    show('expense categories', (await page.getByRole('option').allInnerTexts()).map(clean).slice(0, 30));
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await wait(page, 600);
    calls('categories', list, /fin-categories|finance\/categories/);
  });
  await step('J3-10 summary 404 → «—»', async () => {
    await inject(page, 'get', '/v1/finance/summary', err(404, 'NOT_FOUND'));
    await go(page, '/finance?tab=capex');
    await go(page, '/finance?tab=opex');
    await wait(page, 1200);
    show('opex top with summary 404', clean(await page.locator('main').innerText()).slice(0, 500));
    await reset(page);
    flush('summary 404', log);
  });
  await step('J3-11 Sərmayə', async () => {
    await go(page, '/finance?tab=capex');
    await wait(page, 1200);
    show('capex rows', await rowsOf(page, 3));
    calls('capex', list, /finance|farm-settings/);
  });
  await step('J3-12 / J3-13 / J3-14 Gəlir', async () => {
    await go(page, '/finance?tab=income');
    await wait(page, 1500);
    show('sale rows', await rowsOf(page, 4));
    const ix = page.locator('nothing-here');
    if (await ix.count()) {
      await ix.click();
      await wait(page, 1000);
      show('İxrac rows', await rowsOf(page, 3));
      await ix.click();
      await wait(page, 600);
    }
    calls('income', list, /finance\/(events|other-income|income)/);
    flush('income', log);
  });
  await step('J3-18 «Bütün bağlar»', async () => {
    await pickFarm(page, 'Bütün bağlar');
    await go(page, '/finance?tab=opex');
    await wait(page, 1500);
    show('all rows', await rowsOf(page, 3));
    show('write buttons [new, ×]', [await page.getByRole('button', { name: 'Yeni məsrəf' }).count(), await page.getByRole('button', { name: /— ləğv et$/ }).count()]);
    calls('all', list, /finance\/(events|summary)|fin-categories/);
    show('overflow', await overflow(page));
    flush('all', log);
  });
  await context.close();
  for (const email of ['menecer@shoomla.az', 'baxis@shoomla.az']) {
    await step(`J3-20 ${email}`, async () => {
      const o = await open(browser, { email, path: '/finance?tab=opex', width });
      setPage(o.page);
      await wait(o.page, 1500);
      show(`${email} [new expense, ×, rows]`, [await o.page.getByRole('button', { name: 'Yeni məsrəf' }).count(), await o.page.getByRole('button', { name: /— ləğv et$/ }).count(), (await rowsOf(o.page, 9)).length]);
      await go(o.page, '/finance?tab=income');
      show(`${email} [new income, ×]`, [await o.page.getByRole('button', { name: 'Yeni gəlir' }).count(), await o.page.getByRole('button', { name: /— ləğv et$/ }).count()]);
      flush(email, o.log);
      await o.context.close();
    });
  }
} finally {
  await browser.close();
}
