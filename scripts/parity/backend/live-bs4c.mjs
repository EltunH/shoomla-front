// Live run of the BS4 money review fixes (docs/backend/sync-2026-12/c4.md «Built: review fixes») through the UI against the
// local real backend: the void of a record a payment names, a kassa that moves under a count, a third decimal, a picked
// record with a slow preview, a debt covered by a general payment, one key for one content. Own records, all voided; the
// kassa and the supplier's balance are read back to the qepik and stand at the end where they started. Exit 1 on a failed check.
// Usage: node scripts/parity/backend/live-bs4c.mjs [appUrl]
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
const REASON = `BS4c ləğv ${TAG}`;
const cancel = (path) => must('POST', path, { farmId: F.id, reason: REASON });
const list = async (path) => (await must('GET', `${path}${path.includes('?') ? '&' : '?'}${at}&limit=100`)) ?? [];
const live = (x) => x.status !== 'VOID' && x.status !== 'CANCELLED';

/** Voids what a stopped run left live: payments first, then the records, the money in last. */
async function sweep() {
  const mine = new Set([...(await list('/parties')), ...(await list('/employees'))].filter((x) => x.name.startsWith('BS4c ')).map((x) => x.id));
  const drop = async (path) => {
    const r = await api('POST', path, { farmId: F.id, reason: REASON });
    if (r.status >= 400) console.log(`left  ${path} ${r.status} ${r.error?.rule ?? r.error?.code}`);
  };
  for (const x of (await list('/payments')).filter((y) => live(y) && (mine.has(y.partyId) || mine.has(y.employeeId) || mine.has(y.assignedById)))) await drop(`/payments/${x.id}/cancel`);
  for (const kind of ['EXPENSE', 'INCOME'])
    for (const x of (await list(`/finance/events?status=CONFIRMED&kind=${kind}`)).filter((y) => live(y) && (mine.has(y.partyId) || mine.has(y.employeeId)))) await drop(`/finance/events/${x.id}/cancel`);
  for (const x of (await list('/finance/opening-balances')).filter((y) => live(y) && mine.has(y.partyId))) await drop(`/finance/opening-balances/${x.id}/cancel`);
  for (const x of (await list('/cash-operations?status=CONFIRMED')).filter((y) => y.note?.startsWith('BS4c '))) await drop(`/cash-operations/${x.id}/cancel`);
}
await sweep();

// ---- records of this run ----
const A = await post('/employees', { name: `BS4c İşçi ${TAG}`, gender: 'MALE', salary: 50_000 });
const S = await post('/parties', { name: `BS4c Satıcı ${TAG}`, type: 'SUPPLIER' });
const spend = (await list('/fin-categories')).find((x) => x.type === 'EXPENSE' && x.active);
/** A credit expense of the supplier. */
const buy = (amount, businessDate) =>
  post('/finance/events', { kind: 'EXPENSE', businessDate, categoryId: spend.id, amount, payment: 'OWED', partyId: S.id, assignedById: A.id });
await post('/cash-operations', { op: 'CASH_IN', businessDate: day(-60), amount: 300_000, receivedById: receiver.id, note: `BS4c ${TAG}` });
const kassa = async () => (await must('GET', '/accounts/cash')).find((x) => x.farmId === F.id).balance;
/** Signed, positive = the farm owes. */
const debt = async () => (await must('GET', `/balances/${S.id}?${at}`)).balance;
const all = async () => ({ kassa: await kassa(), debt: await debt() });
const moved = async (name, body, want) => {
  const before = await all();
  const result = await body();
  const now = await all();
  same(name, { kassa: now.kassa - before.kassa, debt: now.debt - before.debt }, { kassa: 0, debt: 0, ...want });
  return result;
};
const pays = async () => (await list('/payments')).filter((x) => live(x) && x.partyId === S.id);
const events = async () => (await list('/finance/events?status=CONFIRMED&kind=EXPENSE')).filter((x) => live(x) && x.partyId === S.id);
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
    if (sessionStorage.getItem('bs4c')) return;
    sessionStorage.setItem('bs4c', '1');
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
const ex = fi.expenseForm;
const co = fi.cashOp;
const load = async (ui, path) => {
  await ui.page.goto(`${APP}${path}`);
  await ui.page.getByRole('link', { name: az.shell.nav.finance }).first().waitFor({ timeout: 30_000 });
};
const openForm = async (ui, name, title) => {
  await load(ui, `/finance?tab=${name}`);
  await ui.page.getByRole('button', { name: fi.tabs[name].action, exact: true }).click();
  await ui.page.getByRole('dialog', { name: title }).waitFor();
};
const openPay = async (ui) => {
  await load(ui, '/finance?tab=cash&section=payable');
  const title = put(pay.titleOut, { party: S.name });
  await ui.page.getByRole('button', { name: title }).first().click();
  await ui.page.getByRole('dialog', { name: rx(title) }).waitFor();
  await ui.choose(pay.assignedBy, A.name);
  const box = ui.dialog.getByRole('combobox', { name: rx(pay.paidBy) });
  if ((await box.inputValue()) === '') await ui.choose(pay.paidBy, payer.name);
};
const amountBox = (ui) => ui.dialog.getByRole('textbox', { name: rx(pay.amount) });
const pick = (ui, record) => ui.dialog.locator('li').filter({ hasText: record.docNo }).getByRole('button', { name: pay.breakdown.pick }).click();
/** The void of a record's row, up to the click. */
const voidRow = async (ui, docNo) => {
  await load(ui, '/finance?tab=opex');
  await ui.page.getByLabel(fi.expenses.searchLabel).fill(docNo);
  await ui.page.getByRole('button', { name: put(fi.expenses.voidOf, { docNo }) }).first().click();
  await ui.dialog.getByRole('textbox').fill(REASON);
  await (await ui.enabled(fi.voidPayment.confirm)).click();
};
const voidPayment = async (ui, docNo) => {
  await load(ui, '/finance?tab=cash');
  await ui.page.getByRole('button', { name: put(fi.voidPayment.button, { docNo }) }).first().click();
  await ui.dialog.getByRole('textbox').fill(REASON);
  await (await ui.enabled(fi.voidPayment.confirm)).click();
  await ui.closed();
};
/** Lets the first `lost` requests of a path reach the server and drops their answers; the bodies are kept. */
const lose = async (ui, path, lost) => {
  const bodies = [];
  await ui.page.route(`**/v1${path}`, async (route) => {
    if (route.request().method() !== 'POST') return route.fallback();
    bodies.push(route.request().postDataJSON());
    if (bodies.length > lost) return route.continue();
    await route.fetch();
    return route.abort();
  });
  return bodies;
};
const until = async (test) => {
  for (let i = 0; i < 150 && !(await test()); i += 1) await new Promise((done) => setTimeout(done, 100));
};
const O = await session('sahib.c@shoomla.az');

try {
  await run('F1 a record a payment names', async () => {
    const before = await all();
    const record = await buy(4_000, day(-2));
    await openPay(O);
    await pick(O, record);
    await O.page.waitForFunction((el) => el.value === '40', await amountBox(O).elementHandle());
    await O.save(pay.save);
    const [paid] = await pays();
    same('paid 40 ₼ from the kassa', await all(), { kassa: before.kassa - 4_000, debt: before.debt });
    expected = [[423, '/cancel']];
    await voidRow(O, record.docNo);
    await O.see('says which payment to void', put(fi.voidExpense.paidBlock, { docNo: paid.docNo }));
    same('the button is shut', await O.button(fi.voidPayment.confirm).isDisabled(), true);
    expected = [];
    await voidPayment(O, paid.docNo);
    await voidRow(O, record.docNo);
    await O.closed();
    same('both are void', [(await pays()).length, (await events()).length], [0, 0]);
    same('the kassa and the debt as at the start', await all(), before);
  });

  await run('F5 a debt a general payment covers in part', async () => {
    const before = await all();
    const record = await buy(4_000, day(-2));
    const paid = await post('/payments', { direction: 'OUT', partyId: S.id, businessDate: day(), amount: 1_500, assignedById: A.id, paidById: payer.id });
    await voidRow(O, record.docNo);
    await O.closed();
    same('voided; the 15 ₼ is an advance', [(await events()).length, await debt()], [0, before.debt - 1_500]);
    await cancel(`/payments/${paid.id}/cancel`);
    same('as at the start', await all(), before);
  });

  await run('F2 the kassa moves between the preview and the save of a count', async () => {
    const before = await all();
    await load(O, '/finance?tab=cash');
    await O.page.getByRole('button', { name: fi.cash.count }).first().click();
    await O.dialog.locator('#count-amount').fill(String(before.kassa / 100).replace('.', ','));
    await O.see('no difference', fi.count.matched);
    await O.enabled(fi.count.confirm);
    // A second user pays 3 ₼.
    const M = await login('muhasib.c@shoomla.az');
    const out = await must('POST', '/cash-operations', { clientUuid: uuid(), farmId: F.id, op: 'CASH_OUT', businessDate: day(), amount: 300, assignedById: A.id, paidById: payer.id, note: `BS4c ${TAG}` }, M);
    expected = [[422, '/cash-counts']];
    await O.button(fi.count.confirm).click();
    await O.see('the reason is asked', fi.count.reasonNeeded);
    await O.see('the new difference', put(fi.count.over, { amount: '3 ₼' }));
    same('shut without the reason', await O.button(fi.count.confirm).isDisabled(), true);
    expected = [];
    await O.dialog.locator('#count-reason').fill(`BS4c sayım ${TAG}`);
    await O.save(fi.count.confirm);
    same('the balance is the counted one', await kassa(), before.kassa);
    const line = (await must('GET', `/accounts/cashbook?${at}&limit=100`)).find((x) => x.source === 'CASH_COUNT' && x.description?.includes(`BS4c sayım ${TAG}`));
    await must('POST', `/cash-counts/${line.id}/void`, { farmId: F.id, reason: REASON });
    await cancel(`/cash-operations/${out.id}/cancel`);
    same('as at the start', await all(), before);
  });

  await run('F3 a third decimal', async () => {
    const bodies = [];
    const watch = (request) => {
      if (request.method() === 'POST' && /\/(lots|storage-lots|fuel-purchases|purchases)(\/preview)?$/.test(new URL(request.url()).pathname)) bodies.push(request.postDataJSON());
    };
    O.page.on('request', watch);
    const before = await all();
    await openForm(O, 'storage-lots', fi.lotForm.title);
    await O.button(fi.lotForm.sourcePurchase).click();
    await O.type(put(fi.lotForm.lineKg, { n: 1 }), '10');
    await O.type(put(fi.lotForm.linePrice, { n: 1 }), '0,455');
    await O.see('a bought lot says it', az.validation.moneyDecimals);
    same('the save is shut', await O.button(fi.lotForm.save).isDisabled(), true);
    await load(O, '/materials');
    await O.page.getByRole('button', { name: az.materials.purchase, exact: true }).click();
    await O.type(az.materials.purchaseForm.price, '1,205');
    await O.see('a material purchase says it', az.validation.moneyDecimals);
    await load(O, '/machinery?tab=fuel');
    const open = O.page.getByRole('button', { name: 'Alış (mədaxil)' }).first();
    if (await open.waitFor({ timeout: 8_000 }).then(() => true, () => false)) {
      await open.click();
      await O.type(az.machinery.fuel.purchase.price, '1,234');
      await O.see('a fuel purchase says it', az.validation.moneyDecimals);
      same('the save is shut there too', await O.button(az.machinery.fuel.purchase.save).isDisabled(), true);
    } else console.log('skip  no fuel tank on this farm');
    await O.page.waitForTimeout(1_000);
    O.page.off('request', watch);
    const text = JSON.stringify(bodies);
    check('no rounded price was sent', !/"(price|unitPrice)":(46|45\.5|121|120\.5|123|123\.4)\b/.test(text), text.slice(0, 400));
    same('nothing was written', await all(), before);
  });

  await run('F4 a picked record with a slow preview', async () => {
    const before = await all();
    const small = await buy(1_000, day(-2));
    const large = await buy(9_000, day(-1));
    await openPay(O);
    await O.page.waitForFunction((el) => el.value === '100', await amountBox(O).elementHandle());
    await O.enabled(pay.save);
    let release;
    const gate = new Promise((done) => { release = done; });
    await O.page.route('**/v1/payments/preview', async (route) => {
      await gate;
      await route.continue().catch(() => undefined);
    });
    await pick(O, large);
    same('the old 100 ₼ is gone, the save shut', [await amountBox(O).inputValue(), await O.button(pay.save).isDisabled()], ['', true]);
    await O.type(pay.amount, '100');
    await O.page.waitForTimeout(700);
    same('a typed amount waits too', await O.button(pay.save).isDisabled(), true);
    release();
    await O.enabled(pay.save);
    await O.dialog.getByRole('button', { name: pay.breakdown.unpick }).click();
    await pick(O, small);
    await O.page.waitForFunction((el) => el.value === '10', await amountBox(O).elementHandle());
    await O.save(pay.save);
    const [paid] = await pays();
    same('10 ₼ on the picked record', [paid.amount, paid.targets.map((x) => x.eventId)], [1_000, [small.id]]);
    await O.page.unroute('**/v1/payments/preview');
    await cancel(`/payments/${paid.id}/cancel`);
    for (const x of [small, large]) await cancel(`/finance/events/${x.id}/cancel`);
    same('as at the start', await all(), before);
  });

  await run('F11 an expense: the answer is lost, sent again, then changed', async () => {
    const before = await all();
    const bodies = await lose(O, '/finance/events', 2);
    await openForm(O, 'opex', ex.title);
    await O.choose(ex.category, az.registry.system.fincat[spend.systemKey] ?? spend.name);
    await O.choose(ex.party, S.name);
    await O.type(ex.amount, '6');
    await O.button(ex.pay.PAID).click();
    await O.choose(co.assignedBy, A.name);
    await O.choose(pay.paidBy, payer.name);
    await (await O.enabled(ex.save)).click();
    await until(async () => (await events()).length === 1);
    await (await O.enabled(ex.save)).click();
    await until(() => bodies.length === 2);
    await O.enabled(ex.save);
    same('one key, one record, 6 ₼ once', [new Set(bodies.map((x) => x.clientUuid)).size, (await events()).length, before.kassa - (await kassa())], [1, 1, 600]);
    await O.type(ex.amount, '8');
    await O.save(ex.save);
    same('another amount is another record', [bodies[2].clientUuid === bodies[0].clientUuid, (await events()).map((x) => x.amount).toSorted((a, b) => a - b)], [false, [600, 800]]);
    await O.page.unroute('**/v1/finance/events');
    for (const x of await events()) await cancel(`/finance/events/${x.id}/cancel`);
    same('as at the start', await all(), before);
  });

  await run('F11 a cash operation: the same', async () => {
    const before = await all();
    const bodies = await lose(O, '/cash-operations', 1);
    await openForm(O, 'cash', co.title);
    await O.dialog.getByRole('combobox', { name: rx(co.kind) }).selectOption('CASH_IN');
    await O.type(pay.amount, '12');
    await O.type(pay.note, `BS4c ${TAG}`);
    await O.choose(pay.receivedBy, receiver.name);
    await (await O.enabled(co.save)).click();
    await until(async () => (await kassa()) === before.kassa + 1_200);
    await O.save(co.save);
    same('one key, 12 ₼ once', [new Set(bodies.map((x) => x.clientUuid)).size, (await kassa()) - before.kassa], [1, 1_200]);
    await O.page.unroute('**/v1/cash-operations');
    const [one] = (await list('/cash-operations?op=CASH_IN&status=CONFIRMED')).filter((x) => x.amount === 1_200 && x.note === `BS4c ${TAG}`);
    await cancel(`/cash-operations/${one.id}/cancel`);
    same('as at the start', await all(), before);
  });

  same('at the end the figures are the first ones', await all(), start);
} finally {
  await browser.close();
  await sweep();
}
console.log(failed ? `\n${failed} check(s) FAILED` : '\nall checks passed');
process.exit(failed ? 1 : 0);