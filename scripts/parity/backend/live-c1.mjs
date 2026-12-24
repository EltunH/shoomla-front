// Live run of slice C1 (materials and stock) through the UI against the local real backend, re-runnable: every run makes its own
// records (tag). After each write the value is read back from the API. Exit 1 on a failed check, a CONTRACT or page error,
// or an API answer >= 400 that the step did not expect. Needs `SHOOMLA_TRACK=c node scripts/parity/backend/seed-users.mjs` once.
// Usage: node scripts/parity/backend/live-c1.mjs [appUrl]
import { randomUUID as uuid } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5193';
const API = process.env.SHOOMLA_API ?? 'http://localhost:5000';
const TAG = Date.now().toString(36).slice(-5);
const az = JSON.parse(readFileSync(new URL('../../../src/shared/i18n/locales/az.json', import.meta.url), 'utf8'));
const m = az.materials;
const p = m.purchaseForm;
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
const kg = (await must('GET', '/units?limit=100')).find((u) => ['kg', 'kq'].includes(u.shortName));
const material = (farmId, name) => must('POST', '/materials/catalog', { clientUuid: uuid(), farmId, name, unitId: kg.id });
const M = await material(F.id, `C1 Gübrə ${TAG}`);
await material(G.id, `C1 Gübrə ${TAG}`);
const ONLY = await material(F.id, `C1 Tək ${TAG}`);
const person = (farmId, name) => must('POST', '/employees', { clientUuid: uuid(), farmId, name, gender: 'MALE', salary: 50_000 });
const A = await person(F.id, `C1 İşçi ${TAG}`);
const B = await person(G.id, `C1 Qəbul ${TAG}`);
const S = await must('POST', '/parties', { clientUuid: uuid(), farmId: F.id, name: `C1 Satıcı ${TAG}`, type: 'SUPPLIER' });
const ownerUser = (await must('GET', `/users/cash-persons?farmId=${F.id}&direction=OUT`))[0];
await must('POST', '/cash-operations', {
  clientUuid: uuid(), farmId: F.id, op: 'CASH_IN', businessDate: day(), amount: 100_000, receivedById: ownerUser.id, note: `C1 ${TAG}`,
}).catch(async () =>
  must('POST', '/cash-operations', { clientUuid: uuid(), farmId: F.id, op: 'CASH_IN', businessDate: day(), amount: 100_000, assignedById: A.id, receivedById: ownerUser.id, note: `C1 ${TAG}` }),
);
const batchesOf = (farmId, materialId) => must('GET', `/materials/batches?farmId=${farmId}&materialId=${materialId}&limit=100`);
const stockOf = async (farmId, name) => {
  for (let page = 1; ; page += 1) {
    const r = await api('GET', `/materials/stock?farmId=${farmId}&limit=100&page=${page}`);
    const row = r.data.find((item) => item.name === name);
    if (row || page * 100 >= r.meta.total) return row;
  }
};
const purchasesOf = (materialId, farmId = F.id) => must('GET', `/purchases?farmId=${farmId}&materialId=${materialId}&limit=100`);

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
      if (!sessionStorage.getItem('c1')) {
        localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: farm }, version: 1 }));
        sessionStorage.setItem('c1', '1');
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
  /** The stock row of a material: found by the search. */
  const row = async (name) => {
    const search = page.getByLabel(m.stock.searchLabel);
    await search.waitFor({ timeout: 30_000 });
    await search.fill(name);
    // The same material can be in all three groups; the buttons are on the «Anbarda» row.
    return page
      .locator('section', { has: page.getByRole('heading', { name: m.stock.states.IN_STOCK.label }) })
      .locator('div.relative', { has: page.getByText(name, { exact: true }) })
      .last();
  };
  return { page, context, go, farm, dialog, pick, fill, button, see, row };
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

const O = await session('sahib.c@shoomla.az', F.id);
const openPurchase = async (ui) => {
  await ui.go('/materials');
  await ui.page.getByRole('button', { name: m.purchase, exact: true }).click();
};

await run('purchase cash', async () => {
  await openPurchase(O);
  await O.pick(p.material, M.name);
  await O.fill(p.quantity, '10');
  await O.fill(p.price, '2,5');
  await O.pick(p.assignedBy, `${A.name}`);
  await O.pick(p.paidBy, ownerUser.name);
  const before = (await must('GET', '/accounts/cash')).find((x) => x.farmId === F.id).balance;
  await O.button(az.common.actions.save).click();
  await closed(O);
  const [row] = await purchasesOf(M.id);
  same('cash purchase stored', [row.quantityMilli, row.unitPrice, row.amount, row.payMethod, row.paidById, row.paidByUser], [10_000, 250, 2_500, 'CASH', ownerUser.id, true]);
  const after = (await must('GET', '/accounts/cash')).find((x) => x.farmId === F.id).balance;
  same('kassa moved by the amount', before - after, 2_500);
});
await run('purchase credit + beh', async () => {
  await openPurchase(O);
  await O.dialog.getByLabel(rx(p.pay)).selectOption('CREDIT');
  await O.pick(p.material, M.name);
  await O.fill(p.quantity, '4');
  await O.fill(p.price, '3');
  await O.pick(p.supplier, S.name);
  await O.fill(p.dueDate, day(10));
  await O.fill(p.advance, '5');
  await O.pick(p.assignedBy, A.name);
  await O.pick(p.paidBy, ownerUser.name);
  await O.button(az.common.actions.save).click();
  await closed(O);
  const row = (await purchasesOf(M.id)).find((x) => x.payMethod === 'CREDIT');
  same('credit purchase stored', [row.amount, row.dueDate, row.partyId, row.advance.amount, row.advance.paidById], [1_200, day(10), S.id, 500, ownerUser.id]);
});
await run('purchase «Köhnə qeyd» without a price', async () => {
  await openPurchase(O);
  await O.dialog.getByLabel(rx(p.pay)).selectOption('RETRO');
  await O.pick(p.material, M.name);
  await O.fill(p.quantity, '6');
  await O.button(az.common.actions.save).click();
  await closed(O);
  same('stock after three purchases', (await stockOf(F.id, M.name)).inStockMilli, 20_000);
  same('one unpriced batch', (await batchesOf(F.id, M.id)).filter((b) => b.unpriced).length, 1);
});
await run('refused purchases', async () => {
  expected = [[422, '/purchases/preview']];
  await openPurchase(O);
  await O.fill(p.quantity, '0,001');
  await O.fill(p.price, '0,01');
  await O.see('amount below 1 qəpik: text', p.errors.amountZero);
  await O.dialog.getByLabel(rx(p.pay)).selectOption('CASH');
  await O.fill(p.quantity, '1000');
  await O.fill(p.price, '100000');
  await O.see('overdraft: text', /bundan artıq nağd\/köçürmə alış olmaz/);
  await O.page.reload();
});
await run('late price', async () => {
  await O.go('/materials');
  await O.page.getByRole('button', { name: m.stock.bulkPriceButton }).click();
  await O.dialog.getByRole('textbox', { name: new RegExp(M.name) }).fill('1,5');
  await O.button(m.bulkPrice.save).click();
  await closed(O);
  const batch = (await batchesOf(F.id, M.id)).find((b) => b.unitPrice === 150);
  same('late price is the batch price', [batch?.unpriced, batch?.valueInStock], [false, 900]);
});
await run('stocktake', async () => {
  const row = await (await O.row(M.name)).getByRole('button', { name: m.stock.count });
  await row.click();
  await O.fill(m.stocktake.counted, '19');
  await O.see('difference text', /Əskik 1 /);
  await O.fill(m.stocktake.reason, `itki ${TAG}`);
  await O.button(az.common.actions.save).click();
  await closed(O);
  same('counted stock', (await stockOf(F.id, M.name)).inStockMilli, 19_000);
  const list = await must('GET', `/stocktakes?farmId=${F.id}&limit=20`);
  const detail = await must('GET', `/stocktakes/${list[0].id}?farmId=${F.id}`);
  same('signed difference and reason', [detail.lines[0].differenceMilli, detail.lines[0].reason], [-1_000, `itki ${TAG}`]);
});
await run('transfer', async () => {
  await (await O.row(M.name)).getByRole('button', { name: m.stock.transfer }).click();
  await O.dialog.getByLabel(rx(m.transfer.to)).selectOption({ label: G.name });
  await O.dialog.getByLabel(/^Miqdar/).fill('9999');
  await O.see('over the stock: text', m.transfer.errors.quantity);
  await O.dialog.getByLabel(/^Miqdar/).fill('5');
  await O.pick(m.transfer.requestedBy, B.name);
  await O.pick(m.transfer.handedOverBy, A.name);
  await O.see('debt named', /borclu yazılacaq/);
  await O.button(m.transfer.submit).click();
  await closed(O);
  same('sender stock', (await stockOf(F.id, M.name)).inStockMilli, 14_000);
  const got = (await stockOf(G.id, M.name));
  // FIFO: the oldest batch is 10 at 2,50 less the stocktake's 1.
  same('receiver stock and value', [got.inStockMilli, got.valueInStock], [5_000, 1_250]);
});
await run('refused transfer', async () => {
  await must('POST', '/purchases', { clientUuid: uuid(), farmId: F.id, materialId: ONLY.id, quantityMilli: 3_000, kind: 'EXPENSE', businessDate: day(), retro: true });
  expected = [[422, '/stock-transfers']];
  await O.page.reload();
  await (await O.row(ONLY.name)).getByRole('button', { name: m.stock.transfer }).click();
  await O.dialog.getByLabel(rx(m.transfer.to)).selectOption({ label: G.name });
  await O.dialog.getByLabel(/^Miqdar/).fill('1');
  await O.pick(m.transfer.requestedBy, B.name);
  await O.pick(m.transfer.handedOverBy, A.name);
  await O.button(m.transfer.submit).click();
  await O.see('no counterpart: text', m.transfer.errors.noMaterial);
  same('nothing moved', (await stockOf(F.id, ONLY.name)).inStockMilli, 3_000);
  await O.page.reload();
});
await run('opening stock import', async () => {
  await O.go('/materials');
  await O.page.getByRole('button', { name: m.import.label, exact: true }).click();
  await O.dialog.getByRole('textbox').first().fill(`Material;Miqdar;Qiymət (₼/vahid);Qeyd\n${ONLY.name};7,5;1,2;C1`);
  const write = O.dialog.getByRole('button', { name: /Yaz|İmport/ }).last();
  await write.click();
  await O.see('import toast', /İmport: 1 yeni/);
  const opening = (await batchesOf(F.id, ONLY.id)).find((b) => b.source === 'OPENING');
  same('opening batch', [opening?.inStockMilli, opening?.unitPrice, opening?.valueInStock], [7_500, 120, 900]);
  await O.page.reload();
});

// Field material: a kvartal of two rows with a typed line of the material, 10 kq a row.
const product = (await must('GET', `/products?farmId=${F.id}&limit=100`))[0];
const parcel = await must('POST', '/parcels', {
  clientUuid: uuid(), farmId: F.id, productId: product.id, rowSpacingCm: 400, treeSpacingCm: 150, rowGroups: [{ rowCount: 4, lengthCm: 10_000 }], startPoint: `C1 ${TAG}`,
});
await must('POST', `/parcels/${parcel.id}/trellis`, {
  clientUuid: uuid(), farmId: F.id, wireRows: 1, cablesPerRow: 1, lines: [], custom: [{ name: M.name, unit: 'KG', perRowMilli: 10_000, rows: '1-4', intervals: null }],
});
const fieldOf = async () => (await must('GET', `/parcels/${parcel.id}/field-records?limit=100`)).find((r) => r.name === M.name);
const openField = async (ui, name) => {
  await ui.go(`/orchards/${parcel.id}`);
  const head = ui.page.getByRole('button', { name: /^(Sahədəki materiallar|.*in the field)/i }).first();
  await head.waitFor({ timeout: 30_000 });
  if ((await head.getAttribute('aria-expanded')) !== 'true') await head.click();
  await ui.page.getByTestId('field-record').filter({ hasText: M.name }).getByRole('button', { name }).click();
};
await run('field return and write-off', async () => {
  same('field record made', (await fieldOf()).quantityMilli, 40_000);
  const stock = (await stockOf(F.id, M.name)).inStockMilli;
  await openField(O, m.parcelField.return);
  await O.dialog.getByRole('textbox').fill('4');
  await O.button(m.stock.orphan.returnConfirm).click();
  await closed(O);
  same('returned to the store', [(await fieldOf()).quantityMilli, (await stockOf(F.id, M.name)).inStockMilli], [36_000, stock + 4_000]);
  for (const [mode, confirm, left] of [['ZIYAN', m.stock.orphan.lossConfirm, 34_000], ['MAYA', m.parcelField.mayaConfirm, 32_000]]) {
    await openField(O, m.parcelField.unusable);
    await O.dialog.getByRole('button', { name: rx(m.parcelField.modes[mode].label) }).click();
    await O.dialog.getByRole('textbox').fill('2');
    await O.button(confirm).click();
    if (mode === 'MAYA') await O.see('MAYA toast claims no value', m.parcelField.mayaSavedNoValue);
    await closed(O);
    same(`${mode}: left in the field`, (await fieldOf()).quantityMilli, left);
  }
  same('unusable stock', (await stockOf(F.id, M.name)).unusableMilli, 4_000);
});
await run('orphan rows', async () => {
  await must('PATCH', `/parcels/${parcel.id}`, { farmId: F.id, updatedAt: (await must('GET', `/parcels/${parcel.id}?farmId=${F.id}`)).updatedAt, rowGroups: [{ rowCount: 2, lengthCm: 10_000 }], applyImpact: true });
  const line = (await must('GET', `/materials/field?farmId=${F.id}&limit=100`)).find((r) => r.name === M.name);
  check('record is an orphan', line.isOrphan === true, line);
  await O.go('/materials');
  await O.page.reload();
  await O.row(M.name);
  const group = O.page.locator('section', { has: O.page.getByRole('heading', { name: m.stock.states.IN_FIELD.label }) });
  await group.getByRole('button', { name: rx(M.name) }).first().click();
  await group.getByRole('button', { name: m.stock.orphan.returnPill }).click();
  await O.dialog.getByRole('textbox').fill('2');
  await O.button(m.stock.orphan.returnConfirm).click();
  await closed(O);
  same('orphan part returned', (await fieldOf()).quantityMilli, 30_000);
});

await run('losses from the finance dialog, English UI', async () => {
  const en = JSON.parse(readFileSync(new URL('../../../src/shared/i18n/locales/en.json', import.meta.url), 'utf8'));
  const E = await session('sahib.c@shoomla.az', F.id, 'en');
  const isEnglish = await E.page.getByRole('link', { name: en.shell.nav.materials }).first().waitFor({ timeout: 5_000 }).then(() => true, () => false);
  check('the UI is English', isEnglish, null);
  const w = en.finance.writeOffForm;
  const open = async () => {
    await E.go('/finance?tab=write-offs');
    await E.page.getByRole('button', { name: en.finance.tabs['write-offs'].action }).click();
    await E.dialog.getByLabel(rx(w.category)).selectOption('MATERIAL');
  };
  await open();
  const before = await fieldOf();
  const box = E.dialog.getByRole('combobox', { name: /search .*empty = whole orchard/ }).or(E.dialog.getByPlaceholder(/empty = whole orchard/)).first();
  await box.click();
  const options = E.dialog.getByRole('listbox').getByRole('option');
  await options.first().waitFor();
  // The kvartal is named by its fruit and number: the newest one is the last.
  await options.last().click();
  await E.pick(w.material, M.name);
  await E.fill(w.quantity, '1');
  await E.fill(w.reason, `field ${TAG}`);
  await E.button(w.save).click();
  await closed(E);
  same('field loss written with the unit code', (await fieldOf()).quantityMilli, before.quantityMilli - 1_000);
  const stock = await stockOf(F.id, M.name);
  await open();
  await E.pick(w.material, M.name);
  await E.fill(w.quantity, '1');
  await E.fill(w.reason, `store ${TAG}`);
  await E.button(w.save).click();
  await closed(E);
  same('disposal moved the stock', (await stockOf(F.id, M.name)).inStockMilli, stock.inStockMilli - 1_000);
  await E.context.close();
});

const voidUi = async (ui, docNo, tab = 'opex') => {
  await ui.go(`/finance?tab=${tab}`);
  if (tab === 'opex') await ui.page.getByPlaceholder(/sənəd №, təsvir/).fill(docNo);
  const x = ui.page.getByRole('button', { name: az.finance.expenses.voidOf.replace('{{docNo}}', docNo) }).first();
  await x.waitFor({ timeout: 20_000 });
  await x.click();
  await ui.dialog.getByRole('textbox').fill(`C1 ləğv ${TAG}`);
  await ui.button(az.finance.voidPayment.confirm).click();
};
await run('purchase void', async () => {
  const made = await must('POST', '/purchases', { clientUuid: uuid(), farmId: F.id, materialId: M.id, quantityMilli: 2_000, unitPrice: 100, kind: 'EXPENSE', businessDate: day(), payMethod: 'CREDIT', partyId: S.id, assignedById: A.id });
  const stock = (await stockOf(F.id, M.name)).inStockMilli;
  await O.page.reload();
  await voidUi(O, made.docNo);
  await closed(O);
  same('voided', [(await must('GET', `/purchases/${made.id}?farmId=${F.id}`)).status, (await stockOf(F.id, M.name)).inStockMilli], ['VOID', stock - 2_000]);
  expected = [[423, '/void']];
  const used = (await purchasesOf(M.id)).find((x) => x.payMethod === 'CASH');
  // The form's default kind is «Sərmayə», so the cash purchase is on that tab.
  await voidUi(O, used.docNo, 'capex');
  await O.see('used purchase: refusal text', az.finance.voidExpense.batchBlock);
  same('still confirmed', (await must('GET', `/purchases/${used.id}?farmId=${F.id}`)).status, 'CONFIRMED');
  await O.page.reload();
});

// A third farm, archived between the runs: over 100 stock rows (the second page) and a void on an archived farm.
await run('archived farm and the second page', async () => {
  const name = 'Demo Bağı 3 (C1)';
  let H = farms.find((f) => f.name === name) ?? (await must('POST', '/farms', { clientUuid: uuid(), name }));
  const setStatus = async (status) => {
    H = await must('GET', `/farms/${H.id}`);
    if (H.status !== status) H = await must('PATCH', `/farms/${H.id}`, { updatedAt: H.updatedAt, status });
  };
  await setStatus('ACTIVE');
  try {
    if (!(await stockOf(H.id, 'C1 sıra 105'))) {
      for (let i = 1; i <= 105; i += 1) await material(H.id, `C1 sıra ${String(i).padStart(3, '0')}`);
      const lines = Array.from({ length: 105 }, (_, i) => `C1 sıra ${String(i + 1).padStart(3, '0')};${i + 1};1;`);
      await must('POST', '/imports/opening-stock', { farmId: H.id, csv: ['Material;Miqdar;Qiymət (₼/vahid);Qeyd', ...lines].join('\n'), dryRun: false });
    }
    const item = await material(H.id, `C1 Arxiv ${TAG}`);
    const party = await must('POST', '/parties', { clientUuid: uuid(), farmId: H.id, name: `C1 Arxiv ${TAG}`, type: 'SUPPLIER' });
    const worker = await person(H.id, `C1 Arxiv ${TAG}`);
    const made = await must('POST', '/purchases', { clientUuid: uuid(), farmId: H.id, materialId: item.id, quantityMilli: 1_000, unitPrice: 100, kind: 'EXPENSE', businessDate: day(), payMethod: 'CREDIT', partyId: party.id, assignedById: worker.id });
    await setStatus('ARCHIVED');
    await O.farm(H.id);
    await O.go('/materials');
    const heading = O.page.getByRole('heading', { name: m.stock.states.IN_STOCK.label });
    await heading.waitFor({ timeout: 30_000 });
    await O.see('a row of the second page', 'C1 sıra 105');
    same('archived: no write button', await O.page.getByRole('button', { name: m.stock.count }).count(), 0);
    await voidUi(O, made.docNo);
    await closed(O);
    same('void on the archived farm', (await must('GET', `/purchases/${made.id}?farmId=${H.id}`)).status, 'VOID');
  } finally {
    await setStatus('ARCHIVED');
    await O.farm(F.id);
  }
});

await run('read-only roles', async () => {
  for (const [email, seesMoney, machines] of [['baxis.c@shoomla.az', true, true], ['operator.c@shoomla.az', false, false]]) {
    const R = await session(email, F.id);
    await R.go('/materials');
    await (await R.row(M.name)).waitFor();
    same(`${email}: no write buttons`, await R.page.getByRole('button', { name: new RegExp(`^(${m.purchase}|${m.stock.count}|${m.stock.transfer}|${m.import.label})$`) }).count(), 0);
    same(`${email}: value strip`, (await R.page.getByText(m.stock.value).count()) > 0, seesMoney);
    same(`${email}: machine cards`, (await R.page.getByText(new RegExp(m.stock.categories.IMPLEMENT.description)).count()) > 0, machines);
    await R.context.close();
  }
});

await run('a writer without money', async () => {
  const rowOf = async (farmId) => (await must('GET', `/roles?farmId=${farmId}`)).find((r) => r.role === 'MANAGER');
  const level = async (value) => {
    const row = await rowOf(F.id);
    await must('PUT', '/roles/MANAGER/modules/finance', { farmId: F.id, level: value, updatedAt: row.updatedAt });
  };
  const money = async (on) => {
    const row = await rowOf(F.id);
    await must('PUT', '/roles/MANAGER/modules/finance/toggles/SEE_MONEY', { farmId: F.id, on, updatedAt: row.updatedAt });
  };
  const was = await rowOf(F.id);
  await level('NONE');
  try {
    await money(false);
    // Not this slice: the dashboard the login lands on asks two money reads the role may not make (named in c1.md).
    expected = [
      [403, '/finance/payroll-today'],
      [403, '/balances/summary'],
    ];
    const W = await session('menecer.c@shoomla.az', F.id);
    await openPurchase(W);
    same('only credit and «Köhnə qeyd»', await W.dialog.getByLabel(rx(p.pay)).locator('option').allInnerTexts(), [p.pays.CREDIT, p.pays.RETRO]);
    await W.pick(p.material, M.name);
    await W.fill(p.quantity, '1');
    await W.fill(p.price, '2');
    await W.see('balance named hidden', /qalıq gizlidir/);
    await W.pick(p.supplier, S.name);
    await W.pick(p.assignedBy, A.name);
    await W.button(az.common.actions.save).click();
    await closed(W);
    check('credit purchase of a blind writer', (await purchasesOf(M.id)).some((x) => x.quantityMilli === 1_000 && x.unitPrice === 200), null);
    await (await W.row(M.name)).getByRole('button', { name: m.stock.transfer }).click();
    await W.dialog.getByLabel(/^Miqdar/).fill('1');
    await W.see('transfer: hidden debt text', m.transfer.debtHidden);
    same('transfer: no false «qiymətsiz» or «dəyər 0»', await W.dialog.getByText(/qiymətsiz|dəyər 0/).count(), 0);
    await W.context.close();
  } finally {
    await level(was.modules.finance);
    const on = was.toggles.find((x) => x.key === 'SEE_MONEY').on;
    if ((await rowOf(F.id)).toggles.find((x) => x.key === 'SEE_MONEY').on !== on) await money(on);
  }
});

} finally {
  await browser.close();
}
console.log(failed ? `\n${failed} check(s) FAILED` : '\nall checks passed');
process.exit(failed ? 1 : 0);
