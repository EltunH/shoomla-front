// Gate BG1b round 1, checker F: oa3-current-product-name.md C-1 .. C-16 on the app (Q463 b). As the Sahib on Quba
// Bağı, in one page (the mock lives in the page): a user product «F3 Meyvə», its kvartal, sort «F3 Sort», a planting
// (app API); a season and a work line put into the page's mock db. The product renamed «F3 Yeni» in Reyestr ›
// Məhsullar (UI), the sort «F3 Sort Yeni» (API). Read: Torpaq list / detail, Əkmələr list / panel / Sezonlar,
// Sahə işləri line and kvartal picker, «Bütün bağlar» Əkmələr; then the product switched off (still current name),
// then deleted (stored name back). /v1 >= 400, console errors, overflow.
// Usage: node scripts/parity/gates/bg1b/F-oa3-app.mjs [width] > scripts/parity/gates/bg1b/out/F-oa3-app-<width>.txt
import { openApp } from '../../proto.mjs';
import { launchLocked } from './lock.mjs';

const API = 'http://localhost:3000/v1';
const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 600) => p.waitForTimeout(ms);
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
async function go(page, path) {
  await page.evaluate((to) => { window.history.pushState({}, '', to); window.dispatchEvent(new PopStateEvent('popstate')); }, path);
  await page.waitForLoadState('networkidle');
  await wait(page, 900);
}
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
const has = (p, text) => p.evaluate((t) => document.body.innerText.includes(t), text);
const lines = (p, re) => p.evaluate((src) => { const r = new RegExp(src); return [...new Set(document.body.innerText.split('\n').map((t) => t.trim()).filter((t) => r.test(t)))].slice(0, 12); }, re);
async function api(page, auth, method, path, body) {
  return page.evaluate(async ([url, verb, header, payload]) => {
    const response = await fetch(url, { method: verb, headers: { Authorization: header, 'Content-Type': 'application/json' }, ...(payload === undefined ? {} : { body: JSON.stringify(payload) }) });
    const text = await response.text();
    return { status: response.status, json: text ? JSON.parse(text) : null };
  }, [`${API}${path}`, method, auth, body]);
}

const browser = await launchLocked();
try {
  const page = await openApp(browser, '/registry/units', width);
  const errors = [];
  const failed = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 160)));
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
  page.on('response', (r) => r.url().includes('/v1/') && r.status() >= 400 && failed.push(`${r.status()} ${r.request().method()} ${r.url().replace(/^.*\/v1/, '/v1')}`));
  let auth = null;
  page.on('request', (r) => { const h = r.headers().authorization; if (h && r.url().startsWith(API)) auth = h; });
  await go(page, '/registry/customers');
  if (!auth) throw new Error('no Authorization header seen');
  const product = await api(page, auth, 'POST', '/products', { clientUuid: crypto.randomUUID(), farmId: 'f1', name: 'F3 Meyvə', categoryId: 'pc-f1-fruit', unitId: null });
  const productId = product.json?.data?.id;
  const parcel = await api(page, auth, 'POST', '/parcels', { clientUuid: crypto.randomUUID(), farmId: 'f1', productId, rowSpacingCm: 400, treeSpacingCm: 300, irrigation: 'DRIP', startPoint: 'Kənd tərəfi', rowGroups: [{ rowCount: 10, lengthCm: 6_000 }], sectionGapCm: 0 });
  const parcelId = parcel.json?.data?.id;
  const sort = await api(page, auth, 'POST', '/varieties', { clientUuid: crypto.randomUUID(), farmId: 'f1', productId, name: 'F3 Sort' });
  const varietyId = sort.json?.data?.id;
  const planting = await api(page, auth, 'POST', '/plantings', { clientUuid: crypto.randomUUID(), farmId: 'f1', parcelId, varietyId, sectionIndex: null, rowRanges: [{ fromRow: 1, toRow: 5 }], plantDate: '2024-03-15', treeAge: 1, lifespanYears: null, mode: 'RETROSPECTIVE' });
  const injected = await page.evaluate(async ([pid, kid, vid]) => {
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/db.ts'));
    const { db } = await import(url ?? '/src/mocks/db.ts');
    const seed = db.seasons.find((s) => s.id === 'sz-f1-saftali');
    const line = db.workEntries.find((e) => e.docNo === 'Sİ-024');
    if (!seed || !line) return { seed: !!seed, line: !!line };
    db.seasons.push({ ...seed, id: 'sz-f3', productId: pid, productName: 'F3 Meyvə' });
    db.workEntries.push({ ...line, id: 'we-f3', docNo: 'Sİ-F3', parcelId: kid, varietyIds: [vid], names: { ...line.names, [vid]: 'F3 Sort' }, planText: '~1 t, F3 Sort' });
    return { ok: true };
  }, [productId, parcelId, varietyId]);
  show('setup', { product: product.status, parcel: parcel.status, sort: sort.status, planting: planting.status, injected });

  await go(page, '/registry/products');
  await page.locator('tr, li, article').filter({ hasText: 'F3 Meyvə' }).getByRole('button', { name: /Redaktə/ }).locator('visible=true').first().click();
  const form = page.getByRole('dialog', { name: 'Redaktə — məhsul' });
  await form.waitFor();
  await form.getByLabel(/^Ad/).fill('F3 Yeni');
  await form.getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(page, 900);
  const sortRow = (await api(page, auth, 'GET', '/varieties?farmId=f1')).json?.data?.find((v) => v.id === varietyId);
  const sortRename = await api(page, auth, 'PATCH', `/varieties/${varietyId}`, { farmId: 'f1', updatedAt: sortRow?.updatedAt, name: 'F3 Sort Yeni' });
  show('rename', { listed: (await api(page, auth, 'GET', '/products?farmId=f1&limit=100')).json?.data?.filter((p) => /F3/.test(p.name)).map((p) => p.name), sortRename: sortRename.status });

  await step('C-1/2 land', async () => {
    await go(page, '/orchards');
    show('C-1/2 land F3 lines', await lines(page, 'F3'));
    show('C-1/2 land', { newName: await has(page, 'F3 Yeni bağı'), oldName: await has(page, 'F3 Meyvə'), overflow: await overflow(page) });
  });
  await step('C-3 detail', async () => {
    await go(page, `/orchards/${encodeURIComponent(parcelId)}`);
    show('C-3 detail', { newName: await has(page, 'F3 Yeni bağı'), oldName: await has(page, 'F3 Meyvə'), lines: await lines(page, 'F3') });
  });
  await step('C-4/6 plantings', async () => {
    await go(page, '/plantings');
    show('C-4 plantings F3 lines', await lines(page, 'F3'));
    await go(page, `/plantings?parcel=${encodeURIComponent(parcelId)}`);
    const panel = page.getByRole('region', { name: 'F3 Yeni · 1-ci kvartal' });
    const text = (await panel.count()) ? await panel.innerText() : '';
    show('C-4/6 panel', { panel: await panel.count(), title: text.split('\n')[0], sortWritten: text.includes('F3 Sort') && !text.includes('F3 Sort Yeni'), overflow: await overflow(page) });
  });
  await step('C-5 seasons', async () => {
    await go(page, '/plantings');
    await page.getByRole('button', { name: 'İdarə et ›' }).first().click();
    await wait(page);
    const r = page.getByRole('region', { name: 'Sezonlar' });
    const t = (await r.count()) ? await r.innerText() : '';
    show('C-5 seasons', { open: await r.count(), newLabel: t.includes('Quba Bağı · F3 Yeni'), oldLabel: t.includes('F3 Meyvə') });
    await page.keyboard.press('Escape');
  });
  await step('C-7/8 journal', async () => {
    await go(page, '/field-work');
    const clear = page.getByRole('button', { name: 'Təmizlə' });
    if (await clear.count()) { await clear.first().click(); await wait(page); }
    show('C-7/8 journal', {
      line: await page.evaluate(() => { const n = [...document.querySelectorAll('tr, li, article')].find((x) => x.offsetParent !== null && x.textContent.includes('Sİ-F3')); return n ? n.innerText.replace(/\s+/g, ' ').trim().slice(0, 200) : null; }),
      pickerOptions: await page.evaluate(() => [...document.querySelectorAll('select option')].map((o) => o.text).filter((t) => t.includes('F3'))),
    });
  });
  await step('C-9 all farms', async () => {
    await go(page, '/plantings');
    await page.locator('header button[aria-label^="Bağ seçimi"]').first().click();
    await wait(page, 300);
    await page.getByRole('menuitemradio', { name: /^Bütün bağlar/ }).click();
    await wait(page, 1500);
    show('C-9 all farms F3 lines', await lines(page, 'F3'));
    await page.locator('header button[aria-label^="Bağ seçimi"]').first().click();
    await wait(page, 300);
    await page.getByRole('menuitemradio', { name: /^Quba Bağı/ }).click();
    await wait(page, 1200);
  });
  await step('S switched off', async () => {
    const row = (await api(page, auth, 'GET', '/products?farmId=f1&limit=100')).json?.data?.find((p) => p.id === productId);
    const off = await api(page, auth, 'PATCH', `/products/${productId}`, { farmId: 'f1', updatedAt: row?.updatedAt, active: false });
    await go(page, '/registry/customers');
    await go(page, '/orchards');
    show('S switched off', { patch: off.status, err: off.json?.error?.message ?? null, lines: await lines(page, 'F3') });
  });
  await step('C-12 deleted', async () => {
    const del = await api(page, auth, 'DELETE', `/products/${productId}?farmId=f1`);
    await go(page, '/registry/customers');
    await go(page, '/orchards');
    show('C-12 deleted land', { del: del.status, err: del.json?.error?.message ?? null, lines: await lines(page, 'F3') });
    await go(page, '/plantings');
    show('C-12 deleted plantings', await lines(page, 'F3'));
  });
  show('/v1 >= 400', failed);
  show('console errors', errors);
} finally {
  await browser.close();
}
