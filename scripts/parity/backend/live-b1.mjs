// Live run of slice B1 (docs/backend/sync-2026-12/b1.md) against the local real backend: the orchards and land screens as
// the Owner and as a writer without money. Writes only to the track's own demo organisation (seed-users.mjs, track b).
// Usage: node scripts/parity/backend/live-b1.mjs [appUrl]
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5192';
const V1 = `${APP}/v1`;
const OUT = new URL('./out/', import.meta.url);
const az = JSON.parse(readFileSync(new URL('../../../src/shared/i18n/locales/az.json', import.meta.url), 'utf8'));
const t = (key, vars = {}) =>
  key
    .split('.')
    .reduce((node, part) => node[part], az)
    .replace(/\{\{(\w+)\}\}/g, (_, name) => vars[name] ?? '');

let failed = 0;
const check = (name, ok, seen = '') => {
  if (!ok) failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${seen === '' ? '' : ` :: ${typeof seen === 'string' ? seen : JSON.stringify(seen)}`}`);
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
const F = `farmId=${farm.id}`;
let landowner = must(await owner('GET', `/parties?${F}&type=LANDOWNER&limit=5`), 'parties')[0];
landowner ??= must(
  await owner('POST', '/parties', { clientUuid: randomUUID(), farmId: farm.id, name: 'Torpaq Sahibi B1', type: 'LANDOWNER' }),
  'landowner',
);
const roles = must(await owner('GET', `/roles?${F}`), 'roles');
const agronomist = roles.find((row) => row.role === 'AGRONOMIST');
const seesMoney = (row) => row.toggles.find((item) => item.key === 'SEE_MONEY');
console.log('SEE_MONEY', roles.map((row) => `${row.role}:${seesMoney(row)?.on}/${row.modules.orchards}`).join(' '));

const browser = await chromium.launch();
async function session(name, { language = 'az', selection = farm.id, width = 1280 } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  context.setDefaultTimeout(12_000);
  await context.addInitScript(
    ([lang, chosen]) => {
      localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: lang }, version: 1 }));
      localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: chosen }, version: 1 }));
    },
    [language, selection],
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
      problems.push(`${call.method} ${path.split('?')[0]} ${call.status} ${JSON.stringify(body?.error ?? '').slice(0, 220)}`);
    }
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error' && msg.text().includes('does not match the contract')) problems.push(msg.text().slice(0, 400));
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
  const shot = (file) => page.screenshot({ path: new URL(`b1-${file}.png`, OUT).pathname.replace(/^\/(\w:)/, '$1') });
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  const last = (method, pattern) => calls.findLast((call) => call.method === method && pattern.test(call.path));
  return { page, calls, problems, go, shot, overflow, last, close: () => context.close() };
}
const drawerOf = (page) => page.getByRole('dialog');
const press = async (page, name) => {
  await page.waitForTimeout(500);
  await drawerOf(page).getByRole('button', { name, exact: true }).click({ timeout: 12_000 });
};
const closed = (page) => drawerOf(page).waitFor({ state: 'hidden', timeout: 15_000 }).then(() => true, () => false);
const step = async (name, run) => {
  try {
    await run();
  } catch (error) {
    check(name, false, String(error).split('\n').slice(0, 3).join(' '));
  }
};

const own = await session('sahib');
const { page } = own;
let created;
await step('create', async () => {
  await own.go('/orchards');
  await own.shot('list-empty');
  await page.getByRole('button', { name: t('land.add', { term: 'Kvartal' }) }).first().click();
  const drawer = drawerOf(page);
  await drawer.getByLabel(t('land.wizard.product')).first().click();
  await drawer.getByRole('option', { name: 'Alma', exact: true }).click();
  await drawer.getByLabel(t('land.wizard.rowSpacing')).fill('4');
  await drawer.getByLabel(t('land.wizard.treeSpacing')).fill('2');
  await own.shot('step1');
  await press(page, t('land.wizard.next'));
  const count = () => drawer.getByLabel(t('land.wizard.rowCount'));
  const length = () => drawer.getByLabel(t('land.wizard.length'));
  await count().first().fill('10001');
  await length().first().fill('100');
  check('F-3 10 001 rows refused in the form', await drawer.getByText(t('validation.overLimit')).first().isVisible({ timeout: 3000 }).catch(() => false));
  await count().first().fill('10');
  await drawer.getByRole('button', { name: t('land.wizard.addGroup') }).click();
  await count().nth(1).fill('5');
  await length().nth(1).fill('80');
  await press(page, t('land.wizard.next'));
  await press(page, t('land.wizard.next'));
  await page.waitForTimeout(800);
  await own.shot('step4');
  await drawer.getByRole('spinbutton').or(drawer.getByLabel(/— miqdar$/)).last().fill('7');
  await page.waitForTimeout(900);
  await press(page, t('land.wizard.create', { Term: 'Kvartal' }));
  check('create closes the drawer', await closed(page));
  const post = own.last('POST', /^\/parcels$/);
  const trellis = own.last('POST', /\/trellis$/);
  check('POST /parcels', post?.status === 201, post?.status);
  check('POST trellis', trellis?.status === 201, { status: trellis?.status, lines: trellis?.sent?.lines });
  const rows = must(await owner('GET', `/parcels?${F}&limit=100`), 'parcels');
  created = rows.toSorted((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
});
if (!created) {
  await own.shot('create-failed');
  console.log(own.problems.join('\n'));
  await browser.close();
  process.exit(1);
}
const url = `/orchards/${created.id}`;
const tenurePath = `/parcels/${created.id}/tenure?${F}`;
const clickThrough = async (target) => {
  for (let i = 0; i < 3; i += 1) await press(target, t('land.wizard.next'));
  await press(target, t('common.actions.save'));
  return closed(target);
};
const openEdit = async (target, go) => {
  await go(url);
  await target.getByRole('button', { name: t('land.detail.edit') }).click();
  await drawerOf(target).waitFor();
  await target.waitForTimeout(600);
};

await step('lease', async () => {
  await openEdit(page, own.go);
  await own.shot('edit');
  const drawer = drawerOf(page);
  const lease = drawer.getByRole('radio', { name: /^İcarə$/ }).or(drawer.getByRole('button', { name: /^İcarə$/ }));
  if (await lease.count()) await lease.first().click();
  else await drawer.locator('select').filter({ has: page.locator('option[value=LEASE]') }).selectOption('LEASE');
  await drawer.getByLabel(t('land.wizard.owner')).selectOption(landowner.id);
  await drawer.getByLabel(t('land.wizard.leaseFee')).fill('120');
  await drawer.getByLabel(t('land.wizard.leaseStart')).fill('2026-01-01');
  await drawer.getByLabel(t('land.wizard.leaseEnd')).fill('2030-01-01');
  check('owner saves a lease with a fee', await clickThrough(page));
  const stored = must(await owner('GET', tenurePath), 'tenure');
  check('fee stored in qəpik', stored.leaseFee === 12_000, { fee: stored.leaseFee, pay: stored.leasePay });
});

await step('token', async () => {
  for (const spacing of ['4,1', '4,2']) {
    await openEdit(page, own.go);
    await drawerOf(page).getByLabel(t('land.wizard.rowSpacing')).fill(spacing);
    const ok = await clickThrough(page);
    const patch = own.last('PATCH', new RegExp(`^/parcels/${created.id}$`));
    check(`updatedAt round trip, spacing ${spacing}`, ok && patch?.status === 200, { status: patch?.status, sent: patch?.sent?.updatedAt });
  }
  const stale = await owner('PATCH', `/parcels/${created.id}`, { farmId: farm.id, updatedAt: '2020-01-01T00:00:00.000Z', rowSpacingCm: 410 });
  check('a stale token is a 409', stale.status === 409, { status: stale.status, rule: stale.error?.rule });
});

await step('no money', async () => {
  must(
    await owner('PUT', '/roles/AGRONOMIST/modules/orchards', { farmId: farm.id, level: 'FULL', updatedAt: agronomist.updatedAt }),
    'agronomist FULL',
  );
  for (const name of ['aqronom', 'menecer']) {
    const other = await session(name);
    const api = caller(await login(name));
    const before = must(await owner('GET', tenurePath), 'tenure');
    await openEdit(other.page, other.go);
    const drawer = drawerOf(other.page);
    const inputs = await drawer.getByLabel(t('land.wizard.leaseFee')).count();
    await other.shot(`lease-${name}`);
    const shown = await drawer.getByLabel(t('land.wizard.owner')).evaluate((select) => select.selectedOptions[0]?.text);
    check(`F-11 ${name} sees the stored landowner`, shown === landowner.name, shown);
    const contract = `M-${name}`;
    await drawer.getByLabel(t('land.wizard.contractNo')).fill(contract);
    const ok = await clickThrough(other.page);
    const patch = other.last('PATCH', /\/tenure$/);
    const after = must(await owner('GET', tenurePath), 'tenure');
    check(`${name} saves the lease, stored money stays`, ok && patch?.status === 200 && after.contractNo === contract && after.leaseFee === before.leaseFee && after.leasePay === before.leasePay, {
      feeInputs: inputs,
      status: patch?.status,
      sentKeys: Object.keys(patch?.sent ?? {}),
      fee: after.leaseFee,
    });
    const own403 = await api('PATCH', `/parcels/${created.id}/tenure`, { tenure: 'LEASE', ownerPartyId: landowner.id, leaseFee: null, leasePay: null, farmId: farm.id, updatedAt: after.updatedAt });
    console.log(`  ${name} sending null money keys: ${own403.status} ${own403.error?.message ?? ''}`);
    if (own403.status === 200) must(await owner('PATCH', `/parcels/${created.id}/tenure`, { tenure: 'LEASE', ownerPartyId: landowner.id, leaseFee: 12_000, leasePay: 'ANNUAL', farmId: farm.id, updatedAt: own403.data?.updatedAt ?? null }), 'fee back');
    if (other.problems.length) console.log(`  ${name}:`, other.problems.join('\n    '));
    await other.close();
  }
});

await step('timeline', async () => {
  const varieties = must(await owner('GET', `/varieties?${F}&limit=100`), 'varieties');
  const variety = varieties.find((item) => item.productId === created.productId);
  must(
    await owner('POST', '/plantings', {
      clientUuid: randomUUID(), farmId: farm.id, parcelId: created.id, varietyId: variety.id,
      rowRanges: [{ fromRow: 1, toRow: 5 }], plantDate: '2024-03-01', treeAge: 2, mode: 'RETROSPECTIVE',
    }),
    'planting',
  );
  const tasks = must(await owner('GET', `/task-types?${F}&limit=100`), 'task types');
  const harvest = tasks.find((item) => item.systemKey === 'HARVEST');
  const categories = await owner('GET', `/worker-categories?${F}`);
  const daily =
    categories.data?.find((item) => item.payType === 'DAILY') ??
    must(
      await owner('POST', '/worker-categories', {
        clientUuid: randomUUID(),
        farmId: farm.id,
        name: 'Fəhlə B1',
        payType: 'DAILY',
        rate: 2_000,
        paySchedule: { everyDays: 7, startOn: '2026-12-01' },
      }),
      'worker category',
    );
  const plan = await owner('POST', '/work-entries', {
    clientUuid: randomUUID(), farmId: farm.id, businessDate: new Date().toISOString().slice(0, 10), payMode: 'DAILY',
    workers: [{ categoryId: daily.id, headcount: 3, rate: 2_000 }],
    entries: [{ parcelId: created.id, taskTypeId: harvest.id, rowRanges: [{ fromRow: 1, toRow: 5 }] }],
  });
  check('harvest plan recorded', plan.status === 201, plan.error ?? harvest.name);
  const raw = must(await owner('GET', `/parcels/${created.id}/timeline?${F}&group=ALL&page=1&limit=15`), 'timeline');
  const items = Array.isArray(raw) ? raw : raw.items;
  console.log('  timeline api:', JSON.stringify(items.map((item) => ({ k: item.kind, w: item.workType, n: item.note, ne: item.noteEn, c: item.crewText, ce: item.crewTextEn }))).slice(0, 900));
  // A reload: the planting and the plan were recorded past the app.
  await page.reload();
  await page.waitForTimeout(2500);
  await own.go(url);
  await page.locator('[data-timeline] button').first().click();
  await page.waitForTimeout(400);
  const azText = await page.locator('main').innerText();
  console.log('  az UI timeline has «Harvest»:', azText.includes('Harvest'), '| «Yığım»:', /Yığım/.test(azText));
  await own.shot('detail-az');
  const en = await session('sahib', { language: 'en' });
  await en.go(url);
  await en.page.locator('[data-timeline] button').first().click();
  await en.page.waitForTimeout(400);
  await en.shot('detail-en');
  const enText = await en.page.locator('main').innerText();
  const notes = items.flatMap((item) => [item.noteEn, item.crewTextEn]).filter(Boolean);
  check('F-7 the English UI shows the English note and crew', notes.length > 0 && notes.every((note) => enText.includes(note)), notes);
  check('F-12 no raw term in the English detail', !enText.includes('{{'));
  if (en.problems.length) console.log('  en:', en.problems.join('\n    '));
  await en.close();
});

await step('delete', async () => {
  const body = {
    farmId: farm.id, productId: created.productId, rowSpacingCm: 400, treeSpacingCm: 200, sectionGapCm: 0,
    startPoint: 'Kənd tərəfi', rowGroups: [{ rowCount: 4, lengthCm: 5_000 }],
  };
  const spare = must(await owner('POST', '/parcels', { ...body, clientUuid: randomUUID() }), 'spare');
  await own.go(`/orchards/${spare.id}`);
  await page.getByRole('button', { name: t('land.detail.delete'), exact: true }).click();
  await press(page, t('land.delete.confirm'));
  await page.waitForTimeout(1500);
  const gone = own.problems.filter((line) => line.startsWith('GET') && line.includes(spare.id));
  check('F-14 no read of the deleted kvartal', gone.length === 0, gone);
  check('a free kvartal is deleted', own.last('DELETE', new RegExp(spare.id))?.status === 200, own.last('DELETE', /parcels/)?.status);
  await own.go(url);
  await page.getByRole('button', { name: t('land.detail.delete'), exact: true }).click();
  const dialog = drawerOf(page);
  await dialog.waitFor();
  await own.shot('archive');
  console.log('  archive text:', (await dialog.innerText()).replaceAll('\n', ' ').slice(0, 330));
  await dialog.getByRole('textbox').fill('B1 canlı yoxlama');
  await press(page, t('land.archive.confirm'));
  await page.waitForTimeout(1500);
  const patch = own.last('PATCH', new RegExp(`^/parcels/${created.id}$`));
  const row = must(await owner('GET', `/parcels/${created.id}?${F}`), 'archived');
  check('a linked kvartal is archived with its reason', patch?.status === 200 && row.archiveReason === 'B1 canlı yoxlama', { status: patch?.status, by: row.archivedBy });
  must(await owner('POST', '/parcels', { ...body, clientUuid: randomUUID() }), 'kept');
});

await step('row group removed', async () => {
  await own.go('/orchards');
  await page.getByRole('button', { name: t('land.add', { term: 'Kvartal' }) }).first().click();
  const drawer = drawerOf(page);
  await drawer.getByLabel(t('land.wizard.product')).first().click();
  await drawer.getByRole('option', { name: 'Alma', exact: true }).click();
  await drawer.getByLabel(t('land.wizard.rowSpacing')).fill('4');
  await drawer.getByLabel(t('land.wizard.treeSpacing')).fill('2');
  await press(page, t('land.wizard.next'));
  const sizes = [['10', '100'], ['5', '80'], ['4', '60']];
  for (const [index, [rows, length]] of sizes.entries()) {
    if (index > 0) await drawer.getByRole('button', { name: t('land.wizard.addGroup') }).click();
    await drawer.getByLabel(t('land.wizard.rowCount')).nth(index).fill(rows);
    await drawer.getByLabel(t('land.wizard.length')).nth(index).fill(length);
  }
  await press(page, t('land.wizard.next'));
  await press(page, t('land.wizard.next'));
  const second = drawer.getByRole('region', { name: t('land.wizard.groupTitle', { n: 2 }) });
  await second.getByLabel(/— miqdar$/).last().fill('7');
  // A note of its own keeps the line a record apart, with the rows of its group.
  await second.getByLabel(/— qeyd$/).last().fill('B1 qrup');
  await press(page, t('land.wizard.back'));
  await press(page, t('land.wizard.back'));
  await drawer.getByRole('button', { name: t('land.wizard.removeGroup', { n: 1 }) }).click();
  await press(page, t('land.wizard.next'));
  await press(page, t('land.wizard.next'));
  await page.waitForTimeout(900);
  await press(page, t('land.wizard.create', { Term: 'Kvartal' }));
  check('create after a removed group closes the drawer', await closed(page));
  const trellis = own.last('POST', /\/trellis$/);
  const id = trellis.path.split('/')[2];
  const read = must(await owner('GET', `/parcels/${id}/field-records`), 'field records');
  const saved = (Array.isArray(read) ? read : read.items).filter((item) => item.quantityMilli === 7_000);
  check(
    'F-13 the line is stored on its own group (rows 1-5, 7)',
    saved.length === 1 && saved[0].fromRow === 1 && saved[0].toRow === 5,
    { sent: trellis.sent?.lines, saved },
  );
});

await step('length', async () => {
  const bad = await owner('POST', '/parcels', {
    clientUuid: randomUUID(), farmId: farm.id, productId: created.productId, rowSpacingCm: 400, treeSpacingCm: 200,
    sectionGapCm: 0, startPoint: 'x', rowGroups: [{ rowCount: 4 }],
  });
  console.log('  a group without length and trees:', bad.status, JSON.stringify(bad.error?.details));
});

await step('lists', async () => {
  await page.reload();
  await page.waitForTimeout(2500);
  await own.go('/orchards');
  await own.shot('list');
  console.log('  KPI one farm:', (await page.locator('main').innerText()).replaceAll('\n', ' ').slice(0, 260));
  for (const width of [1280, 390]) {
    const all = await session('sahib', { selection: 'all', width });
    await all.go('/orchards');
    await all.shot(`all-${width}`);
    check(`F-5 «Bütün bağlar» at ${width}: no /farms/rollup, no error`, !all.calls.some((call) => call.path.includes('rollup')) && all.problems.length === 0, all.problems);
    check(`no sideways scroll at ${width}`, (await all.overflow()) <= 0, await all.overflow());
    await all.close();
  }
  const phone = await session('sahib', { width: 390 });
  await phone.go(url);
  await phone.shot('detail-390');
  check('detail at 390: no sideways scroll', (await phone.overflow()) <= 0, await phone.overflow());
  if (phone.problems.length) console.log('  phone:', phone.problems.join('\n    '));
  await phone.close();
});

// The role goes back to what it was.
const now = must(await owner('GET', `/roles?${F}`), 'roles').find((row) => row.role === 'AGRONOMIST');
if (now.modules.orchards !== agronomist.modules.orchards) {
  must(await owner('PUT', '/roles/AGRONOMIST/modules/orchards', { farmId: farm.id, level: agronomist.modules.orchards, updatedAt: now.updatedAt }), 'role back');
}
console.log('owner problems:', own.problems.length ? `\n  ${own.problems.join('\n  ')}` : 'none');
console.log(`failed checks: ${failed}`);
await browser.close();
