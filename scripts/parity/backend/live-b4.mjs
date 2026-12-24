// Live run of slice B4 (docs/backend/sync-2026-12/b4.md) through the UI against the local real backend, re-runnable: every run
// makes its own kvartals, staff, category and lakes (tag), on «Demo Bağı 2»: a farm that keeps attendance refuses a plan its
// day does not hold (3.6.5-N2), so the records stay off the farm of live-b3. After each write the value is read back from the
// API by the Owner. Exit 1 on a failed check, a contract console error, a page error or an API answer >= 400 the step did not
// expect. The Menecer's rights and the farm's lock date are changed for one step each and restored in `finally`.
// Usage: node scripts/parity/backend/live-b4.mjs [appUrl]   (SHOOMLA_SHOTS=<dir> keeps a picture of a failed step)
import { randomUUID as uuid } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5192';
const V1 = `${APP}/v1`;
const TAG = Date.now().toString(36).slice(-5);
const az = JSON.parse(
  readFileSync(new URL('../../../src/shared/i18n/locales/az.json', import.meta.url), 'utf8'),
);
const f = az.fieldWork.attendance;
const ir = az.irrigation;
const plain = (s) => (s ?? '').replace(/[\u00a0\u202f]/g, ' ');
const rx = (s) => new RegExp(`^${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);

let failed = 0;
const check = (name, ok, got) => {
  if (!ok) failed += 1;
  console.log(`${ok ? 'pass' : 'FAIL'}  ${name}${ok ? '' : `  got: ${JSON.stringify(got)}`}`);
};
const same = (name, got, want) =>
  check(`${name} = ${JSON.stringify(want)}`, JSON.stringify(got) === JSON.stringify(want), got);

// ---- API (as the Owner)
async function login(name) {
  for (;;) {
    const r = await fetch(`${V1}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: `${name}.b@shoomla.az`, password: 'demo1234' }),
    });
    if (r.status !== 429) return (await r.json()).data.accessToken;
    await new Promise((done) =>
      setTimeout(done, Number(r.headers.get('Retry-After') ?? 60) * 1000),
    );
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
  if (r.status >= 400)
    throw new Error(`${method} ${path} -> ${r.status} ${JSON.stringify(r.error)}`);
  return r.data;
}
const farmId = (await must('GET', '/farms?limit=100')).find((x) => x.name === 'Demo Bağı 2').id;
const F = `farmId=${farmId}`;
const post = (path, body) => must('POST', path, { clientUuid: uuid(), farmId, ...body });
const dayOf = (back) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Baku' }).format(
    new Date(Date.now() - back * 864e5),
  );
const [TODAY, YESTERDAY] = [dayOf(0), dayOf(1)];
const shown = (iso) => iso.split('-').reverse().join('.');

const apple = (await must('GET', `/products?${F}&limit=100`)).find((x) => x.systemKey === 'APPLE');
const product = await post('/products', {
  name: `B4 Meyvə ${TAG}`,
  categoryId: apple.categoryId,
  unitId: apple.unitId ?? null,
  lifespanYears: 30,
});
const newParcel = (extra = {}) =>
  post('/parcels', {
    productId: product.id,
    rowSpacingCm: 400,
    treeSpacingCm: 200,
    startPoint: 'B4',
    rowGroups: [{ rowCount: 5, lengthCm: 5_000 }],
    ...extra,
  });
const P = [await newParcel(), await newParcel(), await newParcel()];
const person = (name) =>
  post('/employees', { name: `${name} ${TAG}`, gender: 'MALE', salary: 50_000 });
const [stays, leaves, absent] = [
  await person('Qalan'),
  await person('Gedən'),
  await person('Gəlməyən'),
];
const category = await post('/worker-categories', {
  name: `B4 Fəhlə ${TAG}`,
  payType: 'DAILY',
  rate: 2_500,
  paySchedule: { everyDays: 7, startOn: '2026-12-01' },
});
const log = (extra) =>
  post('/irrigation/logs', { parcelId: P[2].id, irrigatedOn: TODAY, hoursMilli: 1_000, ...extra });
const dayRecord = async (day) =>
  (await must('GET', `/attendance-days?${F}&from=${day}&to=${day}`))[0];
const lakes = () => must('GET', `/lakes?${F}&limit=100`);
const lakeBy = async (name) => (await lakes()).find((x) => x.name === name);
/** The kvartals the backend says the lake waters, as the numbers of this run's kvartals. */
const served = async (lake) => {
  const row = (await must('GET', `/irrigation/lakes?${F}`)).find((x) => x.lakeId === lake.id);
  return row.parcelIds.map((id) => P.findIndex((p) => p.id === id)).sort();
};
/** What the journal says each edit of the lake changed, newest first. */
const lakeEdits = async (lake) =>
  (await must('GET', `/audit?${F}&entityId=${lake.id}&limit=50`))
    .filter((x) => x.operation === 'lake_updated')
    .map((x) => x.diff.map((d) => d.field).sort());
const settings = () => must('GET', `/farm-settings?${F}`);
const setLock = async (lockDate) =>
  must('PUT', '/farm-settings/lock-date', {
    farmId,
    lockDate,
    reason: `B4 canlı ${TAG}`,
    updatedAt: (await settings()).updatedAt,
  });
// ---- the browser
const browser = await chromium.launch();
let step = 'start';
let expected = [];
const pages = [];
async function session(name) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    timezoneId: 'Asia/Baku',
  });
  context.setDefaultTimeout(12_000);
  await context.addInitScript((selection) => {
    localStorage.setItem(
      'shoomla.language',
      JSON.stringify({ state: { language: 'az' }, version: 1 }),
    );
    localStorage.setItem(
      'shoomla.farm-scope',
      JSON.stringify({ state: { selection }, version: 1 }),
    );
  }, farmId);
  const page = await context.newPage();
  pages.push(page);
  const sent = [];
  page.on('response', async (res) => {
    if (!res.url().startsWith(V1)) return;
    const path = res.url().slice(V1.length).split('?')[0];
    if (res.request().method() !== 'GET')
      sent.push({ path, status: res.status(), body: res.request().postDataJSON?.() });
    if (res.status() < 400 || path === '/auth/refresh') return;
    if (expected.some(([status, part]) => res.status() === status && path.includes(part))) return;
    const body = await res.json().catch(() => null);
    check(
      `${step}: unexpected ${res.request().method()} ${path} ${res.status()}`,
      false,
      body?.error,
    );
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error' && msg.text().includes('does not match the contract'))
      check(`${step}: CONTRACT`, false, msg.text().slice(0, 500));
  });
  page.on('pageerror', (error) => check(`${step}: page error`, false, String(error).slice(0, 300)));
  await page.goto(`${APP}/login`);
  await page.locator('input[type=email]').fill(`${name}.b@shoomla.az`);
  await page.locator('input[type=password]').fill('demo1234');
  await page.locator('button[type=submit]').click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 60_000 });
  const dialog = page.getByRole('dialog').last();
  const press = (name) => dialog.getByRole('button', { name, exact: true }).click();
  const closed = () =>
    page
      .getByRole('dialog')
      .waitFor({ state: 'hidden', timeout: 20_000 })
      .then(
        () => true,
        () => false,
      );
  const see = async (label, text, where = page) => {
    const ok = await where
      .getByText(text)
      .first()
      .waitFor()
      .then(
        () => true,
        () => false,
      );
    check(
      `${label}: text`,
      ok,
      ok ? null : plain(await page.locator('body').innerText()).slice(-700),
    );
  };
  const attendance = async () => {
    await page.goto(`${APP}/field-work`);
    await page.getByRole('button', { name: az.fieldWork.tabs.attendance, exact: true }).click();
    await page.getByText(f.todayTitle).waitFor({ timeout: 60_000 });
    await page.waitForLoadState('networkidle');
  };
  const openDay = async (day) => {
    await page.getByRole('button', { name: f.write, exact: true }).click();
    await dialog.getByLabel(f.day, { exact: true }).fill(day);
    await page.waitForLoadState('networkidle');
  };
  /** Only these people are ticked. */
  const tick = async (...people) => {
    await press(az.common.actions.clear);
    const box = dialog.getByLabel(f.staffSearch);
    for (const one of people) {
      await box.fill(one.name);
      await box.press('Enter');
    }
    await box.fill('');
    // The dialog's own «X» has the same name; the list's button comes after it.
    await dialog.getByRole('button', { name: az.common.actions.close, exact: true }).last().click();
  };
  const irrigation = async (tab) => {
    await page.goto(`${APP}/irrigation`);
    await page.getByRole('tab', { name: ir.tabs[tab] }).click({ timeout: 60_000 });
    await page.waitForLoadState('networkidle');
  };
  const card = (name) => page.locator('li', { has: page.getByText(name, { exact: true }) });
  const editLake = async (name) => {
    await irrigation('lakes');
    await card(name).getByRole('button', { name: ir.lakes.edit }).click();
    await dialog.getByText(ir.lakes.form.status).waitFor();
    await page.waitForLoadState('networkidle');
  };
  const last = (part) => sent.findLast((x) => x.path.includes(part));
  return {
    page,
    dialog,
    press,
    closed,
    see,
    attendance,
    openDay,
    tick,
    irrigation,
    card,
    editLake,
    last,
    sent,
  };
}
const run = async (name, body) => {
  step = name;
  expected = [];
  try {
    await body();
  } catch (error) {
    const page = pages.at(-1);
    if (process.env.SHOOMLA_SHOTS)
      await page.screenshot({
        path: `${process.env.SHOOMLA_SHOTS}/${name.replace(/\W+/g, '-')}.png`,
      });
    check(`${name}: step`, false, String(error).split('\n').slice(0, 4).join(' '));
  }
};
const kv = (n) => new RegExp(`^${product.name} bağı · ${n + 1}-`);
const managerRow = async () => (await must('GET', `/roles?${F}`)).find((x) => x.role === 'MANAGER');
const setRegistry = async (level) =>
  must('PUT', '/roles/MANAGER/modules/registry', {
    farmId,
    level,
    updatedAt: (await managerRow()).updatedAt,
  });
const setVoid = async (on) =>
  must('PUT', '/roles/MANAGER/modules/irrigation/toggles/VOID_LAKES', {
    farmId,
    on,
    updatedAt: (await managerRow()).updatedAt,
  });
const voids = (row) => row.toggles.find((x) => x.key === 'VOID_LAKES').on;

const before = await managerRow();
const lockBefore = (await settings()).lockDate;
try {
  const O = await session('sahib');

  // ---- F-6b
  const name = `B4 Göl ${TAG}`;
  let lake;
  await run('lake: create', async () => {
    await O.irrigation('lakes');
    await O.page.getByRole('button', { name: ir.lakes.add }).click();
    await O.dialog.getByLabel(rx(ir.lakes.form.name)).fill(name);
    await O.dialog.getByLabel(ir.lakes.form.volumeLabel).fill('12 000,5');
    await O.press(ir.lakes.sources.WELL);
    for (const n of [0, 2]) await O.dialog.getByRole('button', { name: kv(n) }).click();
    await O.press(ir.lakes.form.save);
    check('the form closes', await O.closed());
    lake = await lakeBy(name);
    same(
      'stored',
      [lake.volumeMilli, lake.sources, await served(lake)],
      [12_000_500, ['WELL'], [0, 2]],
    );
  });
  await run('lake: two edits keep the served kvartals', async () => {
    // Kvartal 2 (index 2) is archived: served, but not on the screen; 3 is bound to the lake; a log drew from it on 1.
    await must('PATCH', `/parcels/${P[2].id}`, {
      farmId,
      updatedAt: P[2].updatedAt,
      status: 'ARCHIVED',
      archiveReason: 'B4 canlı',
    });
    P.push(await newParcel({ lakeId: lake.id }));
    await log({ parcelId: P[1].id, lakeId: lake.id });
    const was = await served(lake);
    same('before: served, drawn from, bound', was, [0, 1, 3]);
    for (const note of ['bir', 'iki']) {
      await O.editLake(name);
      await O.dialog.getByLabel(ir.lakes.form.note, { exact: true }).fill(note);
      await O.press(ir.lakes.form.save);
      check(`edit «${note}» closes`, await O.closed());
      same(`edit «${note}» sends no parcelIds`, 'parcelIds' in O.last('/lakes/').body, false);
      same(
        `edit «${note}» read back`,
        [(await lakeBy(name)).note, await served(lake)],
        [note, was],
      );
    }
    same('the journal: the note only, twice', await lakeEdits(lake), [['note'], ['note']]);
    const old = await must('GET', `/parcels/${P[2].id}?${F}`);
    await must('PATCH', `/parcels/${P[2].id}`, {
      farmId,
      updatedAt: old.updatedAt,
      status: 'ACTIVE',
    });
    same('the archived kvartal is still served once it is back', await served(lake), [0, 1, 2, 3]);
  });
  await run('lake: a kvartal unticked', async () => {
    await O.editLake(name);
    await O.dialog.getByRole('button', { name: kv(0) }).click();
    await O.press(ir.lakes.form.save);
    check('the form closes', await O.closed());
    same('kvartal 1 is gone, the rest stay', await served(lake), [1, 2, 3]);
  });
  await run('lake: refused', async () => {
    await O.irrigation('lakes');
    await O.page.getByRole('button', { name: ir.lakes.add }).click();
    await O.dialog.getByLabel(rx(ir.lakes.form.name)).fill(`B4 Nəhəng ${TAG}`);
    await O.press(ir.lakes.form.byDimensions);
    for (const side of ['width', 'length', 'depth'])
      await O.dialog.getByLabel(ir.lakes.form[side], { exact: true }).fill('10000');
    expected = [[422, '/lakes']];
    await O.press(ir.lakes.form.save);
    await O.see('F-7 the volume above the bound', ir.refused.volume);
    same('nothing is written', await lakeBy(`B4 Nəhəng ${TAG}`), undefined);
  });

  // ---- archive, restore, delete by role
  const voidAs = async (S, who) => {
    const [free, used] = [`B4 ${who} boş ${TAG}`, `B4 ${who} dolu ${TAG}`];
    await post('/lakes', { name: free });
    const drawn = await post('/lakes', { name: used });
    await log({ parcelId: P[1].id, lakeId: drawn.id });
    await S.editLake(free);
    await S.press(ir.lakes.form.remove);
    await S.dialog.getByText(ir.lakes.remove.deleteTitle.replace('{{name}}', free)).waitFor();
    await S.press(ir.lakes.remove.delete);
    check(`${who}: the delete closes`, await S.closed());
    same(`${who}: deleted`, await lakeBy(free), undefined);
    await S.editLake(used);
    await S.press(ir.lakes.form.remove);
    expected = [[422, `/lakes/${drawn.id}`]];
    await S.press(ir.lakes.remove.delete);
    await S.dialog.getByLabel(rx(ir.lakes.remove.reason)).fill(`səbəb ${TAG}`);
    await S.press(ir.lakes.remove.archive);
    check(`${who}: the archive closes`, await S.closed());
    const gone = await lakeBy(used);
    same(
      `${who}: archived with its reason`,
      [gone.active, gone.archiveReason],
      [false, `səbəb ${TAG}`],
    );
    await S.page.getByRole('button', { name: /Arxiv göllər/ }).click();
    await S.card(used).getByRole('button', { name: ir.lakes.archive.restore }).click();
    await S.press(ir.lakes.remove.restore);
    check(`${who}: the restore closes`, await S.closed());
    same(`${who}: restored`, (await lakeBy(used)).active, true);
  };
  await run('void: Owner', () => voidAs(O, 'Sahib'));
  await run('void: Menecer', async () => voidAs(await session('menecer'), 'Menecer'));
  await run('void: Operator', async () => voidAs(await session('operator'), 'Operator'));
  await run('F-5 Menecer without the toggle', async () => {
    await setVoid(false);
    const M = await session('menecer');
    await M.editLake(name);
    same(
      'edits, no «Sil / Arxiv»',
      await M.dialog.getByRole('button', { name: ir.lakes.form.remove }).count(),
      0,
    );
    await setVoid(true);
  });
  await run('F-5 Menecer with Reyestr «Baxır»', async () => {
    await setRegistry('VIEW');
    const M = await session('menecer');
    await M.irrigation('lakes');
    await M.card(name).waitFor();
    same(
      'no lake button',
      [
        await M.page.getByRole('button', { name: ir.lakes.add }).count(),
        await M.page.getByRole('button', { name: ir.lakes.edit }).count(),
      ],
      [0, 0],
    );
    await M.page.getByRole('tab', { name: ir.tabs.journal }).click();
    check(
      'still «Suvarma yaz»',
      await M.page.getByRole('button', { name: ir.log.add }).isVisible(),
    );
    await setRegistry(before.modules.registry);
  });

  // ---- schedule -> log -> void
  const plan = async () =>
    (
      await must(
        'GET',
        `/irrigation/plans?${F}&status=ALL&limit=100&q=${encodeURIComponent(`plan ${TAG}`)}`,
      )
    )[0];
  await run('irrigation: a schedule, watered, voided, ended, deleted', async () => {
    await O.irrigation('schedule');
    await O.page.getByRole('button', { name: ir.plans.add }).click();
    const form = O.page.getByRole('region', { name: ir.plans.form.title });
    await form.getByRole('combobox').selectOption(P[0].id);
    await form.getByLabel(rx(ir.plans.form.hours)).fill('2,5');
    await form.getByLabel(rx(ir.plans.form.note)).fill(`plan ${TAG}`);
    await form.getByRole('button', { name: ir.plans.form.save }).click();
    await O.see('the schedule', ir.plans.form.saved);
    same(
      'schedule read back',
      await plan().then((x) => [x.parcelId, x.everyDays, x.hoursMilli, x.state]),
      [P[0].id, 1, 2_500, 'DUE'],
    );
    const line = O.page.locator('li', { has: O.page.getByText(kv(0)) });
    await line.getByRole('button', { name: ir.plans.work }).click();
    await O.dialog.getByLabel(rx(ir.log.note)).fill(`iş ${TAG}`);
    await O.press(ir.log.save);
    check('the log closes', await O.closed());
    const row = async () => (await must('GET', `/irrigation/journal?${F}&parcelId=${P[0].id}`))[0];
    same(
      'F-2 the log read back, the schedule done',
      [(await row()).hoursMilli, (await row()).note, (await plan()).state],
      [2_500, `iş ${TAG}`, 'DONE'],
    );
    await O.page.getByRole('tab', { name: ir.tabs.journal }).click();
    // The rows of the day are many after a few runs: this one by its note.
    await O.page.getByRole('searchbox').fill(`iş ${TAG}`);
    await line.getByRole('button', { name: ir.journal.cancel }).click();
    await O.dialog.getByLabel(rx(ir.cancel.reason)).fill(`səhv ${TAG}`);
    await O.press(ir.cancel.confirm);
    check('the void closes', await O.closed());
    same(
      'voided, the schedule due again',
      [(await row()).cancelReason, (await row()).cancelledAt !== null, (await plan()).state],
      [`səhv ${TAG}`, true, 'DUE'],
    );
    await O.page.getByRole('searchbox').fill('');
    await O.page.getByRole('tab', { name: ir.tabs.schedule }).click();
    await line.getByRole('button', { name: ir.plans.end }).click();
    await O.dialog.getByLabel(rx(ir.plans.endDialog.reason)).fill(`bitdi ${TAG}`);
    await O.press(ir.plans.endDialog.confirm);
    check('the end closes', await O.closed());
    same('ended', [(await plan()).state, (await plan()).endReason], ['ENDED', `bitdi ${TAG}`]);
    await O.page.getByRole('button', { name: /^Bitmiş/ }).click();
    await line.getByRole('button', { name: ir.plans.delete }).click();
    await O.press(ir.plans.deleteDialog.confirm);
    check('the delete closes', await O.closed());
    same('deleted', await plan(), undefined);
  });
  await run('irrigation: search with one letter, page 2', async () => {
    for (let n = 0; n < 32; n += 1) await log({ parcelId: P[1].id, note: `səhifə ${TAG}` });
    await O.irrigation('journal');
    const list = O.page.getByRole('list', { name: ir.journal.list });
    const [all, box] = [await list.locator('li').count(), O.page.getByRole('searchbox')];
    await box.fill('s');
    await O.page.waitForTimeout(900);
    same('F-3 one letter: the same rows, no refusal', await list.locator('li').count(), all);
    await box.fill(`səhifə ${TAG}`);
    await O.see(
      'the sum of the search',
      ir.journal.filtered.replace('{{count}}', 32).replace('{{hours}}', 32),
    );
    same('page 1', await list.locator('li').count(), 30);
    await O.page.getByRole('button', { name: ir.journal.more.replace('{{rest}}', 2) }).click();
    await list
      .locator('li')
      .nth(31)
      .waitFor()
      .catch(() => {});
    same('page 2', await list.locator('li').count(), 32);
  });

  // ---- attendance
  await run('attendance: a day with an absence', async () => {
    await O.attendance();
    await O.openDay(TODAY);
    await O.tick(stays, leaves);
    while (await O.dialog.getByRole('button', { name: f.removeCrew }).count())
      await O.dialog.getByRole('button', { name: f.removeCrew }).first().click();
    await O.press(f.addCrew);
    await O.dialog.getByRole('combobox').last().selectOption(category.id);
    await O.dialog.getByLabel(f.count, { exact: true }).last().fill('3');
    await O.dialog.getByLabel(f.note).fill(`qeyd ${TAG}`);
    await O.press(f.save);
    check('the day closes', await O.closed());
    const record = await dayRecord(TODAY);
    same(
      'the day read back',
      [
        record.staffIds.toSorted(),
        record.crews.map((x) => ({ categoryId: x.categoryId, gender: x.gender, count: x.count })),
        record.note,
        record.status,
      ],
      [
        [stays.id, leaves.id].sort(),
        [{ categoryId: category.id, gender: 'MALE', count: 3 }],
        `qeyd ${TAG}`,
        'CONFIRMED',
      ],
    );
  });
  await run('attendance: a worker who left', async () => {
    await must('PATCH', `/employees/${leaves.id}`, {
      farmId,
      updatedAt: leaves.updatedAt,
      active: false,
    });
    await O.attendance();
    await O.openDay(TODAY);
    await O.see('F-1 the leaver is shown', f.staffGone, O.dialog);
    await O.dialog.getByLabel(f.note).fill(`düzəliş ${TAG}`);
    expected = [[422, '/attendance-days/']];
    await O.press(f.save);
    await O.see('F-1 the refusal has its text', f.staffRefused);
    same('nothing is written', (await dayRecord(TODAY)).note, `qeyd ${TAG}`);
    expected = [];
    await O.press(f.staffGoneRemove.replace('{{name}}', leaves.name));
    await O.press(f.save);
    check('the day closes', await O.closed());
    const record = await dayRecord(TODAY);
    same(
      'the leaver is out, the rest stays',
      [record.staffIds, record.note],
      [[stays.id], `düzəliş ${TAG}`],
    );
  });
  await run('attendance: the month sheet against the API', async () => {
    await O.attendance();
    const sheet = await must('GET', `/work-entries/attendance?${F}&month=${TODAY.slice(0, 7)}`);
    const section = (title) =>
      O.page.locator('section', { has: O.page.getByRole('heading', { name: title }) });
    await section(f.dayTitle).getByText(shown(TODAY)).waitFor();
    const days = plain(await section(f.dayTitle).innerText()).match(/\d\d\.\d\d\.\d{4}/g);
    same(
      'F-2 the days, newest first',
      days,
      sheet.days
        .map((x) => shown(x.date))
        .sort((a, b) => b.split('.').reverse().join().localeCompare(a.split('.').reverse().join())),
    );
    const names = await section(f.staffTitle).locator('button[title]').allInnerTexts();
    same('every person of the sheet', names.length, sheet.staff.length);
    for (const one of [stays, absent]) {
      const row = sheet.staff.find((x) => x.employeeId === one.id);
      const text = plain(names.find((x) => x.includes(one.name)));
      check(
        `${one.name}: ${row.cameDays} came, ${row.days} worked`,
        (row.cameDays === 0
          ? !text.includes('gün gəlib')
          : text.includes(`${row.cameDays} gün gəlib`)) && text.includes(`${row.days} gün işdə`),
        text,
      );
    }
    check(
      'the day row: who came and the 3 heads',
      plain(await section(f.dayTitle).innerText()).includes(`${category.name} — kişi × 3`),
      null,
    );
  });
  await run('attendance: a past day of the Operator, approved by the Owner', async () => {
    const W = await session('operator');
    await W.attendance();
    await W.openDay(YESTERDAY);
    await W.tick(stays);
    while (await W.dialog.getByRole('button', { name: f.removeCrew }).count())
      await W.dialog.getByRole('button', { name: f.removeCrew }).first().click();
    await W.press(f.save);
    check('the day closes', await W.closed());
    same('waits for the Owner', await dayRecord(YESTERDAY).then((x) => [x.staffIds, x.status]), [
      [stays.id],
      'PENDING',
    ]);
    await O.attendance();
    await O.openDay(YESTERDAY);
    await O.press(f.approve);
    await O.see('approved', f.approved);
    same('confirmed', (await dayRecord(YESTERDAY)).status, 'CONFIRMED');
  });
  await run('attendance: a locked day', async () => {
    if (lockBefore === null || lockBefore < YESTERDAY) {
      // The form is open when the lock moves: the backend refuses it.
      await O.attendance();
      await O.openDay(YESTERDAY);
      await O.dialog.getByLabel(f.note).fill(`kilid ${TAG}`);
      await setLock(YESTERDAY);
      expected = [[423, '/attendance-days/']];
      await O.press(f.save);
      await O.see(
        '423 says the closed date',
        new RegExp(shown(YESTERDAY).replaceAll('.', '\\.')),
        O.page.getByRole('alert'),
      );
    }
    const was = await dayRecord(YESTERDAY);
    const saves = () => O.sent.filter((x) => x.path.includes('/attendance-days/')).length;
    const calls = saves();
    await O.attendance();
    await O.openDay(YESTERDAY);
    await O.dialog.getByLabel(f.note).fill(`kilid ${TAG}`);
    await O.press(f.save);
    await O.see(
      'the closed day is refused before a request',
      new RegExp(shown((await settings()).lockDate).replaceAll('.', '\\.')),
      O.page.getByRole('alert'),
    );
    same(
      'no request, nothing written',
      [saves() - calls, (await dayRecord(YESTERDAY)).updatedAt],
      [0, was.updatedAt],
    );
  });

  await run('role: read only', async () => {
    const V = await session('baxis');
    await V.irrigation('lakes');
    await V.card(name).waitFor();
    await V.see('the banner', az.common.readOnlyRole);
    const buttons = async (...names) =>
      (
        await Promise.all(
          names.map((x) => V.page.getByRole('button', { name: x, exact: true }).count()),
        )
      ).reduce((a, b) => a + b, 0);
    same('no lake write', await buttons(ir.lakes.add, ir.lakes.edit), 0);
    await V.page.getByRole('tab', { name: ir.tabs.journal }).click();
    await V.page.getByRole('list', { name: ir.journal.list }).waitFor();
    same('no log write', await buttons(ir.log.add, ir.journal.cancel), 0);
    await V.attendance();
    same('no day form', await buttons(f.write), 0);
  });
} finally {
  // The Menecer and the lock date as found.
  if ((await managerRow()).modules.registry !== before.modules.registry)
    await setRegistry(before.modules.registry);
  if (voids(await managerRow()) !== voids(before)) await setVoid(voids(before));
  if ((await settings()).lockDate !== lockBefore) await setLock(lockBefore);
  const now = await managerRow();
  same(
    'the Menecer and the lock restored',
    [now.modules.registry, voids(now), (await settings()).lockDate],
    [before.modules.registry, voids(before), lockBefore],
  );
  await browser.close();
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
