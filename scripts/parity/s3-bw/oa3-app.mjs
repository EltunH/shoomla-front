// Phase OA slice OA3 (owner Q463 b, 2026-11-30; docs/inventory/drafts/oa3-current-product-name.md): a kvartal and a
// season show the product's current name; plantings and work lines keep their written names. Per width, as the Sahib on
// Quba Bağı, inside one page (the mock database lives in the page, a reload reseeds it): a user product «OA3 Meyvə», a
// kvartal, a sort «OA3 Sort» and a planting of it through the app's own API; a season and a work line of that kvartal
// put into the page's mock database (no create endpoint: seasons are seeded, a work line needs a plan). Then the product
// is renamed «OA3 Yeni» in Reyestr › Məhsullar by the UI and the sort «OA3 Sort Yeni» by the API, and Torpaq (list,
// detail), Əkmələr (list, season strip, panel, Sezonlar) and Sahə işləri (journal line, kvartal picker) are read by
// client-side navigation: the names shown, /v1 answers >= 400, console errors, horizontal overflow.
// Usage: node scripts/parity/s3-bw/oa3-app.mjs [width] > scripts/parity/s3-bw/out/oa3-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const API = 'http://localhost:3000/v1';
const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 600) => p.waitForTimeout(ms);

async function go(page, path) {
  await page.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await page.waitForLoadState('networkidle');
  await wait(page, 900);
}

const overflow = (p) =>
  p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
const has = (p, text) => p.evaluate((t) => document.body.innerText.includes(t), text);

async function api(page, auth, method, path, body) {
  return page.evaluate(
    async ([url, verb, header, payload]) => {
      const response = await fetch(url, {
        method: verb,
        headers: { Authorization: header, 'Content-Type': 'application/json' },
        ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
      });
      const text = await response.text();
      return { status: response.status, json: text ? JSON.parse(text) : null };
    },
    [`${API}${path}`, method, auth, body],
  );
}

const page = await openApp(browser, '/registry/units', width);
const errors = [];
const failed = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));
page.on('response', (r) => r.url().includes('/v1/') && r.status() >= 400 && failed.push(`${r.status()} ${r.request().method()} ${r.url().replace(/^.*\/v1/, '/v1')}`));
let auth = null;
page.on('request', (r) => {
  const header = r.headers().authorization;
  if (header && r.url().startsWith(API)) auth = header;
});
await go(page, '/registry/customers');
if (!auth) throw new Error('no Authorization header seen');

// Setup through the app's API.
const product = await api(page, auth, 'POST', '/products', {
  clientUuid: crypto.randomUUID(),
  farmId: 'f1',
  name: 'OA3 Meyvə',
  categoryId: 'pc-f1-fruit',
  unitId: null,
});
const productId = product.json?.data?.id;
const parcel = await api(page, auth, 'POST', '/parcels', {
  clientUuid: crypto.randomUUID(),
  farmId: 'f1',
  productId,
  rowSpacingCm: 400,
  treeSpacingCm: 300,
  irrigation: 'DRIP',
  startPoint: 'Kənd tərəfi',
  rowGroups: [{ rowCount: 10, lengthCm: 6_000 }],
  sectionGapCm: 0,
});
const parcelId = parcel.json?.data?.id;
const sort = await api(page, auth, 'POST', '/varieties', {
  clientUuid: crypto.randomUUID(),
  farmId: 'f1',
  productId,
  name: 'OA3 Sort',
});
const varietyId = sort.json?.data?.id;
const planting = await api(page, auth, 'POST', '/plantings', {
  clientUuid: crypto.randomUUID(),
  farmId: 'f1',
  parcelId,
  varietyId,
  sectionIndex: null,
  rowRanges: [{ fromRow: 1, toRow: 5 }],
  plantDate: '2024-03-15',
  treeAge: 1,
  lifespanYears: null,
  mode: 'RETROSPECTIVE',
});
// A season and a work line of the new product, written with today's names, into the page's own mock database.
const injected = await page.evaluate(
  async ([pid, kid, vid]) => {
    // The app's own module instance: the URL it was loaded with (Vite adds a ?t= stamp after a change).
    const url = performance
      .getEntriesByType('resource')
      .map((e) => e.name)
      .find((n) => n.includes('/src/mocks/db.ts'));
    const { db } = await import(url ?? '/src/mocks/db.ts');
    const seed = db.seasons.find((s) => s.id === 'sz-f1-saftali');
    const line = db.workEntries.find((e) => e.docNo === 'Sİ-024');
    if (!seed || !line) return { seed: !!seed, line: !!line };
    db.seasons.push({ ...seed, id: 'sz-oa3', productId: pid, productName: 'OA3 Meyvə' });
    db.workEntries.push({
      ...line,
      id: 'we-oa3',
      docNo: 'Sİ-OA3',
      parcelId: kid,
      varietyIds: [vid],
      names: { ...line.names, [vid]: 'OA3 Sort' },
      planText: '~1 t, OA3 Sort',
    });
    return { seasons: db.seasons.length, sameParcel: db.parcels.some((p) => p.id === kid) };
  },
  [productId, parcelId, varietyId],
);
show('setup', {
  product: product.status,
  productError: product.json?.error?.message ?? null,
  parcel: parcel.status,
  parcelError: parcel.json?.error?.message ?? null,
  sort: sort.status,
  sortError: sort.json?.error?.message ?? null,
  planting: planting.status,
  injected,
});

// The product renamed in Reyestr › Məhsullar (UI), the sort by the API.
await go(page, '/registry/products');
// The visible layout's row (table at 1280, card at 390).
await page
  .locator('tr, li, article')
  .filter({ hasText: 'OA3 Meyvə' })
  .getByRole('button', { name: /Redaktə/ })
  .locator('visible=true')
  .first()
  .click();
const form = page.getByRole('dialog', { name: 'Redaktə — məhsul' });
await form.waitFor();
await form.getByLabel(/^Ad/).fill('OA3 Yeni');
await form.getByRole('button', { name: 'Yadda saxla' }).click();
await wait(page, 900);
const sortRow = (await api(page, auth, 'GET', '/varieties?farmId=f1')).json?.data?.find(
  (v) => v.id === varietyId,
);
const sortRename = await api(page, auth, 'PATCH', `/varieties/${varietyId}`, {
  farmId: 'f1',
  updatedAt: sortRow?.updatedAt,
  name: 'OA3 Sort Yeni',
});
show('rename', {
  toast: await has(page, '«OA3 Yeni»') || (await has(page, 'OA3 Yeni')),
  productListed: (await api(page, auth, 'GET', '/products?farmId=f1&limit=100')).json?.data?.map((p) => p.name),
  sortRename: sortRename.status,
});

await go(page, '/orchards');
show('land', {
  headers: await page.evaluate(() =>
    [...document.querySelectorAll('[role="columnheader"], h3')]
      .filter((n) => n.offsetParent !== null && /bağı/.test(n.textContent ?? ''))
      .map((n) => (n.textContent.match(/^.*?bağı/) ?? [''])[0].trim()),
  ),
  rowNew: await has(page, 'OA3 Yeni'),
  rowOld: await has(page, 'OA3 Meyvə'),
  overflow: await overflow(page),
});
await go(page, `/orchards/${encodeURIComponent(parcelId)}`);
show('land detail', {
  newName: await has(page, 'OA3 Yeni bağı'),
  oldName: await has(page, 'OA3 Meyvə'),
  overflow: await overflow(page),
});

await go(page, '/plantings');
show('plantings list', {
  headings: await page.evaluate(() =>
    [...document.querySelectorAll('h3')].filter((n) => n.offsetParent !== null).map((n) => n.textContent.trim()),
  ),
  seasons: await page.evaluate(() =>
    [...document.querySelectorAll('p')].map((n) => n.textContent.trim()).filter((t) => t.includes('→ açıq')),
  ),
  sortOld: await has(page, 'OA3 Sort'),
  sortNew: await has(page, 'OA3 Sort Yeni'),
  overflow: await overflow(page),
});
await go(page, `/plantings?parcel=${encodeURIComponent(parcelId)}`);
const panel = page.getByRole('region', { name: 'OA3 Yeni · 1-ci kvartal' });
const panelText = (await panel.count()) ? await panel.innerText() : '';
show('plantings panel', {
  panel: await panel.count(),
  title: panelText.split('\n')[0],
  sortWritten: panelText.includes('OA3 Sort') && !panelText.includes('OA3 Sort Yeni'),
  overflow: await overflow(page),
});
await go(page, '/plantings');
await page.getByRole('button', { name: 'İdarə et ›' }).first().click();
await wait(page);
const seasonsPanel = page.getByRole('region', { name: 'Sezonlar' });
const seasonsText = (await seasonsPanel.count()) ? await seasonsPanel.innerText() : '';
show('seasons panel', {
  open: await seasonsPanel.count(),
  newLabel: seasonsText.includes('Quba Bağı · OA3 Yeni'),
  oldLabel: seasonsText.includes('OA3 Meyvə'),
  overflow: await overflow(page),
});
await page.keyboard.press('Escape');

await go(page, '/field-work');
const clear = page.getByRole('button', { name: 'Təmizlə' });
if (await clear.count()) {
  await clear.first().click();
  await wait(page);
}
show('journal', {
  line: await page.evaluate(() => {
    const node = [...document.querySelectorAll('tr, li, article')].find(
      (n) => n.offsetParent !== null && n.textContent.includes('Sİ-OA3'),
    );
    return node ? node.innerText.replace(/\s+/g, ' ').trim() : null;
  }),
  pickerOptions: await page.evaluate(() =>
    [...document.querySelectorAll('select option')].map((o) => o.text).filter((t) => t.includes('OA3')),
  ),
  overflow: await overflow(page),
});
show('/v1 >= 400', failed);
show('console errors', errors);
await browser.close();
