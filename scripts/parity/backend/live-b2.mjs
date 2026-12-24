// Live run of slice B2 (docs/backend/sync-2026-12/b2.md) against the local real backend: plantings and seasons as the
// Owner and as a Manager without field work / money. Every write is on a product, kvartal and season made here.
// Usage: node scripts/parity/backend/live-b2.mjs [appUrl]
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5192';
const V1 = `${APP}/v1`;
const OUT = new URL('./out/', import.meta.url);
const az = JSON.parse(
  readFileSync(new URL('../../../src/shared/i18n/locales/az.json', import.meta.url), 'utf8'),
);
const TERMS = { term: 'kvartal', Term: 'Kvartal' };
const t = (key, vars = {}) =>
  key
    .split('.')
    .reduce((node, part) => node[part], az)
    .replace(/\{\{(\w+)\}\}/g, (_, name) => ({ ...TERMS, ...vars })[name] ?? '');
const dmy = (iso) => iso.split('-').reverse().join('.');

let failed = 0;
const check = (name, ok, seen = '') => {
  if (!ok) failed += 1;
  const text = seen === '' ? '' : ` :: ${typeof seen === 'string' ? seen : JSON.stringify(seen)}`;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${text}`);
};
async function login(name) {
  const res = await fetch(`${V1}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: `${name}.b@shoomla.az`, password: 'demo1234' }),
  });
  if (!res.ok) throw new Error(`login ${name} ${res.status}`);
  return (await res.json()).data.accessToken;
}
const caller = (token) => async (method, path, body) => {
  const res = await fetch(V1 + path, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, data: json.data, error: json.error };
};
const must = ({ status, data, error }, what) => {
  if (status >= 400) throw new Error(`${what}: ${status} ${JSON.stringify(error)}`);
  return data;
};

const owner = caller(await login('sahib'));
const farm = must(await owner('GET', '/farms?limit=100'), 'farms').find((item) => item.name === 'Demo Bağı');
const farmId = farm.id;
const F = `farmId=${farmId}`;
const TODAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Baku' }).format(new Date());
const addDays = (iso, n) =>
  new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

// ---- own product, sorts, kvartals, plantings
const tag = `${TODAY.slice(5)}-${new Date().toISOString().slice(11, 19)}`;
const apple = must(await owner('GET', `/products?${F}&limit=100`), 'products').find((x) => x.systemKey === 'APPLE');
const post = async (path, body, what) =>
  must(await owner('POST', path, { clientUuid: randomUUID(), farmId, ...body }), what);
const product = await post(
  '/products',
  { name: `B2 Meyvə ${tag}`, categoryId: apple.categoryId, unitId: apple.unitId ?? null, lifespanYears: 30 },
  'product',
);
const sort = await post('/varieties', { name: `B2 Sort ${tag}`, productId: product.id }, 'variety');
const newParcel = () =>
  post(
    '/parcels',
    {
      ...{ productId: product.id, rowSpacingCm: 400, treeSpacingCm: 200, sectionGapCm: 0 },
      ...{ startPoint: 'B2', rowGroups: [{ rowCount: 10, lengthCm: 10_000 }] },
    },
    'parcel',
  );
const parcel = await newParcel();
const other = await newParcel();
const plant = (parcelId, fromRow, toRow) =>
  post(
    '/plantings',
    {
      ...{ parcelId, varietyId: sort.id, rowRanges: [{ fromRow, toRow }] },
      ...{ plantDate: '2023-03-01', treeAge: 2, mode: 'RETROSPECTIVE' },
    },
    'planting',
  );
await plant(parcel.id, 1, 5);
await plant(other.id, 1, 5);
const plantings = must(await owner('GET', `/plantings?${F}&limit=100`), 'plantings');
const planting = plantings.find((row) => row.parcelId === parcel.id);
const second = plantings.find((row) => row.parcelId === other.id);
console.log('planting keys:', Object.keys(planting).join(' '));
const seasonsNow = async () =>
  must(await owner('GET', `/seasons?${F}&limit=100`), 'seasons').filter((x) => x.productId === product.id);
let seasons = await seasonsNow();
console.log('own seasons:', JSON.stringify(seasons.map((x) => [x.startOn, x.endOn, x.status])));

const tasks = must(await owner('GET', `/task-types?${F}&limit=100`), 'task types');
const task = tasks.find((x) => x.systemKey !== 'HARVEST' && !x.materialRequired) ?? tasks[0];
const cats = must(await owner('GET', `/worker-categories?${F}`), 'categories');
const daily =
  cats.find((x) => x.payType === 'DAILY') ??
  (await post(
    '/worker-categories',
    { name: 'Fəhlə B2', payType: 'DAILY', rate: 2_000, paySchedule: { everyDays: 7, startOn: '2026-12-01' } },
    'category',
  ));
const work = async (parcelId) => {
  const res = await owner('POST', '/work-entries', {
    ...{ clientUuid: randomUUID(), farmId, businessDate: TODAY, payMode: 'DAILY' },
    workers: [{ categoryId: daily.id, headcount: 2, rate: 2_000 }],
    entries: [{ parcelId, taskTypeId: task.id, rowRanges: [{ fromRow: 1, toRow: 5 }] }],
  });
  return must(res, 'work entry');
};
await work(parcel.id);

// ---- the browser
const browser = await chromium.launch();
async function session(name, { width = 1280, selection = farmId } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, timezoneId: 'Asia/Baku' });
  context.setDefaultTimeout(12_000);
  await context.addInitScript(
    ([chosen]) => {
      localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: 'az' }, version: 1 }));
      localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: chosen }, version: 1 }));
    },
    [selection],
  );
  const page = await context.newPage();
  const calls = [];
  const problems = [];
  page.on('response', async (res) => {
    if (!res.url().startsWith(V1)) return;
    const path = res.url().slice(V1.length);
    const call = { method: res.request().method(), path, status: res.status(), sent: res.request().postDataJSON?.() };
    calls.push(call);
    if (res.status() >= 400 && !path.startsWith('/auth/')) {
      const body = await res.json().catch(() => null);
      problems.push(`${call.method} ${path} ${call.status} ${JSON.stringify(body?.error ?? '').slice(0, 220)}`);
    }
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error' && msg.text().includes('does not match the contract')) problems.push(msg.text().slice(0, 500));
  });
  page.on('pageerror', (error) => problems.push(`pageerror ${String(error).split('\n')[0]}`));
  await page.goto(`${APP}/login`);
  await page.locator('input[type=email]').fill(`${name}.b@shoomla.az`);
  await page.locator('input[type=password]').fill('demo1234');
  await page.locator('button[type=submit]').click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 20_000 });
  const go = async (path) => {
    await page.evaluate((to) => {
      window.history.pushState({}, '', to);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, path);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(700);
  };
  return {
    ...{ page, calls, problems, go, close: () => context.close() },
    shot: (file) =>
      page.screenshot({ path: new URL(`b2-${file}.png`, OUT).pathname.replace(/^\/(\w:)/, '$1') }),
    overflow: () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    last: (method, pattern) => calls.findLast((x) => x.method === method && pattern.test(x.path)),
  };
}
const dialogOf = (page) => page.getByRole('dialog');
const press = async (page, name) => {
  await page.waitForTimeout(500);
  await dialogOf(page).getByRole('button', { name, exact: true }).click();
};
const closed = (page) =>
  dialogOf(page).waitFor({ state: 'hidden', timeout: 15_000 }).then(() => true, () => false);
const seen = (locator) => locator.first().waitFor({ timeout: 8000 }).then(() => true, () => false);
const step = async (name, run) => {
  try {
    await run();
  } catch (error) {
    check(name, false, String(error).split('\n').slice(0, 4).join(' '));
  }
};
const listUrl = (id) => `/plantings?parcel=${id}`;
const openCard = async (s, id) => {
  // A fresh page: an open card would close on the click.
  await s.page.reload();
  await s.page.waitForTimeout(2000);
  await s.go(listUrl(id));
  await s.page.getByRole('button', { name: new RegExp(`B2 Sort ${tag}`) }).last().click();
  await s.page.waitForTimeout(400);
};
const openDelete = async (s, id) => {
  await openCard(s, id);
  await s.page.getByRole('button', { name: t('plantings.card.delete'), exact: true }).click();
  await dialogOf(s.page).waitFor();
  await s.page.waitForTimeout(900);
};
const openSeasons = async (s) => {
  await s.page.reload();
  await s.page.waitForTimeout(2000);
  await s.go('/plantings');
  await s.page.getByRole('button', { name: t('plantings.season.manage') }).click();
  await s.page.waitForLoadState('networkidle');
  await s.page.waitForTimeout(700);
  const panel = s.page.getByRole('region', { name: t('plantings.season.panelTitle') });
  const label = `Demo Bağı · ${product.name}`;
  // The block of the own season: the innermost div that holds its label and its sort table.
  const block = panel
    .locator('div.overflow-hidden')
    .filter({ has: s.page.getByRole('button', { name: label }) })
    .first();
  return { panel, block, label };
};

// ---- the Manager's rights, put back at the end
const manager = async () => must(await owner('GET', `/roles?${F}`), 'roles').find((x) => x.role === 'MANAGER');
const before = await manager();
const moneyOn = before.toggles.find((x) => x.key === 'SEE_MONEY').on;
console.log('MANAGER:', JSON.stringify(before.modules), 'SEE_MONEY', moneyOn);
const setLevel = async (module, level) => {
  const row = await manager();
  if (row.modules[module] === level) return;
  must(await owner('PUT', `/roles/MANAGER/modules/${module}`, { farmId, level, updatedAt: row.updatedAt }), `${module} ${level}`);
};
const setMoney = async (on) => {
  const row = await manager();
  if (row.toggles.find((x) => x.key === 'SEE_MONEY').on === on) return;
  must(
    await owner('PUT', '/roles/MANAGER/modules/finance/toggles/SEE_MONEY', { farmId, on, updatedAt: row.updatedAt }),
    `SEE_MONEY ${on}`,
  );
};

const own = await session('sahib');
const { page } = own;
try {
  await step('F-1 owner', async () => {
    await openDelete(own, parcel.id);
    const text = (await dialogOf(page).innerText()).replaceAll('\n', ' ');
    check('F-1 the Owner sees the block with its entries', /1 iş qeydi var \(/.test(text), text.slice(0, 260));
    await press(page, t('plantings.deleteDialog.cancel'));
  });

  await step('F-1 race', async () => {
    await openDelete(own, other.id);
    await work(other.id);
    await press(page, t('plantings.deleteDialog.confirm'));
    await page.waitForTimeout(1500);
    const text = (await dialogOf(page).innerText()).replaceAll('\n', ' ');
    const res = own.last('DELETE', /^\/plantings\//);
    check('F-1 a work entry made meanwhile: 422 and the block text', res?.status === 422 && /1 iş qeydi var/.test(text), { status: res?.status, text: text.slice(0, 200) });
    await own.shot('delete-race');
    await press(page, t('plantings.deleteDialog.cancel'));
  });

  await step('F-1 no field work', async () => {
    await setLevel('plantings', 'FULL');
    await setLevel('fieldWork', 'NONE');
    const s = await session('menecer');
    await openDelete(s, parcel.id);
    const text = await dialogOf(s.page).innerText();
    const button = dialogOf(s.page).getByRole('button', { name: t('plantings.deleteDialog.confirm'), exact: true });
    check('F-1 a Manager without field-work READ: the count blocks', text.includes(t('plantings.deleteDialog.blockedCount', { count: 1 })) && (await button.getAttribute('aria-disabled')) === 'true', text.replaceAll('\n', ' ').slice(0, 260));
    await s.shot('delete-blind');
    if (s.problems.length) console.log('  menecer:', s.problems.join('\n    '));
    await s.close();
    await setLevel('fieldWork', before.modules.fieldWork);
  });

  await step('F-2 money', async () => {
    if (before.modules.finance === 'NONE') await setLevel('finance', 'VIEW');
    await setMoney(false);
    const s = await session('menecer');
    await s.go(`${listUrl(parcel.id)}&tab=history`);
    const history = await s.page.locator('main').innerText();
    check('F-2 history without SEE_MONEY: no error', !history.includes(t('common.actions.retry')) && s.problems.length === 0, s.problems);
    await s.shot('history-blind');
    const { block } = await openSeasons(s);
    const text = (await block.innerText()).replaceAll('\n', ' ');
    check('F-2 the season block: «—» for money, no 0 ₼, no error', s.last('GET', /^\/finance\/maya/)?.status === 200 && !/0 ₼/.test(text) && !text.includes(t('common.actions.retry')), text.slice(0, 330));
    await s.go('/finance?tab=cost-price');
    const maya = (await s.page.locator('main').innerText()).replaceAll('\n', ' ');
    // The forecast and the overview are other reads of this screen (b2.md, «Handed over»).
    const mine = s.problems.filter((line) => /finance\/maya(\?| does)/.test(line));
    check('F-2 /finance/maya on the Maya screen without SEE_MONEY', mine.length === 0, maya.slice(0, 200));
    console.log('  other reads there:', [...new Set(s.problems)].join('\n    ') || 'none');
    await s.shot('maya-blind');
    await s.close();

    await setLevel('finance', 'NONE');
    const blind = await session('menecer');
    const seasonBlock = (await openSeasons(blind)).block;
    const rows = (await seasonBlock.innerText()).replaceAll('\n', ' ');
    check('F-2 without Maliyyə: the maya is not asked, the block stays', !blind.calls.some((x) => x.path.startsWith('/finance/maya')) && blind.problems.length === 0 && rows.includes(sort.name), blind.problems.length ? blind.problems : rows.slice(0, 260));
    await blind.shot('season-nofinance');
    await blind.close();
  });

  await step('edit', async () => {
    for (const age of ['3', '4']) {
      await openCard(own, parcel.id);
      await page.getByRole('button', { name: t('plantings.card.edit'), exact: true }).click();
      await dialogOf(page).waitFor();
      await page.waitForTimeout(900);
      await dialogOf(page).getByLabel(t('plantings.drawer.treeAge')).fill(age);
      await page.waitForTimeout(1200);
      await press(page, t('plantings.drawer.save'));
      const ok = await closed(page);
      const patch = own.last('PATCH', /^\/plantings\//);
      check(`updatedAt round trip, tree age ${age}`, ok && patch?.status === 200, { status: patch?.status, sent: Object.keys(patch?.sent ?? {}) });
    }
    const stale = await owner('PATCH', `/plantings/${planting.id}`, { farmId, updatedAt: '2020-01-01T00:00:00.000Z', treeAge: 5 });
    check('a stale token is a 409', stale.status === 409, stale.error);
    await openCard(own, parcel.id);
    await own.shot('card');
    const card = (await page.locator('main').innerText()).replaceAll('\n', ' ');
    check('the card has no invented age / stage', !/NaN|undefined/.test(card), card.slice(-420));
  });

  await step('harvest window', async () => {
    const res = await owner('PUT', `/farms/${farmId}/varieties/${sort.id}/harvest-window`, { from: '02-29', to: '03-20' });
    check('the backend keeps 02-29', res.status === 200, res.data ?? res.error);
    await page.reload();
    await page.waitForTimeout(2000);
    const { block } = await openSeasons(own);
    console.log('  window in the row:', /\d\d\.\d\d–\d\d\.\d\d/.exec(await block.innerText())?.[0]);
    await block.locator('[data-season-sort-row]').first().click();
    await dialogOf(page).waitFor();
    const values = await dialogOf(page).locator('input').evaluateAll((all) => all.map((x) => `${x.type}=${x.value}`));
    console.log('  02-29 in the sort dialog:', values.join(' | '));
    await own.shot('sort-dialog');
    await page.keyboard.press('Escape');
  });

  await step('archived kvartal', async () => {
    const row = must(await owner('GET', `/parcels/${other.id}?${F}`), 'other');
    must(await owner('PATCH', `/parcels/${other.id}`, { farmId, updatedAt: row.updatedAt, status: 'ARCHIVED', archiveReason: 'B2 canlı' }), 'archive');
    const season = (await seasonsNow()).find((x) => x.status === 'OPEN');
    const list = must(await owner('GET', `/seasons/${season.id}/parcels?${F}`), 'season parcels');
    console.log('  the read lists the archived kvartal:', list.some((x) => x.parcelId === other.id));
    const { block } = await openSeasons(own);
    await block.getByRole('button', { name: /^▸ Kvartal/ }).click();
    const text = (await block.innerText()).replaceAll('\n', ' ');
    check('an archived kvartal is no row of the open season', text.includes('Kvartal: 1') && !/ — əkmə/.test(text), text.slice(-200));
  });

  await step('close and reopen', async () => {
    const first = (await seasonsNow()).find((x) => x.status === 'OPEN');
    const { block, label } = await openSeasons(own);
    const openClose = async () => {
      await block.getByRole('button', { name: t('plantings.season.close'), exact: true }).click();
      await dialogOf(page).waitFor();
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(900);
    };
    await openClose();
    const dialog = dialogOf(page);
    const items = () => dialog.getByRole('listitem').count();
    const shown = await items();
    console.log('  checks:', (await dialog.getByRole('listitem').allInnerTexts()).join(' | '));
    const submit = dialog.getByRole('button', { name: t('plantings.closeDialog.submit'), exact: true });
    for (const [value, text] of [
      [addDays(first.startOn, -1), t('plantings.closeDialog.endBeforeStart', { start: dmy(first.startOn) })],
      [addDays(TODAY, 3), t('plantings.closeDialog.endInFuture')],
    ]) {
      await dialog.getByLabel(t('plantings.closeDialog.endOn')).fill(value);
      await page.waitForTimeout(1200);
      check(`F-5 ${value}: the reason at the field, the checks stay, no save`, (await dialog.getByText(text).isVisible()) && (await items()) === shown && (await submit.isDisabled()));
    }
    await own.shot('close-date');
    const asked = own.calls.filter((x) => x.path.includes('/close-checks'));
    check('F-5 no refused checks read', asked.every((x) => x.status === 200), asked.map((x) => [x.path.split('?')[1], x.status]));
    const refused = await owner('GET', `/seasons/${first.id}/close-checks?${F}&endOn=${addDays(TODAY, 3)}`);
    console.log('  a future endOn on the checks:', refused.status, JSON.stringify(refused.error));
    const raw = must(await owner('GET', `/seasons/${first.id}/close-checks?${F}`), 'checks');
    console.log('  raw varieties / openWork:', JSON.stringify([raw.varieties, raw.openWork]).slice(0, 500));
    const endOn = addDays(TODAY, -1);
    await dialog.getByLabel(t('plantings.closeDialog.endOn')).fill(endOn);
    await page.waitForTimeout(1200);
    await dialog.getByLabel(t('plantings.closeDialog.reason')).fill('a'.repeat(201));
    check('F-8 201 characters hold the save', (await seen(dialog.getByText(t('validation.textTooLong')))) && (await submit.isDisabled()));
    await dialog.getByLabel(t('plantings.closeDialog.reason')).fill('B2 canlı yoxlama');
    await press(page, t('plantings.closeDialog.submit'));
    check('the season closes', (await closed(page)) && own.last('POST', /\/close$/)?.status < 300, own.last('POST', /\/close$/)?.status);
    seasons = await seasonsNow();
    console.log('  after the close:', JSON.stringify(seasons.map((x) => [x.startOn, x.endOn, x.status, x.closedBy, x.closeReason])));
    await page.waitForTimeout(1200);
    await block.getByRole('button', { name: /Arxiv: 1/ }).click();
    const row = (await block.innerText()).replaceAll('\n', ' ');
    check('the archive names who, when and why', row.includes('B2 canlı yoxlama') && !row.includes('bağladı: — '), row.slice(-260));
    await own.shot('archive');

    // Reopened by someone else meanwhile: the dialog's POST is refused with 409.
    const reopenButton = block.getByRole('button', { name: t('plantings.season.reopen'), exact: true });
    await reopenButton.click();
    await dialog.waitFor();
    await dialog.getByRole('textbox').fill('B2 geri');
    must(await owner('POST', `/seasons/${first.id}/reopen`, { farmId, reason: 'B2 başqası' }), 'reopen past the app');
    await press(page, t('plantings.reopenDialog.submit'));
    check('F-7 409: the «not the last closed» text', await seen(page.getByText(t('plantings.reopenDialog.notLast'))), own.problems.filter((x) => x.includes('/reopen')));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(1200);

    // Close and reopen once more, both in the app.
    await page.reload();
    await page.waitForTimeout(2000);
    const again = await openSeasons(own);
    check('one open season again', (await seasonsNow()).length === 1 && again.label === label);
    await again.block.getByRole('button', { name: t('plantings.season.close'), exact: true }).click();
    await dialog.waitFor();
    await page.waitForTimeout(1200);
    await dialog.getByLabel(t('plantings.closeDialog.endOn')).fill(endOn);
    await page.waitForTimeout(1200);
    await dialog.getByLabel(t('plantings.closeDialog.reason')).fill('B2 ikinci');
    await press(page, t('plantings.closeDialog.submit'));
    await closed(page);
    await page.waitForTimeout(1200);
    await again.block.getByRole('button', { name: /Arxiv: 1/ }).click();
    await again.block.getByRole('button', { name: t('plantings.season.reopen'), exact: true }).click();
    await dialog.waitFor();
    await dialog.getByRole('textbox').fill('B2 yenidən');
    await press(page, t('plantings.reopenDialog.submit'));
    check('the season reopens in the app', (await closed(page)) && (await seasonsNow()).every((x) => x.status === 'OPEN'), own.last('POST', /\/reopen$/)?.status);
  });

  await step('widths', async () => {
    for (const width of [1280, 390]) {
      const all = await session('sahib', { selection: 'all', width });
      await openSeasons(all);
      await all.shot(`all-${width}`);
      check(`«Bütün bağlar» at ${width}: no error, no sideways scroll`, all.problems.length === 0 && (await all.overflow()) <= 0, all.problems);
      await all.close();
    }
  });
} finally {
  // The roles go back, and the own season stays open.
  await setLevel('fieldWork', before.modules.fieldWork);
  await setLevel('finance', before.modules.finance);
  if (before.modules.finance !== 'NONE') await setMoney(moneyOn);
  await setLevel('plantings', before.modules.plantings);
  const left = (await seasonsNow()).toSorted((a, b) => b.startOn.localeCompare(a.startOn));
  const last = left.find((x) => x.status === 'CLOSED');
  if (last) must(await owner('POST', `/seasons/${last.id}/reopen`, { farmId, reason: 'B2 son' }), 'reopen at the end');
  const after = await manager();
  console.log('MANAGER back:', JSON.stringify(after.modules) === JSON.stringify(before.modules), after.toggles.find((x) => x.key === 'SEE_MONEY').on === moneyOn);
  console.log('seasons at the end:', JSON.stringify((await seasonsNow()).map((x) => [x.startOn, x.status])));
  await browser.close();
}
console.log('owner problems:', own.problems.length ? `\n  ${own.problems.join('\n  ')}` : 'none');
console.log(`failed checks: ${failed}`);
