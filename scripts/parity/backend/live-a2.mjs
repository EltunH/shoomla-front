// Live run of slice A2 (docs/backend/sync-2026-12/a2.md) against the local real backend: parties, named staff, day-labour
// crews, farm settings, the lock date preview. Every write is read back from the API. Records carry this run's code and
// are deleted at the end; the Manager's money switch and the farm settings are put back in `finally`; the lock date is
// never saved.
// Usage: node scripts/parity/backend/live-a2.mjs [appUrl]
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5191';
const V1 = `${APP}/v1`;
const PASSWORD = 'demo1234';
const RUN = Date.now().toString(36).slice(-6);
const az = JSON.parse(readFileSync(new URL('../../../src/shared/i18n/locales/az.json', import.meta.url), 'utf8'));
const t = (key, vars = {}) =>
  key
    .split('.')
    .reduce((node, part) => node[part], az)
    .replace(/<[^>]+>/g, '')
    .replace(/\{\{(\w+)\}\}/g, (_, name) => vars[name] ?? '');

let failed = 0;
const check = (name, ok, seen = '') => {
  if (!ok) failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${seen === '' || seen === undefined ? '' : ` :: ${typeof seen === 'string' ? seen : JSON.stringify(seen)}`}`);
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function api(method, path, body, headers = {}) {
  for (;;) {
    const res = await fetch(V1 + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...headers },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.status === 429 && !json.error?.rule) {
      await sleep((Number(res.headers.get('Retry-After') ?? 60) + 1) * 1000);
      continue;
    }
    return { status: res.status, data: json.data, meta: json.meta, error: json.error };
  }
}
const must = ({ status, data, error }, what) => {
  if (status >= 400) throw new Error(`${what}: ${status} ${JSON.stringify(error)}`);
  return data;
};
const callerOf = (token) => (method, path, body) => api(method, path, body, { Authorization: `Bearer ${token}` });
/** The fields of `want` equal in `row`. */
const same = (row, want) => row !== undefined && Object.entries(want).every(([key, value]) => JSON.stringify(row[key]) === JSON.stringify(value));

const browser = await chromium.launch();
const undo = [];
try {
  /** A signed-in page of one role with its API answers, contract errors and page errors recorded. */
  async function open(email, farmId) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    context.setDefaultTimeout(15_000);
    context.setDefaultNavigationTimeout(120_000); // the first load compiles
    await context.addInitScript((chosen) => {
      if (chosen) localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: chosen }, version: 1 }));
    }, farmId ?? null);
    const page = await context.newPage();
    const calls = [];
    const problems = [];
    page.on('response', async (res) => {
      if (!res.url().startsWith(V1)) return;
      const call = { method: res.request().method(), path: res.url().slice(V1.length), status: res.status(), sent: res.request().postData() };
      calls.push(call);
      if (call.status < 400 || call.path.startsWith('/auth/')) return;
      const json = await res.json().catch(() => null);
      problems.push(`${call.method} ${call.path.split('?')[0]} ${call.status} ${json?.error?.rule ?? json?.error?.message ?? ''}`);
    });
    page.on('console', (msg) => {
      if (msg.type() === 'error' && msg.text().includes('does not match the contract')) problems.push(`CONTRACT ${msg.text().slice(0, 400)}`);
    });
    page.on('pageerror', (error) => problems.push(`pageerror ${String(error).split('\n')[0]}`));
    await page.goto(`${APP}/login`);
    await page.locator('input[type=email]').fill(email);
    await page.locator('input[type=password]').fill(PASSWORD);
    let token = null;
    while (token === null) {
      const [res] = await Promise.all([
        page.waitForResponse((answer) => answer.url() === `${V1}/auth/login`),
        page.locator('button[type=submit]').click(),
      ]);
      if (res.status() === 429) await sleep((Number(res.headers()['retry-after'] ?? 60) + 1) * 1000);
      else token = (await res.json()).data.accessToken;
    }
    await page.waitForURL((url) => !url.pathname.startsWith('/login'));
    const go = async (path) => {
      await page.evaluate((to) => {
        window.history.pushState({}, '', to);
        window.dispatchEvent(new PopStateEvent('popstate'));
      }, path);
      await page.waitForLoadState('networkidle');
    };
    const sees = (text) =>
      page
        .getByText(text, { exact: false })
        .first()
        .waitFor({ timeout: 10_000 })
        .then(() => true)
        .catch(() => false);
    const expected = (pattern) => {
      const at = problems.findIndex((line) => pattern.test(line));
      return at >= 0 && problems.splice(at, 1).length === 1;
    };
    const dialog = () => page.getByRole('dialog').last();
    const close = async () => {
      for (let tries = 0; tries < 20 && (await page.getByRole('dialog').count()) > 0; tries += 1) {
        await page.keyboard.press('Escape');
        await sleep(300);
      }
    };
    /** Clicks in the dialog and waits for the write; the status and the sent body. */
    const write = async (method, path, click) => {
      const [res] = await Promise.all([
        page.waitForResponse((answer) => answer.request().method() === method && answer.url().slice(V1.length).startsWith(path)),
        click(),
      ]);
      const json = await res.json().catch(() => null);
      return { status: res.status(), sent: JSON.parse(res.request().postData() ?? 'null'), data: json?.data, error: json?.error };
    };
    const search = async (text) => {
      const box = page.getByLabel(t('registry.searchLabel'));
      await box.fill(text);
      await sleep(700);
      await page.waitForLoadState('networkidle');
    };
    const field = (text) => dialog().getByLabel(text);
    const button = (name) => dialog().getByRole('button', { name, exact: true });
    const edit = (name) => page.getByRole('button', { name: `${t('common.actions.edit')}: ${name}`, exact: true }).click();
    const remove = async (name) => {
      await page.getByRole('button', { name, exact: true }).first().click();
      await button(t('common.actions.delete')).click();
      await sees(t('registry.delete.title'));
      const confirm = button(t('common.actions.delete'));
      for (let tries = 0; tries < 30 && (await confirm.isDisabled()); tries += 1) await sleep(200);
      return confirm;
    };
    return { context, page, calls, problems, token, go, sees, expected, dialog, close, write, search, field, button, edit, remove };
  }

  const panel = await open('sahib.a@shoomla.az');
  const owner = callerOf(panel.token);
  const farms = must(await owner('GET', '/farms?limit=100'), 'farms');
  const farm = farms.find((item) => item.name === 'Demo Bağı');
  await panel.page.evaluate((id) => localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: id }, version: 1 })), farm.id);
  await panel.page.reload();
  await panel.page.waitForLoadState('networkidle');
  const { page, field, button, dialog } = panel;
  const SAVE = t('common.actions.save');
  const ADD = t('common.actions.add');
  /** Every page of a list, for a read back. */
  const all = async (path) => {
    const rows = [];
    for (let at = 1; ; at += 1) {
      const answer = await owner('GET', `${path}${path.includes('?') ? '&' : '?'}farmId=${farm.id}&limit=100&page=${at}`);
      rows.push(...must(answer, path));
      if (rows.length >= answer.meta.total) return rows;
    }
  };
  /** A person's row holds the first name and the surname apart. */
  const fullName = (row) => [row.name, row.surname].filter(Boolean).join(' ');
  const byName = async (path, name) => (await all(path)).find((row) => fullName(row) === name);
  // What an interrupted run left.
  for (const path of ['/parties', '/employees', '/worker-categories'])
    for (const row of await all(path)) if (/^QA (CUSTOMER|SUPPLIER|LANDOWNER|Səhifə|Aylıq|Sürücü|Briqada) /.test(fullName(row))) must(await owner('DELETE', `${path}/${row.id}?farmId=${farm.id}`), `left over ${fullName(row)}`);

  // ---- 1. parties, each type ----
  const TABS = [
    ['customers', 'CUSTOMER'],
    ['suppliers', 'SUPPLIER'],
    ['landowners', 'LANDOWNER'],
  ];
  for (const [segment, type] of TABS) {
    const name = `QA ${type} ${RUN}`;
    await panel.go(`/registry/${segment}`);
    await page.getByRole('button', { name: t(`registry.form.newTitle.${type}`) }).click();
    await field(/^Ad\b/).fill(name);
    await field(/^Telefon/).fill('+994 50 111 22 33');
    await field(/^Ünvan/).fill('Quba, Nizami 5');
    await field(/^VÖEN/).fill('1234567891');
    await field(/^Qeyd/).fill('canlı yoxlama');
    const made = await panel.write('POST', '/parties', () => button(ADD).click());
    let row = await byName(`/parties?type=${type}`, name);
    check(`1.1 ${type} created and read back`, made.status === 201 && same(row, { type, phone: '+994 50 111 22 33', address: 'Quba, Nizami 5', taxId: '1234567891', note: 'canlı yoxlama', active: true }), row ?? made.error);
    await panel.search(name);
    await panel.edit(name);
    await field(/^Telefon/).fill('+994 55 000 00 01');
    await field(/^Qeyd/).fill('');
    await panel.write('PATCH', '/parties/', () => button(SAVE).click());
    row = await byName(`/parties?type=${type}`, name);
    check(`1.2 ${type} edited: the phone changed, the note cleared, the rest kept`, same(row, { phone: '+994 55 000 00 01', note: null, address: 'Quba, Nizami 5', taxId: '1234567891' }), row);
    await panel.close();
    const line = page.getByRole('row').filter({ hasText: name });
    await line.getByRole('switch').click();
    await panel.write('PATCH', '/parties/', () => button(t('registry.deactivate.confirm')).click());
    check(`1.3 ${type} switched off`, (await byName(`/parties?type=${type}`, name))?.active === false);
    await panel.close();
    await page.getByRole('button', { name, exact: true }).first().click();
    check(`1.4 ${type} summary read`, (await sleep(1500), panel.calls.some((call) => /^\/parties\/[^/]+\/summary/.test(call.path) && call.status === 200)) && (await dialog().getByRole('button', { name: t('common.actions.retry') }).count()) === 0);
    panel.calls.length = 0;
    await panel.close();
    if (type === 'CUSTOMER') {
      await page.getByRole('button', { name: t(`registry.form.newTitle.${type}`) }).click();
      await field(/^Ad\b/).fill(name.toUpperCase());
      await button(ADD).click();
      await sleep(1200);
      const rows = (await all('/parties')).filter((item) => item.name.toUpperCase() === name.toUpperCase());
      check('1.5 the same name again makes no second party', rows.length === 1, rows.length);
      panel.expected(/POST \/parties (409|422)/);
      await panel.close();
      // Another type with this name: refused in words.
      await panel.go('/registry/suppliers');
      await page.getByRole('button', { name: t('registry.form.newTitle.SUPPLIER') }).click();
      await field(/^Ad\b/).fill(name);
      const clash = await panel.write('POST', '/parties', () => button(ADD).click());
      check('1.6 a customer’s name for a supplier: refused, the text names it', clash.status === 422 && (await panel.sees(`«${name}» bu bağda artıq`)), clash.error?.rule);
      panel.expected(/POST \/parties 422 3\.10\.5-unique/);
      await panel.close();
      await panel.go(`/registry/${segment}`);
      await panel.search(name);
    }
    const confirm = await panel.remove(name);
    const gone = await panel.write('DELETE', '/parties/', () => confirm.click());
    check(`1.7 ${type} deleted`, gone.status === 200 && (await byName(`/parties?type=${type}`, name)) === undefined, gone.error);
    await panel.close();
  }
  await panel.go('/registry/customers');
  panel.calls.length = 0;
  await panel.search('q');
  check('1.8 one letter is asked', panel.calls.some((call) => /[?&]q=q(&|$)/.test(call.path) && call.status === 200));
  await panel.search('x'.repeat(130));
  check('1.9 130 characters: 100 asked, no error', panel.calls.some((call) => call.path.includes(`q=${'x'.repeat(100)}`) && !call.path.includes('x'.repeat(101)) && call.status === 200));
  await panel.search('');

  // Second page: 21 suppliers of this run.
  const many = [];
  for (let n = 1; n <= 21; n += 1)
    many.push(must(await owner('POST', '/parties', { clientUuid: randomUUID(), farmId: farm.id, type: 'SUPPLIER', name: `QA Səhifə ${RUN} ${String(n).padStart(2, '0')}` }), 'party').id);
  undo.push(async () => {
    for (const id of many) must(await owner('DELETE', `/parties/${id}?farmId=${farm.id}`), 'page party deleted');
  });
  await panel.go('/registry/suppliers');
  await panel.search(`QA Səhifə ${RUN}`);
  const shown = () => page.getByRole('button', { name: new RegExp(`^QA Səhifə ${RUN} \\d\\d$`) }).count();
  const settles = async (n) => {
    for (let tries = 0; tries < 40 && (await shown()) !== n; tries += 1) await sleep(250);
    return shown();
  };
  const first = await settles(20);
  await page.getByRole('button', { name: t('common.actions.loadMore') }).click();
  const both = await settles(21);
  check('1.10 the second page: 20, then all 21, none twice', first === 20 && both === 21, [first, both]);
  // An advance of a customer: named with its amount, not deletable; the payment is cancelled in `finally`.
  const me = must(await owner('GET', '/auth/me'), 'me');
  const businessDate = new Date().toLocaleDateString('sv');
  const cancel = (id) => async () => must(await owner('POST', `/payments/${id}/cancel`, { farmId: farm.id, reason: 'canlı yoxlama' }), 'payment cancelled');
  const payerId = must(await owner('POST', '/parties', { clientUuid: randomUUID(), farmId: farm.id, type: 'CUSTOMER', name: `QA CUSTOMER borc ${RUN}` }), 'payer').id;
  undo.push(async () => must(await owner('DELETE', `/parties/${payerId}?farmId=${farm.id}`), 'payer deleted'));
  const advance = must(await owner('POST', '/payments', { clientUuid: randomUUID(), farmId: farm.id, direction: 'IN', partyId: payerId, businessDate, amount: 12_300, receivedById: me.id }), 'payment in');
  undo.push(cancel(advance.id));
  const debtor = (await all('/parties')).find((row) => row.id === payerId);
  await page.reload();
  await page.waitForLoadState('networkidle');
  {
    await panel.go(`/registry/${TABS.find(([, type]) => type === debtor.type)[0]}`);
    await panel.search(debtor.name);
    const confirm = await panel.remove(debtor.name);
    check('1.11 a party with a balance: blocked in words', (await confirm.isDisabled()) && debtor.balance !== null && (await panel.sees('123')), { name: debtor.name, balance: debtor.balance });
    await panel.close();
  }

  // ---- 2. named staff ----
  const today = new Date().toLocaleDateString('sv');
  const dayFrom = (days) => new Date(Date.now() + days * 86_400_000).toLocaleDateString('sv');
  const NEW_STAFF = t('registry.catalog.newTitle.staff');
  const monthly = `QA Aylıq ${RUN}`;
  const driver = `QA Sürücü ${RUN}`;
  await panel.go('/registry/staff');
  await page.getByRole('button', { name: NEW_STAFF }).first().click();
  await field(/^Ad\b/).fill('QA');
  await field(/^Soyad/).fill(`Aylıq ${RUN}`);
  await field(/^Vəzifə/).fill('Bağban');
  await field(/^Aylıq maaş \(₼\)/).fill('1000000,01');
  check('2.1 a salary over 1 000 000 ₼: a field error, not sent', (await panel.sees(t('registry.catalog.workers.form.rateMax'))) && (await button(ADD).isDisabled()));
  await field(/^Aylıq maaş \(₼\)/).fill('700,50');
  await field(/^Ödəniş günləri/).fill('1-5');
  await field(/^İşə giriş/).fill(dayFrom(5));
  const future = await panel.write('POST', '/employees', () => button(ADD).click());
  check('2.2 a hire day to come: refused under the field', future.status === 422 && (await panel.sees(t('registry.catalog.staff.form.hiredRefused'))) && panel.expected(/POST \/employees 422 3\.10\.5-hired/), future.error);
  await field(/^İşə giriş/).fill(dayFrom(-40));
  const hired = await panel.write('POST', '/employees', () => button(ADD).click());
  let person = await byName('/employees', monthly);
  check('2.3 a monthly person created and read back', hired.status === 201 && same(person, { salary: 70_050, payday: '1-5', position: 'Bağban', payMode: 'MONTHLY', isDriver: false, hiredOn: dayFrom(-40), active: true }), person ?? hired.error);

  await page.getByRole('button', { name: NEW_STAFF }).first().click();
  await field(/^Növ/).selectOption('DRIVER');
  await field(/^Ad\b/).fill('QA');
  await field(/^Soyad/).fill(`Sürücü ${RUN}`);
  await field(/^Günəmuzd \(₼\/gün\)/).fill('45');
  const drove = await panel.write('POST', '/employees', () => button(ADD).click());
  check('2.4 a day driver created and read back', drove.status === 201 && same(await byName('/employees', driver), { dayRate: 4500, payMode: 'DAILY', isDriver: true }), drove.error);

  await panel.edit(monthly);
  await field(/^Vəzifə/).fill('Baş bağban');
  await field(/^Aylıq maaş \(₼\)/).fill('800');
  const staffEdit = await panel.write('PATCH', '/employees/', () => button(SAVE).click());
  check('2.5 edited and read back', staffEdit.status === 200 && same(await byName('/employees', monthly), { salary: 80_000, position: 'Baş bağban', payday: '1-5', hiredOn: dayFrom(-40) }), staffEdit.error);

  await panel.close();
  const flip = (name) => page.getByRole('row').filter({ hasText: name }).getByRole('switch').click();
  await flip(monthly);
  await field(/^İşdən çıxma tarixi/).fill(dayFrom(-60));
  const early = await panel.write('PATCH', '/employees/', () => button(t('registry.deactivate.confirm')).click());
  check('2.6 a leaving day before the hire day: the reason under the field', early.status === 422 && (await panel.sees(t(early.error?.rule === '3.10.5-hired' ? 'registry.catalog.staff.form.leftBeforeHire' : 'registry.catalog.staff.leave.error'))) && panel.expected(/PATCH \/employees\/[^ ]+ 422/), early.error);
  await field(/^İşdən çıxma tarixi/).fill(dayFrom(-1));
  const left = await panel.write('PATCH', '/employees/', () => button(t('registry.deactivate.confirm')).click());
  check('2.7 switched off with a day', left.status === 200 && same(await byName('/employees', monthly), { active: false, leftOn: dayFrom(-1) }), left.error);
  await panel.close();
  await panel.edit(monthly);
  await field(/^İşdən çıxma tarixi/).fill(dayFrom(-3));
  const moved = await panel.write('PATCH', '/employees/', () => button(SAVE).click());
  check('2.8 another leaving day of a person already out: refused, the field says how to correct it (R1)', moved.status === 422 && (await panel.sees(t('registry.catalog.staff.leave.fixed'))) && panel.expected(/PATCH \/employees\/[^ ]+ 422 3\.10\.5-left/), moved.error);
  await field(/^İşdən çıxma tarixi/).fill(dayFrom(-1));
  await field(/^Vəzifə/).fill('Bağban 2');
  const outEdit = await panel.write('PATCH', '/employees/', () => button(SAVE).click());
  check('2.9 a person already out still takes another edit', outEdit.status === 200 && same(await byName('/employees', monthly), { active: false, leftOn: dayFrom(-1), position: 'Bağban 2' }), outEdit.error);
  await panel.close();
  await panel.write('PATCH', '/employees/', () => flip(monthly));
  check('2.10 taken back: the leaving day is gone', same(await byName('/employees', monthly), { active: true, leftOn: null }));

  // ---- 3. crews ----
  const crew = `QA Briqada ${RUN}`;
  await panel.go('/registry/workers');
  await page.getByRole('button', { name: t('registry.catalog.primary.workers') }).first().click();
  await field(/^Kateqoriya adı/).fill(crew);
  await field(/kişi \(₼\/gün\)/).fill('25');
  await field(/qadın \(₼\/gün\)/).fill('20,50');
  const crewMade = await panel.write('POST', '/worker-categories', () => button(ADD).click());
  check('3.1 a crew created and read back', crewMade.status === 201 && same(await byName('/worker-categories', crew), { rate: 2500, rateFemale: 2050, active: true }), crewMade.error);
  await panel.edit(crew);
  await field(/kişi \(₼\/gün\)/).fill('26');
  const crewEdit = await panel.write('PATCH', '/worker-categories/', () => button(SAVE).click());
  check('3.2 edited and read back', crewEdit.status === 200 && same(await byName('/worker-categories', crew), { rate: 2600, rateFemale: 2050 }), crewEdit.error);
  await panel.close();
  await page.getByRole('button', { name: t('registry.catalog.primary.workers') }).first().click();
  await field(/^Kateqoriya adı/).fill(driver);
  await field(/kişi \(₼\/gün\)/).fill('25');
  const crewClash = await panel.write('POST', '/worker-categories', () => button(ADD).click());
  check('3.3 a person’s name for a crew: refused in words', crewClash.status === 422 && (await panel.sees(t('registry.catalog.staff.form.duplicate', { name: driver }))) && panel.expected(/POST \/worker-categories 422/), crewClash.error);
  await panel.close();

  // ---- 4. the Manager: his edit, then the same with the money switch off (F2, F3) ----
  const matrix = async () => must(await owner('GET', `/roles?farmId=${farm.id}`), 'matrix').find((row) => row.role === 'MANAGER');
  const put = async (path, body) => must(await owner('PUT', `/roles/MANAGER/modules/${path}`, { farmId: farm.id, ...body, updatedAt: (await matrix()).updatedAt }), path);
  const before = await matrix();
  const canDelete = before.toggles.find((item) => item.key === 'DELETE' && item.module === 'registry')?.on;
  // An advance to the monthly person: an open balance the Manager without money may not read (a driver's is told: BE
  // employee.service.ts `balanceHidden`).
  const driverId = (await byName('/employees', driver)).id;
  const paid = must(await owner('POST', '/payments/employees', { clientUuid: randomUUID(), farmId: farm.id, employeeId: (await byName('/employees', monthly)).id, businessDate, amount: 1_100, assignedById: driverId, paidById: me.id }), 'advance');
  const cancelPaid = cancel(paid.id);
  undo.push(() => (undo.settled ? Promise.resolve() : cancelPaid()));
  const money = before.toggles.find((item) => item.key === 'SEE_MONEY').on;
  const boss = await open('menecer.a@shoomla.az', farm.id);
  await boss.go('/registry/staff');
  await boss.edit(monthly);
  await boss.field(/^Vəzifə/).fill('Menecer yazdı');
  const bossEdit = await boss.write('PATCH', '/employees/', () => boss.button(SAVE).click());
  check('4.1 the Manager edits a monthly person; the salary and the pay days stay', bossEdit.status === 200 && same(await byName('/employees', monthly), { position: 'Menecer yazdı', salary: 80_000, payday: '1-5' }), bossEdit.error ?? bossEdit.sent);
  undo.push(async () => {
    if (money !== (await matrix()).toggles.find((item) => item.key === 'SEE_MONEY').on) await put('finance/toggles/SEE_MONEY', { on: money });
    if (canDelete !== (await matrix()).toggles.find((item) => item.key === 'DELETE' && item.module === 'registry')?.on) await put('registry/toggles/DELETE', { on: canDelete });
    if (before.modules.finance !== (await matrix()).modules.finance) await put('finance', { level: before.modules.finance });
    const now = await matrix();
    check('9.1 the Manager’s role is as it was', JSON.stringify([now.modules, now.toggles]) === JSON.stringify([before.modules, before.toggles]));
  });
  if (before.modules.finance !== 'NONE') await put('finance', { level: 'NONE' });
  if (money) await put('finance/toggles/SEE_MONEY', { on: false });
  if (!canDelete) await put('registry/toggles/DELETE', { on: true });
  await boss.page.reload();
  await boss.page.waitForLoadState('networkidle');
  const hiddenRows = must(await callerOf(boss.token)('GET', `/employees?farmId=${farm.id}&limit=100`), 'hidden list');
  const hidden = hiddenRows.find((row) => fullName(row) === driver);
  check('4.2 the server hides the amounts from him (keys left out)', hidden && !('dayRate' in hidden) && !('salary' in hidden), hidden);
  await boss.go('/registry/workers');
  const crewId = (await byName('/worker-categories', crew)).id;
  await boss.edit(crew);
  check('4.3 the crew’s rates are locked with the hint', (await boss.field(/kişi \(₼\/gün\)/).isDisabled()) && (await boss.field(/qadın \(₼\/gün\)/).isDisabled()) && (await boss.sees(t('registry.catalog.staff.form.amountHidden'))));
  await boss.field(/^Kateqoriya adı/).fill(`${crew} 2`);
  const crewHidden = await boss.write('PATCH', '/worker-categories/', () => boss.button(SAVE).click());
  const crewAfter = (await all('/worker-categories')).find((row) => row.id === crewId);
  check('4.4 the crew saved without a rate; the Owner reads both stored rates', crewHidden.status === 200 && !('rate' in crewHidden.sent) && !('rateFemale' in crewHidden.sent) && same(crewAfter, { name: `${crew} 2`, rate: 2600, rateFemale: 2050 }), { sent: crewHidden.sent, stored: { rate: crewAfter?.rate, rateFemale: crewAfter?.rateFemale }, error: crewHidden.error });
  await boss.close();
  await boss.page.getByRole('button', { name: `${crew} 2`, exact: true }).first().click();
  check('4.5 the crew detail: no «kişi qiyməti işlədilir»', (await boss.dialog().getByText(t('registry.catalog.workers.detail.maleRateUsed')).count()) === 0 && /—/.test(await boss.dialog().innerText()));
  await boss.close();
  await boss.go('/registry/staff');
  await boss.edit(monthly);
  check('4.6 the salary is locked with the hint', (await boss.field(/^Aylıq maaş \(₼\)/).isDisabled()) && (await boss.sees(t('registry.catalog.staff.form.amountHidden'))));
  await boss.field(/^Vəzifə/).fill('Pulsuz yazdı');
  const staffHidden = await boss.write('PATCH', '/employees/', () => boss.button(SAVE).click());
  person = await byName('/employees', monthly);
  check('4.7 the person saved without an amount; the Owner reads the stored salary', staffHidden.status === 200 && !('salary' in staffHidden.sent) && same(person, { position: 'Pulsuz yazdı', salary: 80_000, payday: '1-5' }), { sent: staffHidden.sent, stored: person?.salary, error: staffHidden.error });
  await boss.close();
  await boss.edit(driver);
  await boss.field(/^Soyad/).fill(`Sürücü ${RUN} B`);
  const driverHidden = await boss.write('PATCH', '/employees/', () => boss.button(SAVE).click());
  const driverAfter = await byName('/employees', `${driver} B`);
  check('4.8 the driver saved without an amount; the Owner reads the stored rate', driverHidden.status === 200 && !['salary', 'dayRate', 'hourRate'].some((key) => key in driverHidden.sent) && same(driverAfter, { dayRate: 4500, payMode: 'DAILY' }), { sent: driverHidden.sent, stored: driverAfter?.dayRate, error: driverHidden.error });
  await boss.close();
  await boss.edit(`${driver} B`);
  await boss.field(/^Ödəniş rejimi/).selectOption('HOURLY');
  const asks = await boss.button(SAVE).isDisabled();
  await boss.field(/^Saatlıq tarif/).fill('9');
  const modeHidden = await boss.write('PATCH', '/employees/', () => boss.button(SAVE).click());
  const modeAfter = await byName('/employees', `${driver} B`);
  check('4.9 a new pay mode asks its own amount; read back', asks && modeHidden.status === 200 && same(modeAfter, { payMode: 'HOURLY', hourRate: 900, dayRate: null }), { stored: modeAfter && [modeAfter.payMode, modeAfter.hourRate, modeAfter.dayRate], error: modeHidden.error });
  await boss.close();
  const block = await boss.remove(monthly);
  check('4.9b an open balance hidden from him: blocked, no amount, no material text', (await block.isDisabled()) && (await boss.sees(t('registry.delete.blockedNoAmount'))), (await boss.dialog().innerText()).replace(/\s+/g, ' '));
  await boss.close();
  await boss.go('/registry/customers');
  {
    const answer = await callerOf(boss.token)('GET', `/parties?farmId=${farm.id}&type=${debtor.type}&limit=100`);
    check('4.10 the party balance is left out for him', answer.data.every((row) => !('balance' in row)));
  }
  check('4.11 no unexpected answer, contract or page error for the Manager', boss.problems.length === 0, boss.problems);
  await boss.context.close();

  await page.reload();
  await page.waitForLoadState('networkidle');
  await panel.go('/registry/staff');
  const ownerBlock = await panel.remove(monthly);
  check('4.12 the Owner sees the person’s open balance with its amount', (await ownerBlock.isDisabled()) && (await panel.sees('11')), (await dialog().innerText()).replace(/\s+/g, ' '));
  await panel.close();
  await cancelPaid();
  undo.settled = true;

  // ---- 5. clean the staff and the crew through the UI ----
  await page.reload();
  await page.waitForLoadState('networkidle');
  await panel.go('/registry/staff');
  for (const name of [monthly, `${driver} B`]) {
    const confirm = await panel.remove(name);
    const answer = await panel.write('DELETE', '/employees/', () => confirm.click());
    check(`5.1 «${name}» deleted`, answer.status === 200 && (await byName('/employees', name)) === undefined, answer.error);
    await panel.close();
  }
  await panel.go('/registry/workers');
  const crewConfirm = await panel.remove(`${crew} 2`);
  const crewGone = await panel.write('DELETE', '/worker-categories/', () => crewConfirm.click());
  check('5.2 the crew deleted', crewGone.status === 200 && (await byName('/worker-categories', `${crew} 2`)) === undefined, crewGone.error);
  await panel.close();

  // ---- 6. settings: write, refuse, reset to the default, read back ----
  const settings = async () => must(await owner('GET', `/farm-settings?farmId=${farm.id}`), 'settings');
  const stored = await settings();
  const KEYS = ['defaultRowSpacingCm', 'taraWarnDays', 'lotWarnDays', 'terminologyL2', 'defaultStartPoint', 'dosePct'];
  undo.push(async () => {
    const now = await settings();
    const back = Object.fromEntries(KEYS.filter((key) => now[key] !== stored[key]).map((key) => [key, stored[key]]));
    if (Object.keys(back).length > 0) must(await owner('PATCH', '/farm-settings', { farmId: farm.id, ...back, updatedAt: now.updatedAt }), 'settings back');
    const after = await settings();
    check('9.2 the farm settings are as they were', KEYS.every((key) => after[key] === stored[key]) && after.lockDate === stored.lockDate);
  });
  await panel.go('/registry/config');
  const setting = (label) => page.getByRole('textbox', { name: label });
  const set = async (label, text) => {
    const box = setting(label);
    await box.fill(text);
    return panel.write('PATCH', '/farm-settings', () => box.press('Enter'));
  };
  const ROW = t('registry.settings.rows.rowSpacing.label');
  const TARA = t('registry.settings.rows.tara.label');
  const LOT = t('registry.settings.rows.lot.label');
  const DOSE = /^Doza kənarlaşma/;
  const TERM2 = t('registry.settings.rows.level2.label');
  for (const [label, key, text, value] of [
    [ROW, 'defaultRowSpacingCm', stored.defaultRowSpacingCm === 335 ? '3,45' : '3,35', stored.defaultRowSpacingCm === 335 ? 345 : 335],
    [TARA, 'taraWarnDays', stored.taraWarnDays === 366 ? '365' : '366', stored.taraWarnDays === 366 ? 365 : 366],
    [LOT, 'lotWarnDays', stored.lotWarnDays === 111 ? '112' : '111', stored.lotWarnDays === 111 ? 112 : 111],
    [DOSE, 'dosePct', stored.dosePct === 33 ? '34' : '33', stored.dosePct === 33 ? 34 : 33],
    [TERM2, 'terminologyL2', `Sahə ${RUN}`, `Sahə ${RUN}`],
  ]) {
    const answer = await set(label, text);
    check(`6.1 ${key} written and read back`, answer.status === 200 && (await settings())[key] === value, answer.error ?? (await settings())[key]);
    await sleep(400);
  }
  const start = await set(/başlanğıc nöqtəsi$/, `Kənd tərəfi ${RUN}`);
  check('6.2 the start point written and read back', start.status === 200 && (await settings()).defaultStartPoint === `Kənd tərəfi ${RUN}`, start.error);
  panel.calls.length = 0;
  for (const [label, text, error] of [
    [ROW, '100,01', t('registry.settings.errors.metres')],
    [TARA, '367', t('registry.settings.errors.range', { min: 1, max: 366 })],
    [LOT, '0', t('registry.settings.errors.range', { min: 1, max: 366 })],
  ]) {
    await setting(label).fill(text);
    await setting(label).press('Enter');
    check(`6.3 «${text}» is a field error`, await panel.sees(error));
  }
  await sleep(500);
  check('6.4 nothing was sent for them', !panel.calls.some((call) => call.method === 'PATCH'));
  for (const [label, key] of [
    [ROW, 'defaultRowSpacingCm'],
    [TARA, 'taraWarnDays'],
    [LOT, 'lotWarnDays'],
    [TERM2, 'terminologyL2'],
  ]) {
    const answer = await set(label, '');
    const now = await settings();
    const standard = now.defaults?.[key];
    check(`6.5 ${key} emptied: null sent, the default is back`, answer.status === 200 && answer.sent[key] === null && (standard === undefined || now[key] === standard), { now: now[key], standard, error: answer.error });
    await sleep(400);
  }

  // ---- 7. the lock dialog: the preview only, never saved ----
  await panel.go('/finance');
  await page.getByRole('button', { name: t('finance.lock'), exact: true }).first().click();
  const day = field(t('finance.lockDialog.date'));
  const preview = await panel.write('POST', '/farm-settings/lock-date/preview', () => day.fill(dayFrom(-2)));
  check('7.1 the preview answers', preview.status === 200 || preview.status === 201, preview.data ?? preview.error);
  check('7.2 no «oxunmadı» line then', (await dialog().getByText(t('finance.lockDialog.openUnread')).count()) === 0);
  await panel.write('POST', '/farm-settings/lock-date/preview', () => day.fill(today)).catch(() => undefined);
  check('7.3 today: refused in the date text', (await panel.sees(t('finance.lockDialog.errors.date'))) && panel.expected(/lock-date\/preview 422 R-52-date/));
  while (panel.expected(/lock-date\/preview 422 R-52-date/)); // a retry of the same question
  await panel.close();
  check('7.4 the lock date did not move', (await settings()).lockDate === stored.lockDate, String(stored.lockDate));

  // ---- 8. a read-only role ----
  const viewer = await open('baxis.a@shoomla.az', farm.id);
  const asViewer = callerOf(viewer.token);
  for (const [path, body] of [
    ['/parties', { type: 'CUSTOMER', name: `QA Yox ${RUN}` }],
    ['/employees', { name: `QA Yox ${RUN}`, gender: 'MALE', isDriver: false, payMode: 'MONTHLY', salary: 100 }],
    ['/worker-categories', { name: `QA Yox ${RUN}`, payType: 'DAILY', rate: 100 }],
  ]) {
    const answer = await asViewer('POST', path, { clientUuid: randomUUID(), farmId: farm.id, ...body });
    check(`8.1 the Baxış cannot create ${path}: 403`, answer.status === 403, `${answer.status} ${answer.error?.code}`);
  }
  for (const [segment, title] of [
    ['customers', t('registry.form.newTitle.CUSTOMER')],
    ['suppliers', t('registry.form.newTitle.SUPPLIER')],
    ['landowners', t('registry.form.newTitle.LANDOWNER')],
    ['staff', NEW_STAFF],
    ['workers', t('registry.catalog.primary.workers')],
  ]) {
    await viewer.go(`/registry/${segment}`);
    await viewer.page.getByLabel(t('registry.searchLabel')).waitFor();
    const buttons = (await viewer.page.getByRole('button', { name: title }).count()) + (await viewer.page.getByRole('button', { name: new RegExp(`^${t('common.actions.edit')}`) }).count());
    check(`8.2 ${segment}: the list, no write button, the read-only note`, buttons === 0 && (await viewer.sees(t('common.readOnlyRole'))), buttons);
  }
  await viewer.go('/registry/config');
  check('8.3 the settings are text for the Baxış', (await viewer.sees(t('registry.settings.readOnly'))) && (await viewer.page.getByRole('textbox', { name: TARA }).count()) === 0);
  check('8.4 no unexpected answer, contract or page error for the Baxış', viewer.problems.length === 0, viewer.problems);
  await viewer.context.close();

  check('8.5 no unexpected answer, contract or page error for the Sahib', panel.problems.length === 0, panel.problems);
} catch (error) {
  check(`the run stopped: ${String(error).split('\n').slice(0, 6).join(' | ')}`, false);
} finally {
  for (const step of undo.toReversed())
    await step().catch((error) => check(`put back: ${String(error).split('\n')[0]}`, false));
  await browser.close();
}
console.log(failed === 0 ? 'ALL PASS' : `${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
