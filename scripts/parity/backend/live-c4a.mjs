// Live run of slice C4a (expense, capital, cash box, period lock) through the UI against the local real backend,
// re-runnable: every run makes its own records (tag) and voids them; after each write the kassa, the debt and the
// summaries are read back and compared, and at the end they stand where they started.
// Exit 1 on a failed check, a CONTRACT or page error, or an API answer >= 400 that the step did not expect.
// Needs `SHOOMLA_TRACK=c node scripts/parity/backend/seed-users.mjs` once.
// Usage: node scripts/parity/backend/live-c4a.mjs [appUrl]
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
const G = farms.find((f) => f.name === 'Demo Bağı 2');
const at = `farmId=${F.id}`;
const receiver = (await must('GET', `/users/cash-persons?${at}&direction=IN`))[0];
// The Owner pays as themself (R-53: a user of the farm's cash list, BE fin-event.service.ts:679).
const ownId = JSON.parse(Buffer.from(owner.split('.')[1], 'base64url').toString()).sub;
const payer = (await must('GET', `/users/cash-persons?${at}&direction=OUT`)).find((x) => x.id === ownId);
if (!payer) throw new Error('the Owner is not on the cash list');
const post = (path, body) => must('POST', path, { clientUuid: uuid(), farmId: F.id, ...body });

// ---- records of this run ----
const A = await post('/employees', { name: `C4 İşçi ${TAG}`, gender: 'MALE', salary: 50_000 });
const S = await post('/parties', { name: `C4 Satıcı ${TAG}`, type: 'SUPPLIER' });
const K = await post('/parties', { name: `C4 Alıcı ${TAG}`, type: 'CUSTOMER' });
const kinds = await must('GET', `/fin-categories?${at}&limit=100`);
const spend = kinds.find((x) => x.type === 'EXPENSE' && x.active && x.systemKey === null) ?? kinds.find((x) => x.type === 'EXPENSE' && x.active);
const invest = kinds.find((x) => x.type === 'CAPEX' && x.active);
/** A category as the app names it: a system one by its key. */
const shown = (kind) => az.registry.system.fincat[kind.systemKey] ?? kind.name;

/** Voids whatever a run left live (its parties' and its notes' names start with «C4 »), the money in last. */
async function sweep() {
  const list = async (path) => (await must('GET', `${path}${path.includes('?') ? '&' : '?'}${at}&limit=100`)) ?? [];
  const parties = new Set((await list('/parties')).filter((x) => x.name.startsWith('C4 ')).map((x) => x.id));
  const live = (x) => x.status !== 'VOID' && x.status !== 'CANCELLED';
  const drop = async (path) => {
    const r = await api('POST', path, { farmId: F.id, reason: `C4 təmizlik ${TAG}` });
    if (r.status >= 400) console.log(`left  ${path} ${r.status} ${r.error?.rule ?? r.error?.code}`);
  };
  for (const x of (await list('/payments')).filter((y) => live(y) && parties.has(y.partyId))) await drop(`/payments/${x.id}/cancel`);
  for (const kind of ['EXPENSE', 'CAPEX', 'INCOME'])
    for (const x of (await list(`/finance/events?kind=${kind}`)).filter((y) => live(y) && parties.has(y.partyId)))
      await drop(
        x.sourceModule === 'lot' ? `/finance/lots/${x.sourceId}/cancel` : x.sourceModule === 'fuel' ? `/fuel-moves/${x.sourceId}/void` : `/finance/events/${x.id}/cancel`,
      );
  for (const x of (await list('/cash-operations?status=CONFIRMED')).filter((y) => y.note?.startsWith('C4 '))) await drop(`/cash-operations/${x.id}/cancel`);
}
await sweep();await post('/cash-operations', { op: 'CASH_IN', businessDate: day(-3), amount: 100_000, receivedById: receiver.id, note: `C4 ${TAG}` });

const boxOf = async (id = F.id) => (await must('GET', '/accounts/cash')).find((x) => x.farmId === id);
const kassa = async (id) => (await boxOf(id)).balance;
/** What the farm owes the supplier (qəpik; the backend's balance is positive then), 0 without a line. */
const debt = async () => (await must('GET', `/balances?${at}&limit=100`)).find((x) => x.partyId === S.id)?.balance ?? 0;
const spent = async () => (await must('GET', `/finance/summary?${at}&kind=EXPENSE&year=all`)).total;
const capital = async () => (await must('GET', `/finance/capex-summary?${at}`)).total;
const all = async () => ({ kassa: await kassa(), debt: Math.abs(await debt()), spent: await spent(), capital: await capital() });
const events = (kind) => must('GET', `/finance/events?${at}&kind=${kind}&limit=100`);
const newest = async (kind, find) => (await events(kind)).find(find);
const event = (id) => must('GET', `/finance/events/${id}?${at}`);
const start = await all();
const minus = (now, before) => Object.fromEntries(Object.entries(now).map(([k, v]) => [k, v - before[k]]));
/** What a step moved: reads before and after it. */
const moved = async (name, body, want) => {
  const before = await all();
  await body();
  same(name, minus(await all(), before), { kassa: 0, debt: 0, spent: 0, capital: 0, ...want });
};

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
    // Row 31 of c4.md, slice C4b: the salaries of a reader without the money.
    if (step === 'the Mühasib without the money' && msg.text().includes('/finance/salaries')) return void console.log('left  /finance/salaries: C4b');
    if (msg.type() === 'error' && msg.text().includes('does not match the contract')) check(`${step}: CONTRACT`, false, msg.text().slice(0, 400));
  });
  page.on('pageerror', (e) => check(`${step}: page error`, false, String(e).slice(0, 300)));
  await page.addInitScript((farm) => {
    if (sessionStorage.getItem('c4')) return;
    sessionStorage.setItem('c4', '1');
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
const ex = fi.expenseForm;
const cx = fi.capexForm;
const co = fi.cashOp;
const openForm = async (ui, name, title) => {
  await ui.tab(name);
  await ui.page.getByRole('button', { name: fi.tabs[name].action, exact: true }).click();
  await ui.page.getByRole('dialog', { name: title }).waitFor();
};
const expenseForm = async (ui, amount, pay = 'PAID') => {
  await openForm(ui, 'opex', ex.title);
  await ui.choose(ex.category, shown(spend));
  await ui.choose(ex.party, S.name);
  await ui.type(ex.amount, amount);
  await ui.button(ex.pay[pay]).click();
  if (pay !== 'RETRO') await ui.choose(co.assignedBy, A.name);
  if (pay === 'PAID') await ui.choose(fi.payment.paidBy, payer.name);
};
const rowButton = (ui, key, docNo) => ui.page.getByRole('button', { name: put(fi.expenses[key], { docNo }) }).first();
const voidRow = async (ui, where, docNo) => {
  await ui.tab(where);
  await ui.page.getByLabel(where === 'capex' ? fi.capex.searchLabel : fi.expenses.searchLabel).fill(docNo);
  await rowButton(ui, 'voidOf', docNo).click();
  await ui.dialog.getByRole('textbox').fill(`C4 ləğv ${TAG}`);
  await (await ui.enabled(fi.voidPayment.confirm)).click();
};
const openCard = async (ui, docNo) => {
  await ui.tab('opex');
  await ui.page.getByLabel(fi.expenses.searchLabel).fill(docNo);
  await rowButton(ui, 'viewOf', docNo).click();
  await ui.dialog.getByText(fi.expenseDetail.state, { exact: true }).waitFor();
};
const cancel = (path) => must('POST', path, { farmId: F.id, reason: `C4 ${TAG}` });
const MONEY = /\d[\d ]*(,\d+)? ₼(?!\/)/;
const O = await session('sahib.c@shoomla.az');

try {
  // ---- expense ----
  let cash;
  await run('an expense paid from the box', async () => {
    await moved('kassa and the total', async () => {
      await expenseForm(O, '12,34');
      await O.save(ex.save);
    }, { kassa: -1_234, spent: 1_234 });
    cash = await newest('EXPENSE', (x) => x.partyId === S.id && x.amount === 1_234);
    same('stored', [cash?.payment, cash?.paidById, cash?.paidByUser, cash?.assignedById, cash?.businessDate], ['PAID', ownId, true, A.id, day()]);
  });
  let owed;
  await run('an expense on credit, partly paid, then paid off', async () => {
    await moved('the debt, not the kassa', async () => {
      await expenseForm(O, '50', 'OWED');
      await O.save(ex.save);
    }, { debt: 5_000, spent: 5_000 });
    owed = await newest('EXPENSE', (x) => x.partyId === S.id && x.amount === 5_000);
    const pay = (amount) => post('/payments', { direction: 'OUT', partyId: S.id, businessDate: day(), amount, assignedById: A.id, paidById: payer.id, targets: [{ eventId: owed.id }] });
    owed.pays = [await pay(2_000)];
    await openCard(O, owed.docNo);
    const card = async () => plain(await O.dialog.innerText());
    check('the card: partly paid, the rest', (await card()).includes(fi.expenseDetail.statePartial) && (await card()).includes('30 ₼'), await card());
    await O.page.reload();
    expected = [];
    await voidRowBlocked(owed.docNo);
    owed.pays.push(await pay(3_000));
    await openCard(O, owed.docNo);
    check('the card: paid off', (await card()).includes(fi.expenseDetail.stateSettled), await card());
    await O.page.reload();
    for (const item of owed.pays) await cancel(`/payments/${item.id}/cancel`);
  });
  async function voidRowBlocked(docNo) {
    await O.tab('opex');
    await O.page.getByLabel(fi.expenses.searchLabel).fill(docNo);
    await rowButton(O, 'voidOf', docNo).click();
    await O.see('a partly paid debt is not voided', fi.voidExpense.paidBlock);
    await O.page.reload();
  }
  let retro;
  await run('an old record moves no money', async () => {
    await moved('only the total', async () => {
      await expenseForm(O, '7', 'RETRO');
      await O.date(day(-3));
      await O.save(ex.save);
    }, { spent: 700 });
    retro = await newest('EXPENSE', (x) => x.partyId === S.id && x.payment === 'RETRO');
    same('stored', [retro?.businessDate, retro?.amount], [day(-3), 700]);
  });
  await run('its date is corrected in the card', async () => {
    await openCard(O, retro.docNo);
    await O.date(day(-2));
    await O.button(fi.expenseDetail.editSave).click();
    await O.see('says so', put(fi.expenseDetail.editDone, { date: shownDay(day(-2)) }));
    same('stored', (await event(retro.id)).businessDate, day(-2));
    await O.page.reload();
  });
  await run('refused: more than the box holds', async () => {
    await expenseForm(O, String(Math.ceil((await kassa()) / 100) + 1));
    await O.see('says why', rx(ex.overdraft.split('{{')[0]));
    same('the save is shut', await O.button(ex.save).isDisabled(), true);
    await O.page.reload();
  });
  await run('refused: a past day would close below zero', async () => {
    await expenseForm(O, '1');
    await O.date('2001-01-02');
    await O.see('names the day, not today', rx(ex.overdraftPast.split('{{')[0]));
    same('the save is shut', await O.button(ex.save).isDisabled(), true);
    await O.page.reload();
  });
  await run('refused: a day to come', async () => {
    expected = [[422, '/finance/events/preview']];
    await expenseForm(O, '1');
    await O.date(day(1));
    await O.see('its text', fi.payment.errors.futureDate);
    same('the save is shut', await O.button(ex.save).isDisabled(), true);
    await O.page.reload();
  });
  await run('an expense linked to a load, one to a lot', async () => {
    const category = (await must('GET', `/product-categories?${at}&limit=100`))[0];
    const fruit = await post('/products', { name: `C4 Meyvə ${TAG}`, categoryId: category.id });
    const sort = await post('/varieties', { name: `C4 Alış ${TAG}`, productId: fruit.id });
    const lot = await post('/finance/lots', {
      businessDate: day(), productId: fruit.id, lines: [{ varietyId: sort.id, quantityGram: 100_000, price: 50 }], partyId: S.id, payMethod: 'CREDIT', dueDate: day(10), assignedById: A.id,
    });
    const load = await post('/finance/sales', {
      businessDate: day(), productName: `C4 yük ${TAG}`, quantityGram: 10_000, price: 100, saleType: 'LOCAL', payment: 'RETRO', partyId: K.id,
    });
    const linked = (keys, amount) => post('/finance/events', { kind: 'EXPENSE', businessDate: day(), categoryId: spend.id, amount, payment: 'PAID', partyId: S.id, assignedById: A.id, paidById: payer.id, ...keys });
    const before = (await must('GET', `/finance/sales/${load.id}/card?${at}`)).fullCost;
    const onLoad = await linked({ shipmentIds: [load.id] }, 300);
    same('the load carries it', (await must('GET', `/finance/sales/${load.id}/card?${at}`)).fullCost - before, 300);
    const lotBefore = (await must('GET', `/finance/lots/${lot.id}?${at}`)).fullCost;
    await openForm(O, 'opex', ex.title);
    await O.choose(ex.category, shown(spend));
    await O.type(ex.amount, '4');
    await O.dialog.getByRole('combobox', { name: rx(ex.lotEntry) }).selectOption(lot.id);
    await O.choose(co.assignedBy, A.name);
    await O.choose(fi.payment.paidBy, payer.name);
    await O.save(ex.save);
    const onLot = await newest('EXPENSE', (x) => x.amount === 400 && x.categoryId === spend.id && x.assignedById === A.id);
    same('the lot carries it', (await must('GET', `/finance/lots/${lot.id}?${at}`)).fullCost - lotBefore, 400);
    for (const item of [onLoad, onLot]) await cancel(`/finance/events/${item.id}/cancel`);
    await cancel(`/finance/events/${load.id}/cancel`);
    await cancel(`/finance/lots/${lot.id}/cancel`);
  });

  // ---- capital ----
  let capex;
  await run('a capital record on credit', async () => {
    await moved('the capital and the debt', async () => {
      await openForm(O, 'capex', cx.title);
      await O.choose(ex.category, shown(invest));
      await O.choose(ex.party, S.name);
      await O.type(ex.amount, '80');
      await O.button(ex.pay.OWED).click();
      await O.choose(co.assignedBy, A.name);
      await O.save(cx.save);
    }, { debt: 8_000, capital: 8_000 });
    capex = await newest('CAPEX', (x) => x.partyId === S.id);
    same('stored', [capex?.amount, capex?.payment], [8_000, 'OWED']);
  });
  await run('a capital record the Owner pays as themself, then its void', async () => {
    let paid;
    await moved('the capital and the kassa', async () => {
      await openForm(O, 'capex', cx.title);
      await O.choose(ex.category, shown(invest));
      await O.type(ex.amount, '7');
      await O.choose(co.assignedBy, A.name);
      await O.choose(fi.payment.paidBy, payer.name);
      await O.save(cx.save);
      paid = await newest('CAPEX', (x) => x.amount === 700 && x.assignedById === A.id);
    }, { kassa: -700, capital: 700 });
    same('paid by the user', [paid?.payment, paid?.paidById, paid?.paidByUser], ['PAID', ownId, true]);
    await moved('back', () => cancel(`/finance/events/${paid.id}/cancel`), { kassa: 700, capital: -700 });
  });

  // ---- the box ----
  const operation = async (ui, op, amount, fill) => {
    await openForm(ui, 'cash', co.title);
    await ui.dialog.getByRole('combobox', { name: rx(co.kind) }).selectOption(op);
    await ui.type(fi.payment.amount, amount);
    await fill();
    await ui.save(co.save);
  };
  const ops = async (op) => (await must('GET', `/cash-operations?${at}&op=${op}&status=CONFIRMED&limit=100`))[0];
  const made = [];
  await run('cash in, cash out', async () => {
    await moved('in', () => operation(O, 'CASH_IN', '30', () => O.choose(fi.payment.receivedBy, receiver.name)), { kassa: 3_000 });
    made.push(await ops('CASH_IN'));
    await moved('out', () =>
      operation(O, 'CASH_OUT', '10', async () => {
        await O.type(fi.payment.note, `C4 çıxış ${TAG}`);
        await O.choose(co.assignedBy, A.name);
        await O.choose(fi.payment.paidBy, payer.name);
      }), { kassa: -1_000 });
    made.unshift(await ops('CASH_OUT'));
  });
  await run('a transfer moves both boxes', async () => {
    const other = await kassa(G.id);
    await moved('from here', () =>
      operation(O, 'TRANSFER', '5', async () => {
        await O.button(co.send).click();
        await O.dialog.getByRole('combobox', { name: rx(co.otherFarm) }).selectOption(G.id);
        await O.choose(co.assignedBy, A.name);
        await O.choose(fi.payment.paidBy, payer.name);
      }), { kassa: -500 });
    same('to there', (await kassa(G.id)) - other, 500);
    made.unshift(await ops('TRANSFER'));
  });
  await run('counts: a shortage, then a surplus', async () => {
    const count = async (qepik, reason) => {
      await O.tab('cash');
      await O.page.getByRole('button', { name: fi.cash.count }).first().click();
      await O.dialog.locator('#count-amount').fill(String(qepik / 100).replace('.', ','));
      await O.dialog.locator('#count-reason').fill(reason);
      await O.save(fi.count.confirm);
    };
    const system = await kassa();
    await moved('200 qəpik short', () => count(system - 200, `C4 əskik ${TAG}`), { kassa: -200 });
    same('on the card', (await boxOf()).lastCount, { businessDate: day(), difference: -200 });
    await moved('500 qəpik over', () => count(system + 300, `C4 artıq ${TAG}`), { kassa: 500 });
    for (const reason of ['artıq', 'əskik']) {
      const line = (await must('GET', `/accounts/cashbook?${at}&limit=100`)).find((x) => x.source === 'CASH_COUNT' && x.description?.includes(`C4 ${reason} ${TAG}`));
      await must('POST', `/cash-counts/${line.id}/void`, { farmId: F.id, reason: `C4 ${TAG}` });
    }
    same('both voided: the system balance again', await kassa(), system);
  });
  await run('refused: a cash out over the balance', async () => {
    await openForm(O, 'cash', co.title);
    await O.dialog.getByRole('combobox', { name: rx(co.kind) }).selectOption('CASH_OUT');
    await O.type(fi.payment.amount, String(Math.ceil((await kassa()) / 100) + 1));
    await O.see('says why', /kassa mənfiyə düşə bilməz/);
    same('the save is shut', await O.button(co.save).isDisabled(), true);
    await O.page.reload();
  });
  await run('the operations are voided from the book', async () => {
    for (const op of made) {
      await O.tab('cash');
      await O.page.getByRole('button', { name: put(fi.voidPayment.buttonOp, { docNo: op.docNo }) }).first().click();
      await O.dialog.getByRole('textbox').fill(`C4 ləğv ${TAG}`);
      await (await O.enabled(fi.voidPayment.confirm)).click();
      await O.closed();
    }
    const left = await must('GET', `/cash-operations?${at}&status=CONFIRMED&limit=100`);
    same('none is live', left.filter((x) => made.some((op) => op.id === x.id)).length, 0);
  });

  // ---- fuel ----
  await run('a fuel purchase: only the Sahib voids it, from its row', async () => {
    const tank = (await must('GET', `/fuel-tanks?${at}&limit=100`)).find((x) => x.name === 'C4 Çən') ?? (await post('/fuel-tanks', { name: 'C4 Çən' }));
    const buy = () => post('/fuel-moves/purchases', { tankId: tank.id, businessDate: day(), litresMilli: 10_000, unitPrice: 120, retro: false, payMethod: 'CASH', partyId: S.id, assignedById: A.id, paidById: payer.id });
    let move;
    await moved('bought in cash', async () => { move = await buy(); }, { kassa: -1_200, spent: 1_200 });
    const row = await newest('EXPENSE', (x) => x.sourceId === move.id);
    same('its expense row', [row?.sourceModule, row?.amount], ['fuel', 1_200]);
    const M = await session('muhasib.c@shoomla.az');
    await M.tab('opex');
    await M.page.getByLabel(fi.expenses.searchLabel).fill(row.docNo);
    await rowButton(M, 'viewOf', row.docNo).waitFor();
    same('no × for the Mühasib', await rowButton(M, 'voidOf', row.docNo).count(), 0);
    await M.context.close();
    await moved('voided', async () => {
      await voidRow(O, 'opex', row.docNo);
      await O.see('says so', put(fi.voidExpense.done, { docNo: row.docNo }));
      await O.closed();
    }, { kassa: 1_200, spent: -1_200 });
    same('the move is void', (await must('GET', `/fuel-moves/${move.id}?${at}`)).status, 'VOID');
  });

  // ---- the lock ----
  await run('a locked day takes no expense', async () => {
    const settings = () => must('GET', `/farm-settings?${at}`);
    const was = (await settings()).lockDate;
    const lock = async (lockDate) => must('PUT', '/farm-settings/lock-date', { farmId: F.id, updatedAt: (await settings()).updatedAt, lockDate, reason: `C4 sınaq ${TAG}` });
    const locked = was && was > day(-20) ? was : day(-20);
    try {
      if (locked !== was) await lock(locked);
      expected = [[423, '/finance/events']];
      const before = await all();
      await expenseForm(O, '1', 'RETRO');
      await O.date(day(-40));
      await (await O.enabled(ex.save)).click();
      await O.see('says until when', put(az.common.errors.periodLocked, { farm: F.name, date: shownDay(locked) }));
      same('nothing was written', await all(), before);
      await O.page.reload();
    } finally {
      if ((await settings()).lockDate !== was) await lock(was);
    }
    same('the lock is as it was', (await settings()).lockDate, was);
  });

  // ---- the voids ----
  await run('the voids put everything back', async () => {
    for (const row of [cash, owed, retro]) {
      await voidRow(O, 'opex', row.docNo);
      await O.closed();
      same(`${row.docNo} void`, (await event(row.id)).status, 'VOID');
    }
    await voidRow(O, 'capex', capex.docNo);
    await O.closed();
    same('kassa, debt, expense and capital stand where they were', await all(), start);
  });

  // ---- roles ----
  await run('the Mühasib without the money', async () => {
    const rowOf = async () => (await must('GET', `/roles?${at}`)).find((r) => r.role === 'ACCOUNTANT');
    const seesNow = async () => (await rowOf()).toggles.find((x) => x.key === 'SEE_MONEY').on;
    const money = async (on) => must('PUT', '/roles/ACCOUNTANT/modules/finance/toggles/SEE_MONEY', { farmId: F.id, on, updatedAt: (await rowOf()).updatedAt });
    const was = await seesNow();
    try {
      if (was) await money(false);
      // C4b's rows: the balances, the wages and the salaries still ask what this role is refused.
      expected = [[403, '/finance/payroll-today'], [403, '/balances'], [422, '/balances'], [403, '/finance/salaries']];
      const B = await session('muhasib.c@shoomla.az');
      await B.tab('opex');
      await B.see('expenses open', fi.expenses.allGroup);
      await B.tab('capex');
      await B.see('capital opens', fi.capex.title);
      await B.page.waitForTimeout(1_500);
      const text = plain(await B.page.locator('main').innerText());
      check('capital: no figure in ₼, no error', !MONEY.test(text) && !text.includes(az.common.actions.retry), text.match(MONEY)?.[0] ?? 'retry');
      await B.tab('cash');
      await B.see('the box card opens', put(fi.cash.balanceOf, { farm: F.name }));
      same('no count for them', await B.page.getByRole('button', { name: fi.cash.count }).count(), 0);
      // Saved, with the amount left out of the answer: not an error, and one record.
      const count = async () => (await must('GET', `/cash-operations?${at}&op=CASH_IN&status=CONFIRMED&limit=100`)).length;
      const before = await count();
      await operation(B, 'CASH_IN', '6', () => B.choose(fi.payment.receivedBy, receiver.name));
      await B.see('cash in is saved, not failed', /əməliyyat qeyd olundu/);
      same('once', (await count()) - before, 1);
      await cancel(`/cash-operations/${(await ops('CASH_IN')).id}/cancel`);
      await openForm(B, 'opex', ex.title);
      same('no «Ödənildi» for them', await B.button(ex.pay.PAID).count(), 0);
      await B.choose(ex.category, shown(spend));
      await B.choose(ex.party, S.name);
      await B.type(ex.amount, '9');
      await B.choose(co.assignedBy, A.name);
      await B.save(ex.save);
      const row = await newest('EXPENSE', (x) => x.partyId === S.id && x.amount === 900 && x.status === 'CONFIRMED');
      same('an expense on credit', row?.payment, 'OWED');
      await cancel(`/finance/events/${row.id}/cancel`);
      await B.context.close();
    } finally {
      if ((await seesNow()) !== was) await money(was);
    }
    same('the role is as it was', await seesNow(), was);
  });
  for (const [who, email] of [['the Menecer', 'menecer.c@shoomla.az'], ['read-only role', 'baxis.c@shoomla.az']])
    await run(`${who} writes nothing here`, async () => {
      const R = await session(email);
      for (const name of ['opex', 'capex', 'cash']) {
        await R.tab(name);
        await R.page.getByRole('heading').first().waitFor();
        await R.page.waitForTimeout(1_200);
        same(`${name}: no write button`, await R.page.getByRole('button', { name: fi.tabs[name].action, exact: true }).count(), 0);
        const text = plain(await R.page.locator('main').innerText());
        check(`${name}: no error`, !text.includes(az.common.actions.retry), text.slice(0, 300));
      }
      await R.context.close();
    });
  same('at the end the figures are the first ones', await all(), start);
} finally {
  await browser.close();
  await sweep();
}
console.log(failed ? `\n${failed} check(s) FAILED` : '\nall checks passed');
process.exit(failed ? 1 : 0);
