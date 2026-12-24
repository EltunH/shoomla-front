// Live run of slice A3 (docs/backend/sync-2026-12/a3.md) against the local real backend: the registry catalogues, the
// registry imports and exports, a Manager of one farm, the read-only role. Every write is read back from the API.
// Records are named «QA3 …» and deleted at the end (one material with stock stays for the refused delete); the Manager
// gets every farm back in `finally`.
// Usage: node scripts/parity/backend/live-a3.mjs [appUrl]
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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

const en = JSON.parse(readFileSync(new URL('../../../src/shared/i18n/locales/en.json', import.meta.url), 'utf8'));
/** A file's records: «;», every cell quoted or not, a doubled quote inside. */
const records = (text) => {
  const out = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const body = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < body.length; i += 1) {
    const char = body[i];
    if (quoted) {
      if (char === '"' && body[i + 1] === '"') { cell += '"'; i += 1; }
      else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ';') { row.push(cell); cell = ''; }
    else if (char === '\n') { out.push([...row, cell.replace(/\r$/, '')]); row = []; cell = ''; }
    else cell += char;
  }
  if (cell !== '' || row.length) out.push([...row, cell]);
  return out;
};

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
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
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
        await page.getByRole('button', { name: t('common.discard.confirm'), exact: true }).click({ timeout: 300 }).catch(() => {});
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
      await edit(name);
      await button(t('common.actions.delete')).click();
      await sees(t('registry.delete.title'));
      const confirm = button(t('common.actions.delete'));
      for (let tries = 0; tries < 30 && (await confirm.isDisabled()); tries += 1) await sleep(200);
      return confirm;
    };
    /** The import modal of the open tab: the text pasted, the counts line and the listed rows once the answer is in. */
    const paste = async (text) => {
      if ((await page.getByRole('dialog').count()) === 0) await page.getByRole('button', { name: t('registry.import'), exact: true }).click();
      const answered = page.waitForResponse((answer) => answer.url().startsWith(`${V1}/imports/`));
      await dialog().getByRole('textbox').fill(text);
      await answered;
      await sleep(500);
      const counts = (await dialog().getByText(/\d+ yeni · \d+ dəyişiksiz/).textContent({ timeout: 5000 }).catch(() => '')) ?? '';
      const rows = await dialog().getByRole('list', { name: t('importModal.previewLabel') }).getByRole('listitem').allInnerTexts().catch(() => []);
      return { counts, rows: rows.map((row) => row.replace(/\s+/g, ' ').trim()) };
    };
    const saveImport = () => dialog().getByRole('button', { name: /^Yaz — / });
    /** «İxrac»: the downloaded file, its name and its records. */
    const download = async () => {
      const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: t('registry.export'), exact: true }).click()]);
      return { name: file.suggestedFilename(), text: readFileSync(await file.path(), 'utf8') };
    };
    return { context, page, calls, problems, token, go, sees, expected, dialog, close, write, search, field, button, edit, remove, paste, saveImport, download };
  }


  const panel = await open('sahib.a@shoomla.az');
  const owner = callerOf(panel.token);
  const farms = must(await owner('GET', '/farms?limit=100'), 'farms');
  const farm = farms.find((item) => item.name === 'Demo Bağı');
  const farm2 = farms.find((item) => item.name === 'Demo Bağı 2');
  await panel.page.evaluate((id) => localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: id }, version: 1 })), farm.id);
  await panel.page.reload();
  await panel.page.waitForLoadState('networkidle');
  const { page, field, button, dialog } = panel;
  const SAVE = t('common.actions.save');
  const ADD = t('common.actions.add');
  const scope = (path) => (path === '/units' ? '' : `farmId=${farm.id}&`);
  /** Every page of a list, for a read back. */
  const all = async (path) => {
    const rows = [];
    for (let at = 1; ; at += 1) {
      const answer = await owner('GET', `${path}?${scope(path)}limit=100&page=${at}`);
      rows.push(...must(answer, path));
      if (rows.length >= answer.meta.total) return rows;
    }
  };
  const byName = async (path, name) => (await all(path)).find((row) => row.name === name);
  const drop = async (path, row) => must(await owner('DELETE', `${path}/${row.id}${path === '/units' ? '' : `?farmId=${farm.id}`}`), `delete ${row.name}`);
  const make = async (path, body) => must(await owner('POST', path, { clientUuid: randomUUID(), ...(path === '/units' ? {} : { farmId: farm.id }), ...body }), `create ${path}`);
  const PATHS = ['/varieties', '/products', '/product-categories', '/task-types', '/materials/catalog', '/units', '/loss-reasons', '/fin-categories', '/worker-categories', '/parties'];
  const KEEP = 'QA3 Qalıq saxla'; // the one material with stock, kept between the runs
  const sweep = async () => {
    for (const path of PATHS) for (const row of await all(path)) if (/^=?QA3 /.test(row.name) && row.name !== KEEP) await drop(path, row);
  };
  await sweep(); // what an interrupted run left
  undo.push(sweep);

  // ---- 1. every catalogue: create, edit, delete on the screen, each read back ----
  const label = (key) => t(`registry.catalog.${key}`);
  const pick = (name, value) => dialog().getByLabel(name).selectOption(value);
  const escaped = (text) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
  const unitRows = await all('/units');
  const kilo = unitRows.find((row) => row.systemKey === 'KILOGRAM');
  const CATALOGUES = [
    { segment: 'units', path: '/units', name: 'units.form.name',
      fill: () => field(escaped(label('units.form.short'))).fill('q3'), made: { shortName: 'q3', active: true },
      change: () => field(escaped(label('units.form.short'))).fill('q3b'), changed: { shortName: 'q3b' } },
    { segment: 'losses', path: '/loss-reasons', name: 'losses.form.name', made: { active: true, systemKey: null }, changed: {} },
    { segment: 'products', path: '/products', name: 'products.form.name',
      fill: () => pick(escaped(label('products.columns.unit')), kilo.id), made: { unitId: kilo.id },
      change: () => pick(escaped(label('products.columns.unit')), ''), changed: { unitId: null } },
    { segment: 'varieties', path: '/varieties', name: 'varieties.form.name',
      fill: async () => {
        await pick(escaped(label('varieties.columns.ripen')), 'AUTUMN');
        await field(escaped(label('varieties.form.storageMin'))).fill('3');
        await field(escaped(label('varieties.form.storageMax'))).fill('5');
      }, made: { ripening: 'AUTUMN', storageMonthsMin: 3, storageMonthsMax: 5 },
      change: () => field(escaped(label('varieties.form.storageMax'))).fill('6'), changed: { storageMonthsMin: 3, storageMonthsMax: 6 } },
    { segment: 'tasks', path: '/task-types', name: 'tasks.form.name',
      fill: () => field(escaped(label('tasks.form.norm'))).fill('40'), made: { workGroup: 'GENERAL', needsMaterial: false, normMilli: 40_000 },
      change: () => field(escaped(label('tasks.form.norm'))).fill('1,5'), changed: { normMilli: 1500 } },
    { segment: 'materials', path: '/materials/catalog', name: 'materials.form.name',
      fill: async () => {
        await pick(escaped(label('materials.form.category')), 'AGROCHEMICAL');
        await field(escaped(label('materials.form.phi'))).fill('3651');
        await field(escaped(label('materials.form.wash'))).fill('87601');
        await field(escaped(label('materials.form.doseNorm'))).fill('30');
        await field(escaped(label('materials.form.minStock'))).fill('2,5');
        const sent = panel.calls.length;
        await button(ADD).click();
        await sleep(600);
        check('1.0 materials: PHI 3651 and 87 601 hours are field errors, nothing sent', (await dialog().getByText(/^Ən çox (3.650|87.600) yazın$/).count()) === 2 && !panel.calls.slice(sent).some((call) => call.method === 'POST'));
        await field(escaped(label('materials.form.phi'))).fill('3650');
        await field(escaped(label('materials.form.wash'))).fill('87600');
      }, made: { isPreparation: true, phiDays: 3650, washHours: 87_600, doseNormMilli: 30_000, minQuantityMilli: 2500 },
      change: () => field(escaped(label('materials.form.phi'))).fill('14'), changed: { phiDays: 14, washHours: 87_600 } },
    { segment: 'categories', path: '/fin-categories', name: 'categories.form.name',
      fill: () => pick(escaped(label('categories.columns.kind')), 'CAPEX'), made: { type: 'CAPEX' }, changed: { type: 'CAPEX' } },
    { segment: 'workers', path: '/worker-categories', name: 'workers.form.name',
      fill: async () => {
        await field(escaped(label('workers.form.rate'))).fill('25');
        await field(escaped(label('workers.form.rateFemale'))).fill('20,5');
      }, made: { payType: 'DAILY', rate: 2500, rateFemale: 2050 },
      change: () => field(escaped(label('workers.form.rate'))).fill('30'), changed: { rate: 3000, rateFemale: 2050 } },
  ];
  for (const { segment, path, name: nameKey, fill, made, change, changed } of CATALOGUES) {
    const name = `QA3 ${segment} ${RUN}`;
    const nameField = () => field(escaped(label(nameKey)));
    await panel.go(`/registry/${segment}`);
    await page.getByRole('button', { name: label(`primary.${segment}`), exact: true }).click();
    await nameField().fill(name);
    await fill?.();
    const created = await panel.write('POST', path, () => button(ADD).click());
    await dialog().waitFor({ state: 'detached' }).catch(() => {});
    let row = await byName(path, name);
    check(`1.1 ${segment} created and read back`, created.status === 201 && same(row, made), created.error ?? row);
    await panel.close();
    await panel.search(name);
    if (segment === 'varieties') {
      const colour = await panel.write('PUT', '/varieties/', () => page.getByRole('group', { name: label('varieties.palette').replace(/\s*$/, '') + name }).or(page.getByRole('group', { name: new RegExp(name) })).first().getByRole('button', { name: '#475569' }).click());
      check('1.2 varieties: the colour picked and read back', colour.status === 200 && (await byName(path, name))?.color === '#475569', colour.error);
    }
    await panel.edit(name);
    await nameField().fill(`${name} b`);
    await change?.();
    const edited = await panel.write('PATCH', `${path}/`, () => button(SAVE).click());
    await dialog().waitFor({ state: 'detached' }).catch(() => {});
    row = await byName(path, `${name} b`);
    check(`1.3 ${segment} edited and read back`, edited.status === 200 && same(row, changed), edited.error ?? row);
    await panel.close();
    // The same name again: refused under the field or answered with the row that has it, never a second row.
    await page.getByRole('button', { name: label(`primary.${segment}`), exact: true }).click();
    await nameField().fill(`${name} B`);
    if (segment === 'units') await field(escaped(label('units.form.short'))).fill('q3c');
    if (segment === 'workers') await field(escaped(label('workers.form.rate'))).fill('1');
    await button(ADD).click();
    await sleep(1200);
    while (panel.expected(/POST \/[^ ]+ (409|422) 3\.10\.5-unique/));
    const twice = (await all(path)).filter((item) => item.name.toLowerCase() === `${name} b`.toLowerCase()).length;
    check(`1.4 ${segment}: the same name makes no second row`, twice === 1, twice);
    await panel.close();
    await panel.search(`${name} b`);
    const confirm = await panel.remove(`${name} b`);
    const free = await panel.sees(t('registry.delete.free'));
    const gone = await panel.write('DELETE', `${path}/`, () => confirm.click());
    check(`1.5 ${segment} deleted («sərbəst silinir» shown)`, free && gone.status === 200 && (await byName(path, `${name} b`)) === undefined, gone.error);
    await panel.close();
  }

  // ---- 2. a product category: made in the product form, renamed and deleted on its chip ----
  const crop = `QA3 bitki ${RUN}`;
  const group = `QA3 qrup ${RUN}`;
  await panel.go('/registry/products');
  await page.getByRole('button', { name: label('primary.products'), exact: true }).click();
  await field(escaped(label('products.form.name'))).fill(crop);
  await pick(escaped(label('products.columns.category')), { label: label('products.form.newCategoryOption') });
  await dialog().getByLabel(label('products.form.newCategoryPlaceholder')).fill(group);
  const cropMade = await panel.write('POST', '/products', () => button(ADD).click());
  const groupRow = await byName('/product-categories', group);
  check('2.1 a new category with the product: both read back', cropMade.status === 201 && groupRow !== undefined && (await byName('/products', crop))?.categoryId === groupRow.id, cropMade.error);
  await sleep(800);
  await page.getByRole('button', { name: t('registry.catalog.products.chips.renameLabel', { name: group }) }).click();
  await field(escaped(label('products.form.name'))).fill(`${group} b`);
  const regroup = await panel.write('PATCH', '/product-categories/', () => button(SAVE).click());
  check('2.2 the category renamed', regroup.status === 200 && (await byName('/product-categories', `${group} b`)) !== undefined, regroup.error);
  await sleep(800);
  await page.getByRole('button', { name: t('registry.catalog.products.chips.deleteLabel', { name: `${group} b` }) }).click();
  check('2.3 the delete names the product that uses it', await panel.sees(t('registry.delete.warn', { n: 1, what: t('registry.catalog.impact.prodcat') })));
  const ungroup = await panel.write('DELETE', '/product-categories/', () => button(t('common.actions.delete')).click());
  check('2.4 the category deleted, the product stays', ungroup.status === 200 && (await byName('/product-categories', `${group} b`)) === undefined && (await byName('/products', crop)) !== undefined, ungroup.error);
  await panel.close();

  // ---- 3. a refused delete: a material with stock ----
  let held = await byName('/materials/catalog', KEEP);
  if (!held) {
    held = await make('/materials/catalog', { name: KEEP, unitId: kilo.id, isPreparation: false });
    must(await owner('POST', '/imports/opening-stock', { farmId: farm.id, dryRun: false, csv: `Material;Miqdar;Qiymət (₼/vahid);Qeyd\n${KEEP};5;;` }), 'opening stock');
  }
  const reload = async () => {
    await page.reload(); // rows made through the API are not in the page's cache
    await page.waitForLoadState('networkidle');
  };
  await panel.go('/registry/materials');
  await reload();
  await panel.search(KEEP);
  await panel.edit(KEEP);
  await button(t('common.actions.delete')).click();
  const blockedText = await panel.sees('Material silinmir — 5');
  check('3.1 a material with stock: the reason with its stock, «Sil» off', blockedText && (await button(t('common.actions.delete')).isDisabled()), await dialog().innerText());
  await panel.close();
  const forced = await owner('DELETE', `/materials/catalog/${held.id}?farmId=${farm.id}`);
  check('3.2 the backend refuses it too; the row stays', forced.status === 422 && forced.error?.rule === '3.7.5-stock' && (await byName('/materials/catalog', KEEP)) !== undefined, forced.error);

  // ---- 4. system rows: a label of ours in both languages for every backend key ----
  for (const [path, node] of [['/units', 'units'], ['/loss-reasons', 'losses'], ['/product-categories', 'prodcat'], ['/products', 'products'], ['/varieties', 'varieties'], ['/task-types', 'tasks'], ['/fin-categories', 'fincat'], ['/materials/catalog', 'materials']]) {
    const keys = (await all(path)).map((row) => row.systemKey).filter((key) => key && key !== 'LEGACY_FERTIGATION');
    const missing = keys.filter((key) => az.registry.system[node][key] === undefined || en.registry.system[node][key] === undefined);
    check(`4.1 ${path}: ${keys.length} system rows, each with an az and an en label`, keys.length > 0 && missing.length === 0, missing.join(' '));
  }
  await panel.go('/registry/units');
  check('4.2 az: «Kiloqram», no pencil on a system row', (await panel.sees(az.registry.system.units.KILOGRAM.name)) && (await page.getByRole('button', { name: `${t('common.actions.edit')}: ${az.registry.system.units.KILOGRAM.name}`, exact: true }).count()) === 0);
  const language = (value) => page.evaluate((to) => localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: to }, version: 1 })), value);
  await language('en');
  await page.reload();
  await page.waitForLoadState('networkidle');
  check('4.3 en: the same row in English', await panel.sees(en.registry.system.units.KILOGRAM.name), en.registry.system.units.KILOGRAM.name);
  await language('az');
  await page.reload();
  await page.waitForLoadState('networkidle');

  // ---- 5. the imports: a file with errors, a good file, the same file twice ----
  const product = (await all('/products')).find((row) => row.systemKey === 'APPLE') ?? (await all('/products')).find((row) => row.active);
  const productWord = az.registry.system.products[product.systemKey] ?? product.name;
  const IMPORTS = [
    { segment: 'customers', path: '/parties', head: 'Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd', bad: [';;;;;x', 'QA3 Səhv;Topdan;12;;;'],
      texts: [t('registry.importRule.NAME_EMPTY'), `${t('registry.importRule.NOV_INVALID', { value: 'Topdan' })}; ${t('registry.importRule.PHONE_INVALID', { value: '12' })}`],
      good: (name) => `${name};fiziki;+994 50 111 22 33;Quba;;"sətir 1\nsətir 2"`,
      want: { type: 'CUSTOMER', legalForm: 'INDIVIDUAL', phone: '+994 50 111 22 33', address: 'Quba', note: 'sətir 1 sətir 2' } },
    { segment: 'workers', path: '/worker-categories', head: 'Kateqoriya adı;Kişi ₼/gün;Qadın ₼/gün', bad: [';10;', 'QA3 Səhv;abc;'],
      texts: [t('registry.importRule.NAME_SHORT'), 'abc'], good: (name) => `${name};25,5;20`, want: { payType: 'DAILY', rate: 2550, rateFemale: 2000 } },
    { segment: 'varieties', path: '/varieties', head: 'Sort adı;Məhsul;Yetişmə;Saxlama', bad: [`X;${productWord};;`, 'QA3 Səhv;Yoxdur;;'],
      texts: [t('registry.importRule.NAME_SHORT'), 'Yoxdur'], good: (name) => `${name};${productWord};Sentyabr;4-6`, want: { productId: product.id, ripening: 'AUTUMN', storageMonthsMin: 4, storageMonthsMax: 6 } },
    { segment: 'tasks', path: '/task-types', head: 'Ad;Vahid;Norma (adambaşı/gün)', bad: ['X;cərgə;', 'QA3 Səhv;yoxvahid;'],
      texts: [t('registry.importRule.NAME_SHORT'), 'yoxvahid'], good: (name) => `${name};cərgə;8`, want: { normMilli: 8000, workGroup: 'GENERAL' } },
    { segment: 'materials', path: '/materials/catalog', head: 'Ad;Vahid;Min qalıq;PHI (gün);Doza norması;Doza vahidi', bad: ['X;kq;;;;', 'QA3 Səhv;kq;abc;;;'],
      texts: [t('registry.importRule.NAME_SHORT'), 'abc'], good: (name) => `${name};kq;2,5;14;300;ml/100L`, want: { unitId: kilo.id, minQuantityMilli: 2500, phiDays: 14, doseNormMilli: 300_000, isPreparation: true } },
  ];
  for (const { segment, path, head, bad, texts, good, want } of IMPORTS) {
    const name = `QA3 idxal ${segment} ${RUN}`;
    const other = `QA3 başqa ${segment} ${RUN}`;
    await panel.go(`/registry/${segment}`);
    const wrong = await panel.paste([head, ...bad].join('\n'));
    check(`5.1 ${segment}: two broken rows, each with its reason, «Yaz» off`, wrong.counts.startsWith('0 yeni · 0 dəyişiksiz (ötürülür) · 2 xəta') && texts.every((text, at) => wrong.rows[at]?.includes(text)) && (await panel.saveImport().isDisabled()), wrong);
    while (panel.expected(/POST \/imports\/[a-z-]+ 422 IM-rows/));
    if (segment === 'customers') check('5.2 customers: the note names the farm the rows go to', await panel.sees('Sətirlər «Demo Bağı» bağına yazılır'));
    const file = [`${head};Bağ`, `${good(name)};${farm.name}`, `${good(other)};${farm2.name}`].join('\n');
    const fine = await panel.paste(file);
    check(`5.3 ${segment}: one new row, the other farm’s passed over`, fine.counts.startsWith('1 yeni · 0 dəyişiksiz (ötürülür) · 0 xəta · başqa bağ — 1'), fine);
    const wrote = await panel.write('POST', '/imports/', () => panel.saveImport().click());
    await dialog().waitFor({ state: 'detached' }).catch(() => {});
    const row = await byName(path, name);
    check(`5.4 ${segment}: written and read back, the other farm’s row not`, wrote.sent.dryRun === false && wrote.data?.created === 1 && same(row, want) && (await byName(path, other)) === undefined, wrote.error ?? row);
    const again = await panel.paste(file);
    check(`5.5 ${segment}: the same file again changes nothing`, again.counts.startsWith('0 yeni · 1 dəyişiksiz (ötürülür) · 0 xəta · başqa bağ — 1') && (await panel.saveImport().isDisabled()), again.counts);
    await panel.close();
  }

  // ---- 6. a second page: more than 100 crews from one file ----
  const crews = await all('/worker-categories');
  const extra = Math.max(3, 103 - crews.length);
  await panel.go('/registry/workers');
  const many = await panel.paste(['Kateqoriya adı;Kişi ₼/gün;Qadın ₼/gün', ...Array.from({ length: extra }, (_, at) => `QA3 səhifə ${RUN} ${at + 1};10;`)].join('\n'));
  await panel.write('POST', '/imports/', () => panel.saveImport().click());
  await dialog().waitFor({ state: 'detached' }).catch(() => {});
  panel.calls.length = 0;
  await page.reload();
  await page.waitForLoadState('networkidle');
  const total = crews.length + extra;
  check('6.1 the second page is asked and the count is the whole list', panel.calls.some((call) => /^\/worker-categories\?.*page=2/.test(call.path) && call.status === 200) && (await panel.sees(t('registry.subtitle', { count: total }))), `${many.counts} · ${total}`);
  await panel.search(`QA3 səhifə ${RUN} ${extra}`);
  check('6.2 the last row of the file is found on the screen', await panel.sees(`QA3 səhifə ${RUN} ${extra}`));

  // ---- 7. the exports: opened and read ----
  const formula = (segment) => `=QA3 ${segment} ${RUN}`;
  await make('/parties', { type: 'CUSTOMER', name: formula('customers') });
  await make('/parties', { type: 'SUPPLIER', name: formula('suppliers') });
  await make('/parties', { type: 'LANDOWNER', name: formula('landowners') });
  await make('/worker-categories', { name: formula('workers'), payType: 'DAILY', rate: 100 });
  await make('/varieties', { name: formula('varieties'), productId: product.id });
  await make('/task-types', { name: formula('tasks'), unitId: kilo.id, workGroup: 'GENERAL', needsMaterial: false });
  await make('/materials/catalog', { name: formula('materials'), unitId: kilo.id, isPreparation: false });
  await reload();
  const PARTY_HEAD = 'Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd;Mənbə;Status';
  let customersFile = '';
  for (const [segment, query, head] of [
    ['customers', '/parties?type=CUSTOMER&', PARTY_HEAD],
    ['suppliers', '/parties?type=SUPPLIER&', PARTY_HEAD],
    ['landowners', '/parties?type=LANDOWNER&', PARTY_HEAD.replace('Növ;', '')],
    ...IMPORTS.slice(1).map((item) => [item.segment, `${item.path}?`, `${item.head};Mənbə;Status`]),
  ]) {
    await panel.go(`/registry/${segment}`);
    await panel.sees(formula(segment)); // the tab before keeps its view until this one is loaded
    const file = await panel.download();
    const [first, ...rows] = records(file.text);
    const count = (await owner('GET', `${query}farmId=${farm.id}&limit=1`)).meta.total;
    check(`7.1 ${segment}: ${file.name}: the header, ${count} rows, a «=» cell guarded, the BOM`, file.text.startsWith('\uFEFF') && first.join(';') === head && rows.length === count && rows.some((row) => row[0] === `'${formula(segment)}`) && rows.every((row) => row.length === first.length), `${first.join(';')} :: ${rows.length}`);
    if (segment === 'customers') customersFile = file.text;
  }
  await panel.go('/registry/customers');
  const round = await panel.paste(customersFile);
  check('7.2 the customers’ file reads back: nothing new, no error', /^0 yeni · \d+ dəyişiksiz \(ötürülür\) · 0 xəta$/.test(round.counts), round.counts === '' ? round : `${round.counts} ${round.rows.filter((row) => row.includes('XƏTA')).join(' | ')}`);
  while (panel.expected(/POST \/imports\/parties 422 IM-rows/));
  await panel.close();
  for (const path of ['/worker-categories/export', '/varieties/export', '/task-types/export', '/materials/catalog/export']) {
    const file = must(await owner('GET', `${path}?farmId=all`), path);
    const [first, ...rows] = records(file.content);
    check(`7.3 ${path} of every farm: «Bağ» last, both farms, the row count`, first.at(-1) === 'Bağ' && rows.length === file.rowCount && new Set(rows.map((row) => row.at(-1))).size >= (path.startsWith('/worker') ? 1 : 2), `${rows.length} / ${file.rowCount}`);
  }

  // ---- 8. a Manager of one farm ----
  const findBoss = async () => must(await owner('GET', '/users?limit=100'), 'users').find((row) => row.email === 'menecer.a@shoomla.az');
  const scopeTo = async (next) => {
    const row = await findBoss();
    return must(await owner('PATCH', `/users/${row.id}`, { updatedAt: row.updatedAt, scope: next }), 'the Manager’s farms');
  };
  undo.push(() => scopeTo({ allFarms: true, farmIds: [] }));
  await scopeTo({ allFarms: false, farmIds: [farm.id] });
  const boss = await open('menecer.a@shoomla.az', farm.id);
  const asBoss = callerOf(boss.token);
  await boss.go('/registry/varieties');
  const sort = formula('varieties');
  await boss.search(sort);
  check('8.1 varieties: «Yeni sort» is there, the palette is not', (await boss.page.getByRole('button', { name: label('primary.varieties'), exact: true }).count()) === 1 && (await boss.sees(sort)) && (await boss.page.getByRole('button', { name: '#475569' }).count()) === 0);
  const sortRow = await byName('/varieties', sort);
  const painted = await asBoss('PUT', `/varieties/${sortRow.id}/color`, { color: '#475569' });
  check('8.2 the backend refuses his colour: 403', painted.status === 403 && painted.error?.code === 'FORBIDDEN_SCOPE', painted.error);
  await boss.go('/registry/units');
  await boss.sees(az.registry.system.units.KILOGRAM.name);
  check('8.3 units: no write button', (await boss.page.getByRole('button', { name: label('primary.units'), exact: true }).count()) === 0);
  await boss.go('/registry/losses');
  await boss.page.getByRole('button', { name: label('primary.losses'), exact: true }).click();
  await boss.field(escaped(label('losses.form.name'))).fill(`QA3 menecer ${RUN}`);
  const his = await boss.write('POST', '/loss-reasons', () => boss.button(ADD).click());
  check('8.4 he writes his farm’s catalogue', his.status === 201 && (await byName('/loss-reasons', `QA3 menecer ${RUN}`)) !== undefined, his.error);
  await boss.close();
  await boss.go('/registry/suppliers');
  const passed = await boss.paste(`Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd;Bağ\nQA3 onun ${RUN};;;;;;${farm.name}\nX;;;;;;${farm2.name}`);
  check('8.5 his import passes the other farm’s row over, unchecked', passed.counts.startsWith('1 yeni · 0 dəyişiksiz (ötürülür) · 0 xəta · başqa bağ — 1'), passed);
  await boss.close();
  check('8.6 no unexpected answer, contract or page error for the Manager', boss.problems.length === 0, boss.problems);
  await boss.context.close();

  // ---- 9. a read-only role ----
  const viewer = await open('baxis.a@shoomla.az', farm.id);
  const asViewer = callerOf(viewer.token);
  for (const { segment, path } of CATALOGUES) {
    await viewer.go(`/registry/${segment}`);
    await viewer.page.getByLabel(t('registry.searchLabel')).waitFor();
    const buttons = (await viewer.page.getByRole('button', { name: label(`primary.${segment}`), exact: true }).count()) + (await viewer.page.getByRole('button', { name: new RegExp(`^${t('common.actions.edit')}`) }).count()) + (await viewer.page.getByRole('button', { name: t('registry.import'), exact: true }).count()) + (await viewer.page.getByRole('switch').count()) + (await viewer.page.getByRole('button', { name: '#475569' }).count());
    const refused = await asViewer('POST', path, { clientUuid: randomUUID(), ...(path === '/units' ? { shortName: 'x' } : { farmId: farm.id }), name: `QA3 yox ${RUN}` });
    check(`9.1 ${segment}: no write button, the read-only note, a create is 403`, buttons === 0 && (await viewer.sees(t('common.readOnlyRole'))) && refused.status === 403, `${buttons} ${refused.status} ${refused.error?.code}`);
  }
  await viewer.go('/registry/customers');
  const readers = await viewer.download();
  check('9.2 the Baxış downloads the list', records(readers.text).length > 1, readers.name);
  check('9.3 no unexpected answer, contract or page error for the Baxış', viewer.problems.length === 0, viewer.problems);
  await viewer.context.close();

  check('10 no unexpected answer, contract or page error for the Sahib', panel.problems.length === 0, panel.problems);
} catch (error) {
  for (const [at, open] of browser.contexts().flatMap((context) => context.pages()).entries()) await open.screenshot({ path: join(tmpdir(), `live-a3-${at}.png`) }).catch(() => {});
  check(`the run stopped: ${String(error).split('\n').slice(0, 6).join(' | ')}`, false);
} finally {
  for (const step of undo.toReversed())
    await step().catch((error) => check(`put back: ${String(error).split('\n')[0]}`, false));
  await browser.close();
}
console.log(failed === 0 ? 'ALL PASS' : `${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
