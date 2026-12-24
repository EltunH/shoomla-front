// Live run of slice B5b (docs/backend/sync-2026-12/b5.md) through the UI against the local real backend, re-runnable: every run
// makes its own tank, supplier, machine, kvartal and people (tag). Around each write the tank, the cash box, the supplier's
// balance, the machine and the litre debt are read from the API by the Owner and compared to exact values. Exit 1 on a failed
// check, a contract console error, a page error or an API answer >= 400 the step did not expect. The Menecer's «Pul görmək»
// and the period lock are changed for one step each and restored in `finally`.
// Usage: node scripts/parity/backend/live-b5b.mjs [appUrl]   (SHOOMLA_SHOTS=<dir> keeps a picture of a failed step)
import { randomUUID as uuid } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5192';
const V1 = `${APP}/v1`;
const TAG = Date.now().toString(36).slice(-5);
const az = JSON.parse(readFileSync(new URL('../../../src/shared/i18n/locales/az.json', import.meta.url), 'utf8'));
const f = az.fieldWork;
const a = az.agronomy;
const m = az.machinery;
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
const product = await post('/products', { name: `B5 Meyvə ${TAG}`, categoryId: apple.categoryId, unitId: apple.unitId ?? null, lifespanYears: 30 });
const sort = await post('/varieties', { name: `B5 Sort ${TAG}`, productId: product.id });
const newParcel = async () => {
  const parcel = await post('/parcels', {
    ...{ productId: product.id, rowSpacingCm: 400, treeSpacingCm: 200, startPoint: 'B5' },
    ...{ rowGroups: [{ rowCount: 10, lengthCm: 10_000 }] },
  });
  await post('/plantings', {
    ...{ parcelId: parcel.id, varietyId: sort.id, rowRanges: [{ fromRow: 1, toRow: 10 }] },
    ...{ plantDate: '2020-03-01', treeAge: 2, mode: 'RETROSPECTIVE' },
  });
  return parcel;
};
const parcel = await newParcel();
const units = await must('GET', '/units?limit=100');
const boss = await post('/employees', { name: `B5 Usta ${TAG}`, gender: 'MALE', salary: 50_000 });
const supplier = await post('/parties', { name: `B5 Yanacaqçı ${TAG}`, type: 'SUPPLIER' });
const neighbour = await post('/parties', { name: `B5 Qonşu ${TAG}`, type: 'CUSTOMER' });
const types = await must('GET', `/machine-types?${F}&limit=100`);
const typeOf = (machineClass) => types.find((x) => x.machineClass === machineClass).id;
const machine = await post('/machines', { name: `B5 Traktor ${TAG}`, machineClass: 'SELF_PROPELLED', typeId: typeOf('SELF_PROPELLED'), buyPrice: 4_000_000 });
const payer = (await must('GET', `/users/cash-persons?${F}&direction=OUT`))[0];
await post('/cash-operations', { op: 'CASH_IN', businessDate: TODAY, amount: 200_000, receivedById: payer.id, note: `B5 ${TAG}` });
const day = (n) => new Date(Date.parse(TODAY) + n * 86_400_000).toISOString().slice(0, 10);
const TANK = `B5 Çən ${TAG}`;
let tank;

const tankNow = async () => (await must('GET', `/fuel-tanks?${F}&limit=100`)).find((x) => x.name === TANK);
/** Every figure a fuel record can move, read by the Owner: tank, cash box, the supplier's balance, the machine, the litre debt. */
const figures = async () => {
  const row = await tankNow();
  const cash = (await must('GET', '/accounts/cash')).find((x) => x.farmId === farmId).balance;
  const party = await api('GET', `/balances/${supplier.id}?${F}`);
  const card = (await must('GET', `/machines/${machine.id}?${F}`)).figures;
  const debt = (await must('GET', `/fuel/external-debts?${F}&limit=100`)).find((x) => x.partyId === neighbour.id);
  return {
    ...{ left: row.leftMilli, value: row.leftValue, batches: row.batchCount, cash, supplier: party.data?.balance ?? 0 },
    ...{ fuel: card.fuelMilli, fuelValue: card.fuelIssueValue, running: card.runningValue, owed: debt?.openMilli ?? 0, owedValue: debt?.openValue ?? 0 },
  };
};
/** What a step changed: the named differences and nothing else. */
const moved = async (name, before, want) => {
  const now = await figures();
  const got = Object.fromEntries(Object.entries(now).filter(([key, value]) => value !== before[key]).map(([key, value]) => [key, value - before[key]]));
  const sorted = (o) => Object.fromEntries(Object.entries(o).sort());
  same(`${name}: moved`, sorted(got), sorted(want));
  return now;
};
const moves = () => must('GET', `/fuel-moves?${F}&tankId=${tank.id}&limit=100`);
const newest = async () => (await moves())[0];
const buy = (body) => post('/fuel-moves/purchases', { tankId: tank.id, businessDate: TODAY, partyId: supplier.id, assignedById: boss.id, ...body });
const voidMove = (id) => api('POST', `/fuel-moves/${id}/void`, { farmId, reason: `səhv ${TAG}` });
const settings = () => must('GET', `/farm-settings?${F}`);
const setLock = async (lockDate) => must('PUT', '/farm-settings/lock-date', { farmId, lockDate, reason: `B5 canlı ${TAG}`, updatedAt: (await settings()).updatedAt });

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
  const open = async (path) => {
    await page.goto(`${APP}${path}`);
    if (path.startsWith('/machinery')) {
      // The chips' counts are in: the lists are read too.
      await page.getByRole('tab', { name: /· \d/ }).first().waitFor({ timeout: 60_000 });
      return;
    }
    // Not `networkidle`: the shell's /alerts/summary can take longer than a step.
    await page.locator('[data-docno]').first().waitFor({ timeout: 60_000 });
    await page.waitForTimeout(700);
  };
  /** The recommendation's card / the machine's row. */
  const card = (docNo) => page.locator('li', { has: page.locator('[data-docno]', { hasText: docNo }) }).first();
  const textOf = async (where) => plain(await where.innerText()).replace(/\s+/g, ' ');
  const pick = async (label, text) => {
    const box = dialog.getByRole('combobox', { name: rx(label) }).last();
    await box.click();
    await box.fill(text);
    await dialog.getByRole('option', { name: new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).first().click();
  };
  const press = (name) => dialog.getByRole('button', { name, exact: true }).click();
  const closed = () => dialog.waitFor({ state: 'hidden', timeout: 20_000 }).then(() => true, () => false);
  const see = async (name, text, where = page) => {
    const ok = await where.getByText(text).first().waitFor().then(() => true, () => false);
    check(`${name}: text`, ok, ok ? null : plain(await page.locator('body').innerText()).slice(-700));
  };
  const last = (part) => sent.findLast((x) => x.path.endsWith(part));
  return { page, dialog, open, card, textOf, pick, press, closed, see, last, sent };
}
const run = async (name, body) => {
  step = name;
  expected = [];
  try {
    await body();
  } catch (error) {
    if (process.env.SHOOMLA_SHOTS) for (const [i, page] of pages.entries()) await page.screenshot({ path: `${process.env.SHOOMLA_SHOTS}/${name.replace(/\W+/g, '-')}-${i}.png` });
    check(`${name}: step`, false, String(error).split('\n').slice(0, 4).join(' '));
  }
};
const managerRow = async () => (await must('GET', `/roles?${F}`)).find((x) => x.role === 'MANAGER');
const setMoney = async (on) => must('PUT', '/roles/MANAGER/modules/finance/toggles/SEE_MONEY', { farmId, on, updatedAt: (await managerRow()).updatedAt });
const seesMoney = (row) => row.toggles.find((x) => x.key === 'SEE_MONEY').on;

const before = await managerRow();
const lockBefore = (await settings()).lockDate ?? null;
const y = m.fuel;
try {
  const O = await session('sahib');
  const field = (S, label) => S.dialog.locator('select, input').and(S.dialog.getByLabel(rx(label))).first();
  const fuelTab = async (S) => {
    await S.open('/machinery?tab=fuel');
    await S.page.getByText(new RegExp(`${y.journal.title}|${y.noTank.title}`)).first().waitFor({ timeout: 30_000 });
    await S.page.waitForTimeout(700);
  };
  const act = async (S, name) => {
    await S.page.getByRole('button', { name, exact: true }).click();
    await S.dialog.waitFor();
  };
  const tankPick = async (S) => field(S, y.purchase.tank).selectOption(tank.id);
  const cardOf = (S) => S.page.locator('article', { has: S.page.getByRole('heading', { name: TANK }) });
  const line = (S, docNo) => S.page.getByRole('button', { name: new RegExp(`^${docNo}\\s`) });
  const detail = async (S, docNo) => {
    await line(S, docNo).click();
    await S.dialog.getByText(y.detail.author).waitFor();
    const text = await S.textOf(S.dialog);
    await S.press(y.detail.close);
    return text;
  };
  const fillPurchase = async (S, litres, price) => {
    await tankPick(S);
    await field(S, y.purchase.litres).fill(litres);
    await field(S, 'Qiymət').fill(price);
    await S.pick(y.purchase.supplier, supplier.name);
    await S.pick(y.purchase.assignedBy, boss.name);
  };

  await run('tank: create', async () => {
    await fuelTab(O);
    // An orchard without a tank offers its first one in the empty box.
    const none = await O.page.getByRole('button', { name: y.noTank.create }).count();
    await act(O, none ? y.noTank.create : y.actions.tank);
    await field(O, y.tankForm.name).fill(TANK);
    await O.dialog.getByLabel(y.tankForm.capacity).fill('1000');
    await O.dialog.getByLabel(y.tankForm.min).fill('20');
    await O.press(y.tankForm.create);
    check('the form closes', await O.closed());
    tank = await tankNow();
    same('stored', [tank.capacityMilli, tank.minMilli, tank.leftMilli, tank.leftValue, tank.low, tank.recountDue, tank.batches], [1_000_000, 20_000, 0, 0, true, false, []]);
  });
  if (!tank) throw new Error('no tank');
  const start = await figures();

  const made = [];
  await run('purchase: cash', async () => {
    await act(O, y.actions.purchase);
    await fillPurchase(O, '100', '1,20');
    await O.pick(y.purchase.paidBy, payer.name);
    await O.see('the total comes from the preview', /^120\s₼$/, O.dialog);
    const cash = new Intl.NumberFormat('az', { maximumFractionDigits: 2 }).format(start.cash / 100);
    const text = await O.textOf(O.dialog);
    check('the cash box is the backend’s', plain(text).replace(/[ .]/g, '').includes(`qalıq${cash.replace(/[\s.\u00a0]/g, '')}₼`), [cash, text.slice(0, 500)]);
    await O.press(y.purchase.save);
    check('the form closes', await O.closed());
    await moved('cash purchase', start, { left: 100_000, value: 12_000, batches: 1, cash: -12_000 });
    const row = await newest();
    made.push(row);
    same('stored as picked', [row.payMethod, row.amount, row.assignedById, row.paidById, row.paidByUser, row.status], ['CASH', 12_000, boss.id, payer.id, true, 'CONFIRMED']);
    await O.see('the journal has it', /^100 L × 1,20\s₼\/L = 120\s₼/);
    await O.see('the batch box', /^100 L × 1,20\s₼\/L — /, cardOf(O));
  });

  await run('purchase: credit', async () => {
    const from = await figures();
    await act(O, y.actions.purchase);
    await fillPurchase(O, '50', '1,30');
    await field(O, y.purchase.pay).selectOption('CREDIT');
    same('no payer on credit', await O.dialog.getByLabel(rx(y.purchase.paidBy)).count(), 0);
    await O.press(y.purchase.save);
    check('the form closes', await O.closed());
    const row = await newest();
    made.push(row);
    const now = await figures();
    same('the supplier is owed 65 ₼', Math.abs(now.supplier - from.supplier), 6_500);
    await moved('credit purchase', from, { left: 50_000, value: 6_500, batches: 1, supplier: now.supplier - from.supplier });
    check('the detail says credit', (await detail(O, row.docNo)).includes(`${row.docNo} — nisyə`));
  });

  await run('purchase: old record (API; the form has none)', async () => {
    const from = await figures();
    const row = await buy({ litresMilli: 20_000, unitPrice: 100, retro: true, assignedById: undefined });
    made.push(row);
    await moved('old record', from, { left: 20_000, value: 2_000, batches: 1 });
    await fuelTab(O);
    const text = await detail(O, row.docNo);
    check('F-6 the detail says it moves no money', text.includes(plain(y.detail.retro.replace('{{docNo}}', row.docNo))), text);
  });

  await run('void of each purchase', async () => {
    for (const row of made) same(`void ${row.docNo}`, (await voidMove(row.id)).status, 200);
    same('every figure stands where it was', await figures(), start);
    same('a second void', (await voidMove(made[0].id)).status, 409);
    await fuelTab(O);
    for (const row of made) same(`F-6 ${row.docNo} is marked`, await line(O, row.docNo).getByText(y.journal.void, { exact: true }).count(), 1);
    const text = await detail(O, made[0].docNo);
    check('the detail says void and why', text.includes(`${made[0].docNo} — ləğv edilib`) && text.includes(`səhv ${TAG}`), text);
  });

  await run('purchase: overdraft and a locked day', async () => {
    const from = await figures();
    await act(O, y.actions.purchase);
    await fillPurchase(O, '900000', '100');
    await O.pick(y.purchase.paidBy, payer.name);
    await O.see('the block shows before the save', y.purchase.over, O.dialog);
    check('the save waits', await O.dialog.getByRole('button', { name: y.purchase.save }).isDisabled());
    await field(O, y.purchase.litres).fill('10');
    await field(O, 'Qiymət').fill('1');
    await O.dialog.getByText(y.purchase.over).waitFor({ state: 'detached' });
    await field(O, y.purchase.date).fill(day(-60));
    await O.see('a day the box did not cover it on', y.purchase.over, O.dialog);
    await field(O, y.purchase.pay).selectOption('CREDIT');
    await setLock(day(-20));
    try {
      await field(O, y.purchase.date).fill(day(-25));
      await O.page.waitForTimeout(700);
      expected = [[423, '/purchases']];
      await O.press(y.purchase.save);
      await O.see('the locked day is said', /^Dövr bağlıdır \(Demo Bağı\)/);
    } finally {
      await setLock(lockBefore);
    }
    await O.page.reload();
    await moved('nothing written', from, {});
  });

  let cashBuy;
  let creditBuy;
  await run('issue: a machine, over the level, late', async () => {
    cashBuy = await buy({ litresMilli: 100_000, unitPrice: 120, payMethod: 'CASH', paidById: payer.id });
    creditBuy = await buy({ litresMilli: 50_000, unitPrice: 130, payMethod: 'CREDIT' });
    const from = await figures();
    await fuelTab(O);
    await act(O, y.actions.issue);
    await tankPick(O);
    await field(O, y.issue.machine).selectOption(machine.id);
    await field(O, y.purchase.litres).fill('150,5');
    await O.see('over the level is blocked', y.issue.over, O.dialog);
    check('the save waits', await O.dialog.getByRole('button', { name: y.issue.save }).isDisabled());
    const over = await api('POST', '/fuel-moves/issues', { clientUuid: uuid(), farmId, tankId: tank.id, businessDate: TODAY, litresMilli: 150_500, target: 'MACHINE', machineId: machine.id });
    same('the backend refuses it too', [over.status, over.error?.rule], [409, 'R-47']);
    await field(O, y.purchase.litres).fill('30');
    await O.press(y.issue.save);
    check('the form closes', await O.closed());
    const now = await moved('30 L to the machine', from, { left: -30_000, value: -3_600, fuel: 30_000, fuelValue: 3_600, running: 3_600 });

    const season = (await must('GET', `/seasons?${F}&productId=${product.id}&limit=10`)).find((x) => x.status === 'OPEN');
    const closing = await api('POST', `/seasons/${season.id}/close`, { farmId, endOn: day(-1), reason: `B5 ${TAG}` });
    if (closing.status >= 400) throw new Error(`season close ${JSON.stringify([season, closing.error])}`);
    await act(O, y.actions.issue);
    await tankPick(O);
    await O.dialog.getByRole('radio', { name: y.issue.targets.OBJECT }).click();
    await field(O, y.issue.object).fill(`Nasos ${TAG}`);
    await field(O, y.purchase.date).fill(day(-1));
    await field(O, y.purchase.litres).fill('5');
    await O.pick('Kvartal', product.name);
    expected = [[422, '/issues']];
    await O.press(y.issue.save);
    const reason = O.dialog.getByLabel(rx(y.issue.lateReason));
    await reason.waitFor();
    same('F-8 at most 200 characters', await reason.getAttribute('maxlength'), '200');
    await reason.fill(`gec ${TAG}`);
    await O.press(y.issue.save);
    check('the late issue is saved', await O.closed());
    await moved('5 L late', now, { left: -5_000, value: -600 });
    const row = (await moves()).find((x) => x.objectName === `Nasos ${TAG}`);
    same('the reason is stored', row.lateReason, `gec ${TAG}`);
    check('F-6 the detail says it', (await detail(O, row.docNo)).includes(`gec ${TAG}`));
  });

  await run('issue to an outside party and its return', async () => {
    const from = await figures();
    await act(O, y.actions.issue);
    await tankPick(O);
    await O.dialog.getByRole('radio', { name: y.issue.targets.EXTERNAL }).click();
    await O.pick(y.issue.person, neighbour.name);
    await field(O, y.purchase.litres).fill('10');
    await O.press(y.issue.save);
    check('the form closes', await O.closed());
    const lent = await moved('10 L lent', from, { left: -10_000, value: -1_200, owed: 10_000, owedValue: 1_200 });
    await O.page.getByText(neighbour.name, { exact: true }).locator('..').getByRole('button', { name: y.debts.return }).click();
    await tankPick(O);
    await field(O, y.purchase.litres).fill('4');
    await O.press(y.return.save);
    check('the return is saved', await O.closed());
    await moved('4 L back', lent, { left: 4_000, value: 480, batches: 1, owed: -4_000, owedValue: -480 });
  });

  await run('count: shortage, surplus, recount', async () => {
    const from = await figures();
    const left = from.left / 1_000;
    const count = async (fact, why) => {
      // «Fərq» is asked from a route the backend does not have yet (R-1).
      expected = [[404, '/counts/preview']];
      await act(O, y.actions.count);
      await tankPick(O);
      await O.dialog.getByLabel(rx(y.count.fact)).fill(String(fact));
      if (why) {
        check('a difference waits for its reason', await O.dialog.getByRole('button', { name: y.count.save }).isDisabled());
        await O.dialog.getByLabel(rx(y.count.reason)).fill(why);
      }
      await O.page.waitForTimeout(700);
      await O.press(y.count.save);
      check('the form closes', await O.closed());
    };
    await count(left - 5, `buxar ${TAG}`);
    const short = await moved('5 L short', from, { left: -5_000, value: -600 });
    await O.see('the loss is said', new RegExp(`fərq -5 L · itki dəyəri 6\\s₼ · buxar ${TAG}`));
    await count(left - 2, `artıq ${TAG}`);
    const plus = await figures();
    const row = await newest();
    same('3 L surplus is a batch', [plus.left - short.left, plus.batches - short.batches, row.batchMilli, row.takenMilli, plus.value - short.value], [3_000, 1, 3_000, 0, row.batchCost]);
    same('no money moved', [plus.cash, plus.supplier, plus.running], [short.cash, short.supplier, short.running]);
    same('a count is not voided', [(await voidMove(row.id)).error?.rule, (await voidMove((await moves()).find((x) => x.kind === 'ISSUE').id)).error?.rule], ['3.12.5-void', '3.12.5-void']);
    same('a batch taken from is not voided', [(await voidMove(cashBuy.id)).status, (await voidMove(cashBuy.id)).error?.rule], [423, 'R-13']);

    const gone = await voidMove(creditBuy.id);
    same('the untouched credit batch is', gone.status, 200);
    const after = await figures();
    same('its litres, value and debt go', [after.left - plus.left, after.value - plus.value, Math.abs(after.supplier - plus.supplier), after.cash - plus.cash], [-50_000, -6_500, 6_500, 0]);
    same('the supplier is owed what it was at the start', after.supplier, start.supplier);
    same('recountDue', (await tankNow()).recountDue, true);
    await fuelTab(O);
    await O.see('F-6 the tank asks for a new count', y.tank.recount, cardOf(O));
    await count(after.left / 1_000);
    same('a new count clears it', (await tankNow()).recountDue, false);
    await cardOf(O).getByText(y.tank.recount).waitFor({ state: 'detached' });
  });

  await run('tank with records: delete refused', async () => {
    await cardOf(O).getByRole('button', { name: y.tank.delete, exact: true }).click();
    await O.see('the reason', y.tankDelete.used);
    const refused = await api('DELETE', `/fuel-tanks/${tank.id}?${F}&reason=${encodeURIComponent('sınaq')}`);
    same('the backend says the same', [refused.status, refused.error?.rule], [422, '3.12.5-tank-used']);
  });

  await run('role: the Menecer without «Pul görmək»', async () => {
    await setMoney(false);
    const from = await figures();
    const M = await session('menecer');
    await fuelTab(M);
    await M.see('F-4 the value is «—»', 'dəyəri —', cardOf(M));
    const rows = await M.page.getByTitle(y.journal.open).allInnerTexts();
    check('F-4 no figure in the journal', rows.length > 0 && rows.every((text) => !text.includes('₼') || /—\/L = —/.test(plain(text))), rows.filter((text) => text.includes('₼')));
    check('no money on the tab', !/\d\s₼/.test(plain(await M.page.getByRole('main').innerText())), null);
    await act(M, y.actions.purchase);
    same('F-5 only credit', await field(M, y.purchase.pay).locator('option').allInnerTexts(), [y.purchase.pays.CREDIT]);
    await fillPurchase(M, '10', '1,10');
    await M.see('the total of his own typing', /^11\s₼$/, M.dialog);
    await M.press(y.purchase.save);
    check('the credit purchase is saved', await M.closed());
    const body = M.last('/purchases').body;
    same('nothing hidden is sent', [Object.values(body).some((v) => v === null || v === 0), 'paidById' in body, body.payMethod], [false, false, 'CREDIT']);
    const now = await figures();
    same('10 L on credit', [now.left - from.left, now.value - from.value, Math.abs(now.supplier - from.supplier), now.cash], [10_000, 1_100, 1_100, from.cash]);
    await act(M, y.actions.issue);
    await tankPick(M);
    await field(M, y.issue.machine).selectOption(machine.id);
    await field(M, y.purchase.litres).fill('1');
    await M.press(y.issue.save);
    check('F-4 his issue is saved', await M.closed());
    same('once', (await figures()).left, now.left - 1_000);
    same('no delete for him', await cardOf(M).getByRole('button', { name: y.tank.delete, exact: true }).count(), 0);
  });
  await setMoney(seesMoney(before));

  await run('roles: Baxış and the Operator', async () => {
    const V = await session('baxis');
    await fuelTab(V);
    same('Baxış writes nothing', [await V.page.getByRole('button', { name: y.actions.purchase }).count(), await V.page.getByRole('button', { name: y.actions.issue, exact: true }).count(), await cardOf(V).getByRole('button').count()], [0, 0, 0]);
    const P = await session('operator');
    await P.page.goto(`${APP}/machinery?tab=fuel`);
    await P.page.waitForTimeout(3_000);
    same('the Operator has no fuel', [await P.page.getByText(TANK).count(), await P.page.getByRole('button', { name: y.actions.purchase }).count()], [0, 0]);
  });

  await run('B5a: an implement, created', async () => {
    const NAME = `B5 Kotan ${TAG}`;
    await O.open('/machinery?tab=implements');
    await O.page.getByRole('button', { name: m.add.implements }).first().click();
    const box = (label) => O.dialog.getByLabel(rx(label)).first();
    await box(m.form.name).fill(NAME);
    await box(m.form.buyPrice).fill('3000');
    await O.press(m.form.add);
    if (!(await O.closed())) throw new Error(plain(await O.dialog.innerText()).slice(-400));
    const stored = async () => (await must('GET', `/machines?${F}&machineClass=IMPLEMENT&limit=100`)).find((x) => x.name === NAME);
    same('stored', [(await stored()).machineClass, (await stored()).buyPrice], ['IMPLEMENT', 300_000]);
    await O.page.getByRole('button', { name: rx(NAME) }).click();
    await O.page.getByRole('button', { name: m.actions.delete }).waitFor();
    same('no edit on an implement, as the prototype (TX2-20)', await O.page.getByRole('button', { name: m.actions.edit }).count(), 0);
  });

  await run('B5a: recommendation -> plan -> completed from the form', async () => {
    const category = await post('/worker-categories', { name: `B5 Fəhlə ${TAG}`, payType: 'DAILY', rate: 2_500, paySchedule: { everyDays: 7, startOn: '2026-12-01' } });
    const drug = await post('/materials/catalog', { name: `B5 Topaz ${TAG}`, unitId: units.find((x) => x.systemKey === 'LITRE').id, isPreparation: true, phiDays: 0, reiHandDays: 0, reiMachineDays: 0 });
    await post('/purchases', { materialId: drug.id, quantityMilli: 20_000, unitPrice: 300, kind: 'EXPENSE', businessDate: TODAY, retro: true });
    const task = await post('/agro-tasks', { parcelId: parcel.id, target: 'Bit', materials: [{ materialId: drug.id, doseMilli: 1_500, doseUnit: 'L_PER_HA' }], method: 'SPRAY', dueDate: TODAY });
    const now = async () => (await must('GET', `/agro-tasks?${F}&limit=100`)).find((x) => x.id === task.id);
    await O.open('/agronomy');
    await O.card(task.docNo).getByRole('button', { name: a.card.toWork }).click();
    await O.dialog.getByLabel(f.plan.headcount).waitFor();
    await O.pick(f.plan.category, category.name);
    await O.dialog.getByLabel(f.plan.headcount).fill('1');
    await O.page.waitForTimeout(1200);
    await O.press(az.common.actions.save);
    check('the plan is saved', await O.closed());
    const job = (await now()).links[0];
    const c = f.complete;
    await O.page.goto(`${APP}/field-work`);
    await O.page.getByPlaceholder(/^axtar: sənəd/).fill(job.docNo);
    await O.page.locator('tr', { has: O.page.getByText(job.docNo, { exact: true }) }).getByRole('button', { name: f.journal.complete }).click();
    await O.dialog.getByText(c.factNote).waitFor();
    await O.dialog.getByLabel(rx(c.actual)).fill('10');
    if ((await O.dialog.getByRole('combobox', { name: rx(c.materialPick) }).count()) === 0) await O.press(c.addMaterial);
    await O.pick(c.materialPick, drug.name);
    await O.dialog.getByLabel(rx(c.quantity)).fill('0,12');
    await O.page.waitForTimeout(1200);
    await O.press(c.payable);
    await O.pick(c.assignedBy, boss.name);
    await O.press(c.submit);
    if (!(await O.closed())) throw new Error('the form stays');
    const row = await now();
    same('executed, the fact is served', [row.state, row.links[0].status, row.fact[0]?.materials[0]?.usedMilli], ['EXECUTED', 'COMPLETED', 120]);
  });
} finally {
  if (seesMoney(await managerRow()) !== seesMoney(before)) await setMoney(seesMoney(before));
  if (((await settings()).lockDate ?? null) !== lockBefore) await setLock(lockBefore);
  same('the Menecer restored', (await managerRow()).toggles, before.toggles);
  same('the lock restored', (await settings()).lockDate ?? null, lockBefore);
  await browser.close();
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
