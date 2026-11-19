// Group BW slices BW2a + BW2b (docs/inventory/drafts/bw2-names.md N-1 .. N-21): records show the names stored on them.
// Per width: sign in as the Sahib, then, inside the one page (the mock database lives in the page, a reload resets it),
// create a product «BW2 Meyvə», a kvartal of it, a sort «BW2 Sort» and a planting of it through the app's own API, and
// delete the sort and the product (both used: soft-deleted, no longer listed). Then walk Torpaq (list, the new kvartal's
// detail), Əkmələr (list, the new kvartal's panel, rows, row map, Sezonlar), Sahə işləri (journal, Sİ-007 detail) and
// the October attendance sheet by client-side navigation, and record the names shown, a «—» where a name belongs,
// horizontal overflow (scrollWidth > clientWidth) and console errors.
// Usage: node scripts/parity/s3-bw/bw2-app.mjs > scripts/parity/s3-bw/out/bw2-app.txt (dev server on 5173: npx vite)
import { chromium, openApp } from '../proto.mjs';

const API = 'http://localhost:3000/v1';
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 600) => p.waitForTimeout(ms);

/** Client-side navigation: a reload would reseed the mock database. */
async function go(page, path) {
  await page.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await page.waitForLoadState('networkidle');
  await wait(page, 900);
}

const overflow = (p) =>
  p.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
  }));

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

async function run(width) {
  // A registry tab first: the land and plantings lists are read only after the setup below (no stale cache).
  const page = await openApp(browser, '/registry/units', width);
  const errors = [];
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  page.on('pageerror', (error) => errors.push(String(error)));
  let auth = null;
  page.on('request', (request) => {
    const header = request.headers().authorization;
    if (header && request.url().startsWith(API)) auth = header;
  });
  await go(page, '/registry/customers');
  if (!auth) throw new Error('no Authorization header seen');

  // The deleted-row state, made through the app's own API (the mock answers like the backend).
  const product = await api(page, auth, 'POST', '/products', {
    farmId: 'f1',
    name: 'BW2 Meyvə',
    categoryId: 'pc-fruit',
    newCategory: null,
    unit: null,
  });
  const productId = product.json?.data?.id;
  const parcel = await api(page, auth, 'POST', '/parcels', {
    clientUuid: crypto.randomUUID(),
    farmId: 'f1',
    productId,
    rowSpacingCm: 400,
    treeSpacingCm: 300,
    irrigation: null,
    startPoint: 'Kənd tərəfi',
    lakeId: null,
    rowGroups: [{ rowCount: 10, lengthCm: 6_000 }],
    sectionLengthsCm: null,
    sectionGapCm: 0,
    materialNote: null,
  });
  const parcelId = parcel.json?.data?.id;
  const sort = await api(page, auth, 'POST', '/varieties', {
    farmId: 'f1',
    productId,
    name: 'BW2 Sort',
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
  const deletedSort = await api(page, auth, 'DELETE', `/varieties/${varietyId}?farmId=f1`);
  const deletedProduct = await api(page, auth, 'DELETE', `/products/${productId}?farmId=f1`);
  const listsAfter = {
    products: (await api(page, auth, 'GET', '/products?farmId=f1&limit=100')).json?.data?.map(
      (row) => row.name,
    ),
    varieties: (await api(page, auth, 'GET', '/varieties?farmId=f1')).json?.data?.map(
      (row) => row.name,
    ),
    includeDeleted: (await api(page, auth, 'GET', '/varieties?farmId=f1&includeDeleted=true'))
      .status,
  };
  show(`${width} setup`, {
    product: product.status,
    productError: product.json?.error?.message ?? null,
    parcel: parcel.status,
    sort: sort.status,
    planting: planting.status,
    plantingVarietyName: planting.json?.data?.varietyName,
    deletedSort: deletedSort.status,
    deletedProduct: deletedProduct.status,
    productListed: listsAfter.products?.includes('BW2 Meyvə'),
    sortListed: listsAfter.varieties?.includes('BW2 Sort'),
    includeDeleted: listsAfter.includeDeleted,
  });

  // Torpaq: the group headers and the rows of the visible layout (table at 1280, cards at 390).
  await go(page, '/orchards');
  show(`${width} land`, {
    headers: await page.evaluate(() =>
      [...document.querySelectorAll('[role="columnheader"], h3')]
        .filter((node) => node.offsetParent !== null && /bağı/.test(node.textContent ?? ''))
        .map((node) => (node.textContent.match(/^.*?bağı/) ?? [''])[0].trim()),
    ),
    dashGroup: await page.evaluate(() => /—\s*bağı/.test(document.body.innerText)),
    bw2Row: await page.evaluate(() => document.body.innerText.includes('BW2 Meyvə')),
    ...(await overflow(page)),
  });
  await go(page, `/orchards/${encodeURIComponent(parcelId)}`);
  show(`${width} land detail`, {
    breadcrumbHasName: await page.evaluate(() => document.body.innerText.includes('BW2 Meyvə bağı')),
    dash: await page.evaluate(() => /—\s*bağı/.test(document.body.innerText)),
    ...(await overflow(page)),
  });

  // Əkmələr: list headings, the season strip, the new kvartal's panel, row map, Sezonlar.
  await go(page, '/plantings');
  show(`${width} plantings list`, {
    headings: await page.evaluate(() =>
      [...document.querySelectorAll('h3')]
        .filter((node) => node.offsetParent !== null)
        .map((node) => node.textContent.trim()),
    ),
    seasons: await page.evaluate(() =>
      [...document.querySelectorAll('p')]
        .map((node) => node.textContent.trim())
        .filter((text) => text.includes('→ açıq')),
    ),
    bw2SortShown: await page.evaluate(() => document.body.innerText.includes('BW2 Sort')),
    ...(await overflow(page)),
  });
  await go(page, `/plantings?parcel=${encodeURIComponent(parcelId)}`);
  const panel = page.getByRole('region', { name: 'BW2 Meyvə · 1-ci kvartal' });
  const panelText = (await panel.count()) ? await panel.innerText() : '';
  let segment = null;
  if (await panel.count()) {
    await panel.getByRole('button', { name: 'Cərgə xəritəsi' }).click();
    await wait(page);
    segment = await panel.locator('[title*="BW2 Sort"]').count();
  }
  show(`${width} plantings panel`, {
    panel: await panel.count(),
    title: panelText.split('\n')[0],
    rowShowsSort: panelText.includes('BW2 Sort'),
    rowMapSegments: segment,
    ...(await overflow(page)),
  });
  await go(page, '/plantings');
  await page.getByRole('button', { name: 'İdarə et ›' }).first().click();
  await wait(page);
  const seasonsPanel = page.getByRole('region', { name: 'Sezonlar' });
  show(`${width} seasons panel`, {
    open: await seasonsPanel.count(),
    sortRows: await page.evaluate(() =>
      [...document.querySelectorAll('[data-season-sort-row]')].map(
        (node) => node.textContent.trim().split(/\d/)[0],
      ),
    ),
    dashRow: await page.evaluate(() =>
      [...document.querySelectorAll('[data-season-sort-row]')].some((node) =>
        node.textContent.trim().startsWith('—'),
      ),
    ),
    ...(await overflow(page)),
  });
  await page.keyboard.press('Escape');

  // Sahə işləri: the journal lines of the BW2a / BW2b names and the Sİ-007 detail.
  await go(page, '/field-work');
  const clear = page.getByRole('button', { name: 'Təmizlə' });
  if (await clear.count()) {
    await clear.first().click();
    await wait(page);
  }
  const lineText = (docNo) =>
    page.evaluate((no) => {
      const cell = [...document.querySelectorAll('tr, li, article')].find(
        (node) => node.offsetParent !== null && node.textContent.includes(no),
      );
      return cell ? cell.innerText.replace(/\s+/g, ' ').trim() : null;
    }, docNo);
  show(`${width} journal`, {
    'Sİ-007': await lineText('Sİ-007'),
    'Sİ-024': await lineText('Sİ-024'),
    'Sİ-008': await lineText('Sİ-008'),
    ...(await overflow(page)),
  });
  const view = page.getByRole('button', { name: 'Sİ-007 — ətraflı bax' });
  if (await view.count()) {
    await view.first().click();
    const dialog = page.getByRole('dialog', { name: /Sİ-007/ });
    await dialog.waitFor();
    const text = await dialog.innerText();
    show(`${width} entry detail Sİ-007`, {
      fact: text.match(/4\s*t\s*\([^)]*\)/)?.[0] ?? null,
      crew: text.includes('Həmyəlidən gələnlər'),
      dialogOverflow: await dialog.evaluate((node) => node.scrollWidth > node.clientWidth),
      ...(await overflow(page)),
    });
    await page.keyboard.press('Escape');
  } else show(`${width} entry detail Sİ-007`, 'view button not found');

  // The October attendance sheet.
  await page.getByRole('button', { name: 'Davamiyyət tabeli' }).first().click();
  await wait(page);
  await page.getByLabel('Ay:').fill('2026-10');
  await wait(page, 1200);
  show(`${width} attendance`, {
    hasElsen: await page.evaluate(() => document.body.innerText.includes('Elşən Quliyev')),
    hasOver: await page.evaluate(() => document.body.innerText.includes('Həmyəlidən gələnlər')),
    dashName: await page.evaluate(() => /(^|\n)—\s*\n/.test(document.body.innerText)),
    ...(await overflow(page)),
  });
  show(`${width} console errors`, errors);
  await page.context().close();
}

for (const width of [1280, 390]) await run(width);
await browser.close();
