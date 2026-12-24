// Live run of slice B5a (docs/backend/sync-2026-12/b5.md) through the UI against the local real backend, re-runnable: every run
// makes its own kvartal, staff, preparations, recommendations and machines (tag). After each write the value is read back from
// the API by the Owner. Exit 1 on a failed check, a contract console error, a page error or an API answer >= 400 the step did
// not expect. The Menecer's field-work right is changed for one step and restored in `finally`.
// Usage: node scripts/parity/backend/live-b5a.mjs [appUrl]   (SHOOMLA_SHOTS=<dir> keeps a picture of a failed step)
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
const tasks = await must('GET', `/task-types?${F}&limit=100`);
const taskOf = (key) => tasks.find((x) => x.systemKey === key);
const category = await post('/worker-categories', { name: `B5 Fəhlə ${TAG}`, payType: 'DAILY', rate: 2_500, paySchedule: { everyDays: 7, startOn: '2026-12-01' } });
const boss = await post('/employees', { name: `B5 Usta ${TAG}`, gender: 'MALE', salary: 50_000 });
const driver = await post('/employees', { name: `B5 Sürücü ${TAG}`, gender: 'MALE', isDriver: true, payMode: 'HOURLY', hourRate: 800 });
const units = await must('GET', '/units?limit=100');
const unit = (key) => units.find((x) => x.systemKey === key);
const litre = await post('/materials/catalog', { name: `B5 Topaz ${TAG}`, unitId: unit('LITRE').id, isPreparation: true, phiDays: 0, reiHandDays: 0, reiMachineDays: 0 });
const kilo = await post('/materials/catalog', { name: `B5 Bordo ${TAG}`, unitId: unit('KILOGRAM').id, isPreparation: true, phiDays: 0, reiHandDays: 0, reiMachineDays: 0 });
const payer = (await must('GET', `/users/cash-persons?${F}&direction=OUT`))[0];
await post('/cash-operations', { op: 'CASH_IN', businessDate: TODAY, amount: 100_000, receivedById: payer.id, note: `B5 ${TAG}` });
await post('/purchases', { materialId: litre.id, quantityMilli: 20_000, unitPrice: 300, kind: 'EXPENSE', businessDate: TODAY, retro: true });
const day = (n) => new Date(Date.parse(TODAY) + n * 86_400_000).toISOString().slice(0, 10);
const shown = (iso) => iso.split('-').reverse().join('.');

/** The recommendation as the API answers it (every page read). */
const agro = async (find) => {
  for (let page = 1; ; page += 1) {
    const r = await api('GET', `/agro-tasks?${F}&limit=100&page=${page}`);
    const row = r.data.find(find);
    if (row || page * 100 >= r.meta.total) return row;
  }
};
const byId = (id) => agro((x) => x.id === id);
const plan = async (key, entry = {}) =>
  (await post('/work-entries', { businessDate: TODAY, workers: [{ categoryId: category.id, headcount: 1 }], entries: [{ parcelId: parcel.id, taskTypeId: (typeof key === 'string' ? taskOf(key) : key).id, ...entry }] })).entries[0];
const complete = (id, body) => must('POST', `/work-entries/${id}/complete`, { farmId, wageStatus: 'PAYABLE', assignedById: boss.id, ...body });
const machineOf = (id) => must('GET', `/machines/${id}?${F}`);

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
    const page = pages.at(-1);
    if (process.env.SHOOMLA_SHOTS) await page.screenshot({ path: `${process.env.SHOOMLA_SHOTS}/${name.replace(/\W+/g, '-')}.png` });
    check(`${name}: step`, false, String(error).split('\n').slice(0, 4).join(' '));
  }
};
const managerRow = async () => (await must('GET', `/roles?${F}`)).find((x) => x.role === 'MANAGER');
const setModule = async (name, level) => must('PUT', `/roles/MANAGER/modules/${name}`, { farmId, level, updatedAt: (await managerRow()).updatedAt });

const before = await managerRow();
const TARGET = `B5 Hədəf ${TAG}`;
let one; // the Agronomist's recommendation
let old; // executed, then repeated
try {
  const A = await session('aqronom');
  const form = async () => {
    await A.open('/agronomy');
    await A.page.getByRole('button', { name: a.add }).click();
    await field(a.form.preparation).locator(`option[value="${kilo.id}"]`).waitFor({ state: 'attached' });
    await field('Kvartal').locator(`option[value="${parcel.id}"]`).waitFor({ state: 'attached' });
  };
  const field = (label) =>
    A.dialog.locator('select, input').and(A.dialog.getByLabel(rx(label))).first();

  await run('F-1 the list opens on the Agronomist', async () => {
    await A.open('/agronomy');
    check('cards are shown', (await A.page.locator('[data-docno]').count()) > 0);
    const real = await api('GET', `/agro-tasks?${F}&limit=1`);
    await A.see('the open count is the backend’s', a.openCount.replace('{{n}}', String(real.meta.openCount)));
    const two = await api('GET', `/agro-tasks?${F}&limit=1&page=2`);
    check('the second page is another row', two.data.length === 0 || two.data[0].id !== real.data[0].id, two.meta);
  });

  await run('F-2 create: refusals at their fields, then saved', async () => {
    await form();
    await field('Kvartal').selectOption(parcel.id);
    await field(a.form.target).selectOption('__other');
    await A.dialog.getByLabel(a.form.otherLabel).fill(TARGET);
    await field(a.form.preparation).selectOption(kilo.id);
    await A.dialog.getByLabel(a.form.unit).selectOption('L_PER_HA');
    await A.dialog.getByLabel(a.form.dose, { exact: true }).fill('0,1234');
    await A.see('four decimals', a.form.doseInvalid, A.dialog);
    await A.dialog.getByLabel(a.form.dose, { exact: true }).fill('1,125');
    await field(a.form.due).fill(day(-1));
    await A.see('a past day', a.form.duePast, A.dialog);
    same('the save waits', await A.dialog.getByRole('button', { name: a.form.submit }).getAttribute('aria-disabled'), 'true');
    await field(a.form.due).fill(day(3));
    expected = [[422, '/agro-tasks']];
    await A.press(a.form.submit);
    await A.see('the unit of another family', a.form.unitRefused, A.dialog);
    expected = [];
    await A.dialog.getByLabel(a.form.unit).selectOption('KG_PER_HA');
    same('the refusal goes with the change', await A.dialog.getByText(a.form.unitRefused).count(), 0);
    await A.dialog.getByLabel(a.form.note).fill('səhər');
    await A.press(a.form.submit);
    check('create closes the form', await A.closed());
    one = await agro((x) => x.target === TARGET);
    same('stored as typed', [one.parcelId, one.text, one.materials, one.method, one.dueDate, one.state, one.targetKey], [parcel.id, 'səhər', [{ materialId: kilo.id, name: kilo.name, doseMilli: 1_125, doseUnit: 'KG_PER_HA' }], 'SPRAY', day(3), 'OPEN', null]);
    const text = await A.textOf(A.card(one.docNo));
    check('the card shows the dose and the target', text.includes(`${kilo.name} 1,125 kq/ha`) && text.includes(TARGET) && text.includes(shown(day(3))), text);
    check('the new target joins the list', (await must('GET', `/agro-targets?${F}`)).some((x) => x.name === TARGET));
    same('the Agronomist does not execute', [await A.card(one.docNo).getByRole('button', { name: a.card.toWork }).count(), await A.card(one.docNo).getByRole('button', { name: a.card.done, exact: true }).count()], [0, 0]);
  });

  await run('search', async () => {
    const box = A.page.getByLabel(a.search.placeholder);
    await box.fill(TARGET.toUpperCase());
    await A.page.waitForTimeout(400);
    same('one card', await A.page.locator('[data-docno]').allInnerTexts(), [one.docNo]);
    await box.fill('yoxdur-belə');
    await A.see('no match', a.search.none);
  });

  const O = await session('sahib');
  await run('done: closed with a note', async () => {
    await O.open('/agronomy');
    await O.card(one.docNo).getByRole('button', { name: a.card.done, exact: true }).click();
    await O.dialog.getByLabel(a.done.note).fill(`bitdi ${TAG}`);
    await O.press(a.done.confirm);
    check('the dialog closes', await O.closed());
    const row = await byId(one.id);
    same('closed', [row.status, row.state, row.doneNote], ['DONE', 'DONE', `bitdi ${TAG}`]);
  });

  await run('done meanwhile: said, the list is read again', async () => {
    const two = await post('/agro-tasks', { text: `B5 mətn ${TAG}` });
    await O.open('/agronomy');
    await O.card(two.docNo).getByRole('button', { name: a.card.done, exact: true }).click();
    await must('POST', `/agro-tasks/${two.id}/done`, { farmId });
    expected = [[409, '/done']];
    await O.press(a.done.confirm);
    await O.see('stale', a.done.stale);
    await O.card(two.docNo).getByText(/görülüb —/).waitFor();
  });

  /** A recommendation carried out: the plan from its card (UI), the job completed (API; its form is B3's). */
  const carriedOut = async (name) => {
    const task = await post('/agro-tasks', { parcelId: parcel.id, target: name, materials: [{ materialId: litre.id, doseMilli: 1_500, doseUnit: 'L_PER_HA' }], method: 'SPRAY', dueDate: TODAY });
    await O.open('/agronomy');
    await O.card(task.docNo).getByRole('button', { name: a.card.toWork }).click();
    await O.dialog.getByLabel(f.plan.headcount).waitFor();
    await O.pick(f.plan.category, category.name);
    await O.dialog.getByLabel(f.plan.headcount).fill('1');
    await O.page.waitForTimeout(1200);
    await O.press(az.common.actions.save);
    check('the plan is saved', await O.closed());
    const inWork = await byId(task.id);
    same('planned: in work, one link', [inWork.state, inWork.links.length, inWork.links[0]?.status], ['IN_WORK', 1, 'PENDING']);
    await complete(inWork.links[0].workEntryId, { actualMilli: 10_000, materials: [{ materialId: litre.id, quantityMilli: 1_000 }], solutionMilli: 100_000, doseReason: `doza ${TAG}` });
    const row = await byId(task.id);
    same('completed: executed, the fact is served', [row.state, row.links[0].status, row.fact[0]?.materials[0]?.usedMilli, row.fact[0]?.materials[0]?.unitKey], ['EXECUTED', 'COMPLETED', 1_000, 'LITRE']);
    return row;
  };

  await run('recommendation -> plan -> completed -> «Təsirli oldu»', async () => {
    const row = await carriedOut('Bit');
    await A.open(`/agronomy?q=${row.docNo}`);
    const text = await A.textOf(A.card(row.docNo));
    console.log('      card:', text);
    check('the card says done and what was used', text.includes(a.state.EXECUTED) && text.includes(row.links[0].docNo) && /Fakt: .* 1 L/.test(text), text);
    await A.card(row.docNo).getByRole('button', { name: a.card.effective }).click();
    await A.card(row.docNo).getByText(/Nəticə: təsirli oldu/).waitFor();
    same('the evaluation is stored', (await byId(row.id)).evaluation?.result, 'EFFECTIVE');
  });

  await run('«Təkrar lazımdır»', async () => {
    old = await carriedOut(TARGET);
    await A.open(`/agronomy?q=${old.docNo}`);
    await A.card(old.docNo).getByRole('button', { name: a.card.repeat }).click();
    await A.dialog.getByLabel(a.form.dose, { exact: true }).waitFor();
    await A.dialog.locator('button:not([aria-disabled=true])', { hasText: a.form.submit }).waitFor();
    same('D-1 the orchard is fixed, the dose is back', [await field(a.form.farm).isDisabled(), await A.dialog.getByLabel(a.form.dose, { exact: true }).inputValue()], [true, '1,5']);
    await A.press(a.form.submit);
    check('the repeat is saved', await A.closed());
    const judged = await byId(old.id);
    const again = await agro((x) => x.docNo === judged.evaluation?.repeatDocNo);
    same('judged REPEAT, the new one is open', [judged.evaluation?.result, again?.state, again?.target, again?.materials[0].doseMilli, again?.text], ['REPEAT', 'OPEN', TARGET, 1_500, `Təkrar: ${old.docNo}`]);
    await A.card(old.docNo).getByText(new RegExp(`təkrar lazımdır → ${again.docNo}`)).waitFor();
  });

  await run('F-11 the observation feed', async () => {
    const look = tasks.find((x) => !x.unitId && x.active !== false);
    if (!look) throw new Error('no task type without a unit');
    const job = await plan(look);
    await complete(job.id, { note: `müşahidə ${TAG}`, outcome: 'COMPLETED' });
    A.sent.length = 0;
    const reads = [];
    A.page.on('request', (req) => req.url().includes('observation=') && reads.push(new URL(req.url()).search));
    await A.open('/agronomy');
    await A.see('the result is in the feed', new RegExp(`müşahidə ${TAG}`));
    same('one read', [new Set(reads).size, reads[0]?.includes('status=COMPLETED&status=PARTIAL')], [1, true]);
  });

  // ---- machines
  const NAME = `B5 Belarus ${TAG}`;
  let machine;
  const rowOf = (S, name) => S.page.getByRole('button', { name: rx(name) });
  await run('machine: create', async () => {
    await O.open('/machinery');
    await O.page.getByRole('button', { name: m.add.machines }).first().click();
    const box = (label) => O.dialog.getByLabel(rx(label)).first();
    await box(m.form.name).fill(NAME);
    await box(m.form.buyPrice).fill('45000,50');
    await box(m.form.baseHours).fill('100,5');
    await box(m.form.nextService).fill('120');
    console.log('      type:', await box(m.form.type).locator('option:checked').innerText());
    await O.press(m.form.add);
    if (!(await O.closed())) throw new Error(plain(await O.dialog.innerText()).slice(-500));
    machine = (await must('GET', `/machines?${F}&limit=100`)).find((x) => x.name === NAME);
    same('stored', [machine.buyPrice, machine.baseHoursMilli, machine.nextServiceMilli, machine.lifeYears], [4_500_050, 100_500, 120_000, 10]);
  });

  await run('machine: edit', async () => {
    await rowOf(O, NAME).click();
    await O.page.getByRole('button', { name: m.actions.edit }).click();
    await O.dialog.getByLabel(rx(m.form.fuelNorm)).first().fill('7,5');
    await O.press(m.form.save);
    check('edit closes', await O.closed());
    same('stored', (await machineOf(machine.id)).fuelNormMilli, 7_500);
  });

  await run('machine: service record', async () => {
    await O.page.getByRole('button', { name: m.actions.service }).click();
    await O.dialog.getByLabel(rx(m.service.note)).fill(`yağ ${TAG}`);
    await O.dialog.getByLabel(rx(m.service.nextField)).fill('90');
    check('a target below the counter is refused before the save', await O.dialog.getByRole('alert').isVisible());
    await O.dialog.getByLabel(rx(m.service.nextField)).fill('350');
    await O.press(m.service.save);
    check('service closes', await O.closed());
    const [line] = await must('GET', `/machines/${machine.id}/services?${F}`);
    same('stored', [line.note, line.atHoursMilli, line.nextServiceMilli, (await machineOf(machine.id)).nextServiceMilli], [`yağ ${TAG}`, 100_500, 350_000, 350_000]);
    await O.page.getByRole('tab', { name: m.detailTabs.service }).click();
    await O.see('the line is shown', `yağ ${TAG}`);
  });

  await run('machine: history', async () => {
    const job = await plan('MOWING', { machineId: machine.id, driverId: driver.id });
    await complete(job.id, { actualMilli: 10_000, machineHoursMilli: 6_500 });
    await O.open('/machinery');
    await rowOf(O, NAME).click();
    await O.page.getByRole('table', { name: m.detailTabs.history }).waitFor();
    const text = plain(await O.page.getByRole('region', { name: NAME }).innerText());
    check('the job, its hours and the sum', text.includes(job.docNo) && text.includes('6,5 saat') && text.includes('1 iş · 6,5 saat'), text);
    same('the counter moved', (await machineOf(machine.id)).figures.counterMilli, 107_000);
  });

  await run('role: the Menecer without field work', async () => {
    await setModule('fieldWork', 'NONE');
    const M = await session('menecer');
    await M.open('/machinery');
    expected = [[403, '/work-entries']];
    await rowOf(M, NAME).click();
    await M.see('F-7 the history says which right is missing', m.history.noAccess);
    same('no delete for the Menecer', await M.page.getByRole('button', { name: m.actions.delete }).count(), 0);
    await M.open(`/agronomy?q=${old.docNo}`);
    const text = await M.textOf(M.card(old.docNo));
    check('F-3 a card without its work keys is shown', text.includes(old.docNo) && !text.includes('Fakt:'), text);
  });
  if ((await managerRow()).modules.fieldWork !== before.modules.fieldWork) await setModule('fieldWork', before.modules.fieldWork);

  await run('role: read only', async () => {
    const V = await session('baxis');
    await V.open('/agronomy');
    same('Baxış writes no recommendation', [await V.page.getByRole('button', { name: a.add }).count(), await V.page.getByRole('button', { name: a.card.toWork }).count()], [0, 0]);
    await V.open('/machinery');
    await rowOf(V, NAME).click();
    await V.page.getByRole('region', { name: NAME }).waitFor();
    same('Baxış writes no machine', [await V.page.getByRole('button', { name: m.add.machines }).count(), await V.page.getByRole('button', { name: m.actions.edit }).count(), await V.page.getByRole('button', { name: m.actions.delete }).count()], [0, 0, 0]);
  });

  await run('machine: delete', async () => {
    await O.page.getByRole('button', { name: m.actions.delete }).click();
    await O.dialog.getByLabel(m.delete.reason).fill('ab');
    check('a short reason waits', await O.dialog.getByRole('button', { name: m.delete.confirm, exact: true }).isDisabled());
    await O.dialog.getByLabel(m.delete.reason).fill(`səhv ${TAG}`);
    await O.press(m.delete.confirm);
    check('delete closes', await O.closed());
    await rowOf(O, NAME).waitFor({ state: 'detached' });
    check('still answered, with its day', Boolean((await machineOf(machine.id)).deletedAt));
  });

  await run('F-7 a machine deleted meanwhile', async () => {
    const other = await post('/machines', { name: `B5 Silinən ${TAG}`, machineClass: 'SELF_PROPELLED', typeId: machine.typeId, buyPrice: 1_000_000 });
    await O.open('/machinery');
    await rowOf(O, other.name).waitFor();
    await must('DELETE', `/machines/${other.id}?${F}&reason=${encodeURIComponent('sınaq')}`);
    await rowOf(O, other.name).click();
    const gone = await rowOf(O, other.name).waitFor({ state: 'detached' }).then(() => true, () => false);
    check('its card closes and the row goes', gone);
  });
} finally {
  if ((await managerRow()).modules.fieldWork !== before.modules.fieldWork) await setModule('fieldWork', before.modules.fieldWork);
  same('the Menecer restored', (await managerRow()).modules, before.modules);
  await browser.close();
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
