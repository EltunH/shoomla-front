// Live run of slice C3 (income, lots, shipments) through the UI against the local real backend, re-runnable: every run
// makes its own records (tag) and voids them; the kassa, the debt, the sales and the boxes are compared with the start.
// Exit 1 on a failed check, a CONTRACT or page error, or an API answer >= 400 that the step did not expect.
// Needs `SHOOMLA_TRACK=c node scripts/parity/backend/seed-users.mjs` once.
// Usage: node scripts/parity/backend/live-c3.mjs [appUrl]
import { randomUUID as uuid } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5193';
const API = process.env.SHOOMLA_API ?? 'http://localhost:5000';
const TAG = Date.now().toString(36).slice(-5);
const az = JSON.parse(readFileSync(new URL('../../../src/shared/i18n/locales/az.json', import.meta.url), 'utf8'));
const plain = (s) => (s ?? '').replace(/[\u00a0\u202f]/g, ' ');
const rx = (s) => new RegExp(`^${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);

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

const farms = await must('GET', '/farms?limit=100');
const F = farms.find((f) => f.name === 'Demo Bağı');
const G = farms.find((f) => f.name === 'Demo Bağı 2');
const at = `farmId=${F.id}`;
const user = (await must('GET', `/users/cash-persons?${at}&direction=IN`))[0];
const payer = (await must('GET', `/users/cash-persons?${at}&direction=OUT`))[0];
const post = (path, body) => must('POST', path, { clientUuid: uuid(), farmId: F.id, ...body });

// ---- records of this run: a grown sort with 1 000 kg picked, a sort nobody grows, a customer, a seller ----
const category = (await must('GET', `/product-categories?${at}&limit=100`))[0];
const fruit = await post('/products', { name: `C3 Meyvə ${TAG}`, categoryId: category.id });
const grown = await post('/varieties', { name: `C3 Öz ${TAG}`, productId: fruit.id });
const traded = await post('/varieties', { name: `C3 Alış ${TAG}`, productId: fruit.id });
const A = await post('/employees', { name: `C3 İşçi ${TAG}`, gender: 'MALE', salary: 50_000 });
const S = await post('/parties', { name: `C3 Satıcı ${TAG}`, type: 'SUPPLIER' });
const K = await post('/parties', { name: `C3 Alıcı ${TAG}`, type: 'CUSTOMER' });
const piece = (await must('GET', '/units?limit=100'))[0];
const box = await post('/tara-types', { name: `C3 Yeşik ${TAG}`, unitId: piece.id, price: 300, lifeYears: 5, openingMilli: 40_000 });
const parcel = await post('/parcels', {
  productId: fruit.id, rowSpacingCm: 400, treeSpacingCm: 200, sectionGapCm: 0, startPoint: 'Kənd tərəfi', rowGroups: [{ rowCount: 4, lengthCm: 5_000 }],
});
await post('/plantings', {
  parcelId: parcel.id, varietyId: grown.id, rowRanges: [{ fromRow: 1, toRow: 4 }], plantDate: '2020-03-01', treeAge: 2, mode: 'RETROSPECTIVE',
});
const harvestTask = (await must('GET', `/task-types?${at}&limit=100`)).find((x) => x.systemKey === 'HARVEST');
const daily =
  (await must('GET', `/worker-categories?${at}&limit=100`)).find((x) => x.payType === 'DAILY') ??
  (await post('/worker-categories', { name: `C3 Fəhlə ${TAG}`, payType: 'DAILY', rate: 2_000, paySchedule: { everyDays: 7, startOn: day() } }));
const plan = await post('/work-entries', {
  businessDate: day(), payMode: 'DAILY', workers: [{ categoryId: daily.id, headcount: 3, rate: 2_000 }], entries: [{ parcelId: parcel.id, taskTypeId: harvestTask.id }],
});
const entry = (plan.entries ?? (Array.isArray(plan) ? plan : [plan]))[0];
await must('POST', `/work-entries/${entry.id}/complete`, {
  farmId: F.id, harvest: [{ varietyId: grown.id, quantityGram: 1_000_000 }], wageStatus: 'PAYABLE', assignedById: A.id,
  belowNormReason: 'live-c3: fewer trees than the runs before',
});
await post('/cash-operations', { op: 'CASH_IN', businessDate: day(), amount: 100_000, receivedById: user.id, note: `C3 ${TAG}` });

const kassa = async () => (await must('GET', '/accounts/cash')).find((x) => x.farmId === F.id).balance;
/** What the customer owes (qəpik; the backend's balance is negative then), 0 without a line. */
const debt = async () => {
  const line = (await must('GET', `/balances?${at}&limit=100`)).find((x) => x.partyId === K.id);
  return line ? 0 - line.balance : 0;
};
const sales = async () => {
  const s = await must('GET', `/finance/income-summary?${at}`);
  return { total: s.salesTotal, gram: s.quantityGram };
};
const boxes = async () => (await must('GET', `/tara-types?${at}&limit=100`)).find((x) => x.id === box.id).inFarmMilli;
const event = async (docNo) => (await must('GET', `/finance/events?${at}&kind=INCOME&q=${encodeURIComponent(docNo)}&limit=100`)).find((x) => x.docNo === docNo);
const newest = async (find) => (await must('GET', `/finance/events?${at}&kind=INCOME&limit=100`)).find(find);
const other = async () => {
  const r = await api('GET', `/finance/other-income?${at}`);
  return r.meta.sum.groupTotal;
};
const kg = (n) => n * 1_000;
const all = async () => ({ kassa: await kassa(), debt: await debt(), ...(await sales()), other: await other(), boxes: await boxes() });
const start = await all();
const diff = (now) => Object.fromEntries(Object.entries(now).map(([k, v]) => [k, v - start[k]]));
const CUST = { payment: 'PAID', partyId: K.id };

// ---- browser ----
const browser = await chromium.launch();
let expected = [];
let step = '';
try {
async function session(email, farmId, language = 'az') {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: language });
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
    if (msg.type() === 'error' && msg.text().includes('does not match the contract'))
      check(`${step}: CONTRACT`, false, msg.text().slice(0, 400));
  });
  page.on('pageerror', (e) => check(`${step}: page error`, false, String(e).slice(0, 300)));
  await page.addInitScript(
    ([farm, lang]) => {
      if (!sessionStorage.getItem('c3')) {
        localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: farm }, version: 1 }));
        sessionStorage.setItem('c3', '1');
        localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: lang }, version: 1 }));
      }
    },
    [farmId, language],
  );
  await page.goto(`${APP}/login`);
  await page.locator('input[type=email]').fill(email);
  await page.locator('input[type=password]').fill('demo1234');
  await page.locator('button[type=submit]').click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 60_000 });
  const go = async (path) => {
    await page.evaluate((to) => {
      window.history.pushState({}, '', to);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, path);
  };
  const farm = async (id) => {
    await page.evaluate((selection) => {
      localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection }, version: 1 }));
    }, id);
    await page.reload();
  };
  const dialog = page.getByRole('dialog').last();
  const pick = async (label, text) => {
    const box = dialog.getByRole('combobox', { name: rx(label) });
    await box.click();
    await box.fill(text);
    await dialog.getByRole('option', { name: rx(text) }).first().click();
  };
  const fill = (label, text) => dialog.getByLabel(rx(label)).fill(text);
  const button = (name) => dialog.getByRole('button', { name, exact: true });
  const see = async (name, text) => {
    const ok = await page.getByText(text).first().waitFor({ timeout: 12_000 }).then(() => true, () => false);
    check(name, ok, ok ? null : plain(await page.locator('body').innerText()).slice(-500));
  };
  return { page, context, go, farm, dialog, pick, fill, button, see };
}
const closed = (ui) => ui.dialog.waitFor({ state: 'hidden', timeout: 15_000 }).catch(() => check(`${step}: dialog closed`, false));
const pages = [];
const run = async (name, body) => {
  step = name;
  expected = [];
  try {
    await body();
  } catch (error) {
    const open = pages.findLast((page) => !page.isClosed());
    if (process.env.SHOOMLA_SHOTS && open)
      await open.screenshot({ path: `${process.env.SHOOMLA_SHOTS}/${name.replace(/\W+/g, '-')}.png` });
    check(`${name}: step`, false, String(error).split('\n').slice(0, 4).join(' '));
  }
};

const fi = az.finance;
const inc = fi.incomeForm;
const lf = fi.lotForm;
const put = (text, vars) => text.replace(/\{\{(\w+)\}\}/g, (_, key) => String(vars[key]));
const O = await session('sahib.c@shoomla.az', F.id);
const tab = async (ui, name) => {
  await ui.page.getByRole('link', { name: az.shell.nav.finance }).first().waitFor({ timeout: 30_000 });
  await ui.go('/');
  await ui.go(`/finance?tab=${name}`);
};
const openForm = async (ui, name, title) => {
  await tab(ui, name);
  await ui.page.getByRole('button', { name: fi.tabs[name].action, exact: true }).click();
  await ui.page.getByRole('dialog', { name: title }).waitFor();
};
const choose = async (ui, label, text) => {
  const field = ui.dialog.getByRole('combobox', { name: rx(label) });
  await field.click();
  await field.fill(text);
  await ui.dialog.getByRole('option', { name: rx(text) }).first().click();
};
const type = (ui, label, text) => ui.dialog.getByRole('textbox', { name: rx(label) }).fill(text);
const enabled = async (ui, name) => {
  const button = ui.button(name);
  await ui.page.waitForFunction((el) => !el.disabled, await button.elementHandle(), { timeout: 12_000 });
  return button;
};
const save = async (ui, name) => {
  await (await enabled(ui, name)).click();
  await closed(ui);
};
/** The new lot opens its own card. */
const saveLot = async (ui) => {
  await (await enabled(ui, lf.save)).click();
  await ui.page.getByRole('dialog', { name: /^LT-\d+ · / }).waitFor();
  await ui.page.keyboard.press('Escape');
  await closed(ui);
};
const saleForm = async (ui, sort, weight, price) => {
  await openForm(ui, 'income', inc.title);
  await choose(ui, inc.product, sort.name);
  await type(ui, inc.quantity.split(' ')[0], weight);
  await type(ui, inc.price.split(' ')[0], price);
  await choose(ui, inc.customer, K.name);
};
const takeLot = async (ui, lotId, weight) => {
  const toggle = ui.dialog.getByRole('switch', { name: inc.lots.switch });
  await toggle.click();
  const line = ui.dialog.getByRole('combobox', { name: put(inc.lots.lineLot, { n: 1 }) });
  await line.waitFor();
  await line.selectOption(lotId);
  await ui.dialog.getByRole('textbox', { name: put(inc.lots.lineQty, { n: 1 }) }).fill(weight);
};
const lotLine = async (ui, sort, weight, price) => {
  await ui.dialog.getByRole('combobox', { name: rx(lf.product) }).selectOption({ label: fruit.name });
  await choose(ui, put(lf.lineVariety, { n: 1 }), sort.name);
  await type(ui, put(lf.lineKg, { n: 1 }), weight);
  if (price) await type(ui, put(lf.linePrice, { n: 1 }), price);
};
const voidRow = async (ui, where, docNo) => {
  await tab(ui, where);
  const search = ui.page.getByLabel(fi.income.searchLabel);
  if (where === 'income') await search.fill(docNo);
  await ui.page.getByRole('button', { name: put(fi.expenses.voidOf, { docNo }) }).first().click();
  await ui.dialog.getByRole('textbox').fill(`C3 ləğv ${TAG}`);
  await (await enabled(ui, fi.voidPayment.confirm)).click();
};
const ownLot = async (id) => must('GET', `/finance/storage-lots/${id}?${at}`);
const boughtLot = async (id) => must('GET', `/finance/lots/${id}?${at}`);

// ---- lots ----
let own;
await run('own harvest into a lot', async () => {
  await openForm(O, 'storage-lots', lf.title);
  await lotLine(O, grown, '200');
  await O.see('free remainder is the backend’s 1 000 kg', /sərbəst: 1\s?000/);
  await O.button(lf.placeExternal).click();
  await type(O, lf.externalParty, `C3 Soyuducu ${TAG}`);
  await O.dialog.getByLabel(rx(lf.warnDays)).fill('367');
  await O.see('warning days stop at 366', lf.warnRange);
  await O.dialog.getByLabel(rx(lf.warnDays)).fill('45');
  await saveLot(O);
  own = (await must('GET', `/finance/storage-lots?${at}`)).rows.find((x) => x.varieties.includes(grown.name));
  const card = await ownLot(own.id);
  same('stored', [card.quantityGram, card.remainingGram, card.warnDays, card.location.name, card.status], [kg(200), kg(200), 45, `C3 Soyuducu ${TAG}`, 'OPEN']);
  same('no money moved', diff(await all()), { kassa: 0, debt: 0, total: 0, gram: 0, other: 0, boxes: 0 });
});
await run('own lot over the free remainder asks a reason', async () => {
  await openForm(O, 'storage-lots', lf.title);
  await lotLine(O, grown, '900');
  await O.dialog.getByRole('textbox', { name: lf.overTitle }).waitFor();
  same('the save waits', await O.button(lf.save).isDisabled(), true);
  await O.page.reload();
});
await run('own harvest of a sort nobody grows is refused by the backend', async () => {
  const r = await api('POST', '/finance/storage-lots/preview', { farmId: F.id, businessDate: day(), isPurchase: false, productId: fruit.id, lines: [{ varietyId: traded.id, quantityGram: 1_000 }] });
  same('422 on the line', [r.status, r.error?.details?.field ?? r.error?.field], [422, 'lines[0].varietyId']);
});
let bought;
await run('a lot bought in cash', async () => {
  const before = await kassa();
  await openForm(O, 'storage-lots', lf.title);
  await O.button(lf.sourcePurchase).click();
  await lotLine(O, traded, '100', '0,8');
  await choose(O, lf.seller, S.name);
  await choose(O, lf.assignedBy, A.name);
  await choose(O, lf.paidBy, payer.name);
  await saveLot(O);
  bought = (await must('GET', `/finance/lots?${at}&limit=100`)).find((x) => x.partyId === S.id);
  same('stored', [bought.amount, bought.payMethod, bought.lines[0].remainingGram], [8_000, 'CASH', kg(100)]);
  same('the kassa paid it', before - (await kassa()), 8_000);
  await tab(O, 'storage-lots');
  await O.page.getByRole('button', { name: put(fi.lots.openOf, { docNo: bought.docNo }) }).click();
  await O.see('its card: the purchase price as the cost', fi.lots.costTitle);
  await O.page.keyboard.press('Escape');
  await closed(O);
});

// ---- sales ----
let cashSale;
await run('sale in cash from the own lot, with tara', async () => {
  const before = await all();
  await saleForm(O, grown, '50', '3');
  await takeLot(O, own.id, '50');
  await choose(O, inc.receivedBy, user.name);
  await O.dialog.getByRole('switch', { name: inc.tara }).click();
  const kind = O.dialog.getByRole('combobox', { name: inc.taraType });
  await kind.waitFor();
  await kind.selectOption(box.id);
  await O.dialog.getByRole('spinbutton', { name: inc.taraQty }).fill('2');
  await save(O, inc.save);
  cashSale = await newest((x) => x.partyId === K.id);
  const now = await all();
  same('stored', [cashSale.amount, cashSale.quantityGram, cashSale.payment, cashSale.saleType], [15_000, kg(50), 'PAID', 'LOCAL']);
  same('kassa, sales, boxes', [now.kassa - before.kassa, now.total - before.total, now.gram - before.gram, now.boxes - before.boxes, now.debt - before.debt], [15_000, 15_000, kg(50), -2_000, 0]);
  same('the lot gave 50 kg', (await ownLot(own.id)).remainingGram, kg(150));
});
await run('refused: more than the lot holds', async () => {
  await saleForm(O, grown, '300', '3');
  await takeLot(O, own.id, '300');
  await choose(O, inc.receivedBy, user.name);
  await O.see('says why', inc.lots.lineOver);
  same('the save is shut', await O.button(inc.save).isDisabled(), true);
  const r = await api('POST', '/finance/sales', { clientUuid: uuid(), farmId: F.id, businessDate: day(), varietyId: grown.id, quantityGram: kg(300), price: 300, saleType: 'LOCAL', ...CUST, receivedById: user.id, lotTakes: [{ lotId: own.id, quantityGram: kg(300) }] });
  check('the backend refuses it too', r.status === 409 || r.status === 422, r);
  same('the lot is untouched', (await ownLot(own.id)).remainingGram, kg(150));
  await O.page.reload();
});
await run('refused preview: a day to come', async () => {
  expected = [[422, '/finance/sales/preview']];
  await saleForm(O, grown, '1', '3');
  await choose(O, inc.receivedBy, user.name);
  await O.dialog.getByLabel(rx(fi.expenseForm.date)).fill(day(1));
  await O.see('its text', fi.payment.errors.futureDate);
  same('the save is shut', await O.button(inc.save).isDisabled(), true);
  await O.page.reload();
});
let creditSale;
await run('sale on credit with a beh, then a part payment', async () => {
  const before = await all();
  await saleForm(O, grown, '100', '2');
  await O.button(inc.pay.OWED).click();
  await O.dialog.getByLabel(rx(inc.due)).fill(day(10));
  await type(O, inc.advance, '50');
  await choose(O, inc.receivedBy, user.name);
  await save(O, inc.save);
  creditSale = await newest((x) => x.partyId === K.id && x.payment === 'OWED');
  let now = await all();
  same('stored', [creditSale.amount, creditSale.dueDate], [20_000, day(10)]);
  same('kassa takes the beh, the rest is the debt', [now.kassa - before.kassa, now.debt - before.debt, now.total - before.total], [5_000, 15_000, 20_000]);
  same('from the field, not from the lot', (await ownLot(own.id)).remainingGram, kg(150));
  creditSale.pay = await post('/payments', { direction: 'IN', partyId: K.id, businessDate: day(), amount: 4_000, receivedById: user.id });
  now = await all();
  same('after 40 ₼ paid', [now.kassa - before.kassa, now.debt - before.debt], [9_000, 11_000]);
});
let tradedSale;
await run('sale of the bought sort: only from its lot', async () => {
  const before = await kassa();
  await saleForm(O, traded, '30', '1,5');
  const line = O.dialog.getByRole('combobox', { name: put(inc.lots.lineLot, { n: 1 }) });
  await line.waitFor();
  same('its lot is picked', await line.inputValue(), bought.id);
  await choose(O, inc.receivedBy, user.name);
  await save(O, inc.save);
  tradedSale = await newest((x) => x.partyId === K.id && x.amount === 4_500);
  same('kassa and the lot', [(await kassa()) - before, (await boughtLot(bought.id)).lines[0].remainingGram], [4_500, kg(70)]);
});
await run('refused: the bought lot is sold in part, its void stays shut', async () => {
  const row = (await must('GET', `/finance/events?${at}&kind=EXPENSE&limit=100`)).find((x) => x.sourceId === bought.id);
  same('its expense row names the lot', [row?.sourceModule, row?.amount], ['lot', 8_000]);
  bought.expenseDoc = row.docNo;
  expected = [[423, `/finance/lots/${bought.id}/cancel`]];
  await voidRow(O, 'opex', row.docNo);
  await O.see('says why', fi.voidExpense.lotSold);
  same('still open', (await boughtLot(bought.id)).status, 'OPEN');
  await O.page.reload();
});
await run('refused: a sale day before its lot was bought', async () => {
  expected = [[422, `/finance/events/${tradedSale.id}/business-date`]];
  await tab(O, 'income');
  await O.page.getByLabel(fi.income.searchLabel).fill(tradedSale.docNo);
  await O.page.getByRole('button', { name: put(fi.expenses.viewOf, { docNo: tradedSale.docNo }) }).first().click();
  await O.dialog.getByLabel(fi.expenseDetail.editTitle).fill(day(-1));
  await O.button(fi.expenseDetail.editSave).click();
  await O.see('says why', new RegExp(`^${put(fi.expenseDetail.editBeforeLot, { date: day().split('-').reverse().join('.') })}`));
  await O.page.reload();
});
let otherRow;
await run('other income in cash', async () => {
  const before = await all();
  await openForm(O, 'income', inc.title);
  await O.button(inc.kindOther).click();
  const select = O.dialog.getByRole('combobox', { name: rx(fi.expenseForm.category) });
  await select.locator('option').nth(1).waitFor({ state: 'attached' });
  await select.selectOption({ index: 1 });
  await type(O, inc.amount, '40');
  await choose(O, inc.customer, K.name);
  await choose(O, inc.receivedBy, user.name);
  await save(O, inc.save);
  otherRow = await newest((x) => x.partyId === K.id && x.amount === 4_000 && x.quantityGram === null);
  const now = await all();
  same('kassa and its card; no sale', [now.kassa - before.kassa, now.other - before.other, now.total - before.total], [4_000, 4_000, 0]);
  await tab(O, 'income');
  await O.page.getByLabel(fi.income.searchLabel).fill(otherRow.docNo);
  const row = O.page.locator('table tbody tr').filter({ hasText: otherRow.docNo });
  await row.waitFor();
  const text = plain(await row.innerText());
  check('no «Yerli» on it', !text.includes(fi.income.channel.LOCAL) && text.includes('—'), text);
});

// ---- the shipment ----
await run('shipment: a linked cost, the reminder, the settlement', async () => {
  const cardOf = () => must('GET', `/finance/sales/${cashSale.id}/card?${at}`);
  const plainCard = await cardOf();
  const kind = (await must('GET', `/fin-categories?${at}&limit=100`)).find((x) => x.id === plainCard.costCategoryId);
  const cost = await post('/finance/events', { kind: 'EXPENSE', businessDate: day(), categoryId: kind.id, amount: 1_000, payment: 'PAID', partyId: S.id, assignedById: A.id, paidById: payer.id, shipmentIds: [cashSale.id] });
  const card = await cardOf();
  same('cost known, the linked cost inside', [card.costKnown, card.fullCost - plainCard.fullCost, card.net], [true, 1_000, card.revenue - card.fullCost]);
  await tab(O, 'shipments');
  await O.page.getByLabel(fi.shipments.search).fill(cashSale.docNo);
  await O.page.getByRole('button', { name: put(fi.shipments.openOf, { docNo: cashSale.docNo }) }).click();
  const days = O.dialog.getByRole('spinbutton', { name: fi.shipments.card.reminderLabel });
  await days.fill('3651');
  await days.press('Tab');
  await O.see('a reminder over 3650 is refused', fi.shipments.card.reminderMin);
  await days.fill('60');
  await days.press('Tab');
  await O.see('saved', put(fi.shipments.card.reminderSaved_other, { count: 60 }));
  same('stored', (await cardOf()).reminderDays, 60);
  await O.button(fi.shipments.card.close).click();
  await O.button(fi.shipments.card.confirm).click();
  await O.see('settled', put(fi.shipments.card.closedToast, { docNo: cashSale.docNo }));
  same('closed', (await cardOf()).closed, true);
  await O.page.keyboard.press('Escape');
  expected = [[409, `/finance/events/${cashSale.id}/cancel`], [422, `/finance/events/${cashSale.id}/cancel`]];
  await voidRow(O, 'income', cashSale.docNo);
  await O.see('a settled load is not voided', fi.voidExpense.shipmentClosed);
  await O.page.reload();
  expected = [];
  await tab(O, 'shipments');
  await O.page.getByRole('button', { name: fi.shipments.tabs.CLOSED }).click();
  await O.page.getByLabel(fi.shipments.search).fill(cashSale.docNo);
  await O.page.getByRole('button', { name: put(fi.shipments.openOf, { docNo: cashSale.docNo }) }).click();
  await O.button(fi.shipments.card.reopen).click();
  await O.dialog.getByRole('textbox').fill(`C3 açıldı ${TAG}`);
  await O.button(fi.shipments.card.confirm).click();
  await O.see('reopened', put(fi.shipments.card.reopened, { docNo: cashSale.docNo }));
  same('open again', (await cardOf()).closed, false);
  await O.page.keyboard.press('Escape');
  await closed(O);
  await must('POST', `/finance/events/${cost.id}/cancel`, { farmId: F.id, reason: `C3 ${TAG}` });
});
await run('own lot: closed with its rest, then reopened', async () => {
  await tab(O, 'storage-lots');
  await O.page.getByLabel(fi.lots.search).fill(own.docNo);
  await O.page.getByRole('button', { name: put(fi.lots.openOf, { docNo: own.docNo }) }).click();
  await O.button(fi.lots.close).click();
  await O.page.getByRole('dialog', { name: fi.lots.closeTitle }).getByRole('button', { name: fi.lots.close, exact: true }).click();
  await O.see('closed, the rest is a loss', put(fi.lots.closedLeft, { docNo: own.docNo }));
  same('stored', (await ownLot(own.id)).status, 'CLOSED');
  await O.button(fi.lots.reopen).click();
  await O.page.getByRole('dialog', { name: fi.lots.reopenTitle }).getByRole('textbox').fill(`C3 qayıtdı ${TAG}`);
  await O.page.getByRole('dialog', { name: fi.lots.reopenTitle }).getByRole('button', { name: fi.lots.reopenConfirm, exact: true }).click();
  await O.see('reopened, the loss is gone', put(fi.lots.reopened, { docNo: own.docNo }));
  const card = await ownLot(own.id);
  same('open with its rest', [card.status, card.remainingGram], ['OPEN', kg(150)]);
  await O.page.keyboard.press('Escape');
  await closed(O);
});

// ---- the voids ----
await run('the voids put everything back', async () => {
  await must('POST', `/payments/${creditSale.pay.id}/cancel`, { farmId: F.id, reason: `C3 ${TAG}` });
  for (const row of [cashSale, creditSale, tradedSale]) {
    await voidRow(O, 'income', row.docNo);
    await closed(O);
    same(`${row.docNo} void`, (await event(row.docNo)).status, 'VOID');
  }
  await tab(O, 'income');
  await O.page.getByRole('button', { name: put(fi.expenses.voidOf, { docNo: otherRow.docNo }) }).first().click();
  await O.dialog.getByRole('textbox').fill(`C3 ləğv ${TAG}`);
  await (await enabled(O, fi.voidPayment.confirm)).click();
  await closed(O);
  same('other income void', (await event(otherRow.docNo)).status, 'VOID');
  same('the lots are full again', [(await ownLot(own.id)).remainingGram, (await boughtLot(bought.id)).lines[0].remainingGram], [kg(200), kg(100)]);
  await voidRow(O, 'opex', bought.expenseDoc);
  await O.see('the bought lot is void', put(fi.voidExpense.done, { docNo: bought.expenseDoc }));
  same('its card', (await boughtLot(bought.id)).status, 'VOID');
  same('not in the list', (await must('GET', `/finance/lots?${at}&limit=100`)).some((x) => x.id === bought.id), false);
  // The beh is a payment of its own: it stays as the customer's advance (F-S3) until its receipt is voided.
  same('only the beh is left, as an advance', diff(await all()), { kassa: 5_000, debt: -5_000, total: 0, gram: 0, other: 0, boxes: 0 });
  const beh = (await must('GET', `/payments?${at}&limit=100`)).find((x) => x.partyId === K.id && x.amount === 5_000 && x.status !== 'VOID');
  await must('POST', `/payments/${beh.id}/cancel`, { farmId: F.id, reason: `C3 ${TAG}` });
  same('kassa, debt, sales, other income and boxes stand where they were', diff(await all()), { kassa: 0, debt: 0, total: 0, gram: 0, other: 0, boxes: 0 });
});

// ---- the lists ----
await run('sales list: filters and the page past 100 rows', async () => {
  const g = `farmId=${G.id}`;
  const list = (query) => api('GET', `/finance/events?${g}&kind=INCOME&limit=1${query}`);
  const party = (await must('GET', `/parties?${g}&limit=100`)).find((x) => x.name === 'C3 Siyahı') ?? (await must('POST', '/parties', { clientUuid: uuid(), farmId: G.id, name: 'C3 Siyahı', type: 'CUSTOMER' }));
  for (let have = (await list('')).meta.total; have < 104; have += 1)
    await must('POST', '/finance/sales', { clientUuid: uuid(), farmId: G.id, businessDate: day(), productName: 'C3 siyahı', quantityGram: 1_000, price: 100, saleType: have % 4 ? 'LOCAL' : 'EXPORT', ...(have % 4 ? {} : { destCountry: 'Gürcüstan' }), payment: 'RETRO', partyId: party.id });
  await O.farm(G.id);
  try {
    await tab(O, 'income');
    const rows = O.page.locator('table tbody tr');
    const more = O.page.getByRole('button', { name: new RegExp(`^${fi.expenses.more.split('{{')[0].trim()}`) }).last();
    await rows.first().waitFor();
    const { total } = (await list('')).meta;
    while ((await rows.count()) < total && (await more.count())) {
      const had = await rows.count();
      await more.click();
      await O.page.waitForFunction((n) => document.querySelectorAll('table tbody tr').length > n, had, { timeout: 12_000 });
    }
    same('every row, page 2 too', await rows.count(), total);
    await O.page.getByLabel(fi.income.channelLabel).selectOption('EXPORT');
    const wanted = (await list('&channel=EXPORT')).meta;
    await O.see('the export filter', put(fi.income.results, { shown: wanted.sum.matchedTotal, all: wanted.sum.scopeTotal }));
    check('fewer than all', wanted.total < total && wanted.total > 0, wanted);
  } finally {
    await O.farm(F.id);
  }
});

// ---- roles ----
const MONEY = /\d[\d ]*(,\d+)? ₼(?!\/)/;
await run('the Mühasib without the money', async () => {
  const rowOf = async () => (await must('GET', `/roles?${at}`)).find((r) => r.role === 'ACCOUNTANT');
  const seesNow = async () => (await rowOf()).toggles.find((x) => x.key === 'SEE_MONEY').on;
  const money = async (on) => must('PUT', '/roles/ACCOUNTANT/modules/finance/toggles/SEE_MONEY', { farmId: F.id, on, updatedAt: (await rowOf()).updatedAt });
  const was = await seesNow();
  try {
    if (was) await money(false);
    // Not this slice: the dashboard the login lands on asks money reads the role may not make (named in c1.md).
    const board = [[403, '/finance/payroll-today'], [403, '/balances/summary']];
    expected = board;
    const B = await session('muhasib.c@shoomla.az', F.id);
    for (const [name, wait] of [['income', fi.income.summaryTitle], ['shipments', fi.shipments.title], ['storage-lots', fi.lots.colDoc]]) {
      await tab(B, name);
      await B.see(`${name}: open`, wait);
      await B.page.waitForTimeout(1_500);
      const text = plain(await B.page.locator('main').innerText());
      check(`${name}: no figure in ₼, no error`, !MONEY.test(text) && !text.includes(az.common.actions.retry), text.match(MONEY)?.[0] ?? 'retry');
    }
    await B.page.getByRole('button', { name: put(fi.lots.openOf, { docNo: own.docNo }) }).click();
    await B.see('a lot card opens', fi.lots.costTitle);
    const card = plain(await B.dialog.innerText());
    check('no figure in ₼, no «no harvest»', !MONEY.test(card) && !card.includes(fi.shipments.card.productionMissing), card.slice(0, 400));
    await B.page.keyboard.press('Escape');
    await openForm(B, 'storage-lots', lf.title);
    await B.button(lf.sourcePurchase).click();
    same('no cash for them', await B.dialog.locator('option', { hasText: lf.payCash }).count(), 0);
    await lotLine(B, traded, '10', '1');
    await choose(B, lf.seller, S.name);
    await choose(B, lf.assignedBy, A.name);
    await B.dialog.getByLabel(rx(lf.dueDate)).fill(day(10));
    await saveLot(B);
    const lot = (await must('GET', `/finance/lots?${at}&limit=100`)).find((x) => x.partyId === S.id);
    same('bought on credit', [lot.payMethod, lot.amount], ['CREDIT', 1_000]);
    await must('POST', `/finance/lots/${lot.id}/cancel`, { farmId: F.id, reason: `C3 ${TAG}` });
    await B.context.close();
  } finally {
    if ((await seesNow()) !== was) await money(was);
  }
  same('the role is as it was', await seesNow(), was);
});
await run('read-only role', async () => {
  const R = await session('baxis.c@shoomla.az', F.id);
  for (const name of ['income', 'shipments', 'storage-lots']) {
    await tab(R, name);
    await R.page.getByRole('heading').first().waitFor();
    await R.page.waitForTimeout(1_200);
    same(`${name}: no write button`, await R.page.getByRole('button', { name: fi.tabs[name].action, exact: true }).count(), 0);
  }
  same('no void', await R.page.getByRole('button', { name: /ləğv et/i }).count(), 0);
  await R.context.close();
});

} finally {
  await browser.close();
}
console.log(failed ? `\n${failed} check(s) FAILED` : '\nall checks passed');
process.exit(failed ? 1 : 0);
