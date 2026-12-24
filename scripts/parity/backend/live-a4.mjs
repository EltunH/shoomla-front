// Live run of slice A4 (docs/backend/sync-2026-12/a4.md) against the local real backend: the header search on a salary row
// for readers without salaries, every dashboard figure against the API (one farm, «Bütün bağlar», without the money right),
// alert rows whose page the role cannot open, the audit filters, search keys, names and the audit file.
// The records are named «QA4 …» and stay (money records are never deleted); the Manager's rights are put back in `finally`.
// Usage: node scripts/parity/backend/live-a4.mjs [appUrl]
import { randomUUID as uuid } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5191';
const V1 = `${APP}/v1`;
const TAG = Date.now().toString(36).slice(-6);
const az = JSON.parse(readFileSync(new URL('../../../src/shared/i18n/locales/az.json', import.meta.url), 'utf8'));
const t = (key, vars = {}) => key.split('.').reduce((node, part) => node[part], az).replace(/\{\{(\w+)\}\}/g, (_, name) => vars[name] ?? '');

let failed = 0;
const check = (name, ok, seen = '') => {
  if (!ok) failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${seen === '' || (ok && typeof seen !== 'string') ? '' : ` :: ${typeof seen === 'string' ? seen : JSON.stringify(seen)}`}`);
};
const same = (name, got, want) => check(name, JSON.stringify(got) === JSON.stringify(want), { got, want });
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const plain = (text) => (text ?? '').replace(/\s+/g, ' ').trim();
/** Qəpik as the app writes it; undefined (hidden) is «—». */
const money = (qepik) => {
  if (qepik === undefined) return '—';
  const [whole, cents] = (Math.abs(qepik) / 100).toFixed(2).split('.');
  return `${qepik < 0 ? '-' : ''}${whole.replace(/\B(?=(\d{3})+$)/g, ' ')}${cents === '00' ? '' : `,${cents}`} ₼`;
};
const minus = (text) => plain(text).replace(/[−–]/g, '-');

// ---- API ----
async function login(email) {
  for (;;) {
    const res = await fetch(`${V1}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: 'demo1234' }) });
    if (res.status !== 429) return (await res.json()).data.accessToken;
    await sleep((Number(res.headers.get('Retry-After') ?? 60) + 1) * 1000);
  }
}
const api = (token) => async (method, path, body) => {
  const res = await fetch(V1 + path, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, ...(body && { body: JSON.stringify(body) }) });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, ...json };
};
const owner = api(await login('sahib.a@shoomla.az'));
const must = async (method, path, body) => {
  const res = await owner(method, path, body);
  if (res.status >= 400) throw new Error(`${method} ${path}: ${res.status} ${JSON.stringify(res.error)}`);
  return res.data;
};
const day = (shift = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + shift);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

const farms = await must('GET', '/farms?limit=100');
const F = farms.find((farm) => farm.name === 'Demo Bağı');
const G = farms.find((farm) => farm.name === 'Demo Bağı 2');
const post = (path, body, farm = F) => must('POST', path, { clientUuid: uuid(), farmId: farm.id, ...body });

// ---- records ----
const EMPLOYEE = `QA4 İşçi ${TAG}`;
const employee = await post('/employees', { name: EMPLOYEE, gender: 'MALE', salary: 50_050, hiredOn: '2026-11-01' });
const month = '2026-11';
await post('/finance/salaries/calculate', { month, assignedById: employee.id, rows: [{ employeeId: employee.id, amount: 50_050 }] });
const salary = (await must('GET', `/finance/events?farmId=${F.id}&q=MW-&limit=100`)).find((row) => row.amount === 50_050 && JSON.stringify(row).includes(employee.id)) ?? (await must('GET', `/search?q=${encodeURIComponent(EMPLOYEE)}`)).find((hit) => hit.kind === 'FINANCE');
const supplier = await post('/parties', { name: `QA4 Satıcı ${TAG}`, type: 'SUPPLIER' });
const customer = await post('/parties', { name: `QA4 Alıcı ${TAG}`, type: 'CUSTOMER' });
const categories = await must('GET', `/fin-categories?farmId=${F.id}&limit=100`);
const cat = (key) => categories.find((row) => row.systemKey === key);
const cashier = (await must('GET', `/users/cash-persons?farmId=${F.id}&direction=OUT`))[0];
await post('/cash-operations', { op: 'CASH_IN', businessDate: day(), amount: 300_000, receivedById: cashier.id, note: `QA4 ${TAG}` });
await post('/finance/events', { kind: 'EXPENSE', businessDate: day(), categoryId: cat('OPERATIONS').id, amount: 12_345, payment: 'OWED', partyId: supplier.id, assignedById: employee.id, objectGroup: undefined });
await post('/finance/events', { kind: 'CAPEX', businessDate: day(), categoryId: cat('BUILDINGS').id, amount: 70_000, payment: 'PAID', assignedById: employee.id, paidById: cashier.id });
await post('/finance/other-income', { businessDate: day(-3), payment: 'OWED', categoryId: cat('SERVICES').id, amount: 45_000, partyId: customer.id, dueDate: day(-2), dueLateReason: 'QA4 keçmiş tarix' });
await post('/cash-operations', { op: 'TRANSFER', businessDate: day(), amount: 20_000, counterFarmId: G.id, debt: true, paidById: cashier.id, assignedById: employee.id });
await post('/finance/damage-entries', { businessDate: day(), category: 'OTHER', description: `QA4 ziyan ${TAG}`, value: 9_900, reason: 'QA4 sınaq səbəbi' });
const settings = await must('GET', `/farm-settings/initial-investment?farmId=${F.id}`);
await must('PUT', '/farm-settings/initial-investment', { farmId: F.id, updatedAt: settings.updatedAt, amount: 1_000_000 + Math.floor(Math.random() * 1000) * 100 });
// A crew paid every day: its wage is due today (S0).
const crew = await post('/worker-categories', { name: `QA4 Briqada ${TAG}`, payType: 'DAILY', rate: 2_500, paySchedule: { everyDays: 1, startOn: day(-1) } });
const products = await must('GET', `/products?farmId=${F.id}&limit=100`);
const parcel = await post('/parcels', { productId: products.find((row) => row.systemKey === 'APPLE').id, rowSpacingCm: 400, treeSpacingCm: 200, rowGroups: [{ rowCount: 2, lengthCm: 5000 }], startPoint: 'QA4' });
const task = (await must('GET', `/task-types?farmId=${F.id}&limit=100`)).find((row) => row.systemKey === 'PRUNING') ?? (await must('GET', `/task-types?farmId=${F.id}&limit=100`)).find((row) => row.needsMaterial !== true && row.workGroup === 'GENERAL' && row.systemKey !== 'HARVEST');
const plan = await post('/work-entries', { businessDate: day(), workers: [{ categoryId: crew.id, headcount: 3 }], entries: [{ parcelId: parcel.id, taskTypeId: task.id }] });
const job = plan.entries[0];
const closed = await owner('POST', `/work-entries/${job.id}/complete`, { farmId: F.id, outcome: 'COMPLETED', actualMilli: 1_000, wageStatus: 'PAYABLE', assignedById: employee.id, belowNormReason: 'QA4 sınaq səbəbi' });
check('setup: the job is completed', closed.status < 300, closed.error);
const DOC = salary.docNo;
console.log(`records ready: ${DOC}, farm ${F.id}`);

const managerRow = async () => (await must('GET', `/roles?farmId=${F.id}`)).find((row) => row.role === 'MANAGER');
const setMoney = async (on) => must('PUT', '/roles/MANAGER/modules/finance/toggles/SEE_MONEY', { farmId: F.id, on, updatedAt: (await managerRow()).updatedAt });
const setFinance = async (level) => must('PUT', '/roles/MANAGER/modules/finance', { farmId: F.id, level, updatedAt: (await managerRow()).updatedAt });

const browser = await chromium.launch();
try {
  async function open(email, selection) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
    context.setDefaultTimeout(20_000);
    context.setDefaultNavigationTimeout(120_000);
    await context.addInitScript((chosen) => localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: chosen }, version: 1 })), selection);
    const page = await context.newPage();
    const calls = [];
    const problems = [];
    page.on('response', (res) => {
      if (!res.url().startsWith(V1)) return;
      const path = res.url().slice(V1.length);
      calls.push({ path, status: res.status() });
      if (res.status() >= 400 && !path.startsWith('/auth/')) problems.push(`${res.request().method()} ${path.slice(0, 200)} ${res.status()}`);
    });
    page.on('console', (msg) => {
      if (msg.type() === 'error' && msg.text().includes('does not match the contract')) problems.push(`CONTRACT ${msg.text().slice(0, 400)}`);
    });
    page.on('pageerror', (error) => problems.push(`pageerror ${String(error).split('\n')[0]}`));
    await page.goto(`${APP}/login`);
    await page.locator('input[type=email]').fill(email);
    await page.locator('input[type=password]').fill('demo1234');
    let token = null;
    while (token === null) {
      const [res] = await Promise.all([page.waitForResponse((answer) => answer.url() === `${V1}/auth/login`), page.locator('button[type=submit]').click()]);
      if (res.status() === 429) await sleep((Number(res.headers()['retry-after'] ?? 60) + 1) * 1000);
      else token = (await res.json()).data.accessToken;
    }
    await page.waitForURL((url) => !url.pathname.startsWith('/login'));
    await page.waitForLoadState('networkidle');
    const go = async (path) => {
      await page.evaluate((to) => {
        window.history.pushState({}, '', to);
        window.dispatchEvent(new PopStateEvent('popstate'));
      }, path);
      await page.waitForLoadState('networkidle');
    };
    return { context, page, calls, problems, ask: api(token), go };
  }

  /** Every figure of the dashboard's cards against the API's answer for the same reader and scope. */
  async function figures(who, view, scope) {
    await view.go('/alerts');
    await view.go('/');
    const { data: sum } = await view.ask('GET', `/dashboard/summary?farmId=${scope}`);
    const { data: signals } = await view.ask('GET', `/dashboard/signals?farmId=${scope}`);
    const { page } = view;
    const region = (name) => page.getByRole('region', { name, exact: true });
    const debts = region(t('dashboard.debts.title'));
    const years = region(t('dashboard.year.title'));
    await debts.waitFor();
    const value = async (root, label) => minus(await root.locator('a, div').filter({ has: page.locator('[data-value]'), hasText: new RegExp(`^${label}`) }).last().locator('[data-value]').first().textContent());
    const tip = async (root, index) => {
      await root.getByRole('button', { name: t('common.explain') }).nth(index).click();
      const text = minus(await page.getByRole('dialog').textContent());
      await page.keyboard.press('Escape');
      await page.getByRole('dialog').waitFor({ state: 'detached' });
      return text;
    };
    same(`${who}: cards = API`, [
      await value(debts, t('dashboard.debts.receivable')), await value(debts, t('dashboard.debts.payable')),
      await value(years, t('dashboard.year.income')), await value(years, t('dashboard.year.expenseShort')),
      await value(years, t('dashboard.year.capexShort')), await value(years, t('dashboard.year.loss')),
    ], [sum.receivable?.grandTotal, sum.payable?.grandTotal, sum.income, sum.expense, sum.capexTotal, sum.lossYear.value].map(money));
    const [inTip, outTip, capexTip, lossTip] = [await tip(debts, 0), await tip(debts, 1), await tip(years, 2), await tip(years, 3)];
    check(`${who}: «i» lines = API`, [sum.receivable?.total, sum.receivable?.interFarm].every((part) => inTip.includes(money(part))) && [sum.payable?.total, sum.payable?.interFarm].every((part) => outTip.includes(money(part))), { inTip, outTip });
    check(`${who}: Sərmayə «i» names the initial investment only when it is sent`, sum.initialInvestment === undefined ? !capexTip.includes('₼') : capexTip.includes(money(sum.initialInvestment)), capexTip);
    check(`${who}: Ziyan «i» has the count and trees`, lossTip.includes(plain(t('dashboard.year.lossCount', { n: String(sum.lossYear.count), trees: String(sum.lossYear.trees) }))), lossTip);
    const hero = minus(await page.getByRole('main').textContent());
    check(`${who}: cash and «Olacaq pul» on the page`, hero.includes(money(sum.cash)) && hero.includes(money(sum.expected)), { cash: sum.cash, expected: sum.expected });
    const strip = minus(await region(t('dashboard.signals.region')).textContent());
    const { todayWages, employeeDebt } = signals;
    check(`${who}: S0 / S1 = API`, (todayWages?.groupCount ? strip.includes(`${money(todayWages.total)} · ${String(todayWages.groupCount)} `) : !strip.includes(t('dashboard.signals.payday'))) && (employeeDebt?.on ? strip.includes(money(employeeDebt.amount)) : true), { todayWages, employeeDebt, strip });
    return { sum, signals };
  }
  const search = async (view, text) => {
    const box = view.page.getByRole('combobox', { name: /^Axtarış/ });
    await box.fill('');
    await box.fill(text);
    await view.page.getByRole('listbox').waitFor();
    await sleep(600);
    await view.page.waitForLoadState('networkidle');
    return (await view.page.getByRole('option').allTextContents()).map(plain);
  };

  // ---- 1. search ----
  for (const [who, email] of [['Menecer', 'menecer.a@shoomla.az'], ['Baxış', 'baxis.a@shoomla.az']]) {
    const view = await open(email, F.id);
    const { data } = await view.ask('GET', `/search?q=${encodeURIComponent(DOC)}`);
    const hit = data.find((row) => row.docNo === DOC);
    check(`1 ${who}: the API leaves partyName out of ${DOC}`, hit !== undefined && !('partyName' in hit), hit);
    const rows = await search(view, DOC);
    check(`1 ${who}: the row is listed by its category, without the employee`, rows.some((row) => row.startsWith(`${DOC} · ${hit?.categoryName}`)) && !rows.join().includes(EMPLOYEE), rows.join(' / '));
    await search(view, 'a'.repeat(120));
    const typed = await view.page.getByRole('combobox', { name: /^Axtarış/ }).inputValue();
    check(`1 ${who}: 120 typed characters are cut to 100, no 422`, typed.length === 100 && view.problems.length === 0, view.problems.join());
    await figures(`2 ${who}, one farm`, view, F.id);
    check(`2 ${who}: no unexpected answer`, view.problems.length === 0, view.problems);
    await view.context.close();
  }

  // ---- 2. the Owner's figures ----
  const boss = await open('sahib.a@shoomla.az', F.id);
  check('1 Sahib: the same row names the employee', (await search(boss, DOC)).some((row) => row.includes(EMPLOYEE)));
  const one = await figures('2 Sahib, one farm', boss, F.id);
  check('2 the run reached every figure', one.sum.receivable.total > 0 && one.sum.receivable.interFarm > 0 && one.sum.payable.total > 0 && one.sum.capexTotal > one.sum.capexAllYears && one.sum.lossYear.value > 0 && one.signals.todayWages.groupCount > 0, one);
  const main = plain(await boss.page.getByTestId('dashboard-recent').textContent());
  check('5 the job is among «Son əməliyyatlar» with its kvartal', new RegExp(`Alma bağı · ${parcel.position}-\\S+ kvartal`).test(main), main.slice(0, 300));
  const all = await open('sahib.a@shoomla.az', 'all');
  const both = await figures('2 Sahib, «Bütün bağlar»', all, 'all');
  check('2 «Bütün bağlar»: the inter-farm debt is on both sides', both.sum.receivable.interFarm === both.sum.payable.interFarm && both.sum.receivable.interFarm > 0, both.sum.payable);
  const asked = [...boss.calls, ...all.calls].map((call) => call.path.split('?')[0]);
  check('2 the dashboard asks neither /balances/summary nor /finance/payroll-today', !asked.includes('/balances/summary') && !asked.includes('/finance/payroll-today'));
  check('2 «Bütün bağlar»: no unexpected answer', all.problems.length === 0, all.problems);
  await all.go('/alerts');
  const linked = all.page.getByRole('list', { name: t('alerts.list') }).getByRole('listitem');
  await linked.first().waitFor();
  check('6 «Bütün bağlar», Sahib: every row is a link', (await linked.getByRole('button').count()) === 2 * (await linked.count()), String(await linked.count()));
  await all.context.close();

  // ---- 3. audit ----
  await Promise.all([boss.page.waitForResponse((res) => res.url().startsWith(`${V1}/audit?`)), boss.go('/audit')]);
  await boss.page.getByRole('textbox', { name: t('audit.search') }).waitFor();
  await sleep(800);
  const table = boss.page.getByRole('table');
  await table.waitFor();
  const rawIn = (rows) => rows.filter((text) => /[{}[\]]|[0-9a-f]{8}-[0-9a-f]{4}-/.test(text));
  const journal = (await table.getByRole('row').allTextContents()).slice(1).map(plain);
  check('4 the journal has rows, no change shows JSON', journal.length > 0 && journal.every((text) => !/[{}[\]]/.test(text)), rawIn(journal).slice(0, 4).join(' // '));
  console.log(`INFO rows with an id no name was sent for: ${rawIn(journal).length} of ${journal.length} :: ${rawIn(journal).slice(0, 4).join(' // ').slice(0, 900)}`);
  console.log(`INFO first rows :: ${journal.slice(0, 14).join(' // ').slice(0, 2600)}`);
  const lastAudit = () => new URLSearchParams(boss.calls.filter((call) => /^\/audit\?/.test(call.path)).at(-1).path.split('?')[1]);
  const settle = async (page = boss.page) => {
    await sleep(600);
    await page.waitForLoadState('networkidle');
  };
  const rowsNow = async () => (await table.getByRole('row').allTextContents()).slice(1).map(plain);
  await boss.page.getByLabel(t('audit.heads.operation'), { exact: true }).first().selectOption({ label: t('audit.operations.created') });
  await settle();
  const made = await rowsNow();
  check('4 «yaradıldı»: both words sent, only such rows', lastAudit().getAll('operation').join() === 'created,planned' && made.length > 0 && made.every((row) => row.includes(t('audit.operations.created'))), lastAudit().toString());
  await boss.page.getByRole('button', { name: t('audit.clear') }).click();
  const file = await owner('GET', `/exports?type=anbar&farmId=${F.id}`);
  check('4 a stock file is written (its journal row)', file.status === 200, file.error);
  await boss.page.getByLabel(t('audit.heads.module'), { exact: true }).first().selectOption({ label: t('audit.modules.report') });
  await settle();
  const reports = await rowsNow();
  check('4 «Hesabat» lists the export rows', lastAudit().getAll('module').includes('report:materials') && reports.length > 0 && reports.every((row) => row.includes(t('audit.modules.report'))), reports[0] ?? 'none');
  await boss.page.getByRole('button', { name: t('audit.clear') }).click();
  const box = boss.page.getByRole('textbox', { name: t('audit.search') });
  await box.fill(t('audit.operations.approved'));
  await settle();
  check('4 a typed word goes with its codes', lastAudit().getAll('qOperation').includes('approved') && boss.problems.length === 0, boss.problems.join());
  const today = day().split('-').toReversed().join('.');
  await box.fill(today);
  await settle();
  check('4 a typed day goes as its range and finds rows', lastAudit().has('qFrom') && lastAudit().has('qTo') && (await rowsNow()).length > 0, lastAudit().toString());
  await box.fill(t('audit.operations.planned'));
  await settle();
  await boss.page.getByRole('button', { name: t('audit.export') }).click();
  await boss.page.getByRole('dialog').getByRole('combobox').first().selectOption('audit');
  await settle();
  const preview = boss.calls.filter((call) => call.path.startsWith('/exports/preview?') && call.path.includes('type=audit')).at(-1);
  check('4 the audit file is asked with the same keys and answered', preview?.status === 200 && preview.path.includes('qOperation=planned'), preview);
  await boss.page.keyboard.press('Escape');
  check('4 no unexpected answer for the Sahib', boss.problems.length === 0, boss.problems);
  await boss.context.close();

  // ---- 4. a role without the page, then without the money ----
  await setFinance('NONE');
  const manager = await open('menecer.a@shoomla.az', F.id);
  const { data: alerts } = await manager.ask('GET', `/alerts?farmId=${F.id}&category=FINANCE&limit=100`);
  check('6 with money but no Maliyyə the API still sends FINANCE rows', alerts.length > 0, alerts.map((row) => row.code).join());
  await manager.go('/alerts');
  await manager.page.getByRole('button', { name: new RegExp(`^${t('alerts.categories.FINANCE')} · `) }).click();
  await settle(manager.page);
  const items = manager.page.getByRole('list', { name: t('alerts.list') }).getByRole('listitem');
  const buttons = await items.getByRole('button').allTextContents();
  check('6 those rows are text: only «Görüldü» is a button', (await items.count()) > 0 && buttons.every((name) => plain(name) === t('alerts.seen')), buttons.join(' / '));
  await setMoney(false);
  await manager.context.close();
  const blind = await open('menecer.a@shoomla.az', F.id);
  const hidden = await figures('2 Menecer without the money right', blind, F.id);
  check('2 the API left the money out', hidden.sum.cash === undefined && hidden.sum.receivable === undefined && hidden.signals.todayWages === undefined, hidden);
  const cards = await blind.page.locator('[data-testid=dashboard-blocks] [data-value]').allTextContents();
  check('2 every hidden card is «—», never 0', cards.length === 6 && cards.every((text) => plain(text) === '—'), cards.join());
  check('2 without the money right no route is refused', blind.problems.length === 0, blind.problems);
  await blind.context.close();
} catch (error) {
  for (const [at, page] of browser.contexts().flatMap((context) => context.pages()).entries()) await page.screenshot({ path: join(tmpdir(), `live-a4-${at}.png`) }).catch(() => {});
  check(`the run stopped: ${String(error).split('\n').slice(0, 6).join(' | ')}`, false);
} finally {
  const row = await managerRow();
  if (row.modules.finance !== 'FULL') await setFinance('FULL');
  if (!row.toggles.find((item) => item.module === 'finance' && item.key === 'SEE_MONEY').on) await setMoney(true);
  await browser.close();
}
console.log(failed === 0 ? 'ALL PASS' : `${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
