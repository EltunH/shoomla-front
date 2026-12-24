// Live run of slice C5 (cost price, write-offs, inter-farm debts, the finance exports) through the UI against the local
// real backend, re-runnable: every run makes its own records (tag) and voids what has a void. A store material written
// off and a stock transfer have none: the first stays in the journal, the second is sent back. The done harvest stays too.
// Exit 1 on a failed check, a CONTRACT or page error, or an API answer >= 400 that the step did not expect.
// Needs `SHOOMLA_TRACK=b node scripts/parity/backend/seed-users.mjs` once.
// Usage: node scripts/parity/backend/live-c5.mjs [appUrl]
import { randomUUID as uuid } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5192';
const API = process.env.SHOOMLA_API ?? 'http://localhost:5000';
const TAG = Date.now().toString(36).slice(-5);
const az = JSON.parse(readFileSync(new URL('../../../src/shared/i18n/locales/az.json', import.meta.url), 'utf8'));
const plain = (s) => (s ?? '').replace(/[\u00a0\u202f]/g, ' ');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const rx = (s) => new RegExp(`^${esc(s)}`);
const put = (text, vars) => text.replace(/\{\{(\w+)\}\}/g, (_, key) => String(vars[key]));
const MONEY = /\d ₼(?!\/)/;

let failed = 0;
const check = (name, ok, got) => {
  if (!ok) failed += 1;
  console.log(`${ok ? 'pass' : 'FAIL'}  ${name}${ok ? '' : `  got: ${JSON.stringify(got)}`}`);
};
const same = (name, got, want) =>
  check(name, JSON.stringify(got) === JSON.stringify(want), { got, want });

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
const owner = await login('sahib.b@shoomla.az');
async function api(method, path, body) {
  const started = Date.now();
  const r = await fetch(`${API}/v1${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${owner}` },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const j = await r.json().catch(() => null);
  if (Date.now() - started > 3_000) console.log(`slow  ${method} ${path} ${Date.now() - started} ms`);
  return { status: r.status, data: j?.data, meta: j?.meta, error: j?.error };
}
async function must(method, path, body) {
  const r = await api(method, path, body);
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
const receiver = (await must('GET', `/users/cash-persons?${at}&direction=IN`))[0];
const payer = (await must('GET', `/users/cash-persons?${at}&direction=OUT`))[0];
const post = (path, body) => must('POST', path, { clientUuid: uuid(), farmId: F.id, ...body });
const totals = (extra = '') => must('GET', `/finance/damage-journal/totals?${at}${extra}`);
const sums = async () => {
  const { months: _, ...rest } = await totals();
  return rest;
};
const pair = async () => {
  const { receivable, payable } = await must('GET', `/inter-farm?${at}`);
  const of = (rows, key) => rows.find((x) => x[key] === G.id)?.amount ?? 0;
  return of(receivable, 'debtorFarmId') - of(payable, 'creditorFarmId');
};
const pairOfG = async () => {
  const { receivable, payable } = await must('GET', `/inter-farm?farmId=${G.id}`);
  const of = (rows, key) => rows.find((x) => x[key] === F.id)?.amount ?? 0;
  return of(receivable, 'debtorFarmId') - of(payable, 'creditorFarmId');
};
const kassa = async (id = F.id) => (await must('GET', '/accounts/cash')).find((x) => x.farmId === id).balance;

// ---- records of this run: a grown sort with 1 000 kg, 50 ₼ aimed at its kvartal, 10 kg of a material at 3 ₼ ----
const category = (await must('GET', `/product-categories?${at}&limit=100`))[0];
const fruit = await post('/products', { name: `C5 Meyvə ${TAG}`, categoryId: category.id });
const sort = await post('/varieties', { name: `C5 Sort ${TAG}`, productId: fruit.id });
const A = await post('/employees', { name: `C5 İşçi ${TAG}`, gender: 'MALE', salary: 50_000 });
const S = await post('/parties', { name: `C5 Satıcı ${TAG}`, type: 'SUPPLIER' });
const units = await must('GET', '/units?limit=100');
const kg = units.find((u) => ['kg', 'kq'].includes(u.shortName));
const material = await post('/materials/catalog', { name: `C5 Gübrə ${TAG}`, unitId: kg.id });
await post('/purchases', { materialId: material.id, quantityMilli: 10_000, unitPrice: 300, kind: 'EXPENSE', businessDate: day(), retro: true });
const box = await post('/tara-types', { name: `C5 Yeşik ${TAG}`, unitId: units[0].id, price: 300, lifeYears: 5, openingMilli: 10_000 });
const parcel = await post('/parcels', {
  productId: fruit.id, rowSpacingCm: 400, treeSpacingCm: 200, sectionGapCm: 0, startPoint: 'Kənd tərəfi', rowGroups: [{ rowCount: 4, lengthCm: 5_000 }],
});
await post('/plantings', {
  parcelId: parcel.id, varietyId: sort.id, rowRanges: [{ fromRow: 1, toRow: 4 }], plantDate: '2020-03-01', treeAge: 2, mode: 'RETROSPECTIVE',
});
const harvestTask = (await must('GET', `/task-types?${at}&limit=100`)).find((x) => x.systemKey === 'HARVEST');
const daily =
  (await must('GET', `/worker-categories?${at}&limit=100`)).find((x) => x.payType === 'DAILY') ??
  (await post('/worker-categories', { name: `C5 Fəhlə ${TAG}`, payType: 'DAILY', rate: 2_000, paySchedule: { everyDays: 7, startOn: day() } }));
const plan = await post('/work-entries', {
  businessDate: day(), payMode: 'DAILY', workers: [{ categoryId: daily.id, headcount: 3, rate: 2_000 }], entries: [{ parcelId: parcel.id, taskTypeId: harvestTask.id }],
});
const entry = plan.entries[0];
await must('POST', `/work-entries/${entry.id}/complete`, {
  farmId: F.id, harvest: [{ varietyId: sort.id, quantityGram: 1_000_000 }], wageStatus: 'PAYABLE', assignedById: A.id,
});
await post('/cash-operations', { op: 'CASH_IN', businessDate: day(), amount: 100_000, receivedById: receiver.id, note: `C5 ${TAG}` });
const spend = (await must('GET', `/fin-categories?${at}&limit=100`)).find((x) => x.type === 'EXPENSE' && x.active && x.systemKey === null)
  ?? (await must('GET', `/fin-categories?${at}&limit=100`)).find((x) => x.type === 'EXPENSE' && x.active);
const cost = await post('/finance/events', {
  kind: 'EXPENSE', businessDate: day(), categoryId: spend.id, amount: 5_000, payment: 'PAID', partyId: S.id, assignedById: A.id, paidById: payer.id,
  lines: [{ parcelId: parcel.id, varietyId: sort.id, amount: 5_000 }],
});
const season = (await must('GET', `/seasons?${at}&productId=${fruit.id}&limit=100`))[0];
const ofSeason = `${at}&seasonId=${season.id}`;
const maya = () => must('GET', `/finance/maya?${ofSeason}`);
const forecast = async () => (await must('GET', `/finance/maya/forecast?${ofSeason}`)).parcels.find((x) => x.parcelId === parcel.id);

// ---- browser ----
const browser = await chromium.launch();
let expected = [];
let step = '';
const pages = [];
async function session(email) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'az', acceptDownloads: true });
  const page = await context.newPage();
  pages.push(page);
  page.setDefaultTimeout(15_000);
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
    if (sessionStorage.getItem('c5')) return;
    sessionStorage.setItem('c5', '1');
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
    const ok = await page.getByText(text).first().waitFor().then(() => true, () => false);
    check(name, ok, ok ? null : plain(await page.locator('body').innerText()).slice(-500));
  };
  const tab = async (name) => {
    await page.getByRole('link', { name: az.shell.nav.finance }).first().waitFor({ timeout: 30_000 });
    await go('/');
    await go(`/finance?tab=${name}`);
  };
  const type = (label, text) => dialog.getByRole('textbox', { name: rx(label) }).first().fill(text);
  const closed = () => dialog.waitFor({ state: 'hidden' }).catch(() => check(`${step}: dialog closed`, false));
  const save = async (name) => {
    await page.waitForFunction((el) => !el.disabled, await button(name).elementHandle());
    await button(name).click();
    await closed();
  };
  const main = async () => plain(await page.locator('main').innerText());
  return { page, context, go, dialog, button, see, tab, type, closed, save, main };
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
    if (open) await open.reload().catch(() => undefined);
  }
};
const until = async (read, want) => {
  for (let i = 0; i < 20; i += 1) {
    const got = await read();
    if (JSON.stringify(got) === JSON.stringify(want)) return got;
    await new Promise((done) => setTimeout(done, 300));
  }
  return read();
};

const fi = az.finance;
const wo = fi.writeOffs;
const wf = fi.writeOffForm;
const fc = fi.maya.fc;
const journal = async (find) => (await must('GET', `/finance/damage-journal?${at}&limit=100`)).find(find);
const lossForm = async (ui) => {
  await ui.tab('write-offs');
  await ui.page.getByRole('button', { name: fi.tabs['write-offs'].action, exact: true }).click();
  await ui.page.getByRole('dialog', { name: wf.title }).waitFor();
};
const rowOf = (ui, text) => ui.page.getByRole('button', { name: rx(put(wo.openDetailOf, { object: text })) }).first();
const role = async (key) => (await must('GET', `/roles?${at}`)).find((r) => r.role === key);
const seesMoney = async (key) => (await role(key)).toggles.find((x) => x.key === 'SEE_MONEY').on;
const setMoney = async (key, on) => must('PUT', `/roles/${key}/modules/finance/toggles/SEE_MONEY`, { farmId: F.id, on, updatedAt: (await role(key)).updatedAt });

const O = await session('sahib.b@shoomla.az');
const LOSS = `C5 zərər ${TAG}`;
const journalStart = await sums();
let disposed = { count: 0, value: 0 };
try {
  await run('a loss, its later value, its void', async () => {
    await lossForm(O);
    await O.dialog.getByRole('combobox', { name: rx(wf.category) }).selectOption({ label: wo.categories.OTHER });
    await O.type(wf.description, LOSS);
    await O.type(wf.value, '12,5');
    await O.type(wf.reason, 'C5 sel');
    await O.save(wf.save);
    const row = await journal((x) => x.description === LOSS);
    same('the loss is written', [row?.category, row?.value, row?.source], ['OTHER', 1_250, 'MANUAL']);
    const after = await sums();
    same('the totals moved by it', [after.count - journalStart.count, after.valueTotal - journalStart.valueTotal, after.manualCount - journalStart.manualCount], [1, 1_250, 1]);
    // The search: one letter is not sent (no 422), two are.
    await O.page.getByRole('textbox', { name: wo.search }).fill('C');
    await O.page.waitForTimeout(700);
    await O.page.getByRole('textbox', { name: wo.search }).fill(LOSS);
    await O.see('the search finds it', LOSS);
    const card = O.page.getByText(wo.value + wo.picked).locator('..');
    const shown = await until(async () => plain(await card.innerText()).includes('12,50 ₼'), true);
    check('the card is the total of the search', shown, plain(await card.innerText().catch(() => 'no card')));
    const write = async (text) => {
      await O.page.getByTitle(wo.editValueTitle).first().click();
      await O.dialog.getByRole('textbox').fill(text);
      await O.save(wo.save);
    };
    await write('45,5');
    same('the later value reads back', (await journal((x) => x.id === row.id)).value, 4_550);
    await write('');
    same('cleared: the record’s own value is back', (await journal((x) => x.id === row.id)).value, 1_250);

    const file = await must('GET', `/exports?type=ziyan&${at}&q=${encodeURIComponent(LOSS)}`);
    same('ziyan file: one row, its value', [file.rowCount, file.content.includes('"12.5"') && file.content.includes(LOSS)], [1, true]);
    await O.page.getByTitle(wo.csvTitle).click();
    const [download] = await Promise.all([O.page.waitForEvent('download'), O.button(az.exports.download).click()]);
    const saved = readFileSync(await download.path(), 'utf8');
    same('the downloaded file is the API’s, under the screen’s search', saved.replace(/^\ufeff/, ''), file.content.replace(/^\ufeff/, ''));

    await must('POST', `/finance/damage-entries/${row.id}/cancel`, { farmId: F.id, reason: 'C5 geri' });
    same('voided: the totals stand where they were', await sums(), journalStart);
  });

  await run('a store material written off', async () => {
    const stock = async () => {
      for (let page = 1; ; page += 1) {
        const r = await api('GET', `/materials/stock?${at}&limit=100&page=${page}`);
        const row = r.data.find((x) => x.materialId === material.id);
        if (row || page * 100 >= r.meta.total) return row?.inStockMilli;
      }
    };
    const before = await stock();
    await lossForm(O);
    await O.dialog.getByRole('combobox', { name: rx(wf.category) }).selectOption({ label: wo.categories.MATERIAL });
    const field = O.dialog.getByRole('combobox', { name: rx(wf.material) });
    await field.click();
    await field.fill(material.name);
    await O.dialog.getByRole('option', { name: rx(material.name) }).first().click();
    await O.type(wf.quantity, '2');
    await O.type(wf.reason, 'C5 sel');
    await O.see('the FIFO value of the preview', /≈ 6\s₼/);
    await O.save(wf.save);
    same('2 kg left the store', [before, await stock()], [10_000, 8_000]);
    const row = await journal((x) => x.materialId === material.id);
    same('its journal row', [row?.source, row?.value], ['DISPOSAL', 600]);
    disposed = { count: 1, value: 600 };
  });

  await run('the forecast of the Owner', async () => {
    await O.tab('cost-price');
    await O.page.getByRole('button', { name: rx(fi.maya.forecast) }).click();
    const line = fruit.name;
    const cells = async (ui) => {
      const more = ui.page.getByRole('button', { name: /göstər \(/ });
      const tons = ui.page.getByRole('textbox', { name: new RegExp(`${esc(line)}.*${esc(fc.tons.split(': ')[1])}`) });
      await ui.page.waitForTimeout(1_000);
      while (!(await tons.count()) && (await more.count())) await more.first().click();
      return { tons, price: ui.page.getByRole('textbox', { name: new RegExp(`${esc(line)}.*${esc(fc.price.split(': ')[1])}`) }) };
    };
    const own = await cells(O);
    await own.tons.fill('10');
    await own.price.fill('0,5');
    await O.page.getByRole('button', { name: fc.save, exact: true }).click();
    await O.see('saved', fc.saved);
    const line1 = await forecast();
    same('10 t at 0,50 ₼', [line1.expectedGram, line1.expectedPrice, line1.expectedRevenue], [10_000_000, 50, 500_000]);

    const was = await seesMoney('ACCOUNTANT');
    try {
      if (was) await setMoney('ACCOUNTANT', false);
      const B = await session('muhasib.b@shoomla.az');
      await B.tab('cost-price');
      await B.see('blind: the maya tab opens', fi.maya.fruitTitle);
      await B.page.waitForTimeout(2_500);
      const text = await B.main();
      check('blind: no figure in ₼, no error, no «satış yoxdur»', !MONEY.test(text) && !text.includes(az.common.actions.retry) && !text.includes(fi.maya.noSale), text.match(/.{0,60}\d ₼.{0,20}/)?.[0] ?? 'text');
      await B.page.getByRole('button', { name: rx(fi.maya.forecast) }).click();
      const blind = await cells(B);
      same('blind: the price cell is empty and says hidden', [await blind.price.inputValue(), await blind.price.getAttribute('title')], ['', fc.priceHidden]);
      await blind.tons.fill('12');
      await B.page.getByRole('button', { name: fc.save, exact: true }).click();
      await B.see('blind: saved', fc.saved);
      const line2 = await forecast();
      same('blind: the tons changed, the price stands', [line2.expectedGram, line2.expectedPrice], [12_000_000, 50]);
      await B.tab('write-offs');
      await B.see('blind: the journal opens', wo.records);
      await B.page.waitForTimeout(1_500);
      const losses = await B.main();
      check('blind: the journal has no ₼, no error, no «₼ dəyər»', !MONEY.test(losses) && !losses.includes(az.common.actions.retry) && !losses.includes(wo.addValue), losses.match(/.{0,60}\d ₼.{0,20}/)?.[0] ?? 'text');
      await B.context.close();
    } finally {
      if ((await seesMoney('ACCOUNTANT')) !== was) await setMoney('ACCOUNTANT', was);
    }
    same('the role is as it was', await seesMoney('ACCOUNTANT'), was);

    await must('PUT', '/finance/maya/forecast', { farmId: F.id, seasonId: season.id, parcelId: parcel.id, expectedGram: null });
    same('the forecast is cleared', [(await forecast())?.expectedGram ?? null, (await forecast())?.expectedPrice ?? null], [null, null]);
  });

  await run('the explanation', async () => {
    const own = (await must('GET', `/finance/maya/explain?${ofSeason}&limit=100`)).filter((x) => x.eventId === cost.id);
    same('the aimed cost is one share', own.map((x) => [x.amount, x.basis]), [[5_000, 'VARIETY']]);
    await O.tab('cost-price');
    await O.page.getByRole('button', { name: rx(fruit.name) }).first().click();
    // The variety row opens the explanation on that sort.
    await O.page.getByRole('button', { name: rx(sort.name) }).first().click();
    await O.see('the bars open', fi.maya.explain.barsLabel);
    await O.page.waitForTimeout(1_000);
    const sum = (await api('GET', `/finance/maya/explain?${ofSeason}&varietyId=${sort.id}&limit=100`)).meta.sum;
    const count = (await O.main()).match(/(\d+|—) qeyd · \d+ bölgü/)?.[1];
    check('the record count of the sort is shown', sum.recordCount > 0 && Number(count) === sum.recordCount, [sum.recordCount, count]);
  });

  await run('inter-farm: money, stock and tara there and back', async () => {
    const start = { net: await pair(), other: await pairOfG(), kassa: await kassa(), kassaG: await kassa(G.id) };
    same('both farms read one debt', start.net + start.other, 0);
    const op = await post('/cash-operations', { op: 'TRANSFER', businessDate: day(), amount: 2_000, counterFarmId: G.id, debt: true, paidById: payer.id, assignedById: A.id, note: `C5 ${TAG}` });
    same('money: 20 ₼ on both sides', [(await pair()) - start.net, (await pairOfG()) - start.other, (await kassa()) - start.kassa, (await kassa(G.id)) - start.kassaG], [2_000, -2_000, -2_000, 2_000]);
    const net = await pair();
    await O.tab('cash');
    const side = net >= 0 ? 'receivable' : 'payable';
    await O.page.getByRole('button', { name: rx(fi.balances[`${side}InterFarm`]) }).first().click();
    const section = O.page.locator('section').filter({ has: O.page.getByRole('heading', { name: fi.interFarm[side].title }) }).last();
    await section.getByText(G.name).first().waitFor();
    const digits = (s) => plain(s).replace(/\s/g, '');
    const want = `${String(Math.abs(net) / 100).replace('.', ',')}₼`;
    check('the section shows the pair and its net', digits(await section.innerText()).includes(want), [want, digits(await section.innerText()).slice(0, 300)]);
    await must('POST', `/cash-operations/${op.id}/cancel`, { farmId: F.id, reason: 'C5 geri' });
    same('money: voided, all back', { net: await pair(), other: await pairOfG(), kassa: await kassa(), kassaG: await kassa(G.id) }, start);

    // The receiving farm's person asks, the sending farm's hands over (422 3.10.5-fk otherwise).
    const helper = await must('POST', '/employees', { clientUuid: uuid(), farmId: G.id, name: `C5 İşçi ${TAG}`, gender: 'MALE', salary: 50_000 });
    const move = (from, to, materialId, asks, gives) =>
      must('POST', '/stock-transfers', { clientUuid: uuid(), fromFarmId: from, toFarmId: to, materialId, quantityMilli: 1_000, businessDate: day(), requestedById: asks.id, handedOverById: gives.id });
    const there = await must('POST', '/materials/catalog', { clientUuid: uuid(), farmId: G.id, name: material.name, unitId: kg.id });
    const gone = await move(F.id, G.id, material.id, helper, A);
    same('stock: 1 kg at 3 ₼ is a debt', [(await pair()) - start.net, (await pairOfG()) - start.other], [300, -300]);
    await move(G.id, F.id, there.id, A, helper);
    same('stock: sent back, no debt is left', [await pair(), await pairOfG(), gone.quantityMilli], [start.net, start.other, 1_000]);

    const taraBack = await post('/tara-moves/transfers', { typeId: box.id, toFarmId: G.id, businessDate: day(), quantityMilli: 2_000 });
    const moved = [(await pair()) - start.net, (await pairOfG()) - start.other];
    same('tara: both farms read one figure', moved[0] + moved[1], 0);
    console.log(`note  2 yeşik at 3 ₼ move the inter-farm debt by ${moved[0]} qəpik`);
    await must('POST', '/tara-moves/transfers', { clientUuid: uuid(), farmId: G.id, typeId: taraBack.toTypeId, toFarmId: F.id, toTypeId: box.id, businessDate: day(), quantityMilli: 2_000 });
    same('tara: sent back, no debt is left', [await pair(), await pairOfG()], [start.net, start.other]);
  });

  await run('the finance files', async () => {
    const event = await must('GET', `/finance/events/${cost.id}?${at}`);
    const fin = await must('GET', `/exports?type=fin&${at}`);
    const lines = fin.content.replace(/^\ufeff/, '').trim().split(/\r?\n/);
    same('fin: as many lines as it says', lines.length - 1, fin.rowCount);
    const own = lines.filter((x) => x.includes(event.docNo));
    check('fin: the 50 ₼ expense', own.length >= 1 && own.some((x) => x.includes('"50"') && x.includes(S.name)), own);

    const data = await maya();
    const line = data.lines.find((x) => x.parcelId === parcel.id && x.varietyId === sort.id);
    const table = await must('GET', `/exports?type=maya&${at}`);
    const row = table.content.split(/\r?\n/).find((x) => x.includes(sort.name));
    const perKg = (line.costPerKgE4 / 10_000).toFixed(4).replace(/0+$/, '').replace(/\.$/, '');
    check('maya: the kvartal’s line has the API’s total and cost per kg', !!row && row.includes(`${Math.round(line.totalAmount / 100)} ₼`) && plain(row).includes('1000 kq') | plain(row).includes('1 000 kq') && row.replace(',', '.').includes(perKg.slice(0, 5)), [row, line.totalAmount, line.costPerKgE4]);

    const shares = await must('GET', `/exports?type=mayaiz&${at}`);
    const mine = shares.content.split(/\r?\n/).filter((x) => x.includes(sort.name) && x.includes(event.docNo));
    check('mayaiz: the aimed cost with its share', mine.length === 1 && mine[0].includes('"50"'), mine);
    const all = await sums();
    same('ziyan: as many rows as the totals say', (await must('GET', `/exports?type=ziyan&${at}`)).rowCount, all.count);
  });

  await run('the other roles', async () => {
    const accountant = await session('muhasib.b@shoomla.az');
    await lossForm(accountant);
    await accountant.dialog.getByRole('combobox', { name: rx(wf.category) }).selectOption({ label: wo.categories.MATERIAL });
    await accountant.see('Mühasib: no store material, and the form says why', wf.stockNoRight.split('{{')[0]);
    await accountant.context.close();
    const manager = await session('menecer.b@shoomla.az');
    await manager.tab('write-offs');
    await manager.page.waitForTimeout(2_500);
    const seen = plain(await manager.page.locator('body').innerText());
    check('Menecer: the page opens without an error', !seen.includes(az.common.actions.retry), seen.slice(0, 300));
    await manager.context.close();
    const viewer = await session('baxis.b@shoomla.az');
    for (const name of ['write-offs', 'cost-price']) {
      await viewer.tab(name);
      await viewer.page.waitForTimeout(2_500);
      const text = plain(await viewer.page.locator('body').innerText());
      check(`Baxış, ${name}: no error, no write`, !text.includes(az.common.actions.retry) && !(await viewer.page.getByRole('button', { name: fi.tabs['write-offs'].action, exact: true }).count()) && !text.includes(wo.addValue), text.slice(0, 300));
    }
    await viewer.context.close();
  });
} finally {
  await run('clean up', async () => {
    const drop = async (path) => {
      const r = await api('POST', path, { farmId: F.id, reason: `C5 təmizlik ${TAG}` });
      if (r.status >= 400) console.log(`left  ${path} ${r.status} ${r.error?.rule ?? r.error?.code}`);
    };
    for (const x of (await must('GET', `/finance/damage-journal?${at}&limit=100`)).filter((y) => y.source === 'MANUAL' && y.description?.startsWith('C5 '))) await drop(`/finance/damage-entries/${x.id}/cancel`);
    await drop(`/finance/events/${cost.id}/cancel`);
    for (const x of (await must('GET', `/cash-operations?${at}&status=CONFIRMED&limit=100`)).filter((y) => y.note?.startsWith('C5 '))) await drop(`/cash-operations/${x.id}/cancel`);
    const end = await sums();
    same('the journal stands where it was, but for the store material (no void)', [end.count - disposed.count, end.valueTotal - disposed.value, end.manualCount - disposed.count], [journalStart.count, journalStart.valueTotal, journalStart.manualCount]);
  });
  await browser.close();
}
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
