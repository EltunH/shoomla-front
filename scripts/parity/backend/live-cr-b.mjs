// Live run of the backend sync's code review, part B, against the local real backend: the sorts of a repeated recommendation.
// Every run makes its own product, sorts, kvartal, preparation and recommendations (tag).
// Usage: node scripts/parity/backend/live-cr-b.mjs [appUrl]
import { randomUUID as uuid } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5191';
const V1 = `${APP}/v1`;
const TAG = Date.now().toString(36).slice(-5);
const az = JSON.parse(readFileSync(new URL('../../../src/shared/i18n/locales/az.json', import.meta.url), 'utf8'));
const a = az.agronomy;
let failed = 0;
const check = (name, ok, got) => {
  if (!ok) failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ` :: ${JSON.stringify(got)}`}`);
};
const same = (name, got, want) => check(name, JSON.stringify(got) === JSON.stringify(want), { got, want });

const login = await fetch(`${V1}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'sahib.a@shoomla.az', password: 'demo1234' }),
});
const token = (await login.json()).data.accessToken;
async function api(method, path, body) {
  const r = await fetch(V1 + path, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const j = await r.json().catch(() => null);
  if (r.status >= 400) throw new Error(`${method} ${path} -> ${r.status} ${JSON.stringify(j?.error)}`);
  return j;
}
const must = async (...args) => (await api(...args)).data;
const farmId = (await must('GET', '/farms?limit=100'))[0].id;
const F = `farmId=${farmId}`;
const post = (path, body) => must('POST', path, { clientUuid: uuid(), farmId, ...body });
const TODAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Baku' }).format(new Date());

const apple = (await must('GET', `/products?${F}&limit=100`)).find((x) => x.systemKey === 'APPLE');
const product = await post('/products', { name: `CR Meyvə ${TAG}`, categoryId: apple.categoryId, unitId: apple.unitId ?? null, lifespanYears: 30 });
const sorts = [];
for (const n of [1, 2, 3]) sorts.push(await post('/varieties', { name: `CR Sort${n} ${TAG}`, productId: product.id }));
const parcel = await post('/parcels', { productId: product.id, rowSpacingCm: 400, treeSpacingCm: 200, startPoint: 'CR', rowGroups: [{ rowCount: 10, lengthCm: 10_000 }] });
const plant = (sort, fromRow, toRow) =>
  post('/plantings', { parcelId: parcel.id, varietyId: sort.id, rowRanges: [{ fromRow, toRow }], plantDate: '2020-03-01', treeAge: 2, mode: 'RETROSPECTIVE' });
await plant(sorts[0], 1, 5);
await plant(sorts[1], 6, 10);
const unit = (await must('GET', '/units?limit=100')).find((x) => x.systemKey === 'LITRE');
const prep = await post('/materials/catalog', { name: `CR Topaz ${TAG}`, unitId: unit.id, isPreparation: true, phiDays: 0, reiHandDays: 0, reiMachineDays: 0 });
await post('/purchases', { materialId: prep.id, quantityMilli: 20_000, unitPrice: 300, kind: 'EXPENSE', businessDate: TODAY, retro: true });
const spraying = (await must('GET', `/task-types?${F}&limit=100`)).find((x) => x.systemKey === 'SPRAYING');
const category = await post('/worker-categories', { name: `CR Fəhlə ${TAG}`, payType: 'DAILY', rate: 2_500, paySchedule: { everyDays: 7, startOn: TODAY } });
const boss = await post('/employees', { name: `CR Usta ${TAG}`, gender: 'MALE', salary: 50_000 });
/** An executed recommendation for these sorts. */
const executed = async (target, varietyIds) => {
  const task = await post('/agro-tasks', { parcelId: parcel.id, varietyIds, target, materials: [{ materialId: prep.id, doseMilli: 1_500, doseUnit: 'L_PER_HA' }], method: 'SPRAY', dueDate: TODAY });
  const { entries } = await post('/work-entries', {
    businessDate: TODAY,
    workers: [{ categoryId: category.id, headcount: 1 }],
    entries: [{ parcelId: parcel.id, taskTypeId: spraying.id, recommendationId: task.id }],
  });
  await must('POST', `/work-entries/${entries[0].id}/complete`, {
    ...{ farmId, wageStatus: 'PAYABLE', assignedById: boss.id, actualMilli: 10_000, solutionMilli: 100_000, doseReason: `doza ${TAG}` },
    materials: [{ materialId: prep.id, quantityMilli: 1_000 }],
  });
  return task;
};
const agro = async (find) => {
  for (let page = 1; ; page += 1) {
    const r = await api('GET', `/agro-tasks?${F}&limit=100&page=${page}`);
    const row = r.data.find(find);
    if (row || page * 100 >= r.meta.total) return row;
  }
};
const T1 = `CR bir ${TAG}`;
const T2 = `CR iki ${TAG}`;
const one = await executed(T1, [sorts[0].id]);
const two = await executed(T2, [sorts[1].id]);

const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, timezoneId: 'Asia/Baku' });
  context.setDefaultTimeout(15_000);
  await context.addInitScript((selection) => {
    localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: 'az' }, version: 1 }));
    localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection }, version: 1 }));
  }, farmId);
  const page = await context.newPage();
  const problems = [];
  const sent = [];
  page.on('response', (res) => {
    if (!res.url().startsWith(V1)) return;
    const path = res.url().slice(V1.length).split('?')[0];
    if (res.request().method() === 'POST' && path === '/agro-tasks') sent.push(res.request().postDataJSON());
    if (res.status() >= 400 && path !== '/auth/refresh' && !path.startsWith('/plantings')) problems.push(`${path} ${res.status()}`);
  });
  page.on('console', (msg) => msg.text().includes('does not match the contract') && problems.push(msg.text().slice(0, 300)));
  page.on('pageerror', (error) => problems.push(String(error).slice(0, 300)));
  await page.goto(`${APP}/login`);
  await page.locator('input[type=email]').fill('sahib.a@shoomla.az');
  await page.locator('input[type=password]').fill('demo1234');
  await page.locator('button[type=submit]').click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 60_000 });
  const dialog = page.getByRole('dialog').last();
  const save = dialog.getByRole('button', { name: a.form.submit, exact: true });
  const isShut = async () => (await save.getAttribute('aria-disabled')) === 'true';
  const isPlantings = (url) => url.pathname === '/v1/plantings';
  /** The page read anew, so the plantings are not in the memory; then «Təkrar» on the card. */
  const repeat = async (docNo) => {
    await page.goto(`${APP}/agronomy?q=${docNo}`);
    const card = page.locator('li', { has: page.locator('[data-docno]', { hasText: docNo }) }).first();
    await card.getByRole('button', { name: a.card.repeat }).click();
    await dialog.waitFor();
    await page.waitForTimeout(2_500);
  };

  // ---- 1. one of two sorts, the plantings' answer held back
  let release;
  const held = new Promise((resolve) => (release = resolve));
  await page.route(isPlantings, async (route) => {
    await held;
    await route.continue();
  });
  await repeat(one.docNo);
  check('1.1 while the plantings are read the save is shut', (await isShut()) && (await dialog.getByTestId('agro-missing').count()) === 0);
  await save.click({ force: true });
  await page.waitForTimeout(500);
  same('1.2 nothing is sent', sent.length, 0);
  release();
  await dialog.getByText(sorts[0].name).first().waitFor();
  check('1.3 read: the save opens', !(await isShut()));
  await save.click();
  await dialog.waitFor({ state: 'hidden' });
  await page.unrouteAll();
  const again = await agro((x) => x.id !== one.id && x.target === T1);
  same('1.4 the stored recommendation is for that sort only', again?.varieties?.map((x) => x.id), [sorts[0].id]);

  // ---- 2. a failed read
  await page.route(isPlantings, (route) => route.fulfill({ status: 403, contentType: 'application/json', body: '{"error":{"code":"FORBIDDEN_SCOPE","message":"x"}}' }));
  await repeat(two.docNo);
  check('2.1 the failure is said and the save is shut', (await dialog.getByRole('alert').count()) === 1 && (await isShut()));
  await page.unrouteAll();
  await dialog.getByRole('alert').getByRole('button').click();
  await dialog.getByText(sorts[1].name).first().waitFor();
  check('2.2 a retry opens it', !(await isShut()) && (await dialog.getByRole('alert').count()) === 0);

  // ---- 3. the sort was grafted to another one meanwhile
  const planting = (await must('GET', `/plantings?${F}&parcelId=${parcel.id}&limit=100`)).find((x) => x.varietyId === sorts[1].id);
  await must('PATCH', `/plantings/${planting.id}`, { farmId, varietyId: sorts[2].id, updatedAt: planting.updatedAt });
  await repeat(two.docNo);
  check('3.1 the gone sort is named, said and the save is shut', (await dialog.getByText(/artıq bu .* üzrə əkilməyib/).count()) === 1 && (await isShut()) && (await dialog.innerText()).includes(sorts[1].name), await dialog.innerText());
  await dialog.locator('[aria-expanded]', { hasText: sorts[1].name }).click();
  await dialog.getByRole('button', { name: sorts[2].name, pressed: false }).click();
  await dialog.getByRole('button', { name: sorts[1].name, pressed: true }).click();
  check('3.2 a new choice opens the save', !(await isShut()) && (await dialog.getByText(/artıq bu .* üzrə əkilməyib/).count()) === 0);
  await save.click();
  await dialog.waitFor({ state: 'hidden' });
  const newest = await agro((x) => x.id !== two.id && x.target === T2);
  same('3.3 stored for the new choice', newest?.varieties?.map((x) => x.id), [sorts[2].id]);
  same('9 no refusal, contract gap or page error', problems, []);
} catch (error) {
  check(`the run stopped: ${String(error).split('\n').slice(0, 5).join(' | ')}`, false);
} finally {
  await browser.close();
}
console.log(failed ? `${failed} FAILED` : 'ALL PASS');
process.exit(failed ? 1 : 0);