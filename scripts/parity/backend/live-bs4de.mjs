// Live run of the backend sync's code review, parts D and E (docs/backend/sync-2026-12/bs1-notes.md), against the local
// real backend: a fuel shortage bought away (D1), an unreadable bulk price (D2), a created role without «Materiallar» at
// the water fact and the completion (E2, E5), a planting edited by two users,
// an accountant at Maliyyə «Baxır» (E1) and one without the money (E3). Every record is the run's own (tag); the
// role and its user are removed at the end.
// Usage: node scripts/parity/backend/live-bs4de.mjs [appUrl]
import { randomUUID as uuid } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5191';
const V1 = `${APP}/v1`;
const TAG = Date.now().toString(36).slice(-5);
const PASSWORD = 'demo1234';
const BACKEND_DIR = process.env.SHOOMLA_BACKEND_DIR ?? 'C:/Users/user/Desktop/Shoomla Backend';
const az = JSON.parse(readFileSync(new URL('../../../src/shared/i18n/locales/az.json', import.meta.url), 'utf8'));
const f = az.fieldWork;
let failed = 0;
const check = (name, ok, got) => {
  if (!ok) failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ` :: ${JSON.stringify(got)}`}`);
};
const same = (name, got, want) => check(name, JSON.stringify(got) === JSON.stringify(want), { got, want });
const rx = (text) => new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

async function call(token, method, path, body) {
  const r = await fetch(V1 + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const j = await r.json().catch(() => null);
  return { status: r.status, data: j?.data, meta: j?.meta, error: j?.error };
}
async function mustAs(token, method, path, body) {
  const r = await call(token, method, path, body);
  if (r.status >= 400) throw new Error(`${method} ${path} -> ${r.status} ${JSON.stringify(r.error)}`);
  return r.data;
}
const signIn = async (email) => (await mustAs(null, 'POST', '/auth/login', { email, password: PASSWORD })).accessToken;
const token = await signIn('sahib.a@shoomla.az');
const must = (...args) => mustAs(token, ...args);
const farmId = (await must('GET', '/farms?limit=100'))[0].id;
const F = `farmId=${farmId}`;
const post = (path, body) => must('POST', path, { clientUuid: uuid(), farmId, ...body });
const TODAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Baku' }).format(new Date());

// ---- the run's own records
const apple = (await must('GET', `/products?${F}&limit=100`)).find((x) => x.systemKey === 'APPLE');
const product = await post('/products', { name: `DE Meyvə ${TAG}`, categoryId: apple.categoryId, unitId: apple.unitId ?? null, lifespanYears: 30 });
const sort = await post('/varieties', { name: `DE Sort ${TAG}`, productId: product.id });
const parcel = await post('/parcels', { productId: product.id, rowSpacingCm: 400, treeSpacingCm: 200, startPoint: 'DE', rowGroups: [{ rowCount: 10, lengthCm: 10_000 }] });
await post('/plantings', { parcelId: parcel.id, varietyId: sort.id, rowRanges: [{ fromRow: 1, toRow: 10 }], plantDate: '2020-03-01', treeAge: 2, mode: 'RETROSPECTIVE' });
const plantingNow = async () => (await must('GET', `/plantings?${F}&parcelId=${parcel.id}&limit=100`))[0];
const boss = await post('/employees', { name: `DE Usta ${TAG}`, gender: 'MALE', salary: 50_000 });
const category = await post('/worker-categories', { name: `DE Fəhlə ${TAG}`, payType: 'DAILY', rate: 2_500, paySchedule: { everyDays: 7, startOn: TODAY } });
const type = (await must('GET', `/machine-types?${F}&limit=100`)).find((x) => x.machineClass === 'SELF_PROPELLED');
const machine = await post('/machines', { name: `DE Traktor ${TAG}`, machineClass: 'SELF_PROPELLED', typeId: type.id, buyPrice: 1_000_000 });
const tank = await post('/fuel-tanks', { name: `DE Çən ${TAG}` });
const buyFuel = (litres) =>
  post('/fuel-moves/purchases', { tankId: tank.id, businessDate: TODAY, litresMilli: litres * 1000, unitPrice: 100, retro: true });
await buyFuel(10);
const litre = (await must('GET', '/units?limit=100')).find((x) => x.systemKey === 'LITRE');
const prep = await post('/materials/catalog', { name: `DE Topaz ${TAG}`, unitId: litre.id, isPreparation: true, phiDays: 0, reiHandDays: 0, reiMachineDays: 0 });
await post('/purchases', { materialId: prep.id, quantityMilli: 20_000, kind: 'EXPENSE', businessDate: TODAY, retro: true });
const tasks = await must('GET', `/task-types?${F}&limit=100`);
const plan = async (key, extra = {}) =>
  (await post('/work-entries', {
    businessDate: TODAY,
    workers: [{ categoryId: category.id, headcount: 1 }],
    entries: [{ parcelId: parcel.id, taskTypeId: tasks.find((x) => x.systemKey === key).id, ...extra }],
  })).entries[0];
const entryOf = (id) => must('GET', `/work-entries/${id}?${F}`);

// ---- the created role: field work «Tam», no «Materiallar»
const backendEnv = (key) =>
  readFileSync(`${BACKEND_DIR}/.env`, 'utf8').split(/\r?\n/).find((line) => line.startsWith(`${key}=`)).slice(key.length + 1);
const platform = (await mustAs(null, 'POST', '/platform/auth/login', { email: backendEnv('SUPER_ADMIN_EMAIL'), password: backendEnv('SUPER_ADMIN_PASSWORD') })).accessToken;
const email = `de.${TAG}@shoomla.az`;
const bookEmail = `de.m.${TAG}@shoomla.az`;
/** The new user's password, through the platform's invite link. */
const invite = async (id) => {
  const orgId = (await must('GET', '/auth/me')).orgId;
  const link = (await mustAs(platform, 'POST', `/platform/organizations/${orgId}/users/${id}/invite-link`)).url;
  await mustAs(null, 'POST', '/auth/reset-password', { token: new URL(link).searchParams.get('token'), password: PASSWORD });
};
let role;
let user;
let accountant;
/** The Mühasib's row on the run's farm: Maliyyə and its money toggle, put back at the end. */
const bookRow = async () => (await must('GET', `/roles?${F}`)).find((x) => x.role === 'ACCOUNTANT');
const togglesOf = (row) => row.toggles.filter((x) => x.module === 'finance').map(({ key, on }) => [key, on]);
const bookBefore = await bookRow();
/** The level, then every toggle: «Baxır» puts «Silə bilər» out too, and going back to «Tam» does not light it again. */
const rights = async (level, toggles) => {
  const put = async (path, body) =>
    must('PUT', `/roles/ACCOUNTANT/modules/finance${path}`, { farmId, ...body, updatedAt: (await bookRow()).updatedAt });
  if ((await bookRow()).modules.finance !== level) await put('', { level });
  for (const [key, on] of toggles)
    if (new Map(togglesOf(await bookRow())).get(key) !== on) await put(`/toggles/${key}`, { on });
};
const browser = await chromium.launch();
const cleanUp = async () => {
  await browser.close();
  if (user) {
    const now = (await must('GET', '/users?limit=100')).find((x) => x.id === user.id);
    await must('PATCH', `/users/${user.id}`, { role: 'VIEWER', customRoleId: null, updatedAt: now.updatedAt });
    await must('POST', `/users/${user.id}/deactivate`);
  }
  await rights(bookBefore.modules.finance, togglesOf(bookBefore));
  const { updatedAt: _now, ...after } = await bookRow();
  const { updatedAt: _then, ...before } = bookBefore;
  same('9.3 the Mühasib row is as it was', after, before);
  if (accountant) await must('POST', `/users/${accountant.id}/deactivate`);
  if (role?.id) await must('DELETE', `/custom-roles/${role.id}`);
  same('9.2 the role is gone', (await must('GET', '/roles')).some((x) => x.customRole?.id === role?.id), false);
};

async function session(as) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, timezoneId: 'Asia/Baku' });
  context.setDefaultTimeout(15_000);
  await context.addInitScript((selection) => {
    localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: 'az' }, version: 1 }));
    localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection }, version: 1 }));
  }, farmId);
  const page = await context.newPage();
  const calls = [];
  const problems = [];
  page.on('response', async (res) => {
    if (!res.url().startsWith(V1)) return;
    const path = res.url().slice(V1.length).split('?')[0];
    const call = { method: res.request().method(), path, status: res.status(), body: res.request().postDataJSON?.() };
    calls.push(call);
    if (res.status() >= 400 && path !== '/auth/refresh') {
      problems.push(`${call.method} ${path.replace(/[0-9a-f-]{36}/, ':id')} ${res.status()}`);
      call.error = (await res.json().catch(() => null))?.error;
    }
  });
  page.on('console', (msg) => msg.text().includes('does not match the contract') && problems.push(msg.text().slice(0, 300)));
  page.on('pageerror', (error) => problems.push(String(error).slice(0, 300)));
  await page.goto(`${APP}/login`);
  await page.locator('input[type=email]').fill(as);
  await page.locator('input[type=password]').fill(PASSWORD);
  await page.locator('button[type=submit]').click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 60_000 });
  const dialog = page.getByRole('dialog').last();
  const line = async (docNo) => {
    await page.goto(`${APP}/field-work`);
    await page.getByPlaceholder(/^axtar: sənəd/).fill(docNo);
    const row = page.locator('tr', { has: page.getByText(docNo, { exact: true }) });
    await row.waitFor();
    return row;
  };
  return {
    page, dialog, calls, problems, line,
    complete: async (docNo) => {
      await (await line(docNo)).getByRole('button', { name: f.journal.complete }).click();
      await dialog.getByText(f.complete.factNote).waitFor();
    },
    detail: async (docNo) => {
      await (await line(docNo)).getByRole('button', { name: f.journal.viewEntry.replace('{{docNo}}', docNo) }).click();
      await dialog.waitFor();
      await page.waitForLoadState('networkidle');
    },
    submit: async () => {
      await page.waitForTimeout(1_200);
      const reason = dialog.getByLabel(f.complete.normReason);
      if ((await reason.count()) && !(await reason.inputValue())) await reason.fill(`norma ${TAG}`);
      await dialog.getByRole('button', { name: f.complete.submit, exact: true }).click();
    },
    closed: () => dialog.waitFor({ state: 'hidden', timeout: 20_000 }).then(() => true, () => false),
    shows: (text) => dialog.getByText(text).first().waitFor().then(() => true, () => false),
    pick: async (label, text) => {
      const box = dialog.getByRole('combobox', { name: rx(label) }).last();
      await box.click();
      await box.fill(text);
      await dialog.getByRole('option', { name: rx(text) }).first().click();
    },
  };
}
const step = async (name, body) => {
  try {
    await body();
  } catch (error) {
    check(`${name}: the step stopped`, false, String(error).split('\n').slice(0, 5).join(' | '));
  }
};

try {
  const O = await session('sahib.a@shoomla.az');

  /** The tank is asked for only when the orchard has more than one. */
  const pickTank = async () => {
    await O.dialog.getByLabel(rx(f.machine.fuel)).waitFor();
    const box = O.dialog.getByLabel(f.machine.tank, { exact: true });
    if (await box.count()) await box.selectOption(tank.id);
  };
  await step('1', async () => {
    const job = await plan('MOWING', { machineId: machine.id });
    await O.complete(job.docNo);
    await O.dialog.getByLabel(rx(f.complete.actual)).fill('10');
    await O.dialog.getByRole('button', { name: f.complete.payable, exact: true }).click();
    await O.pick(f.complete.assignedBy, boss.name);
    await pickTank();
    const litres = O.dialog.getByLabel(rx(f.machine.fuel));
    await litres.fill('50');
    check('1.1 D1: 50 L of 10 L: the shortage is said', await O.shows(f.machine.fuelOver));
    await O.submit();
    await O.page.waitForTimeout(1_500);
    const sent = () => O.calls.filter((x) => x.path === `/work-entries/${job.id}/complete`);
    same('1.2 the save asks the backend, which refuses it', sent().map((x) => [x.status, x.error?.rule]), [[409, 'R-47']]);
    check('1.3 the reason is on the field', await O.shows(f.machine.fuelOver));
    await buyFuel(100);
    await O.submit();
    check('1.4 fuel bought meanwhile: the same form saves', await O.closed(), await O.dialog.innerText().catch(() => ''));
    const row = await entryOf(job.id);
    same('1.5 stored with its 50 L', [row.status, sent().at(-1)?.body?.fuel?.litresMilli], ['COMPLETED', 50_000]);

    const second = await plan('MOWING', { machineId: machine.id });
    await O.complete(second.docNo);
    await pickTank();
    const again = O.dialog.getByLabel(rx(f.machine.fuel));
    await again.fill('80');
    check('1.6 80 L of 60 L: short', await O.shows(f.machine.fuelOver));
    await again.fill('5');
    await O.dialog.getByText(f.machine.fuelOver).waitFor({ state: 'detached' });
    // The 5 L asked about too (the preview waits for a pause in the typing).
    await O.page.waitForTimeout(1_500);
    await buyFuel(100);
    await again.fill('80');
    await O.page.waitForTimeout(2_000);
    same('1.7 the same 80 L typed again after a purchase: no shortage', await O.dialog.getByText(f.machine.fuelOver).count(), 0);
    O.problems.splice(0, O.problems.length, ...O.problems.filter((x) => x !== 'POST /work-entries/:id/complete 409'));
  });

  await step('2', async () => {
    const m = az.materials;
    await O.page.goto(`${APP}/materials`);
    await O.page.getByRole('button', { name: m.stock.bulkPriceButton }).click();
    const input = O.dialog.getByRole('textbox', { name: rx(prep.name) });
    const writes = () => O.calls.filter((x) => x.path === '/price-overrides');
    for (const wrong of ['1 200', '2,5₼', '0,004']) {
      await input.fill(wrong);
      const save = O.dialog.getByRole('button', { name: m.bulkPrice.save, exact: true });
      if (await save.isEnabled()) await save.click();
      await O.page.waitForTimeout(700);
      same(`2.1 D2 «${wrong}»: an error on the field, nothing sent, the dialog stays`, [await input.getAttribute('aria-invalid'), await O.dialog.getByRole('alert').count(), writes().length], ['true', 1, 0]);
    }
    await input.fill('2,5');
    await O.dialog.getByRole('button', { name: m.bulkPrice.save, exact: true }).click();
    check('2.2 a readable price saves', await O.closed());
    same('2.3 what was sent', writes().map((x) => [x.status, x.body.items.map((item) => item.unitPrice)]), [[201, [250]]]);
  });

  await step('3', async () => {
    const water = await plan('FERTIGATION');
    await must('POST', `/work-entries/${water.id}/complete`, {
      ...{ farmId, wageStatus: 'PAYABLE', assignedById: boss.id, actualMilli: 10_000, solutionMilli: 100_000 },
      ...{ waterHoursMilli: 1_000, waterLakeId: null, materials: [{ materialId: prep.id, quantityMilli: 100 }] },
    });
    const spray = await plan('SPRAYING');
    const fert = await plan('FERTIGATION');

    role = (await must('POST', '/custom-roles', { clientUuid: uuid(), name: `DE Rol ${TAG}`, baseRole: 'VIEWER' })).customRole;
    const setLevel = async (module, level) => {
      const now = (await must('GET', `/roles?${F}`)).find((x) => x.role === role.id);
      await must('PUT', `/roles/${role.id}/modules/${module}`, { farmId, level, updatedAt: now.updatedAt });
    };
    await setLevel('fieldWork', 'FULL');
    await setLevel('materials', 'NONE');
    user = await must('POST', '/users', { clientUuid: uuid(), name: `DE İstifadəçi ${TAG}`, email, role: 'VIEWER', customRoleId: role.id, scope: { allFarms: false, farmIds: [farmId] } });
    await invite(user.id);
    const own = await signIn(email);

    const C = await session(email);
    await O.detail(water.docNo);
    const correct = (who) => who.dialog.getByRole('button', { name: f.water.correct }).count();
    same('3.1 E2: the Sahib corrects the water fact', await correct(O), 1);
    await C.detail(water.docNo);
    same('3.2 E2: the created role has no such button', await correct(C), 0);
    const put = await call(own, 'PUT', `/work-entries/${water.id}/water`, { farmId, waterHoursMilli: 2_000, waterLakeId: null, reason: `su ${TAG}` });
    same('3.3 the backend would refuse it', [put.status, put.error?.code], [403, 'FORBIDDEN_SCOPE']);

    await C.complete(fert.docNo);
    check('3.4 E5: fertigation says who can finish it', await C.shows(f.complete.fertSysNoRight), await C.dialog.innerText());
    await C.complete(spray.docNo);
    check('3.5 E5: the material part says why it is empty', await C.shows(f.complete.materialNoRight), await C.dialog.innerText());
    await C.dialog.getByRole('checkbox', { name: f.complete.noMaterial }).check();
    await C.dialog.getByPlaceholder(f.complete.noMaterialPlaceholder).fill(`canlı ${TAG}`);
    await C.dialog.getByLabel(rx(f.complete.actual)).fill('10');
    await C.pick(f.complete.assignedBy, boss.name);
    await C.submit();
    check('3.6 «Materialsız tamamla» finishes it', await C.closed(), await C.dialog.innerText().catch(() => ''));
    same('3.7 stored', (await entryOf(spray.id)).status, 'COMPLETED');
    same('3.8 no batches asked for', C.calls.filter((x) => x.path.startsWith('/materials/batches')).length, 0);
    same('3.9 the role met no refusal, contract gap or page error', C.problems, []);
  });

  await step('4', async () => {
    const p = az.plantings;
    await O.page.goto(`${APP}/plantings?parcel=${parcel.id}`);
    await O.page.getByRole('button', { name: rx(sort.name) }).first().click();
    await O.page.getByRole('button', { name: p.card.edit, exact: true }).click();
    await O.dialog.getByLabel(p.drawer.treeAge).waitFor();
    const first = await plantingNow();
    const manager = await signIn('menecer.a@shoomla.az');
    await mustAs(manager, 'PATCH', `/plantings/${first.id}`, { farmId, treeAge: 5, updatedAt: first.updatedAt });
    await O.dialog.getByRole('button', { name: p.drawer.save, exact: true }).click();
    const said = await O.page.getByText(az.common.errors.stale).first().waitFor().then(() => true, () => false);
    check('4.1 the older edit is refused in words', said, O.calls.slice(-3));
    // The refusal reads the plantings again: the second press used to send the new lock and overwrite the other edit.
    await O.page.waitForLoadState('networkidle');
    await O.dialog.getByRole('button', { name: p.drawer.save, exact: true }).click();
    await O.page.waitForTimeout(2_000);
    const sent = O.calls.filter((x) => x.method === 'PATCH' && x.path === `/plantings/${first.id}`);
    same('4.2 pressed again: refused again, the lock is the opened form`s', sent.map((x) => [x.status, x.body.updatedAt]), [[409, first.updatedAt], [409, first.updatedAt]]);
    same('4.3 the Menecer`s age stands', (await plantingNow()).treeAge, 5);
    O.problems.splice(0, O.problems.length, ...O.problems.filter((x) => x !== 'PATCH /plantings/:id 409'));
  });
  await step('5', async () => {
    const n = az.finance;
    const persons = (direction) => must('GET', `/users/cash-persons?${F}&direction=${direction}`);
    const receiver = (await persons('IN'))[0];
    const payer = (await persons('OUT'))[0];
    const spend = (await must('GET', `/fin-categories?${F}&limit=100`)).find((x) => x.type === 'EXPENSE' && x.active);
    const cashIn = await post('/cash-operations', { op: 'CASH_IN', businessDate: TODAY, amount: 50_000, receivedById: receiver.id, note: `DE ${TAG}` });
    const paid = await post('/finance/events', { kind: 'EXPENSE', businessDate: TODAY, categoryId: spend.id, amount: 1_200, payment: 'PAID', assignedById: boss.id, paidById: payer.id });

    accountant = await must('POST', '/users', { clientUuid: uuid(), name: `DE Mühasib ${TAG}`, email: bookEmail, role: 'ACCOUNTANT', scope: { allFarms: false, farmIds: [farmId] } });
    await invite(accountant.id);
    await rights('VIEW', []);
    const own = await signIn(bookEmail);
    const pending = await call(own, 'GET', `/finance/salaries/pending?${F}`);
    same('5.1 E1: at «Baxır» the backend refuses the salaries', [pending.status, pending.error?.code], [403, 'FORBIDDEN_SCOPE']);
    const B = await session(bookEmail);
    const cash = async (who) => {
      await who.page.goto(`${APP}/finance?tab=cash`);
      await who.page.getByText(n.cashbook.title, { exact: true }).first().waitFor();
      await who.page.waitForLoadState('networkidle');
    };
    await cash(B);
    same('5.2 E1: «Bu gün» does not ask for them', B.calls.filter((x) => x.path.startsWith('/finance/salaries')).length, 0);
    same('5.3 E1: nothing failed on the page', [B.problems, await B.page.getByRole('button', { name: az.common.actions.retry }).count()], [[], 0]);

    await rights('FULL', [...togglesOf(bookBefore).filter(([key]) => key !== 'SEE_MONEY'), ['SEE_MONEY', false]]);
    const M = await session(bookEmail);
    const buttons = async (who, docNo) =>
      (await who.page.locator('main button[aria-label]').evaluateAll((all) => all.map((x) => x.getAttribute('aria-label')))).filter((x) => x.includes(docNo) && /ləğv/i.test(x)).length;
    await cash(O);
    same('5.4 E3: the Sahib may void the money that came in', await buttons(O, cashIn.docNo), 1);
    await cash(M);
    same('5.5 E3: without the money: not the money in', await buttons(M, cashIn.docNo), 0);
    const cancel = (path) => call(own2, 'POST', path, { farmId, reason: `DE ${TAG}` });
    const own2 = await signIn(bookEmail);
    const refused = await cancel(`/cash-operations/${cashIn.id}/cancel`);
    same('5.6 the backend would refuse it', [refused.status, refused.error?.code], [403, 'FORBIDDEN_SCOPE']);
    await M.page.goto(`${APP}/finance?tab=opex`);
    await M.page.getByText(paid.docNo).first().waitFor();
    same('5.7 E3: a plain paid expense stays voidable', await buttons(M, paid.docNo), 1);
    same('5.8 the backend takes that void', (await cancel(`/finance/events/${paid.id}/cancel`)).status < 300, true);
    same('5.9 the accountant met no refusal, contract gap or page error', M.problems, []);
    await must('POST', `/cash-operations/${cashIn.id}/cancel`, { farmId, reason: `DE ${TAG}` });
  });
  same('9.1 the Sahib met no other refusal, contract gap or page error', O.problems, []);
} finally {
  await cleanUp();
}
console.log(failed ? `${failed} FAILED` : 'ALL PASS');
process.exit(failed ? 1 : 0);
