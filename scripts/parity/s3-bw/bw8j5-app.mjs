// Group BW8j sub-slice BW8j5 (docs/inventory/drafts/bw8j-finance-exports.md J5-1 .. J5-19): the Maya, the income
// summary, the product balance and the forecast on the backend contract. One `GET /v1/finance/maya`, `/maya/forecast`,
// `/income-summary`, `/product-balance` per open season with `seasonId` (owner Q565 re-decided a); the overview and the
// farm totals stay pending (BR-64); Xərc-izahat sends `seasonId` + the pending `type` / `q` / `categoryId` (Q566
// re-decided b); the forecast saves `{farmId, seasonId, parcelId, expectedGram, expectedPrice}`. Measured on
// http://localhost:5173 (dev server: npx vite). The Sahib on Quba Bağı: the Maya tab (fruit row, variety rows, kvartal
// cells, Xərc-izahat of a variety, a search, a bar), the forecast save and clear, then the readers of the same data
// (Gəlir: the season blocks, the product balance, the sale drawer's product options; Əkmələr › Sezonlar; the dashboard),
// «Bütün bağlar» and a reload. After every step it prints the season-scoped reads (path, query keys), the writes (body
// keys), the /v1 answers >= 400, the console errors, the toasts and overflow.
// Usage: node scripts/parity/s3-bw/bw8j5-app.mjs [width] > scripts/parity/s3-bw/out/bw8j5-app-<width>.txt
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
  await wait(p, 2200);
};
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[aria-live=polite] [role=alert], [aria-live=polite] [role=status]')].map((t) =>
      t.innerText.replace(/\s+/g, ' ').trim(),
    ),
  );

/** openapi query keys of the season reads, and the pending ones the owner keeps (BR-64). */
const DECLARED = {
  '/v1/finance/maya': ['farmId', 'seasonId', 'parcelId', 'varietyId'],
  '/v1/finance/maya/forecast': ['farmId', 'seasonId'],
  '/v1/finance/maya/explain': ['farmId', 'seasonId', 'parcelId', 'varietyId', 'page', 'limit'],
  '/v1/finance/maya/categories': ['farmId', 'seasonId', 'parcelId', 'varietyId'],
  '/v1/finance/income-summary': ['farmId', 'seasonId'],
  '/v1/finance/product-balance': ['farmId', 'seasonId'],
};
const PENDING = {
  '/v1/finance/maya/explain': ['type', 'q', 'categoryId'],
  '/v1/finance/maya/categories': ['type', 'q'],
};
const PUT_KEYS = ['farmId', 'seasonId', 'parcelId', 'expectedGram', 'expectedPrice'];
function watch(p) {
  const log = { bad: [], reads: [], writes: [], undeclared: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    const path = url.pathname;
    if (r.method() === 'GET' && DECLARED[path]) {
      const keys = [...url.searchParams.keys()].toSorted();
      log.reads.push(`${path}?${keys.join('&')} ${url.searchParams.get('farmId')}/${url.searchParams.get('seasonId') ?? '-'}`);
      for (const key of keys)
        if (!DECLARED[path].includes(key) && !(PENDING[path] ?? []).includes(key))
          log.undeclared.push(`${key} on ${path}`);
      if (!url.searchParams.get('seasonId') && path !== '/v1/finance/income-summary')
        log.undeclared.push(`no seasonId on ${path}`);
    }
    if (r.method() === 'GET' && path === '/v1/finance/maya/overview') log.reads.push(`${path} (pending BR-64)`);
    if (r.method() !== 'GET' && path.startsWith('/v1/finance/maya')) {
      let body = {};
      try {
        body = JSON.parse(r.postData() ?? '{}');
      } catch {}
      log.writes.push(`${r.method()} ${path} ${JSON.stringify(body)}`);
      if (r.method() === 'PUT')
        for (const key of Object.keys(body)) if (!PUT_KEYS.includes(key)) log.undeclared.push(`${key} on PUT`);
    }
  });
  p.on('response', async (r) => {
    const url = r.url();
    if (url.includes('/v1/') && r.status() >= 400) {
      let body = '';
      try {
        body = (await r.text()).slice(0, 160);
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
  show(`${tag} reads`, [...new Set(log.reads)]);
  show(`${tag} writes`, log.writes);
  show(`${tag} undeclared`, [...new Set(log.undeclared)]);
  show(`${tag} bad`, log.bad);
  show(`${tag} toasts`, await toasts(page));
  show(`${tag} overflow`, await overflow(page));
  for (const key of ['reads', 'writes', 'undeclared', 'bad']) log[key].length = 0;
};
const text = async (locator, max = 400) => clean(await locator.innerText()).slice(0, max);

page = await openApp(browser, '/finance?tab=cost-price', width, 900, 'sahib@shoomla.az');
const log = watch(page);
await wait(page, 3000);

await step('Maya tab', async () => {
  const card = page.locator('section').filter({ has: page.getByRole('heading', { name: /^Maya dəyəri/ }) });
  show('maya card', await text(card, 700));
  await flush(log, 'Maya');
});
await step('fruit row and variety rows', async () => {
  const fruit = page.getByRole('button', { name: /^Alma.*sort/ }).first();
  show('fruit row', await text(fruit, 200));
  await fruit.click();
  await wait(page, 500);
  const golden = page.getByRole('button', { name: /^Golden/ }).first();
  show('golden row', await text(golden, 200));
  await golden.click();
  await wait(page, 1800);
  const explain = page.locator('section').filter({ has: page.getByRole('heading', { name: /^Xərc-izahat/ }) });
  show('explain head', await text(explain, 500));
  await flush(log, 'variety explain');
});
await step('kvartal cells', async () => {
  const row = page.getByRole('button', { name: /Kvartal 1$/ }).first();
  await row.click();
  await wait(page, 500);
  show('kvartal open', await text(page.locator('table').first(), 300));
  await flush(log, 'kvartal');
});
await step('search and bar', async () => {
  await page.getByRole('textbox', { name: 'axtar: tərəf, sənəd №, təsvir' }).fill('Əmək');
  await wait(page, 1500);
  const bar = page.getByRole('button', { pressed: false }).filter({ hasText: '%' }).first();
  if (await bar.count()) {
    await bar.click();
    await wait(page, 1500);
  }
  await flush(log, 'search + bar');
});
await step('forecast save and clear', async () => {
  await page.getByRole('button', { name: /^Proqnoz/ }).first().click();
  await wait(page, 1200);
  const tons = page.getByRole('textbox', { name: /gözlənilən ton/ }).first();
  await tons.fill('12');
  await page.getByRole('textbox', { name: /gözlənilən satış qiyməti/ }).first().fill('0,80');
  await wait(page, 1200);
  await page.getByRole('button', { name: 'Saxla' }).first().click();
  await wait(page, 2000);
  await flush(log, 'forecast save');
  await tons.fill('');
  await page.getByRole('button', { name: 'Saxla' }).first().click();
  await wait(page, 600);
  await page.getByRole('dialog').getByRole('button', { name: /Sil/ }).click();
  await wait(page, 2000);
  await flush(log, 'forecast clear');
});
await step('Gəlir: season blocks, product balance', async () => {
  await go(page, '/finance?tab=income');
  const tables = page.locator('table caption');
  show('season tables', await tables.allInnerTexts());
  const stock = page.locator('section').filter({ has: page.getByRole('heading', { name: /^Məhsul qalığı/ }) });
  show('product balance', await text(stock, 400));
  await flush(log, 'Gəlir');
});
await step('sale drawer product options', async () => {
  await page.getByRole('button', { name: /Yeni gəlir|Gəlir əlavə et|\+ Gəlir/ }).first().click();
  await wait(page, 1500);
  const box = page.getByRole('dialog').getByRole('combobox', { name: /^Məhsul & sort/ });
  await box.click();
  await wait(page, 600);
  show('product options', (await page.getByRole('option').allInnerTexts()).slice(0, 6).map(clean));
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await wait(page, 600);
  await flush(log, 'sale drawer');
});
await step('Əkmələr › Sezonlar', async () => {
  await go(page, '/plantings');
  await page.getByRole('button', { name: 'İdarə et ›' }).first().click();
  await wait(page, 2500);
  const panel = page.getByRole('region', { name: 'Sezonlar' }).first();
  show('season panel', await text(panel, 500));
  await flush(log, 'Sezonlar');
});
await step('dashboard', async () => {
  await go(page, '/');
  await flush(log, 'dashboard');
});
await step('reload Maya', async () => {
  await page.goto(page.url().replace(/\/[^/]*$/, '/finance?tab=cost-price'));
  await page.waitForLoadState('networkidle');
  await wait(page, 2500);
  await flush(log, 'reload');
});
await step('Bütün bağlar', async () => {
  await page.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await page.getByText('Bütün bağlar', { exact: true }).last().click();
  await wait(page, 3500);
  const card = page.locator('section').filter({ has: page.getByRole('heading', { name: /^Maya dəyəri/ }) });
  show('all farms maya', await text(card, 500));
  await flush(log, 'Bütün bağlar');
});
await browser.close();
