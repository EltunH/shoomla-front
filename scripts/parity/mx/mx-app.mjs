// Group MX: the builder's own live run of docs/inventory/drafts/mx-mutate-remount.md on the MSW mock app. Each site is
// driven in a fresh context; the remount is forced as in the tests: from the click on, every /v1 GET except the host's
// own read answers 800 ms later (an override on the running MSW worker; page.route cannot see service-worker answers).
// Read only on the dev data (each context starts from the seed).
// Usage: node scripts/parity/mx/mx-app.mjs [width] [appUrl]
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const APP = process.argv[3] ?? 'http://localhost:5173';
const az = JSON.parse(
  readFileSync(new URL('../../../src/shared/i18n/locales/az.json', import.meta.url), 'utf8'),
);
const leaf = (key) => key.split('.').reduce((node, part) => node?.[part], az);
const t = (key, vars = {}) => {
  let text = leaf(key);
  if (typeof text !== 'string') text = leaf(`${key}_${vars.count === 1 ? 'one' : 'other'}`);
  return String(text).replace(/\{\{(\w+)\}\}/g, (_, name) => String(vars[name] ?? ''));
};
const show = (tag, value) =>
  console.log(`${tag}: ${typeof value === 'string' ? value : JSON.stringify(value)}`);
const browser = await chromium.launch();

/** A fresh context on the login page, the farm scope preset; `seed` runs on the mock db before the sign-in. */
async function openAs(email, { selection = null, seed = null } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  if (selection)
    await context.addInitScript((value) => {
      localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: value }, version: 1 }));
    }, selection);
  const page = await context.newPage();
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').waitFor();
  // The worker's delay override and the db, from the app's own modules (the same instances main.tsx loaded).
  await page.evaluate(async (seedName) => {
    const entries = performance.getEntriesByType('resource').map((entry) => entry.name);
    const moduleUrl = (part) => {
      const found = entries.find((name) => name.includes(part));
      return found ? new URL(found).pathname + new URL(found).search : part;
    };
    const src = await (await fetch('/src/mocks/respond.ts')).text();
    const mswUrl = src.match(/from "(\/node_modules\/\.vite\/deps\/msw\.js\?v=[^"]+)"/)[1];
    const { http, delay } = await import(mswUrl);
    const { worker } = await import(moduleUrl('/src/mocks/browser.ts'));
    window.__mx = { on: false, host: /^$/ };
    worker.use(
      http.get(/\/v1\//, async ({ request }) => {
        if (window.__mx.on && !window.__mx.host.test(new URL(request.url).pathname)) await delay(800);
      }),
    );
    const { db } = await import(moduleUrl('/src/mocks/db.ts'));
    if (seedName === 'archive-f1k2') db.parcels.find((parcel) => parcel.id === 'f1k2').status = 'ARCHIVED';
    if (seedName === 'f1k1-one-record')
      db.fieldMaterials = db.fieldMaterials.filter((item) => item.parcelId !== 'f1k1' || item.id === 'fm-2');
  }, seed);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
  return { context, page };
}
const go = async (page, to) => {
  await page.evaluate((path) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, to);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(600);
};
const hold = (page, host) =>
  page.evaluate((source) => {
    window.__mx = { on: true, host: new RegExp(source) };
  }, host);
/** Whether the toast text shows within 6 s (the request, the 800 ms held reads and the toast). */
const toastSeen = (page, text) =>
  page
    .getByText(text, { exact: true })
    .first()
    .waitFor({ timeout: 6000 })
    .then(() => true)
    .catch(() => false);
async function pick(page, scope, label, option) {
  await scope.getByRole('combobox', { name: label }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}

async function mx1() {
  const { context, page } = await openAs('sahib@shoomla.az', { selection: 'f1', seed: 'archive-f1k2' });
  await go(page, '/orchards');
  await page.getByText(t('land.archived.title', { count: 1, term: 'kvartal' })).click();
  await page.getByRole('button', { name: t('land.archived.restore') }).click();
  const dialog = page.getByRole('dialog', { name: t('land.archived.restoreTitle', { label: '2-ci kvartal' }) });
  await hold(page, '/v1/parcels$');
  await dialog.getByRole('button', { name: t('land.archived.restore') }).click();
  const toast = await toastSeen(page, t('land.archived.restored', { name: 'Alma bağı · 2-ci kvartal' }));
  show(`MX-1 ${width} archive rows after`, await page.getByTestId('archived-row').count());
  show(`MX-1 ${width} restored toast`, toast);
  await context.close();
}

async function mx3() {
  const { context, page } = await openAs('sahib@shoomla.az', { selection: 'f1' });
  await go(page, '/finance?tab=cash');
  await page.getByRole('button', { name: new RegExp(`^${t('finance.balances.payableExternal')}`) }).click();
  const title = t('finance.payment.titleOut', { party: 'Box Pak MMC' });
  await page.getByRole('button', { name: title, exact: true }).click();
  const dialog = page.getByRole('dialog', { name: title });
  await dialog.getByText('MS-002').waitFor();
  await dialog.getByRole('button', { name: t('finance.payment.breakdown.pick') }).click();
  await pick(page, dialog, new RegExp(t('finance.payment.assignedBy')), 'Elşən Quliyev');
  await pick(page, dialog, new RegExp(t('finance.payment.paidBy')), 'Rauf Hüseynov');
  const label = t('finance.payment.amount').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const amount = await dialog.getByRole('textbox', { name: new RegExp(`^${label}`) }).inputValue();
  await hold(page, '/v1/balances(/employees|/wages/categories)?$');
  await dialog.getByRole('button', { name: t('finance.payment.save') }).click();
  const toast = await page
    .getByText(/ödəniş qeyd olundu$/)
    .first()
    .waitFor({ timeout: 6000 })
    .then(async () => (await page.getByText(/ödəniş qeyd olundu$/).first().innerText()).trim())
    .catch(() => false);
  show(`MX-3 ${width} paid amount`, amount);
  show(`MX-3 ${width} Box Pak «Ödə» after`, await page.getByRole('button', { name: title, exact: true }).count());
  show(`MX-3 ${width} dialog after`, await dialog.count());
  show(`MX-3 ${width} saved toast`, toast);
  await context.close();
}

async function mx4() {
  const { context, page } = await openAs('sahib@shoomla.az', { selection: 'f1' });
  // One other-income row until its void, as the test (the seed has none; the card shows only with rows).
  await page.evaluate(async () => {
    const src = await (await fetch('/src/mocks/respond.ts')).text();
    const mswUrl = src.match(/from "(\/node_modules\/\.vite\/deps\/msw\.js\?v=[^"]+)"/)[1];
    const { http, HttpResponse } = await import(mswUrl);
    const entries = performance.getEntriesByType('resource').map((entry) => entry.name);
    const found = entries.find((name) => name.includes('/src/mocks/browser.ts'));
    const { worker } = await import(new URL(found).pathname + new URL(found).search);
    let isVoided = false;
    const row = {
      id: 'ev-oi', createdAt: '2026-11-20T08:00:00.000Z', updatedAt: '2026-11-20T08:00:00.000Z', farmId: 'f1',
      docNo: 'GS-950', kind: 'INCOME', businessDate: '2026-11-20', categoryId: 'fc-f1-services', partyId: null,
      amount: 30000, payment: 'PAID', sourceModule: null, sourceId: null, assignedById: null, paidById: null,
      paidByUser: false, receivedById: null, receivedByUser: false, varietyId: null, seasonId: null, employeeId: null,
      salaryMonth: null, productName: null, quantityGram: null, price: null, channelId: null, saleType: null,
      destCountry: null, destMarket: null, dueDate: null, phiFlag: null, note: null, status: 'CONFIRMED',
      voidReason: null, machineId: null, lines: [],
    };
    const page = (rows) => ({
      data: rows,
      meta: { requestId: 'r', page: 1, limit: 100, total: rows.length, totalCapped: false, groupTotal: rows.length ? 30000 : 0 },
    });
    worker.use(
      http.get(/\/v1\/finance\/other-income$/, () => HttpResponse.json(page(isVoided ? [] : [row]))),
      http.post(/\/v1\/finance\/events\/ev-oi\/cancel$/, () => {
        isVoided = true;
        return HttpResponse.json({ data: { id: 'ev-oi', docNo: 'GS-950', status: 'VOID' } });
      }),
    );
  });
  await go(page, '/finance?tab=income');
  const heading = page.getByRole('heading', { name: t('finance.income.otherTitle') });
  await heading.waitFor();
  await page.getByRole('button', { name: t('finance.expenses.voidOf', { docNo: 'GS-950' }) }).click();
  const dialog = page.getByRole('dialog', { name: t('finance.voidPayment.title') });
  await dialog.getByRole('textbox', { name: t('finance.voidPayment.reasonLabel') }).fill('səhv');
  await hold(page, '/v1/finance/other-income$');
  await dialog.getByRole('button', { name: t('finance.voidPayment.confirm') }).click();
  const toast = await toastSeen(page, t('finance.voidExpense.done', { docNo: 'GS-950' }));
  show(`MX-4 ${width} other-income card after`, await heading.count());
  show(`MX-4 ${width} void toast`, toast);
  await context.close();
}

async function mx5() {
  const { context, page } = await openAs('sahib@shoomla.az', { selection: 'f1', seed: 'f1k1-one-record' });
  await go(page, '/orchards/f1k1?row=1');
  await page.getByRole('button', { name: 'Sahədəki materiallar · 1 qeyd' }).click();
  await page.getByTestId('field-record').getByRole('button', { name: 'Anbara qaytar' }).click();
  const dialog = page.getByRole('dialog', { name: t('materials.stock.orphan.returnTitle') });
  show(`MX-5 ${width} row card open`, await page.getByTestId('row-card').count());
  await hold(page, '/v1/parcels/f1k1/field-records$');
  await dialog.getByRole('button', { name: t('materials.stock.orphan.returnConfirm') }).click();
  const toast = await toastSeen(page, t('materials.stock.orphan.returnSaved', { qty: '1 200 metr' }))
    .then((seen) => seen || toastSeen(page, t('materials.stock.orphan.returnSaved', { qty: '1 200 metr' })));
  show(`MX-5 ${width} field records after`, await page.getByTestId('field-record').count());
  show(`MX-5 ${width} return toast`, toast);
  await context.close();
}

async function mx6() {
  const { context, page } = await openAs('sahib@shoomla.az');
  await go(page, '/finance?tab=cash');
  // At 390 the nav (and «Çıxış») is in the drawer the top bar's menu button opens.
  if (width < 768) await page.getByRole('button', { name: t('shell.openMenu') }).click();
  await page.getByRole('button', { name: t('auth.logout') }).filter({ visible: true }).first().click();
  await page.getByRole('heading', { name: t('auth.loginTitle') }).waitFor();
  await page.waitForTimeout(800);
  show(`MX-6 ${width} after logout`, {
    path: new URL(page.url()).pathname,
    historyState: await page.evaluate(() => window.history.state?.usr ?? null),
  });
  await page.getByLabel('E-poçt').fill('aqronom@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  const url = new URL(page.url());
  show(`MX-6 ${width} aqronom lands on`, `${url.pathname}${url.search}`);
  await context.close();
}

try {
  for (const [name, run] of Object.entries({ mx1, mx3, mx4, mx5, mx6 })) {
    try {
      await run();
    } catch (error) {
      show(`${name} ${width} ERROR`, String(error).split('\n')[0]);
    }
  }
} finally {
  await browser.close();
}
