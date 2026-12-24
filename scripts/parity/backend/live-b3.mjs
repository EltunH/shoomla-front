// Live run of slice B3 (docs/backend/sync-2026-12/b3.md) through the UI against the local real backend, re-runnable: every run
// makes its own product, kvartals, staff, material and machine (tag). After each write the value is read back from the API by
// the Owner. Exit 1 on a failed check, a contract console error, a page error or an API answer >= 400 the step did not expect.
// The Menecer's rights are changed for two steps and restored in `finally`.
// Usage: node scripts/parity/backend/live-b3.mjs [appUrl]   (SHOOMLA_SHOTS=<dir> keeps a picture of a failed step)
import { randomUUID as uuid } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5192';
const V1 = `${APP}/v1`;
const TAG = Date.now().toString(36).slice(-5);
const az = JSON.parse(readFileSync(new URL('../../../src/shared/i18n/locales/az.json', import.meta.url), 'utf8'));
const f = az.fieldWork;
const c = f.complete;
const plain = (s) => (s ?? '').replace(/[\u00a0\u202f]/g, ' ');
const rx = (s) => new RegExp(`^${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);

let failed = 0;
const check = (name, ok, got) => {
  if (!ok) failed += 1;
  console.log(`${ok ? 'pass' : 'FAIL'}  ${name}${ok ? '' : `  got: ${JSON.stringify(got)}`}`);
};
const same = (name, got, want) => check(`${name} = ${JSON.stringify(want)}`, JSON.stringify(got) === JSON.stringify(want), got);

// ---- API (as the Owner)
async function login(name) {
  for (;;) {
    const r = await fetch(`${V1}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: `${name}.b@shoomla.az`, password: 'demo1234' }),
    });
    if (r.status !== 429) return (await r.json()).data.accessToken;
    await new Promise((done) => setTimeout(done, Number(r.headers.get('Retry-After') ?? 60) * 1000));
  }
}
const token = await login('sahib');
async function api(method, path, body) {
  const r = await fetch(V1 + path, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const j = await r.json().catch(() => null);
  return { status: r.status, data: j?.data, meta: j?.meta, error: j?.error };
}
async function must(method, path, body) {
  const r = await api(method, path, body);
  if (r.status >= 400) throw new Error(`${method} ${path} -> ${r.status} ${JSON.stringify(r.error)}`);
  return r.data;
}
const farmId = (await must('GET', '/farms?limit=100')).find((x) => x.name === 'Demo Bağı').id;
const F = `farmId=${farmId}`;
const post = (path, body) => must('POST', path, { clientUuid: uuid(), farmId, ...body });
const TODAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Baku' }).format(new Date());

const apple = (await must('GET', `/products?${F}&limit=100`)).find((x) => x.systemKey === 'APPLE');
const product = await post('/products', { name: `B3 Meyvə ${TAG}`, categoryId: apple.categoryId, unitId: apple.unitId ?? null, lifespanYears: 30 });
const sort = await post('/varieties', { name: `B3 Sort ${TAG}`, productId: product.id });
const newParcel = async () => {
  const parcel = await post('/parcels', {
    ...{ productId: product.id, rowSpacingCm: 400, treeSpacingCm: 200, startPoint: 'B3' },
    ...{ rowGroups: [{ rowCount: 10, lengthCm: 10_000 }] },
  });
  await post('/plantings', {
    ...{ parcelId: parcel.id, varietyId: sort.id, rowRanges: [{ fromRow: 1, toRow: 10 }] },
    ...{ plantDate: '2020-03-01', treeAge: 2, mode: 'RETROSPECTIVE' },
  });
  return parcel;
};
const P = [await newParcel(), await newParcel()];
const tasks = await must('GET', `/task-types?${F}&limit=100`);
const taskOf = (key) => tasks.find((x) => x.systemKey === key) ?? (() => { throw new Error(`no task ${key}: ${tasks.map((x) => x.systemKey)}`); })();
const category = await post('/worker-categories', { name: `B3 Fəhlə ${TAG}`, payType: 'DAILY', rate: 2_500, paySchedule: { everyDays: 7, startOn: '2026-12-01' } });
const boss = await post('/employees', { name: `B3 Usta ${TAG}`, gender: 'MALE', salary: 50_000 });
const driver = await post('/employees', { name: `B3 Sürücü ${TAG}`, gender: 'MALE', isDriver: true, payMode: 'HOURLY', hourRate: 800 });
const type = await post('/machine-types', { machineClass: 'SELF_PROPELLED', name: `B3 Traktor ${TAG}` });
const machine = await post('/machines', { name: `B3 Belarus ${TAG}`, machineClass: 'SELF_PROPELLED', typeId: type.id, buyPrice: 1_000_000, driverId: driver.id });
const kg = (await must('GET', '/units?limit=100')).find((u) => ['kg', 'kq'].includes(u.shortName));
const material = await post('/materials/catalog', { name: `B3 Gübrə ${TAG}`, unitId: kg.id });
const payer = (await must('GET', `/users/cash-persons?${F}&direction=OUT`))[0];
await post('/cash-operations', { op: 'CASH_IN', businessDate: TODAY, amount: 100_000, receivedById: payer.id, note: `B3 ${TAG}` });
await post('/purchases', { materialId: material.id, quantityMilli: 20_000, unitPrice: 300, kind: 'EXPENSE', businessDate: TODAY, retro: true });

const plan = async (key, { workers = [{ categoryId: category.id, headcount: 2 }], ...entry } = {}) =>
  (await post('/work-entries', { businessDate: TODAY, workers, entries: [{ parcelId: P[0].id, taskTypeId: taskOf(key).id, ...entry }] })).entries[0];
const entryOf = (id) => must('GET', `/work-entries/${id}?${F}`);
const stockMilli = async () => {
  for (let page = 1; ; page += 1) {
    const r = await api('GET', `/materials/stock?${F}&limit=100&page=${page}`);
    const row = r.data.find((x) => x.materialId === material.id);
    if (row || page * 100 >= r.meta.total) return row?.inStockMilli;
  }
};
const cash = async () => (await must('GET', '/accounts/cash')).find((x) => x.farmId === farmId).balance;
/** The open wage debts of the run's own category. */
const debts = () => must('GET', `/balances/wages?${F}&categoryId=${category.id}&limit=100`);
/** The wage record of a job as Finance keeps it. */
const wageEvent = async (entry) => {
  const record = (await entryOf(entry.id)).financeRecords.find((x) => x.docNo);
  return (await must('GET', `/finance/events?${F}&q=${record?.docNo}&limit=20`)).find((x) => x.docNo === record?.docNo);
};

// ---- the browser
const browser = await chromium.launch();
let step = 'start';
let expected = [];
const pages = [];
async function session(name) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, timezoneId: 'Asia/Baku' });
  context.setDefaultTimeout(12_000);
  await context.addInitScript((selection) => {
    localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: 'az' }, version: 1 }));
    localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection }, version: 1 }));
  }, farmId);
  const page = await context.newPage();
  pages.push(page);
  const sent = [];
  page.on('response', async (res) => {
    if (!res.url().startsWith(V1)) return;
    const path = res.url().slice(V1.length).split('?')[0];
    if (res.request().method() !== 'GET') sent.push({ path, status: res.status(), body: res.request().postDataJSON?.() });
    if (res.status() < 400 || path === '/auth/refresh') return;
    if (expected.some(([status, part]) => res.status() === status && path.includes(part))) return;
    const body = await res.json().catch(() => null);
    check(`${step}: unexpected ${res.request().method()} ${path} ${res.status()}`, false, body?.error);
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error' && msg.text().includes('does not match the contract')) check(`${step}: CONTRACT`, false, msg.text().slice(0, 500));
  });
  page.on('pageerror', (error) => check(`${step}: page error`, false, String(error).slice(0, 300)));
  await page.goto(`${APP}/login`);
  await page.locator('input[type=email]').fill(`${name}.b@shoomla.az`);
  await page.locator('input[type=password]').fill('demo1234');
  await page.locator('button[type=submit]').click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 60_000 });
  const dialog = page.getByRole('dialog').last();
  const open = async () => {
    await page.goto(`${APP}/field-work`);
    await page.getByRole('heading', { name: f.journal.title }).first().waitFor({ timeout: 60_000 });
    await page.waitForLoadState('networkidle');
  };
  /** The journal filtered to one document. */
  const row = async (docNo) => {
    await page.getByPlaceholder(/^axtar: sənəd/).fill(docNo);
    const line = page.locator('tr', { has: page.getByText(docNo, { exact: true }) });
    await line.waitFor();
    return line;
  };
  const pick = async (label, text) => {
    const box = dialog.getByRole('combobox', { name: rx(label) }).last();
    await box.click();
    await box.fill(text);
    await dialog.getByRole('option', { name: new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).first().click();
  };
  const complete = async (docNo) => {
    await open();
    await (await row(docNo)).getByRole('button', { name: f.journal.complete }).click();
    await dialog.getByText(c.factNote).waitFor();
  };
  const press = (name) => dialog.getByRole('button', { name, exact: true }).click();
  /** Saves the completion. A norm another script left on a system task type asks for its reason first (R-27). */
  const submit = async () => {
    await page.waitForTimeout(1200);
    const reason = dialog.getByLabel(c.normReason);
    if ((await reason.count()) && !(await reason.inputValue())) await reason.fill(`norma ${TAG}`);
    await press(c.submit);
  };
  const closed = () => dialog.waitFor({ state: 'hidden', timeout: 20_000 }).then(() => true, () => false);
  const see = async (name, text, where = page) => {
    const ok = await where.getByText(text).first().waitFor().then(() => true, () => false);
    check(`${name}: text`, ok, ok ? null : plain(await page.locator('body').innerText()).slice(-700));
  };
  const last = (part) => sent.findLast((x) => x.path.endsWith(part));
  return { page, dialog, open, row, pick, complete, press, submit, closed, see, last, sent };
}
const run = async (name, body) => {
  step = name;
  expected = [];
  try {
    await body();
  } catch (error) {
    const page = pages.at(-1);
    if (process.env.SHOOMLA_SHOTS) await page.screenshot({ path: `${process.env.SHOOMLA_SHOTS}/${name.replace(/\W+/g, '-')}.png` });
    check(`${name}: step`, false, String(error).split('\n').slice(0, 4).join(' '));
  }
};
const managerRow = async () => (await must('GET', `/roles?${F}`)).find((x) => x.role === 'MANAGER');
const setFinance = async (level) => must('PUT', '/roles/MANAGER/modules/finance', { farmId, level, updatedAt: (await managerRow()).updatedAt });
const setMoney = async (on) => must('PUT', '/roles/MANAGER/modules/finance/toggles/SEE_MONEY', { farmId, on, updatedAt: (await managerRow()).updatedAt });
const seesMoney = (row) => row.toggles.find((x) => x.key === 'SEE_MONEY').on;

const before = await managerRow();
try {
  const O = await session('sahib');
  const planned = [];

  await run('create: two kvartals, one crew', async () => {
    await O.open();
    await O.page.getByRole('button', { name: f.add }).first().click();
    await O.pick(f.plan.category, category.name);
    await O.dialog.getByLabel(f.plan.headcount).fill('3');
    await O.pick('kvartal seçin', product.name);
    await O.pick(f.plan.task, 'Budama');
    await O.press(f.plan.addParcel.replace('{{term}}', 'kvartal').replace('{{Term}}', 'Kvartal'));
    const box = O.dialog.getByRole('combobox', { name: rx('kvartal seçin') }).last();
    await box.click();
    await box.fill(product.name);
    await O.dialog.getByRole('option', { name: new RegExp(product.name) }).last().click();
    await O.pick(f.plan.task, 'Budama');
    await O.page.waitForTimeout(1200);
    await O.press(az.common.actions.save);
    check('create closes the drawer', await O.closed());
    const post2 = O.last('/work-entries');
    same('two lines, one crew of 3', [post2.status, post2.body.entries.length, post2.body.workers[0].headcount], [201, 2, 3]);
    const mine = (await must('GET', `/work-entries?${F}&from=${TODAY}&to=${TODAY}&limit=100`)).filter((x) => P.some((p) => p.id === x.parcelId));
    planned.push(...mine);
    same('the plan costs 3 x 25 ₼, the shares add up to it', [mine[0].wageTotal, mine.reduce((n, x) => n + x.wageShare, 0)], [7_500, 7_500]);
    const text = plain(await (await O.row(mine[0].docNo)).innerText());
    const share = `${(mine[0].wageShare / 100).toFixed(2).replace('.', ',').replace(/,00$/, '')} ₼`;
    check(`F-2 the row shows its share ${share} and the plan's total`, text.includes(share) && text.includes('planın cəmi 75 ₼'), text);
  });

  await run('filter', async () => {
    await O.page.getByPlaceholder(/^axtar: sənəd/).fill('yoxdur-belə');
    await O.see('no match', f.journal.empty);
    await O.page.getByPlaceholder(/^axtar: sənəd/).fill(planned[1].docNo);
    await O.page.locator('tr', { hasText: planned[1].docNo }).waitFor();
    check('search leaves one row', (await O.page.locator('tr', { hasText: planned[0].docNo }).count()) === 0);
    const [one, two] = await Promise.all([1, 2].map((page) => api('GET', `/work-entries?${F}&limit=1&page=${page}`)));
    check('the second page is another row', one.data[0].id !== two.data[0]?.id, one.meta);
  });

  await run('cancel', async () => {
    await O.open();
    await (await O.row(planned[1].docNo)).getByRole('button', { name: new RegExp(f.journal.cancelEntry.replace('{{docNo}}', planned[1].docNo)) }).click();
    await O.dialog.getByRole('textbox').fill(`yağış ${TAG}`);
    await O.press(f.cancel?.submit ?? 'Ləğv et');
    check('cancel closes the dialog', await O.closed());
    const row = await entryOf(planned[1].id);
    same('cancelled with its reason', [row.status, row.cancelReason], ['CANCELLED', `yağış ${TAG}`]);
  });

  await run('complete: material, daily crew, paid', async () => {
    const job = await plan('FERTILIZING');
    const cashBefore = await cash();
    await O.complete(job.docNo);
    await O.dialog.getByLabel(rx(c.actual)).fill('10');
    if ((await O.dialog.getByRole('combobox', { name: rx(c.materialPick) }).count()) === 0) await O.press(c.addMaterial);
    await O.pick(c.materialPick, material.name);
    const line = plain(await O.dialog.innerText());
    const value = await O.dialog.getByRole('combobox', { name: rx(c.materialPick) }).inputValue();
    check('C1 the real batch shows its stock and price', /20 k[gq].*3 ₼/.test(plain(value)) || /20 k[gq][^\n]*3 ₼/.test(line), [value, line.slice(0, 900)]);
    await O.dialog.getByLabel(rx(c.quantity)).fill('5');
    await O.press(c.paid);
    await O.pick(c.assignedBy, boss.name);
    await O.pick(c.paidBy, payer.name);
    await O.submit();
    check('complete closes the form', await O.closed());
    const row = await entryOf(job.id);
    same('F-4 stored as picked', [row.status, row.wageStatus, row.assignedById, row.paidById, row.paidByUser], ['COMPLETED', 'PAID', boss.id, payer.id, true]);
    same('stock 20 - 5 kq', await stockMilli(), 15_000);
    same('cash paid 2 x 25 ₼', cashBefore - (await cash()), 5_000);
    const event = await wageEvent(job);
    same('the wage record', [event?.amount, event?.payment, event?.paidById], [5_000, 'PAID', payer.id]);
  });

  await run('complete: harvest, owed', async () => {
    const job = await plan('HARVEST');
    await O.complete(job.docNo);
    await O.pick(c.variety, sort.name);
    await O.dialog.getByLabel(rx(c.kg.replace(' *', ''))).or(O.dialog.getByPlaceholder(c.kg)).first().fill('120,5');
    await O.press(c.payable);
    await O.pick(c.assignedBy, boss.name);
    await O.submit();
    if (!(await O.closed())) throw new Error(plain(await O.dialog.innerText()).slice(-600));
    const row = await entryOf(job.id);
    same('harvest read back', [row.status, row.actualMilli, row.harvest.map((x) => x.varietyId), Object.values(row.harvest[0]).includes(120_500)], ['COMPLETED', 120_500, [sort.id], true]);
    same('the owed wage', [row.wageStatus, row.paidById, (await wageEvent(job))?.payment], ['PAYABLE', null, 'OWED']);
    check('the debt is on the crew’s account', (await debts()).some((x) => x.open === 5_000), await debts());
  });

  await run('complete: hourly driver', async () => {
    const job = await plan('MOWING', { workers: [{ categoryId: category.id, headcount: 1 }], machineId: machine.id, driverId: driver.id });
    await O.complete(job.docNo);
    await O.see('F-1 the preview without hours is read', f.machine.hoursHintHourly, O.dialog);
    await O.dialog.getByLabel(rx(c.actual)).fill('10');
    await O.press(c.payable);
    await O.pick(c.assignedBy, boss.name);
    await O.submit();
    await O.see('F-13 hours asked for before the save', f.machine.hoursHourly, O.dialog);
    check('nothing was sent', !O.last(`${job.id}/complete`));
    await O.dialog.getByLabel(new RegExp(`Motor-saat — ${machine.name}`)).fill('6,5');
    await O.see('F-13 pay and name of the driver', new RegExp(driver.name), O.dialog);
    await O.submit();
    if (!(await O.closed())) throw new Error(plain(await O.dialog.innerText()).slice(-600));
    const row = await entryOf(job.id);
    same('6,5 h x 8 ₼', [row.status, row.machineHoursMilli, row.driverWage], ['COMPLETED', 6_500, 5_200]);
    await (await O.row(job.docNo)).getByRole('button', { name: f.journal.viewEntry.replace('{{docNo}}', job.docNo) }).click();
    await O.dialog.getByText(f.detail.driverRow, { exact: true }).waitFor();
    await O.page.waitForLoadState('networkidle');
    const shown = plain(await O.dialog.innerText());
    check('F-13 the detail shows the driver’s hours and pay', shown.includes(`${driver.name} · 6,50 m-saat = 52 ₼`), shown.slice(0, 900));
    await O.page.keyboard.press('Escape');
  });

  await run('refused: more than the stock', async () => {
    const job = await plan('FERTILIZING');
    await O.complete(job.docNo);
    expected = [[422, '/complete'], [409, '/complete']];
    await O.dialog.getByLabel(rx(c.actual)).fill('10');
    if ((await O.dialog.getByRole('combobox', { name: rx(c.materialPick) }).count()) === 0) await O.press(c.addMaterial);
    await O.pick(c.materialPick, material.name);
    await O.dialog.getByLabel(rx(c.quantity)).fill('99');
    await O.press(c.payable);
    await O.pick(c.assignedBy, boss.name);
    await O.submit();
    await O.see('over the stock', /çox olmayan sərf yazın/, O.dialog);
    same('stock unchanged, job still planned', [await stockMilli(), (await entryOf(job.id)).status], [15_000, 'PENDING']);
  });

  await run('refused by the server: the person left meanwhile', async () => {
    const gone = await post('/employees', { name: `B3 Gedən ${TAG}`, gender: 'MALE', salary: 50_000 });
    const job = await plan('PRUNING');
    await O.complete(job.docNo);
    expected = [[422, '/complete']];
    await O.dialog.getByLabel(rx(c.actual)).fill('10');
    await O.press(c.payable);
    await O.pick(c.assignedBy, gone.name);
    await must('PATCH', `/employees/${gone.id}`, { farmId, updatedAt: gone.updatedAt, active: false });
    await O.submit();
    await O.see('F-6 the refusal has its text', c.personGone, O.dialog);
    same('nothing is written', (await entryOf(job.id)).status, 'PENDING');
  });

  await run('plan from a recommendation', async () => {
    const task = await post('/agro-tasks', { parcelId: P[0].id, text: `B3 tövsiyə ${TAG}` });
    await O.page.goto(`${APP}/agronomy`);
    const text = O.page.getByText(`B3 tövsiyə ${TAG}`).first();
    await text.waitFor();
    await O.page.locator('article, li, div', { has: text }).filter({ has: O.page.getByRole('button', { name: az.agronomy.card.toWork }) }).last().getByRole('button', { name: az.agronomy.card.toWork }).click();
    await O.dialog.waitFor();
    if (!(await O.dialog.getByLabel(f.plan.headcount).isVisible())) throw new Error('no crew line');
    await O.pick(f.plan.category, category.name);
    await O.dialog.getByLabel(f.plan.headcount).fill('1');
    if (!(await O.dialog.getByRole('combobox', { name: rx(f.plan.task) }).inputValue())) await O.pick(f.plan.task, 'Budama');
    await O.page.waitForTimeout(1200);
    await O.press(az.common.actions.save);
    check('the plan is saved', await O.closed());
    const plan2 = O.last('/work-entries');
    same('F-8 the line names its recommendation', [plan2.status, plan2.body.entries[0].recommendationId], [201, task.id]);
    const linked = JSON.stringify((await must('GET', `/agro-tasks?${F}&limit=100`)).find((x) => x.id === task.id));
    const mine = (await must('GET', `/work-entries?${F}&from=${TODAY}&to=${TODAY}&parcelId=${P[0].id}&limit=100`)).map((x) => x.id);
    check('the recommendation lists the job', mine.some((id) => linked.includes(id)), linked);
  });

  await run('import without a header', async () => {
    await O.open();
    await O.page.getByRole('button', { name: 'İmport' }).click();
    await O.dialog.getByRole('textbox').first().fill(`${TODAY.split('-').reverse().join('.')};Budama;${product.name} bağı · 1-ci kvartal;${category.name};2;4`);
    const toggle = O.dialog.getByRole('switch');
    if ((await toggle.getAttribute('aria-checked')) === 'true') await toggle.click();
    await O.page.waitForTimeout(1500);
    const dry = O.last('/imports/work-entries');
    same('F-11 the first line goes as line 2', [dry.status, dry.body.dryRun, dry.body.rows[0].line], [200, true, 2]);
    console.log('      preview:', plain(await O.dialog.innerText()).replace(/\s+/g, ' ').slice(-400));
    const write = O.dialog.getByRole('button', { name: /^Yaz — 1/ });
    if (await write.isVisible()) {
      await write.click();
      check('import closes', await O.closed());
      same('import written', O.last('/imports/work-entries').status < 300, true);
    }
  });

  await run('role: sees money, may not pay', async () => {
    if (!seesMoney(await managerRow())) await setMoney(true);
    await setFinance('VIEW');
    if (!seesMoney(await managerRow())) await setMoney(true);
    const job = await plan('PRUNING');
    const M = await session('menecer');
    await M.complete(job.docNo);
    await M.see('F-4 the debt is said before the save', c.operatorWage, M.dialog);
    same('no «Verildi», no capital', [await M.dialog.getByRole('button', { name: c.paid }).count(), await M.dialog.getByText(c.capexTitle).count()], [0, 0]);
    await M.dialog.getByLabel(rx(c.actual)).fill('10');
    await M.pick(c.assignedBy, boss.name);
    await M.submit();
    if (!(await M.closed())) throw new Error(plain(await M.dialog.innerText()).slice(-600));
    const row = await entryOf(job.id);
    same('F-4 a debt, read by the Owner', [row.wageStatus, row.paidById, row.assignedById, row.isCapex, (await wageEvent(job))?.payment], ['PAYABLE', null, boss.id, false, 'OWED']);
  });

  await run('role: sees no money; spraying without a material', async () => {
    await setMoney(false);
    const job = await plan('SPRAYING');
    const M = await session('menecer');
    await M.complete(job.docNo);
    await M.see('F-4 the debt is said', c.operatorWage, M.dialog);
    await M.dialog.getByLabel(rx(c.actual)).fill('10');
    await M.dialog.getByText(c.noMaterial, { exact: true }).click();
    await M.dialog.getByPlaceholder(c.noMaterialPlaceholder).or(M.dialog.getByLabel(rx(c.noMaterialPlaceholder))).first().fill(`sifariş ${TAG}`);
    await M.submit();
    if (!(await M.closed())) throw new Error(plain(await M.dialog.innerText()).slice(-600));
    const body = M.last('/complete').body;
    same('no wage key is sent', ['wageStatus', 'assignedById', 'paidById', 'isCapex'].filter((key) => key in body), []);
    same('F-3 one reason under both keys', [body.noMaterialReason, body.agronomyReason], [`sifariş ${TAG}`, `sifariş ${TAG}`]);
    const row = await entryOf(job.id);
    same('stored', [row.status, row.noMaterialReason, row.wageStatus], ['COMPLETED', `sifariş ${TAG}`, 'PAYABLE']);
  });

  // A hand norm of 20 on the run's own task type, 10 done by two heads: 5 a head, below 80 %.
  const belowNorm = async (S, extra = async () => {}) => {
    const own = await post('/task-types', { name: `B3 Norma ${uuid().slice(0, 6)}`, unitId: taskOf('SPRAYING').unitId });
    await must('PUT', `/task-types/${own.id}/norm`, { farmId, normMilli: 20_000 });
    const job = (await post('/work-entries', { businessDate: TODAY, workers: [{ categoryId: category.id, headcount: 2 }], entries: [{ parcelId: P[0].id, taskTypeId: own.id }] })).entries[0];
    await S.complete(job.docNo);
    await S.dialog.getByLabel(rx(c.actual)).fill('10');
    await extra();
    const reason = S.dialog.getByLabel(c.normReason);
    check('the reason is asked before the save', await reason.waitFor().then(() => true, () => false));
    const before = S.sent.filter((x) => x.path.endsWith('/complete')).length;
    await S.press(c.submit);
    await S.page.waitForTimeout(500);
    same('nothing is sent without it', S.sent.filter((x) => x.path.endsWith('/complete')).length, before);
    await reason.fill(`yağış ${TAG}`);
    await S.press(c.submit);
    if (!(await S.closed())) throw new Error(plain(await S.dialog.innerText()).slice(-600));
    const { belowNorm: stored } = await entryOf(job.id);
    same('stored below the norm', [stored?.reason, stored?.source, stored?.medianPerHeadMilli, stored?.perHeadMilli], [`yağış ${TAG}`, 'MANUAL', 20_000, 5_000]);
    const tip = await (await S.row(job.docNo)).locator('[title]', { hasText: f.flags.belowNorm }).first().getAttribute('title');
    check('the journal names a hand norm', tip.includes('əl ilə') && !tip.includes('median'), tip);
  };
  await run('below the norm: the Owner', () =>
    belowNorm(O, async () => {
      await O.press(c.payable);
      await O.pick(c.assignedBy, boss.name);
    }),
  );
  await run('below the norm: a Manager who sees no money', async () => belowNorm(await session('menecer')));

  await run('role: read only', async () => {
    const V = await session('baxis');
    await V.open();
    const line = await V.row(planned[0].docNo);
    same('Baxış: no create, no complete', [await V.page.getByRole('button', { name: f.add }).count(), await line.getByRole('button', { name: f.journal.complete }).count()], [0, 0]);
  });
} finally {
  // The Menecer as found.
  await setFinance(before.modules.finance);
  if (seesMoney(await managerRow()) !== seesMoney(before)) await setMoney(seesMoney(before));
  const now = await managerRow();
  same('the Menecer restored', [now.modules.finance, seesMoney(now)], [before.modules.finance, seesMoney(before)]);
  await browser.close();
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
