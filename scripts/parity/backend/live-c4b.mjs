// Live run of slice C4b (debts, payments, crew wages, salaries, opening balances) through the UI against the local real
// backend, re-runnable: every run makes its own records (tag) and voids them; after each write the kassa, the four debts
// and the summary's cards are read back and compared to the qepik, and at the end they stand where they started.
// Exit 1 on a failed check, a CONTRACT or page error, or an API answer >= 400 that the step did not expect.
// Needs `SHOOMLA_TRACK=c node scripts/parity/backend/seed-users.mjs` once and a crew with an open wage.
// Usage: node scripts/parity/backend/live-c4b.mjs [appUrl]
import { randomUUID as uuid } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5193';
const API = process.env.SHOOMLA_API ?? 'http://localhost:5000';
const TAG = Date.now().toString(36).slice(-5);
const az = JSON.parse(readFileSync(new URL('../../../src/shared/i18n/locales/az.json', import.meta.url), 'utf8'));
const plain = (s) => (s ?? '').replace(/[\u00a0\u202f]/g, ' ');
const rx = (s) => new RegExp(`^${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
const put = (text, vars) => text.replace(/\{\{(\w+)\}\}/g, (_, key) => String(vars[key]));

let failed = 0;
const check = (name, ok, got) => {
  if (!ok) failed += 1;
  console.log(`${ok ? 'pass' : 'FAIL'}  ${name}${ok ? '' : `  got: ${JSON.stringify(got)}`}`);
};
const same = (name, got, want) => check(name, JSON.stringify(got) === JSON.stringify(want), got);

// ---- API ----
async function login(email) {
  for (;;) {
    const r = await fetch(`${API}/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5180' },
      body: JSON.stringify({ email, password: 'demo1234' }),
    });
    if (r.status !== 429) return (await r.json()).data.accessToken;
    await new Promise((done) => setTimeout(done, Number(r.headers.get('Retry-After') ?? 60) * 1000));
  }
}
const owner = await login('sahib.c@shoomla.az');
async function api(method, path, body, token = owner) {
  const r = await fetch(`${API}/v1${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const j = await r.json().catch(() => null);
  return { status: r.status, data: j?.data, meta: j?.meta, error: j?.error };
}
async function must(method, path, body, token) {
  const r = await api(method, path, body, token);
  if (r.status >= 400) throw new Error(`${method} ${path} -> ${r.status} ${JSON.stringify(r.error)}`);
  return r.data;
}
const day = (shift = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + shift);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const shownDay = (iso) => iso.split('-').reverse().join('.');

const farms = await must('GET', '/farms?limit=100');
const F = farms.find((f) => f.name === 'Demo Bağı');
const at = `farmId=${F.id}`;
const receiver = (await must('GET', `/users/cash-persons?${at}&direction=IN`))[0];
const ownId = JSON.parse(Buffer.from(owner.split('.')[1], 'base64url').toString()).sub;
const payer = (await must('GET', `/users/cash-persons?${at}&direction=OUT`)).find((x) => x.id === ownId);
if (!payer) throw new Error('the Owner is not on the cash list');
const post = (path, body) => must('POST', path, { clientUuid: uuid(), farmId: F.id, ...body });
const REASON = `C4b ləğv ${TAG}`;
const cancel = (path) => must('POST', path, { farmId: F.id, reason: REASON });
const list = async (path) => (await must('GET', `${path}${path.includes('?') ? '&' : '?'}${at}&limit=100`)) ?? [];
const live = (x) => x.status !== 'VOID' && x.status !== 'CANCELLED';

/** Voids what a stopped run left live: payments first, then the records, the money in last. */
async function sweep() {
  const mine = new Set([...(await list('/parties')), ...(await list('/employees'))].filter((x) => x.name.startsWith('C4b ')).map((x) => x.id));
  const drop = async (path) => {
    const r = await api('POST', path, { farmId: F.id, reason: REASON });
    if (r.status >= 400) console.log(`left  ${path} ${r.status} ${r.error?.rule ?? r.error?.code}`);
  };
  for (const x of (await list('/payments')).filter((y) => live(y) && (mine.has(y.partyId) || mine.has(y.employeeId) || mine.has(y.assignedById)))) await drop(`/payments/${x.id}/cancel`);
  for (const kind of ['EXPENSE', 'INCOME'])
    for (const x of (await list(`/finance/events?kind=${kind}`)).filter((y) => live(y) && (mine.has(y.partyId) || mine.has(y.employeeId)))) await drop(`/finance/events/${x.id}/cancel`);
  for (const x of (await list('/finance/opening-balances')).filter((y) => live(y) && mine.has(y.partyId))) await drop(`/finance/opening-balances/${x.id}/cancel`);
  for (const x of (await list('/cash-operations?status=CONFIRMED')).filter((y) => y.note?.startsWith('C4b '))) await drop(`/cash-operations/${x.id}/cancel`);
}
await sweep();

// ---- records of this run ----
const A = await post('/employees', { name: `C4b İşçi ${TAG}`, gender: 'MALE', salary: 50_000 });
const S = await post('/parties', { name: `C4b Satıcı ${TAG}`, type: 'SUPPLIER' });
const K = await post('/parties', { name: `C4b Alıcı ${TAG}`, type: 'CUSTOMER' });
const spend = (await list('/fin-categories')).find((x) => x.type === 'EXPENSE' && x.active);
/** A credit expense of the supplier. */
const buy = (amount, businessDate) =>
  post('/finance/events', { kind: 'EXPENSE', businessDate, categoryId: spend.id, amount, payment: 'OWED', partyId: S.id, assignedById: A.id });
await post('/cash-operations', { op: 'CASH_IN', businessDate: day(-60), amount: 300_000, receivedById: receiver.id, note: `C4b ${TAG}` });
/** A crew with an open day wage (a completed work left «veriləcək», e.g. of live-b3 / live-c3). */
const crew = (await must('GET', `/balances/wages/categories?${at}`)).find((x) => x.balance >= 5_000);
if (!crew) throw new Error('no crew with an open wage of 50 ₼ or more: run live-c3.mjs first');

const kassa = async () => (await must('GET', '/accounts/cash')).find((x) => x.farmId === F.id).balance;
/** Signed, positive = the farm owes; 0 without a line. */
const balanceOf = async (party) => (await must('GET', `/balances/${party.id}?${at}`)).balance;
const staffDebt = async () => (await must('GET', `/balances/employees/${A.id}?${at}`)).balance;
const crewDebt = async () => (await must('GET', `/balances/wages/categories?${at}`)).find((x) => x.categoryId === crew.categoryId)?.balance ?? 0;
const cards = async () => {
  const x = await must('GET', `/balances/summary?${at}`);
  return { in: x.receivableExternal, out: x.payableExternal };
};
const all = async () => ({
  kassa: await kassa(),
  supplier: await balanceOf(S),
  customer: await balanceOf(K),
  staff: await staffDebt(),
  crew: await crewDebt(),
  ...(await cards()),
});
const minus = (now, before) => Object.fromEntries(Object.entries(now).map(([k, v]) => [k, v - before[k]]));
/** What a step moved: reads before and after it, the summary's cards too. */
const moved = async (name, body, want) => {
  const before = await all();
  const result = await body();
  same(name, minus(await all(), before), { kassa: 0, supplier: 0, customer: 0, staff: 0, crew: 0, in: 0, out: 0, ...want });
  return result;
};
/** What is open on each of the supplier's debts, oldest first. */
const open = async () =>
  (await must('GET', `/balances/${S.id}?${at}`)).payables.toSorted((a, b) => a.businessDate.localeCompare(b.businessDate)).map((x) => x.open);
const paymentsOf = async (find) => (await list('/payments')).filter((x) => live(x) && find(x));
const ofS = (x) => x.partyId === S.id;
const ofK = (x) => x.partyId === K.id;
const ofA = (x) => x.employeeId === A.id;
const start = await all();

// ---- browser ----
const browser = await chromium.launch();
let expected = [];
let step = '';
const pages = [];
async function session(email) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'az' });
  const page = await context.newPage();
  pages.push(page);
  page.setDefaultTimeout(12_000);
  page.on('response', async (res) => {
    if (!res.url().startsWith(`${APP}/v1/`) || res.status() < 400) return;
    const path = res.url().slice(APP.length + 3).split('?')[0];
    if (expected.some(([status, part]) => res.status() === status && path.includes(part))) return;
    if (path === '/auth/refresh') return;
    const body = await res.json().catch(() => null);
    check(`${step}: unexpected ${res.request().method()} ${path} ${res.status()}`, false, body?.error);
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error' && msg.text().includes('does not match the contract')) check(`${step}: CONTRACT`, false, msg.text().slice(0, 400));
  });
  page.on('pageerror', (e) => check(`${step}: page error`, false, String(e).slice(0, 300)));
  await page.addInitScript((farm) => {
    if (sessionStorage.getItem('c4b')) return;
    sessionStorage.setItem('c4b', '1');
    localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: farm }, version: 1 }));
    localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: 'az' }, version: 1 }));
  }, F.id);
  await page.goto(`${APP}/login`);
  await page.locator('input[type=email]').fill(email);
  await page.locator('input[type=password]').fill('demo1234');
  await page.locator('button[type=submit]').click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 60_000 });
  const go = (path) =>
    page.evaluate((to) => {
      window.history.pushState({}, '', to);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, path);
  const dialog = page.getByRole('dialog').last();
  const button = (name) => dialog.getByRole('button', { name, exact: true });
  const see = async (name, text) => {
    const ok = await page.getByText(text).first().waitFor({ timeout: 12_000 }).then(() => true, () => false);
    check(name, ok, ok ? null : plain(await page.locator('body').innerText()).slice(-500));
  };
  const tab = async (name) => {
    await page.getByRole('link', { name: az.shell.nav.finance }).first().waitFor({ timeout: 30_000 });
    await go('/');
    await go(`/finance?tab=${name}`);
  };
  const choose = async (label, text) => {
    const field = dialog.getByRole('combobox', { name: rx(label) }).first();
    await field.click();
    await field.fill(text);
    await dialog.getByRole('option', { name: rx(text) }).first().click();
  };
  const type = (label, text) => dialog.getByRole('textbox', { name: rx(label) }).first().fill(text);
  const date = (iso) => dialog.locator('input[type=date]').first().fill(iso);
  const enabled = async (name) => {
    await page.waitForFunction((el) => !el.disabled, await button(name).elementHandle(), { timeout: 12_000 });
    return button(name);
  };
  const closed = () => dialog.waitFor({ state: 'hidden', timeout: 15_000 }).catch(() => check(`${step}: dialog closed`, false));
  const save = async (name) => {
    await (await enabled(name)).click();
    await closed();
  };
  return { page, context, go, dialog, button, see, tab, choose, type, date, enabled, closed, save };
}
const run = async (name, body) => {
  step = name;
  expected = [];
  try {
    await body();
  } catch (error) {
    const open = pages.findLast((page) => !page.isClosed());
    if (process.env.SHOOMLA_SHOTS && open) await open.screenshot({ path: `${process.env.SHOOMLA_SHOTS}/${name.replace(/\W+/g, '-')}.png` });
    check(`${name}: step`, false, String(error).split('\n').slice(0, 4).join(' '));
    // The next step starts from a page without this step's dialog.
    if (open) await open.reload().catch(() => undefined);
  }
};

const fi = az.finance;
const pay = fi.payment;
const sal = fi.salary;
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** A fresh load: the steps also write through the API, which an open page does not know of. */
const load = async (ui, path) => {
  await ui.page.goto(`${APP}${path}`);
  await ui.page.getByRole('link', { name: az.shell.nav.finance }).first().waitFor({ timeout: 30_000 });
};
const openSection = (ui, section) => load(ui, `/finance?tab=cash&section=${section}`);
/** «Ödə» / «Ödəniş al» of a payee's row, with the persons filled. */
const openPay = async (ui, name, { direction = 'OUT', amount, orderer = A.name, date } = {}) => {
  await openSection(ui, direction === 'OUT' ? 'payable' : 'receivable');
  const title = put(direction === 'OUT' ? pay.titleOut : pay.titleIn, { party: name });
  await ui.page.getByRole('button', { name: title }).first().click();
  await ui.page.getByRole('dialog', { name: rx(title) }).waitFor();
  if (direction === 'OUT') await ui.choose(pay.assignedBy, orderer);
  const box = ui.dialog.getByRole('combobox', { name: rx(direction === 'OUT' ? pay.paidBy : pay.receivedBy) });
  if ((await box.inputValue()) === '') await ui.choose(direction === 'OUT' ? pay.paidBy : pay.receivedBy, direction === 'OUT' ? payer.name : receiver.name);
  if (amount !== undefined) await ui.type(pay.amount, amount);
  if (date) await ui.date(date);
};
const voidPayment = async (ui, payment) => {
  await ui.tab('cash');
  await ui.page.getByRole('button', { name: put(fi.voidPayment.button, { docNo: payment.docNo }) }).first().click();
  await ui.dialog.getByRole('textbox').fill(REASON);
  await (await ui.enabled(fi.voidPayment.confirm)).click();
  await ui.closed();
};
const row = (ui, name) => ui.dialog.locator('div.border-b').filter({ hasText: name }).first();
/** «Maaş hesabla» on a month with this run's employee alone picked. */
const openSalary = async (ui, month, orderer = A.name) => {
  await load(ui, '/finance?tab=opex');
  await ui.page.getByRole('button', { name: fi.expenses.calculateSalary }).click();
  await ui.dialog.getByRole('checkbox').first().waitFor({ timeout: 30_000 });
  if (month !== day().slice(0, 7)) {
    await ui.dialog.locator('input[type=month]').fill(month);
    await ui.page.waitForTimeout(1_000);
  }
  await ui.dialog.getByText(A.name, { exact: true }).waitFor();
  await ui.dialog.getByRole('checkbox').evaluateAll((boxes, mine) => {
    for (const box of boxes) if (box.checked && box.getAttribute('aria-label') !== mine) box.click();
  }, A.name);
  const early = ui.dialog.getByRole('textbox', { name: sal.earlyReason });
  if (await early.count()) await early.fill(`C4b işçi tezdən gedir ${TAG}`);
  if (await ui.dialog.getByRole('combobox', { name: rx(sal.assignedBy) }).count()) await ui.choose(sal.assignedBy, orderer);
};
const allSalaries = async (month) => {
  for (let page = 1; ; page += 1) {
    const r = await api('GET', `/finance/salaries?${at}&month=${month}&limit=100&page=${page}`);
    const found = r.data.find((x) => x.employeeId === A.id);
    if (found || page * 100 >= r.meta.total) return found;
  }
};
const NOW = day().slice(0, 7);
const LAST = day(-new Date().getDate()).slice(0, 7);
const O = await session('sahib.c@shoomla.az');

try {
  // ---- a supplier ----
  let debts;
  let paid;
  await run('two debts of a supplier, the first paid in part', async () => {
    await moved('two debts', async () => { debts = [await buy(4_000, day(-2)), await buy(6_000, day(-1))]; }, { supplier: 10_000, out: 10_000 });
    await moved('25 ₼ paid', async () => {
      await openPay(O, S.name, { amount: '25' });
      await O.save(pay.save);
    }, { kassa: -2_500, supplier: -2_500, out: -2_500 });
    same('the oldest first', await open(), [1_500, 6_000]);
    [paid] = await paymentsOf(ofS);
    same('stored', [paid.amount, paid.paidById, paid.paidByUser, paid.assignedById, paid.businessDate], [2_500, ownId, true, A.id, day()]);
  });
  await run('the rest is paid, then the payment is voided', async () => {
    await moved('75 ₼ paid', async () => {
      await openPay(O, S.name);
      same('the amount is the open debt', await O.dialog.getByRole('textbox', { name: rx(pay.amount) }).inputValue(), '75');
      await O.save(pay.save);
    }, { kassa: -7_500, supplier: -7_500, out: -7_500 });
    same('both closed', await open(), [0, 0]);
    const rest = (await paymentsOf(ofS)).find((x) => x.id !== paid.id);
    await moved('its void', () => voidPayment(O, rest), { kassa: 7_500, supplier: 7_500, out: 7_500 });
    same('open again', await open(), [1_500, 6_000]);
    await moved('the first one voided', () => cancel(`/payments/${paid.id}/cancel`), { kassa: 2_500, supplier: 2_500, out: 2_500 });
  });
  await run('a picked record closes first, the rest goes to the oldest', async () => {
    await openPay(O, S.name);
    const line = O.dialog.locator('li').filter({ hasText: debts[1].docNo });
    await line.getByRole('button', { name: pay.breakdown.pick }).click();
    await O.page.waitForFunction((el) => el.value === '60', await O.dialog.getByRole('textbox', { name: rx(pay.amount) }).elementHandle());
    await O.type(pay.amount, '75');
    await moved('75 ₼ paid', () => O.save(pay.save), { kassa: -7_500, supplier: -7_500, out: -7_500 });
    same('the picked one closed, 15 ₼ on the oldest', await open(), [2_500, 0]);
    const [one] = await paymentsOf(ofS);
    same('one receipt', [(await paymentsOf(ofS)).length, one.targets.map((x) => x.eventId)], [1, [debts[1].id]]);
    await cancel(`/payments/${one.id}/cancel`);
  });
  await run('more than the debt is an advance, a later debt uses it', async () => {
    await openPay(O, S.name, { amount: '110' });
    await O.see('the form says it', rx(pay.overpay.out.split('{{')[0]));
    await moved('110 ₼ for 100', () => O.save(pay.save), { kassa: -11_000, supplier: -11_000, out: -10_000, in: 1_000 });
    same('the supplier holds 10 ₼', await balanceOf(S), -1_000);
    let next;
    await moved('a debt of 30 ₼ on it', async () => { next = await buy(3_000, day()); }, { supplier: 3_000, in: -1_000, out: 2_000 });
    same('20 ₼ is left open', (await open()).reduce((sum, x) => sum + x, 0), 2_000);
    const [one] = await paymentsOf(ofS);
    await cancel(`/payments/${one.id}/cancel`);
    await cancel(`/finance/events/${next.id}/cancel`);
    same('100 ₼ again', await balanceOf(S), 10_000);
  });
  await run('refused: over the kassa; a day to come; before the debt', async () => {
    const before = await all();
    await openPay(O, S.name, { amount: String(Math.ceil(before.kassa / 100) + 1) });
    await O.see('says what the box holds', new RegExp(`${escape(F.name)} kassasında qalıq`));
    same('the save is shut', await O.button(pay.save).isDisabled(), true);
    await O.page.reload();
    expected = [[422, '/payments']];
    await openPay(O, S.name, { amount: '1', date: day(1) });
    await (await O.enabled(pay.save)).click();
    await O.see('a day to come: under the date', pay.errors.futureDate);
    await O.page.reload();
    await openPay(O, S.name, { amount: '1', date: day(-9) });
    await O.see('before the oldest debt', put(pay.errors.dateEarly, { date: shownDay(day(-2)) }));
    same('the save is shut again', await O.button(pay.save).isDisabled(), true);
    same('nothing was written', await all(), before);
    await O.page.reload();
  });
  await run('two clicks and a repeated request are one payment', async () => {
    await openPay(O, S.name, { amount: '5' });
    await moved('5 ₼ once', async () => {
      const button = await O.enabled(pay.save);
      await button.evaluate((el) => { el.click(); el.click(); });
      await O.closed();
    }, { kassa: -500, supplier: -500, out: -500 });
    same('one', (await paymentsOf(ofS)).length, 1);
    const body = { clientUuid: uuid(), farmId: F.id, direction: 'OUT', partyId: S.id, businessDate: day(), amount: 700, assignedById: A.id, paidById: payer.id };
    const [first, again] = [await must('POST', '/payments', body), await must('POST', '/payments', body)];
    same('the same key answers the same receipt', [again.id, (await paymentsOf(ofS)).length], [first.id, 2]);
    for (const x of await paymentsOf(ofS)) await cancel(`/payments/${x.id}/cancel`);
  });
  await run('a lost answer: the same content keeps its key, a changed one takes a new one', async () => {
    const keys = [];
    await O.page.route('**/v1/payments', async (route) => {
      keys.push(route.request().postDataJSON().clientUuid);
      // The first request is written, its answer is lost.
      if (keys.length === 1) await route.fetch();
      if (keys.length < 3) return route.abort();
      return route.continue();
    });
    await openPay(O, S.name, { amount: '3' });
    await moved('3 ₼ once', async () => {
      for (const count of [1, 2]) {
        await (await O.enabled(pay.save)).click();
        while (keys.length < count) await O.page.waitForTimeout(100);
      }
      await O.save(pay.save);
    }, { kassa: -300, supplier: -300, out: -300 });
    same('one key, one receipt', [new Set(keys).size, (await paymentsOf(ofS)).length], [1, 1]);
    await O.page.unroute('**/v1/payments');
    for (const x of await paymentsOf(ofS)) await cancel(`/payments/${x.id}/cancel`);
  });

  // ---- a customer ----
  await run('a customer’s debt is received, then voided', async () => {
    const sale = await moved('a credit sale of 20 ₼', () =>
      post('/finance/sales', { businessDate: day(), productName: `C4b yük ${TAG}`, quantityGram: 20_000, price: 100, saleType: 'LOCAL', payment: 'OWED', dueDate: day(10), partyId: K.id }), { customer: -2_000, in: 2_000 });
    await openPay(O, K.name, { direction: 'IN', amount: '12,50' });
    await moved('12.50 ₼ received', () => O.save(pay.save), { kassa: 1_250, customer: 1_250, in: -1_250 });
    const [one] = await paymentsOf(ofK);
    same('stored', [one.direction, one.amount, one.receivedById !== null], ['IN', 1_250, true]);
    await moved('voided', () => voidPayment(O, one), { kassa: -1_250, customer: -1_250, in: 1_250 });
    await cancel(`/finance/events/${sale.id}/cancel`);
  });
  await run('an opening balance: written, paid, cancelled', async () => {
    const opening = await moved('15 ₼ from before', () => post('/finance/opening-balances', { partyId: K.id, direction: 'RECEIVABLE', amount: 1_500, businessDate: day(-3) }), { customer: -1_500, in: 1_500 });
    await openPay(O, K.name, { direction: 'IN' });
    await moved('received', () => O.save(pay.save), { kassa: 1_500, customer: 1_500, in: -1_500 });
    const [one] = await paymentsOf(ofK);
    await cancel(`/payments/${one.id}/cancel`);
    await cancel(`/finance/opening-balances/${opening.id}/cancel`);
  });

  // ---- a crew ----
  await run('a crew’s day wage by its category, a picked wage first', async () => {
    const wages = await list(`/balances/wages?categoryId=${crew.categoryId}`);
    await openPay(O, crew.name);
    same('every open wage is offered', await O.dialog.locator('li').count(), wages.length);
    const line = O.dialog.locator('li').filter({ hasText: wages.at(-1).docNo });
    await line.getByRole('button', { name: pay.breakdown.pick }).click();
    await O.page.waitForFunction((el) => el.value !== '', await O.dialog.getByRole('textbox', { name: rx(pay.amount) }).elementHandle());
    await O.type(pay.amount, '10');
    await moved('10 ₼ paid', () => O.save(pay.save), { kassa: -1_000, crew: -1_000, out: -1_000 });
    const left = (await list(`/balances/wages?categoryId=${crew.categoryId}`)).find((x) => x.eventId === wages.at(-1).eventId);
    same('on the picked wage', (left?.open ?? 0) - wages.at(-1).open, -1_000);
    const [one] = await paymentsOf((x) => x.categoryId === crew.categoryId && x.assignedById === A.id);
    await moved('voided', () => voidPayment(O, one), { kassa: 1_000, crew: 1_000, out: 1_000 });
  });

  // ---- a monthly salary ----
  let booked;
  await run('a salary is booked, a part of it paid', async () => {
    await openSalary(O, NOW);
    await row(O, A.name).getByRole('button', { name: sal.partOpen }).click();
    await row(O, A.name).getByRole('textbox', { name: sal.paidNow }).fill('200');
    if (await O.dialog.getByRole('combobox', { name: rx(sal.executedBy) }).inputValue() === '') await O.choose(sal.executedBy, payer.name);
    await O.see('the rest is a debt', put(sal.partDebt, { amount: '300 ₼' }));
    await moved('500 ₼ booked, 200 paid', () => O.save(sal.confirm), { kassa: -20_000, staff: 30_000, out: 30_000 });
    booked = (await allSalaries(NOW)).booked;
    same('the stamp', [booked.amount, booked.state, booked.remaining], [50_000, 'PARTIAL', 30_000]);
  });
  await run('the rest is paid from the dialog', async () => {
    await O.tab('opex');
    await O.page.getByRole('button', { name: fi.expenses.calculateSalary }).click();
    await row(O, A.name).getByRole('button', { name: put(sal.payRemaining, { amount: '300 ₼' }) }).click();
    await O.page.getByRole('dialog', { name: rx(put(pay.titleOut, { party: A.name })) }).waitFor();
    await O.choose(pay.assignedBy, A.name);
    const box = O.dialog.getByRole('combobox', { name: rx(pay.paidBy) });
    if ((await box.inputValue()) === '') await O.choose(pay.paidBy, payer.name);
    await moved('300 ₼ paid', () => O.save(pay.save), { kassa: -30_000, staff: -30_000, out: -30_000 });
    booked = (await allSalaries(NOW)).booked;
    same('paid off', [booked.state, booked.remaining], ['SETTLED', 0]);
  });
  await run('the month is booked once', async () => {
    const r = await api('POST', '/finance/salaries/calculate', { clientUuid: uuid(), farmId: F.id, month: NOW, assignedById: A.id, earlyReason: 'C4b təkrar', rows: [{ employeeId: A.id }] });
    same('409, naming the person', [r.status, r.error?.code, r.error?.details?.employeeIds], [409, 'DUPLICATE', [A.id]]);
  });
  await run('corrected: the payments and the salary are voided, another amount is booked', async () => {
    for (const x of await paymentsOf(ofA)) await cancel(`/payments/${x.id}/cancel`);
    await moved('the salary void', () => cancel(`/finance/events/${booked.eventId}/cancel`), { staff: -50_000, out: -50_000 });
    await openSalary(O, NOW);
    await row(O, A.name).getByRole('textbox', { name: put(sal.amount, { name: A.name }) }).fill('450');
    same('shut without a reason', await O.button(sal.confirm).isDisabled(), true);
    await O.dialog.getByRole('textbox', { name: rx(sal.reason) }).fill('yarım ay');
    await row(O, A.name).getByRole('button', { name: sal.owed }).click();
    await moved('450 ₼ owed', () => O.save(sal.confirm), { staff: 45_000, out: 45_000 });
    booked = (await allSalaries(NOW)).booked;
    same('stored with its note', [booked.amount, booked.note, booked.state], [45_000, 'yarım ay', 'OWED']);
    await moved('voided', () => cancel(`/finance/events/${booked.eventId}/cancel`), { staff: -45_000, out: -45_000 });
  });
  await run('an advance to a person is used by the salary', async () => {
    const advance = await post('/payments/employees', { employeeId: A.id, businessDate: day(), amount: 10_000, assignedById: A.id, paidById: payer.id });
    await openSalary(O, NOW);
    if (await O.dialog.getByRole('combobox', { name: rx(sal.executedBy) }).inputValue() === '') await O.choose(sal.executedBy, payer.name);
    await O.see('100 of the 500 ₼ is the advance', put(sal.advance, { amount: '100 ₼', kassa: '400 ₼' }));
    await moved('400 ₼ leaves the box', () => O.save(sal.confirm), { kassa: -40_000, staff: 10_000, in: -10_000 });
    booked = (await allSalaries(NOW)).booked;
    for (const x of await paymentsOf(ofA)) await cancel(`/payments/${x.id}/cancel`);
    check('the advance is among them', (await must('GET', `/payments?${at}&limit=100`)).some((x) => x.id === advance.id && x.status === 'VOID'));
    await cancel(`/finance/events/${booked.eventId}/cancel`);
  });
  await run('a month in a closed season asks why', async () => {
    const season = (await list('/seasons')).find((x) => x.status === 'OPEN' && x.startOn <= `${LAST}-01`);
    if (!season) throw new Error('no open season to close');
    try {
      await must('POST', `/seasons/${season.id}/close`, { farmId: F.id, endOn: day(), reason: `C4b sınaq ${TAG}` });
      expected = [[422, '/finance/salaries/calculate']];
      await openSalary(O, LAST);
      await row(O, A.name).getByRole('button', { name: sal.owed }).click();
      await (await O.enabled(sal.confirm)).click();
      const why = O.dialog.getByRole('textbox', { name: sal.lateReason });
      await why.waitFor();
      same('shut without the reason', await O.button(sal.confirm).isDisabled(), true);
      await why.fill(`C4b gec yazıldı ${TAG}`);
      await moved('booked with it', () => O.save(sal.confirm), { staff: 50_000, out: 50_000 });
      booked = (await allSalaries(LAST)).booked;
      same('on the month’s last day', booked.businessDate.slice(0, 7), LAST);
      await cancel(`/finance/events/${booked.eventId}/cancel`);
    } finally {
      const now = (await list('/seasons')).find((x) => x.id === season.id);
      if (now.status !== 'OPEN') await must('POST', `/seasons/${season.id}/reopen`, { farmId: F.id, reason: `C4b sınaq ${TAG}` });
    }
    same('the season is open again', (await list('/seasons')).find((x) => x.id === season.id).status, 'OPEN');
  });
  await run('a locked day takes no payment', async () => {
    const settings = () => must('GET', `/farm-settings?${at}`);
    const was = (await settings()).lockDate;
    const lock = async (lockDate) => must('PUT', '/farm-settings/lock-date', { farmId: F.id, updatedAt: (await settings()).updatedAt, lockDate, reason: `C4b sınaq ${TAG}` });
    const old = await buy(100, day(-45));
    const locked = was && was > day(-20) ? was : day(-20);
    try {
      if (locked !== was) await lock(locked);
      expected = [[423, '/payments']];
      const before = await all();
      await openPay(O, S.name, { amount: '1', date: day(-40) });
      await (await O.enabled(pay.save)).click();
      await O.see('says until when', put(az.common.errors.periodLocked, { farm: F.name, date: shownDay(locked) }));
      same('nothing was written', await all(), before);
      await O.page.reload();
    } finally {
      if ((await settings()).lockDate !== was) await lock(was);
    }
    same('the lock is as it was', (await settings()).lockDate, was);
    await cancel(`/finance/events/${old.id}/cancel`);
  });

  // ---- roles ----
  await run('the Mühasib pays as the Sahib does', async () => {
    const M = await session('muhasib.c@shoomla.az');
    await openPay(M, S.name, { amount: '2' });
    await moved('2 ₼', () => M.save(pay.save), { kassa: -200, supplier: -200, out: -200 });
    for (const x of await paymentsOf(ofS)) await cancel(`/payments/${x.id}/cancel`);
    await M.context.close();
  });
  await run('the Menecer pays a crew, no more than its debt, and no supplier', async () => {
    const M = await session('menecer.c@shoomla.az');
    await openSection(M, 'payable');
    await M.page.getByText(S.name).first().waitFor();
    same('no «Ödə» on a supplier', await M.page.getByRole('button', { name: put(pay.titleOut, { party: S.name }) }).count(), 0);
    await openPay(M, crew.name, { amount: '4' });
    await moved('4 ₼ to the crew', () => M.save(pay.save), { kassa: -400, crew: -400, out: -400 });
    for (const x of await paymentsOf((y) => y.categoryId === crew.categoryId && y.assignedById === A.id)) await cancel(`/payments/${x.id}/cancel`);
    expected = [[403, '/payments/wages']];
    const before = await all();
    await openPay(M, crew.name, { amount: String((await crewDebt()) / 100 + 1) });
    await (await M.enabled(pay.save)).click();
    await M.see('more than owed is not theirs', pay.errors.overWage);
    same('nothing was written', await all(), before);
    await M.context.close();
  });
  await run('the read-only role: figures, no «Ödə»', async () => {
    const R = await session('baxis.c@shoomla.az');
    await openSection(R, 'payable');
    await R.page.getByText(S.name).first().waitFor();
    same('no «Ödə»', await R.page.getByRole('button', { name: fi.balances.pay, exact: true }).count(), 0);
    const text = plain(await R.page.locator('main').innerText());
    check('no error', !text.includes(az.common.actions.retry), text.slice(0, 300));
    await R.context.close();
  });
  await run('the Mühasib without the money', async () => {
    const rowOf = async () => (await must('GET', `/roles?${at}`)).find((r) => r.role === 'ACCOUNTANT');
    const seesNow = async () => (await rowOf()).toggles.find((x) => x.key === 'SEE_MONEY').on;
    const money = async (on) => must('PUT', '/roles/ACCOUNTANT/modules/finance/toggles/SEE_MONEY', { farmId: F.id, on, updatedAt: (await rowOf()).updatedAt });
    const was = await seesNow();
    try {
      if (was) await money(false);
      const B = await session('muhasib.c@shoomla.az');
      for (const section of ['today', 'receivable', 'payable']) {
        await openSection(B, section);
        await B.see(`${section}: says why`, fi.balances.hidden);
        const text = plain(await B.page.locator('main').innerText());
        const figure = /\d[\d ]*(,\d+)? ₼(?!\/)/.exec(text)?.[0];
        check(`${section}: no figure, no error`, !figure && !text.includes(az.common.actions.retry), figure ?? 'retry');
      }
      await openSalary(B, NOW);
      same('no «Ödənildi»', await B.dialog.getByRole('button', { name: sal.paid, exact: true }).count(), 0);
      await moved('the card salary is booked', () => B.save(sal.confirm), { staff: 50_000, out: 50_000 });
      booked = (await allSalaries(NOW)).booked;
      same('500 ₼, owed', [booked.amount, booked.state], [50_000, 'OWED']);
      await cancel(`/finance/events/${booked.eventId}/cancel`);
      await B.context.close();
    } finally {
      if ((await seesNow()) !== was) await money(was);
    }
    same('the role is as it was', await seesNow(), was);
  });

  for (const x of debts) await cancel(`/finance/events/${x.id}/cancel`);
  same('at the end the figures are the first ones', await all(), start);
} finally {
  await browser.close();
  await sweep();
}
console.log(failed ? `\n${failed} check(s) FAILED` : '\nall checks passed');
process.exit(failed ? 1 : 0);
