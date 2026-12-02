// Gate BF round 1, checker B: are the «Maliyyə» alerts derived from the mock's own data, or a fixed demo set?
// Compares the alert rows with the ledger reads the same mock serves (balances «Bu gün», pending salaries, farm
// settings), then solves a cause in the app (books the salary month from the alert's own dialog; sees the lock) and
// re-reads the alerts. Usage: node scripts/parity/gates/bf/B-stale.mjs [width] > <scratchpad>/B-stale.txt
import { go, open, show, tr, wait, dialog, dialogText, toastAfter } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const caught = {};
const watch = (page) =>
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    const key = u.pathname;
    try {
      caught[key] = { url: `${u.pathname}${u.search}`, json: await r.json() };
    } catch {
      /* not json */
    }
  });
const finance = (json) =>
  (json?.data ?? [])
    .filter((row) => row.category === 'FINANCE')
    .map((row) => ({
      code: row.code,
      party: row.partyName ?? row.partyId,
      due: row.dueDate,
      late: row.overdueDays,
      open: row.amountOpen,
      month: row.salaryMonth,
      count: row.count,
      lock: row.lockDateOld ? `${row.lockDateOld}->${row.lockDateNew} by ${row.userName}` : undefined,
    }));

try {
  const { page } = await open(browser, { email: 'sahib@shoomla.az', width });
  watch(page);
  show('today (browser)', await page.evaluate(() => new Date().toString()));

  await go(page, '/alerts');
  await wait(page, 1200);
  show('1 alerts read', caught['/v1/alerts']?.url);
  finance(caught['/v1/alerts']?.json).forEach((row, i) => show(`1 finance ${i + 1}`, row));

  await go(page, '/finance?tab=cash');
  await wait(page, 2000);
  if (process.argv[3] === 'reads') {
    show('2 farm-settings', JSON.stringify(caught['/v1/farm-settings'] ?? 'not read on this page').slice(0, 600));
  }
  for (const key of Object.keys(caught).filter((k) => /balances|salaries|payroll|farm-settings/.test(k))) {
    show(`2 read ${caught[key].url}`, JSON.stringify(caught[key].json).slice(0, 1500));
  }
  show('2 lock chip text', (await page.locator('main').innerText()).replace(/\s+/g, ' ').match(/.{0,60}(kilid|Kilid).{0,80}/)?.[0] ?? 'none');

  // Solve the salary cause from the alert's own dialog (P:14660 → the salary dialog), then re-read the alerts.
  await go(page, '/alerts');
  await wait(page, 1000);
  await page.locator('main ul[aria-label="Siqnallar"] > li').filter({ hasText: 'maaşları hazırdır' }).first().locator('button').first().click();
  await wait(page, 1200);
  show('3 dialog', (await dialogText(page))?.slice(0, 700));
  const areas = dialog(page).locator('textarea, input[type="text"]:not([readonly])');
  show('3 text inputs', await areas.count());
  for (let i = 0; i < (await dialog(page).locator('textarea').count()); i += 1) {
    await dialog(page).locator('textarea').nth(i).fill('gate test');
  }
  const boxes = dialog(page).getByRole('combobox');
  for (let i = 0; i < (await boxes.count()); i += 1) {
    await boxes.nth(i).click();
    await wait(page, 300);
    const option = page.getByRole('option').first();
    show(`3 pick ${i}`, (await option.count()) ? (await option.innerText()).trim() : 'no option');
    if (await option.count()) await option.click();
    await wait(page, 300);
  }
  await dialog(page).getByRole('button', { name: tr('finance.salary.confirm') }).click();
  show('3 toast', await toastAfter(page));
  await wait(page, 1500);
  show('3 dialog after confirm', (await dialogText(page))?.slice(0, 300) ?? 'closed');
  if (await dialog(page).count()) {
    await page.keyboard.press('Escape');
    await wait(page, 600);
  }
  await go(page, '/finance?tab=cash');
  await wait(page, 1500);
  show('3 salaries pending after', JSON.stringify(caught['/v1/finance/salaries/pending']?.json ?? null).slice(0, 600));
  await go(page, '/alerts');
  await wait(page, 1500);
  show('3 alerts after booking', finance(caught['/v1/alerts']?.json).filter((r) => r.code === 'salary_pending'));
  show('3 bell', (await page.locator('header a[href="/alerts"]').innerText()).trim());

  // The lock row: what the farm's settings say, then the row's own click.
  await go(page, '/alerts');
  await wait(page, 800);
  await page.locator('main ul[aria-label="Siqnallar"] > li').filter({ hasText: 'dövr kilidini dəyişdi' }).first().locator('button').first().click();
  await wait(page, 1500);
  show('4 path', page.url());
  show('4 lock dialog', (await dialogText(page))?.slice(0, 500));
  show('4 farm-settings lock', JSON.stringify({ lockDate: caught['/v1/farm-settings']?.json?.lockDate, lockNotice: caught['/v1/farm-settings']?.json?.lockNotice, url: caught['/v1/farm-settings']?.url }));
} finally {
  await browser.close();
}
