// Group BW8j sub-slice BW8j4 (docs/inventory/drafts/bw8j-finance-exports.md J4-1 .. J4-20): the record writes on the
// backend contract. `POST /v1/finance/events` (`CreateFinEventRequestDTO`, a split's `amount` left out without the
// preview, owner Q561 re-decided b, BR-79; the Sərmayə `objectGroup` pending BR-60, Q562 b), `POST /v1/finance/sales`
// (`CreateSaleRequestDTO` + the pending `advance {amount, receivedById}`, `shipReminderDays` (Q563 b, BR-67) and
// `taraLines` (Q564 b, BR-53)), the pending `POST /v1/finance/other-income` (BR-65), the voids `{farmId, reason}`
// (D-j2) and the pending date fix (BR-58). Measured on http://localhost:5173 (dev server: npx vite). The Sahib on Quba
// Bağı writes a paid expense, a split, a Sərmayə over every kvartal, a local cash sale, an export sale on credit with a
// beh, the reminder and a tara line, an other income; voids the new expense and a purchase; moves a record's date; then
// the readers of the same data (lists, kassa, Alacaq, the record detail, the tara journal, the dashboard) and a reload.
// After every step it prints the watched writes (method, path, body keys), the /v1 answers >= 400, the console errors,
// the toasts and overflow.
// Usage: node scripts/parity/s3-bw/bw8j4-app.mjs [width] > scripts/parity/s3-bw/out/bw8j4-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
let page;
const step = async (tag, fn) => {
  console.log(`-- ${tag}`);
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await page.keyboard.press('Escape').catch(() => {});
    await wait(page, 400);
  }
};
const overflow = (p) =>
  p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
const go = async (p, path) => {
  await p.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(p, 1800);
};
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[aria-live=polite] [role=alert], [aria-live=polite] [role=status]')].map((t) =>
      t.innerText.replace(/\s+/g, ' ').trim(),
    ),
  );

/** openapi body keys of the writes (and the pending ones the owner keeps, named by their BR). */
const DECLARED = {
  '/v1/finance/events': ['clientUuid', 'farmId', 'kind', 'businessDate', 'categoryId', 'amount', 'payment', 'partyId',
    'assignedById', 'paidById', 'lines', 'note', 'lateReason', 'machineId'],
  '/v1/finance/sales': ['clientUuid', 'farmId', 'businessDate', 'varietyId', 'productName', 'seasonId', 'quantityGram',
    'price', 'saleType', 'destCountry', 'destMarket', 'payment', 'partyId', 'dueDate', 'dueLateReason', 'phiReason',
    'receivedById', 'note', 'lotTakes'],
  cancel: ['farmId', 'reason'],
};
const PENDING = {
  '/v1/finance/events': ['objectGroup', 'shipmentIds', 'lotIds'],
  '/v1/finance/sales': ['advance', 'shipReminderDays', 'taraLines'],
  cancel: [],
};
const WATCHED = /^\/v1\/(finance\/(events|sales|other-income)|purchases\/[^/]+\/void|tara-moves|payments)/;
function watch(p) {
  const log = { bad: [], calls: [], undeclared: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    if (r.method() === 'GET' || !WATCHED.test(url.pathname)) return;
    let body = {};
    try {
      body = JSON.parse(r.postData() ?? '{}');
    } catch {}
    const path = url.pathname.replace(/\/[0-9a-z-]*\d[0-9a-z-]*(?=\/(cancel|void|business-date)$)/i, '/:id');
    const keys = Object.keys(body).toSorted();
    log.calls.push(`${r.method()} ${path} {${keys.join(',')}}`);
    const kind = /\/(cancel|void)$/.test(path) ? 'cancel' : path;
    if (DECLARED[kind])
      for (const key of keys)
        if (!DECLARED[kind].includes(key) && !PENDING[kind].includes(key)) log.undeclared.push(`${key} on ${path}`);
    if (path === '/v1/finance/events' && body.lines) log.calls.push(`  lines ${JSON.stringify(body.lines)}`);
    if (path === '/v1/finance/sales')
      log.calls.push(
        `  sale ${JSON.stringify({ saleType: body.saleType, destCountry: body.destCountry, advance: body.advance, shipReminderDays: body.shipReminderDays, taraLines: body.taraLines, lotTakes: body.lotTakes })}`,
      );
  });
  p.on('response', async (r) => {
    const url = r.url();
    if (url.includes('/v1/') && r.status() >= 400) {
      let body = '';
      try {
        body = (await r.text()).slice(0, 200);
      } catch {}
      log.bad.push(`${r.status()} ${r.request().method()} ${url.replace(/^https?:\/\/[^/]+/, '')} ${body}`);
    }
  });
  p.on('console', (m) => {
    if (m.type() === 'error') log.bad.push(`console: ${m.text().slice(0, 200)}`);
  });
  return log;
}
const flush = async (log, tag) => {
  show(`${tag} writes`, log.calls);
  show(`${tag} undeclared`, log.undeclared);
  show(`${tag} bad`, log.bad);
  show(`${tag} toasts`, await toasts(page));
  show(`${tag} overflow`, await overflow(page));
  log.calls.length = 0;
  log.bad.length = 0;
  log.undeclared.length = 0;
};
const drawer = () => page.getByRole('dialog').last();
const pick = async (label, query, option) => {
  const box = drawer().getByRole('combobox', { name: label }).first();
  await box.click();
  if (query) await box.fill(query);
  await page.getByRole('option', { name: option }).first().click();
  await wait(page, 300);
};
const persons = async () => {
  await pick(/^Tapşırıq verən/, 'Elşən', /^Elşən Quliyev$/);
  await pick(/^Ödəyən/, 'Rauf', /^Rauf Hüseynov$/);
};
const saveAndWait = async (name) => {
  await wait(page, 900);
  const save = drawer().getByRole('button', { name });
  show('save enabled', await save.isEnabled());
  await save.click();
  await wait(page, 2000);
};
const dialogText = async () => clean(await page.getByRole('dialog').first().innerText()).slice(0, 600);
const rowsOf = async (max = 3) =>
  (await page.locator('main table tbody tr').allInnerTexts()).slice(0, max).map((row) => clean(row).slice(0, 200));
const fillSale = async (variety = 'Fuji') => {
  await pick(/^Məhsul & sort/, variety, new RegExp(`^${variety} — Alma`));
  await drawer().getByRole('textbox', { name: /^Miqdar/ }).fill('10');
  await drawer().getByRole('textbox', { name: /^Qiymət/ }).fill('2');
  await pick(/^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
};

page = await openApp(browser, '/finance?tab=opex', width, 900, 'sahib@shoomla.az');
const log = watch(page);
await wait(page, 2500);
if (!page.url().includes('/finance')) await go(page, '/finance?tab=opex');

// --- Məsrəf and Sərmayə writes.
let expenseDocNo = '';
await step('J4-1 paid expense 120 ₼', async () => {
  await page.getByRole('button', { name: 'Yeni məsrəf' }).click();
  await wait(page, 1500);
  show('kassa line', clean(await drawer().getByText(/kassası · qalıq/).first().innerText()));
  await drawer().getByRole('textbox', { name: /^Məbləğ/ }).fill('120');
  await persons();
  await drawer().getByRole('textbox', { name: /^Qeyd/ }).fill('BW8j4 canlı yoxlama');
  await saveAndWait('Məsrəfi qeyd et');
  expenseDocNo = /MS-\d+/.exec((await toasts(page)).join(' '))?.[0] ?? '';
  await flush(log, 'J4-1');
});
await step('J4-2 split «1-15, 20» and «15-1»', async () => {
  await page.getByRole('button', { name: 'Yeni məsrəf' }).click();
  await wait(page, 1500);
  await drawer().getByRole('button', { name: /üzrə bölgü$/ }).click();
  await pick(/^Kvartal — sətir 1/, 'Alma', /^Alma bağı · 2-ci kvartal$/);
  await drawer().getByRole('textbox', { name: 'Məbləğ — sətir 1' }).fill('30');
  await drawer().getByRole('textbox', { name: 'Cərgə — sətir 1' }).fill('15-1');
  await wait(page, 900);
  show('15-1 error', await drawer().getByText(/Cərgə intervalı xətalıdır/).count());
  await drawer().getByRole('textbox', { name: 'Cərgə — sətir 1' }).fill('1-15, 20');
  await drawer().getByRole('button', { name: /^\+ Kvartal əlavə et$/ }).click();
  await pick(/^Kvartal — sətir 2/, 'Alma', /^Alma bağı · 3-cü kvartal$/);
  await drawer().getByRole('textbox', { name: 'Məbləğ — sətir 2' }).fill('20');
  await persons();
  await wait(page, 900);
  show('total', clean(await drawer().getByText('CƏMİ').locator('..').innerText()));
  await saveAndWait('Məsrəfi qeyd et');
  await flush(log, 'J4-2');
});
await step('J4-4 Sərmayə over every kvartal', async () => {
  await go(page, '/finance?tab=capex');
  await page.getByRole('button', { name: 'Sərmayə əlavə et' }).click();
  await wait(page, 1500);
  await drawer().getByRole('textbox', { name: /^Məbləğ/ }).fill('50');
  await pick(/^Kateqoriya/, 'Quyu', /^Quyu/);
  await pick(/^Obyekt/, '', /Kvartal: hamısı/);
  await persons();
  await saveAndWait('Sərmayəni qeyd et');
  await flush(log, 'J4-4');
});

// --- Sales.
await step('J4-7 local cash sale', async () => {
  await go(page, '/finance?tab=income');
  await page.getByRole('button', { name: 'Yeni gəlir' }).click();
  await wait(page, 1500);
  await fillSale();
  await pick(/^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
  await wait(page, 900);
  show('amount', clean(await drawer().getByText('Məbləğ', { exact: true }).locator('..').innerText()));
  await saveAndWait('Gəliri qeyd et');
  await flush(log, 'J4-7');
});
await step('J4-9 / J4-12 / J4-13 / J4-14 export on credit, beh, reminder, tara', async () => {
  await page.getByRole('button', { name: 'Yeni gəlir' }).click();
  await wait(page, 1500);
  await fillSale();
  await drawer().getByRole('button', { name: 'İxrac' }).click();
  await drawer().getByRole('textbox', { name: /^Təyinat/ }).fill('Rusiya');
  await drawer().getByRole('textbox', { name: /^Bazar/ }).fill('Moskva');
  await drawer().getByRole('button', { name: 'Nisyə (borc)' }).click();
  const due = new Date(Date.now() + 10 * 86_400_000).toISOString().slice(0, 10);
  await drawer().getByLabel(/^Gözlənilən ödəniş tarixi/).fill(due);
  await drawer().getByRole('textbox', { name: /^Beh/ }).fill('5');
  await pick(/^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
  await drawer().getByRole('textbox', { name: /^Göndərmə xatırlatması/ }).fill('15');
  await drawer().getByRole('switch', { name: /^Yüklə qayıdan tara/ }).click();
  await wait(page, 900);
  await drawer().getByRole('spinbutton', { name: 'Say' }).first().fill('2');
  await saveAndWait('Gəliri qeyd et');
  await flush(log, 'J4-9..14');
});
await step('J4-16 other income 80 ₼', async () => {
  await page.getByRole('button', { name: 'Yeni gəlir' }).click();
  await wait(page, 1500);
  await drawer().getByRole('button', { name: 'Xidmət / Digər gəlir' }).click();
  await drawer().getByRole('combobox', { name: /^Kateqoriya/ }).selectOption({ index: 1 });
  await drawer().getByRole('textbox', { name: /^Məbləğ/ }).fill('80');
  await pick(/^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
  await pick(/^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
  await saveAndWait('Gəliri qeyd et');
  await flush(log, 'J4-16');
});
// The mock lives in the page: a reload starts it again, so the reload is the last step.
await step('readers: Gəlir list after the writes', async () => {
  await go(page, '/finance?tab=opex');
  await go(page, '/finance?tab=income');
  show('sale rows', await rowsOf(3));
  const other = page.locator('section', { has: page.getByRole('heading', { name: 'Xidmət / Digər gəlir' }) });
  show('other income', (await other.count()) ? clean(await other.first().innerText()).slice(0, 300) : 'none');
  await flush(log, 'Gəlir readers');
});

// --- Voids and the date fix.
await step('J4-17 void the new expense and a purchase', async () => {
  await go(page, '/finance?tab=opex');
  await page.getByRole('heading', { name: 'Bütün məsrəflər' }).waitFor();
  await wait(page, 1500);
  show('voiding', [expenseDocNo, 'MA-001']);
  for (const doc of [expenseDocNo, 'MA-001']) {
    await page.getByRole('textbox', { name: 'Məsrəflərdə axtar' }).fill(doc);
    await wait(page, 1500);
    show(`${doc} found`, await rowsOf(2));
    show(`${doc} × count`, await page.getByRole('button', { name: /— ləğv et$/ }).count());
    await page.getByRole('button', { name: `${doc} — ləğv et` }).first().click();
    await wait(page, 900);
    await page.getByRole('textbox', { name: 'Ləğv səbəbi' }).fill('canlı yoxlama');
    await page.getByRole('dialog').getByRole('button', { name: 'Ləğv et' }).click();
    await wait(page, 1800);
    show(`${doc} row`, await rowsOf(1));
  }
  await page.getByRole('textbox', { name: 'Məsrəflərdə axtar' }).fill('');
  await wait(page, 1200);
  await flush(log, 'J4-17');
});
await step('J4-18 date fix on MS-001', async () => {
  await page.getByRole('textbox', { name: 'Məsrəflərdə axtar' }).fill('MS-001');
  await wait(page, 1500);
  await page.getByRole('button', { name: 'MS-001 — ətraflı bax' }).first().click();
  await wait(page, 1500);
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  await page.getByRole('dialog').getByLabel('TARİXİ DÜZƏLT').fill(yesterday);
  await page.getByRole('dialog').getByRole('button', { name: 'Tarixi saxla' }).click();
  await wait(page, 1800);
  show('detail', await dialogText());
  await page.keyboard.press('Escape');
  await wait(page, 500);
  await page.getByRole('textbox', { name: 'Məsrəflərdə axtar' }).fill('');
  await wait(page, 1200);
  await flush(log, 'J4-18');
});

// --- The other readers of the same data.
await step('readers: Məsrəf / Sərmayə lists', async () => {
  show('expense rows', await rowsOf(3));
  await go(page, '/finance?tab=capex');
  show('capex rows', await rowsOf(2));
  await flush(log, 'lists');
});
await step('readers: kassa and Alacaq', async () => {
  await go(page, '/finance?tab=cash');
  await wait(page, 1200);
  show('kassa', clean(await page.locator('main').innerText()).slice(0, 400));
  await flush(log, 'kassa');
});
await step('readers: tara journal', async () => {
  await go(page, '/materials');
  await page.getByRole('button', { name: 'Tara', exact: true }).first().click();
  await wait(page, 2000);
  const text = clean(await page.locator('main').innerText());
  show('tara journal: the sale receipt', text.includes('GS-009'));
  show('tara', text.slice(0, 400));
  await flush(log, 'tara');
});
await step('readers: dashboard', async () => {
  await go(page, '/');
  await wait(page, 2000);
  await flush(log, 'dashboard');
});
await step('reload', async () => {
  await go(page, '/finance?tab=income');
  await page.reload();
  await wait(page, 2500);
  show('sale rows after reload', await rowsOf(2));
  await flush(log, 'reload');
});
await page.close();
await browser.close();
