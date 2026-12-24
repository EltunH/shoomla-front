// Live run of slice BS7 (backend main 509b7def) through the UI against the local real backend, re-runnable: every run
// makes its own records (tag), takes them back and archives them. Exit 1 on a failed check, a CONTRACT or page error, or an
// API answer >= 400 the step did not expect. Needs `SHOOMLA_TRACK=c node scripts/parity/backend/seed-users.mjs` once.
// Usage: node scripts/parity/backend/live-bs7.mjs [appUrl]
import { randomUUID as uuid } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5193';
const API = process.env.SHOOMLA_API ?? 'http://localhost:5000';
const TAG = Date.now().toString(36).slice(-5);
const REASON = `BS7 təmizlik ${TAG}`;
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
const farms = await must('GET', '/farms?limit=100');
const F = farms.find((f) => f.name === 'Demo Bağı');
// The attendance step runs here: once a farm has one attendance day, every work of a day needs that day's record (3.6.5-N2).
const G = farms.find((f) => f.name === 'Demo Bağı 2');
const at = `farmId=${F.id}`;
const post = (path, body, token) => must('POST', path, { clientUuid: uuid(), farmId: F.id, ...body }, token);

// ---- records of this run ----
const category = (await must('GET', `/product-categories?${at}&limit=100`))[0];
const fruit = await post('/products', { name: `BS7 Meyvə ${TAG}`, categoryId: category.id });
const grown = await post('/varieties', { name: `BS7 Öz ${TAG}`, productId: fruit.id });
const second = await post('/varieties', { name: `BS7 İkinci ${TAG}`, productId: fruit.id });
const A = await post('/employees', { name: `BS7 İşçi ${TAG}`, gender: 'MALE', salary: 50_000 });
const K = await post('/parties', { name: `BS7 Alıcı ${TAG}`, type: 'CUSTOMER' });
const user = (await must('GET', `/users/cash-persons?${at}&direction=IN`))[0];
const piece = (await must('GET', '/units?limit=100'))[0];
const box = await post('/tara-types', { name: `BS7 Yeşik ${TAG}`, unitId: piece.id, price: 300, lifeYears: 5, openingMilli: 40_000 });
const newParcel = (extra) =>
  post('/parcels', { productId: fruit.id, rowSpacingCm: 400, treeSpacingCm: 200, sectionGapCm: 0, startPoint: 'BS7', ...extra });
const parcel = await newParcel({ rowGroups: [{ rowCount: 4, lengthCm: 5_000 }] });
// Two sections, one whole-row planting with a recorded loss: a section of it cannot be carved out.
const halves = await newParcel({ rowGroups: [{ rowCount: 4, lengthCm: 10_000 }], sectionLengthsCm: [5_000, 5_000] });
const plant = (parcelId, body) =>
  post('/plantings', { parcelId, varietyId: grown.id, rowRanges: [{ fromRow: 1, toRow: 4 }], plantDate: '2020-03-01', treeAge: 2, mode: 'RETROSPECTIVE', ...body });
await plant(parcel.id);
await plant(halves.id);
const whole = (await must('GET', `/plantings?${at}&parcelId=${halves.id}&limit=100`)).find((x) => x.parcelId === halves.id);
const loss = await post(`/plantings/${whole.id}/losses`, { qty: 1, reason: 'BS7 itki', lossDate: day(), fromRow: 1, toRow: 1 });
const daily = (await must('GET', `/worker-categories?${at}&limit=100`)).find((x) => x.payType === 'DAILY');
// A farm that keeps attendance takes no work of a day without its record.
if ((await must('GET', `/attendance-days?${at}&from=${day(-25)}&to=${day()}`)).length > 0) {
  const today = (await must('GET', `/attendance-days?${at}&from=${day()}&to=${day()}`))[0];
  const crews = [{ categoryId: daily.id, gender: 'MALE', count: 200 }];
  await must('PUT', `/attendance-days/${day()}`, { farmId: F.id, staffIds: today?.staffIds ?? [A.id], crews, ...(today ? { updatedAt: today.updatedAt } : {}) });
}
const harvestTask = (await must('GET', `/task-types?${at}&limit=100`)).find((x) => x.systemKey === 'HARVEST');
const plan = await post('/work-entries', {
  businessDate: day(), payMode: 'DAILY', workers: [{ categoryId: daily.id, headcount: 1, rate: 2_000 }], entries: [{ parcelId: parcel.id, taskTypeId: harvestTask.id }],
});
const entry = (plan.entries ?? (Array.isArray(plan) ? plan : [plan]))[0];
await must('POST', `/work-entries/${entry.id}/complete`, {
  farmId: F.id, harvest: [{ varietyId: grown.id, quantityGram: 1_000_000 }], wageStatus: 'PAYABLE', assignedById: A.id,
});
const newLot = async (kg) => {
  const lot = await post('/finance/storage-lots', {
    businessDate: day(), productId: fruit.id, lines: [{ varietyId: grown.id, quantityGram: kg * 1_000 }], location: { kind: 'OWN' }, warnDays: 45,
  });
  return lot;
};
const sell = (extra) =>
  post('/finance/sales', {
    businessDate: day(), varietyId: grown.id, quantityGram: 10_000, price: 300, saleType: 'LOCAL', payment: 'OWED', partyId: K.id, dueDate: day(10), ...extra,
  });
const cancelSale = (id) => api('POST', `/finance/events/${id}/cancel`, { farmId: F.id, reason: REASON });

// ---- browser ----
const browser = await chromium.launch();
let expected = [];
let step = '';
const pages = [];
async function session(email, farmId) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'az' });
  const page = await context.newPage();
  pages.push(page);
  page.setDefaultTimeout(12_000);
  page.on('response', async (res) => {
    if (!res.url().startsWith(`${APP}/v1/`) || res.status() < 400) return;
    const path = res.url().slice(APP.length + 3).split('?')[0];
    if (path === '/auth/refresh' || expected.some(([status, part]) => res.status() === status && path.includes(part))) return;
    const body = await res.json().catch(() => null);
    check(`${step}: unexpected ${res.request().method()} ${path} ${res.status()}`, false, body?.error);
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error' && msg.text().includes('does not match the contract')) check(`${step}: CONTRACT`, false, msg.text().slice(0, 400));
  });
  page.on('pageerror', (e) => check(`${step}: page error`, false, String(e).slice(0, 300)));
  await page.addInitScript((farm) => {
    localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: farm }, version: 1 }));
    localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: 'az' }, version: 1 }));
  }, farmId);
  await page.goto(`${APP}/login`);
  await page.locator('input[type=email]').fill(email);
  await page.locator('input[type=password]').fill('demo1234');
  await page.locator('button[type=submit]').click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 60_000 });
  const dialog = page.getByRole('dialog').last();
  const button = (name) => dialog.getByRole('button', { name, exact: true });
  const see = async (name, text) => {
    const ok = await page.getByText(text).first().waitFor({ timeout: 12_000 }).then(() => true, () => false);
    check(name, ok, ok ? null : plain(await page.locator('body').innerText()).slice(-600));
  };
  const choose = async (label, text) => {
    const field = dialog.getByRole('combobox', { name: label instanceof RegExp ? label : rx(label) });
    await field.click();
    await field.fill(text);
    await dialog.getByRole('option', { name: new RegExp(text) }).first().click();
  };
  const press = async (name) => {
    await page.waitForFunction((el) => !el.disabled, await button(name).elementHandle(), { timeout: 12_000 });
    await button(name).click();
  };
  const closed = () => dialog.waitFor({ state: 'hidden', timeout: 15_000 }).catch(() => check(`${step}: dialog closed`, false));
  return { page, dialog, button, see, choose, press, closed };
}
const run = async (name, body) => {
  step = name;
  expected = [];
  try {
    await body();
  } catch (error) {
    if (process.env.SHOOMLA_SHOTS && pages.at(-1)) await pages.at(-1).screenshot({ path: `${process.env.SHOOMLA_SHOTS}/${name.replace(/\W+/g, '-')}.png` });
    check(`${name}: step`, false, String(error).split('\n').slice(0, 4).join(' '));
  }
};

const f = az.fieldWork.attendance;
const m = az.materials.tara;
const d = az.plantings.drawer;
const fi = az.finance;
const inc = fi.incomeForm;
try {
  const O = await session('sahib.c@shoomla.az', F.id);

  // ---- 1: the approval names the version it was read from ----
  await run('1 attendance', async () => {
    const g = `farmId=${G.id}`;
    const W = await session('sahib.c@shoomla.az', G.id);
    const worker = await must('POST', '/employees', { clientUuid: uuid(), farmId: G.id, name: `BS7 Davamiyyət ${TAG}`, gender: 'MALE', salary: 50_000 });
    const operator = await login('operator.c@shoomla.az');
    // Yesterday: a past day written by the Operator waits for the Owner; a run after it rewrites the same day.
    const free = day(-1);
    const recordOf = async () => (await must('GET', `/attendance-days?${g}&from=${free}&to=${free}`))[0];
    const write = async (note) => {
      const was = await recordOf();
      return must('PUT', `/attendance-days/${free}`, { farmId: G.id, staffIds: [worker.id], crews: [], note, ...(was ? { updatedAt: was.updatedAt } : {}) }, operator);
    };
    await write(`BS7 ${TAG} 1`);
    same('the operator’s day waits', (await recordOf()).status, 'PENDING');
    same('the backend asks for the version', (await api('POST', `/attendance-days/${free}/approve`, { farmId: G.id })).status, 422);

    await W.page.goto(`${APP}/field-work`);
    await W.page.getByRole('button', { name: az.fieldWork.tabs.attendance, exact: true }).click();
    await W.page.getByRole('button', { name: f.write, exact: true }).click();
    await W.dialog.getByLabel(f.day, { exact: true }).fill(free);
    await W.button(f.approve).waitFor();
    await write(`BS7 ${TAG} 2`);
    const rewritten = (await recordOf()).updatedAt;
    expected = [[409, '/approve']];
    await W.press(f.approve);
    await W.see('409 in words', f.approveStale);
    same('nothing was approved', (await recordOf()).status, 'PENDING');
    const sent = W.page.waitForRequest((r) => r.url().includes(`/attendance-days/${free}/approve`));
    await W.press(f.approve);
    same('the second approval names the fresh version', (await sent).postDataJSON().updatedAt, rewritten);
    await W.see('approved', f.approved);
    same('stored', (await recordOf()).status, 'CONFIRMED');
    await W.page.context().close();
    pages.pop();
  });

  // ---- 2: sale with tara -> count -> void -> mark -> count without a difference ----
  await run('2 tara recount', async () => {
    const lot = await newLot(20);
    const sale = await sell({ lotTakes: [{ lotId: lot.id, quantityGram: 10_000 }], taraLines: [{ typeId: box.id, quantityMilli: 5_000, returns: true }] });
    const boxes = async () => (await must('GET', `/tara-types?${at}&limit=100`)).find((x) => x.id === box.id).inFarmMilli;
    same('the boxes went out', await boxes(), 35_000);
    await post('/tara-moves/counts', { typeId: box.id, countedMilli: 34_000, reason: 'BS7 sayım' });
    const voided = await cancelSale(sale.id);
    same('the sale is void', voided.status < 400, true);
    same('the boxes are back', await boxes(), 39_000);

    await O.page.goto(`${APP}/materials`);
    await O.page.getByRole('button', { name: 'Tara', exact: true }).click();
    await O.page.getByRole('heading', { name: m.blocks.journal.title }).waitFor({ timeout: 30_000 });
    await O.see('the place is marked', m.balance.recount);
    await O.page.getByRole('button', { name: m.count.button, exact: true }).click();
    await O.dialog.getByTestId('tara-count-system').waitFor();
    const select = O.dialog.getByLabel(rx(m.count.type));
    await select.locator(`option[value="${box.id}"]`).waitFor({ state: 'attached' });
    await select.selectOption(box.id);
    await O.see('the form says why', m.count.recount);
    await O.dialog.getByRole('spinbutton').fill('39');
    await O.press(m.count.save);
    await O.closed();
    const rows = (await must('GET', `/tara/balances?${at}&limit=100`)).filter((x) => x.typeId === box.id);
    same('no place of it is marked any more', rows.some((x) => x.recountDue && !x.partyId), false);
    const last = (await must('GET', `/tara-moves?${at}&typeId=${box.id}&limit=100`))[0];
    same('the count is written with 0', [last.kind, last.quantityMilli], ['COUNT', 0]);
  });

  // ---- 3: a whole-row planting with a loss cannot be carved ----
  await run('3 planting carve', async () => {
    expected = [[422, '/plantings/preview']];
    await O.page.goto(`${APP}/plantings`);
    await O.page.getByRole('button', { name: az.plantings.add, exact: true }).click();
    const field = O.dialog.getByRole('combobox', { name: /^(Kvartal|Parsel)/ });
    const scope = O.dialog.getByLabel(rx(d.scope));
    // Only the kvartal with sections has the field.
    for (const n of [0, 1]) {
      await field.click();
      await field.fill(fruit.name);
      await O.dialog.getByRole('option', { name: new RegExp(fruit.name) }).nth(n).click();
      if (await scope.waitFor({ timeout: 3_000 }).then(() => true, () => false)) break;
    }
    await O.choose(d.variety, second.name);
    await scope.selectOption('1');
    await O.dialog.getByLabel(d.fromRow).first().fill('1');
    await O.dialog.getByLabel(d.toRow).first().fill('2');
    await O.see('the rows are named', new RegExp(d.checks.carveRefused.split('{{rows}}')[1].split('{{')[0].slice(2, 40)));
    await O.page.waitForTimeout(800);
    same('the save is shut', await O.button(d.create).isDisabled(), true);
    const refused = await api('POST', '/plantings', {
      clientUuid: uuid(), farmId: F.id, parcelId: halves.id, varietyId: second.id, sectionIndex: 1, rowRanges: [{ fromRow: 1, toRow: 2 }], plantDate: '2021-03-01', treeAge: 2, mode: 'RETROSPECTIVE',
    });
    check('the backend refuses the save too', refused.status === 422 || refused.status === 409, refused);
    console.log('  save answered', refused.status, refused.error?.rule);
    // The control: without the loss the record may be split, and the save opens.
    await must('DELETE', `/plantings/${whole.id}/losses/${loss.id}?${at}`, { reason: REASON });
    // Rows not asked before: the answer of 1-2 is kept by the page.
    await O.dialog.getByLabel(d.toRow).first().fill('3');
    const opened = await O.page.waitForFunction((el) => !el.disabled, await O.button(d.create).elementHandle(), { timeout: 8_000 }).then(() => true, () => false);
    check('without the loss the save opens', opened, opened ? null : plain(await O.dialog.innerText()).replaceAll('\n', ' ').slice(-1400));
    await O.page.goto(`${APP}/plantings`);
  });

  // ---- 6: the sale is of its lot's season ----
  await run('6 season of a sale from a lot', async () => {
    const lot = await newLot(30);
    await O.page.goto(`${APP}/finance?tab=income`);
    await O.page.getByRole('button', { name: fi.tabs.income.action, exact: true }).click();
    await O.choose(inc.product, grown.name);
    await O.dialog.getByRole('textbox', { name: rx(inc.quantity.split(' ')[0]) }).fill('5');
    await O.dialog.getByRole('textbox', { name: rx(inc.price.split(' ')[0]) }).fill('3');
    await O.choose(inc.customer, K.name);
    await O.dialog.getByRole('switch', { name: inc.lots.switch }).click();
    const line = O.dialog.getByRole('combobox', { name: put(inc.lots.lineLot, { n: 1 }) });
    await line.waitFor();
    await line.selectOption(lot.id);
    await O.dialog.getByRole('textbox', { name: put(inc.lots.lineQty, { n: 1 }) }).fill('5');
    await O.choose(inc.receivedBy, user.name);
    await O.press(inc.save);
    await O.closed();
    const sale = (await must('GET', `/finance/events?${at}&kind=INCOME&limit=100`)).find((x) => x.partyId === K.id && x.quantityGram === 5_000);
    const seasons = await must('GET', `/seasons?${at}&limit=100`);
    // The harvest of the lot made the sort's only season.
    same('the sale took the lot’s season', seasons.filter((x) => x.productId === fruit.id).map((x) => x.id), [sale.seasonId]);
    const wrong = seasons.find((x) => x.id !== sale.seasonId);
    if (wrong) {
      const r = await api('POST', '/finance/sales', {
        clientUuid: uuid(), farmId: F.id, businessDate: day(), varietyId: grown.id, seasonId: wrong.id, quantityGram: 1_000, price: 300, saleType: 'LOCAL', payment: 'OWED', partyId: K.id, dueDate: day(10), lotTakes: [{ lotId: lot.id, quantityGram: 1_000 }],
      });
      check('another season is refused', r.status === 422 && r.error?.rule === '3.8.5-season', r.error ?? r.status);
      console.log('  details', JSON.stringify(r.error?.details));
      if (r.status < 400) await cancelSale(r.data.id);
    } else console.log('  not checked: the farm has one season only');
    same('the sale is taken back', (await cancelSale(sale.id)).status < 400, true);
  });

  // ---- 7: a sale from a closed lot ----
  await run('7 void of a sale from a closed lot', async () => {
    const lot = await newLot(10);
    const sale = await sell({ lotTakes: [{ lotId: lot.id, quantityGram: 10_000 }] });
    await must('POST', `/finance/storage-lots/${lot.id}/close`, { farmId: F.id });
    const open = await must('GET', `/finance/lots?${at}&varietyId=${grown.id}&limit=100`);
    same('a closed lot is not offered for a sale', open.some((x) => x.id === lot.id), false);
    expected = [[409, `/finance/events/${sale.id}/cancel`]];
    await O.page.goto(`${APP}/finance?tab=income`);
    await O.page.getByLabel(fi.income.searchLabel).fill(sale.docNo);
    await O.page.getByRole('button', { name: put(fi.expenses.voidOf, { docNo: sale.docNo }) }).first().click();
    await O.dialog.getByRole('textbox').fill(REASON);
    await O.press(fi.voidPayment.confirm);
    await O.see('names the lot to reopen', put(fi.voidExpense.lotClosedNamed, { docNo: lot.docNo }));
    await must('POST', `/finance/storage-lots/${lot.id}/reopen`, { farmId: F.id, reason: REASON });
    same('after the reopening it is voided', (await cancelSale(sale.id)).status < 400, true);
  });
} finally {
  await browser.close();
  // ---- archive (the sales are taken back in their steps; the backend has no void of a lot of own harvest) ----
  for (const id of [parcel.id, halves.id]) {
    const { updatedAt } = await must('GET', `/parcels/${id}?${at}`);
    const r = await api('PATCH', `/parcels/${id}`, { farmId: F.id, updatedAt, status: 'ARCHIVED', archiveReason: REASON });
    if (r.status >= 400) check('cleanup: kvartal', false, r.error);
  }
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
