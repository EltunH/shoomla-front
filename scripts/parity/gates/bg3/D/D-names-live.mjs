// Gate BG3 round 1, checker D: bw2-names.md / bw2-readers.md live (owner Q450 a, Q463 b).
// Per width, signed in as the Sahib on f1, in one page (the mock database lives in the page; a reload reseeds it):
//  A. a user product «D Silinən» + kvartal + sort «D SilSort» + planting; the sort and the product are deleted.
//  B. a user product «D Köhnə» + kvartal + sort «D KöhnəSort» + planting; both renamed («D Yeni», «D YeniSort»).
//  C. seed rows deleted: sort Fuji, the crew category of Sİ-007, the staff and the task type of Sİ-008.
//  D. seed rows switched off: sort Golden, employee emp-f1-3 (driver of Sİ-007).
// Then the readers (Torpaq list + detail, Əkmələr list / panel / row map / Sezonlar, Sahə işləri journal + details,
// the October attendance sheet) and the planting drawer sort picker are read. Every request URL is recorded; any
// `includeDeleted` on the wire is listed.
// Usage: node scripts/parity/gates/bg3/D/D-names-live.mjs > scripts/parity/gates/bg3/D/out/D-names-live.txt
import { openApp } from '../../../proto.mjs';
import { launch } from '../lock.mjs';

const API = 'http://localhost:3000/v1';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 700) => p.waitForTimeout(ms);
const text = (p) => p.evaluate(() => document.body.innerText);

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

// While a probe of this script runs, the request listener does not record (the wire list is the app's own reads).
let probing = 0;
async function api(page, auth, method, path, body) {
  probing += 1;
  try {
    return await call(page, auth, method, path, body);
  } finally {
    probing -= 1;
  }
}

function call(page, auth, method, path, body) {
  return page.evaluate(
    async ([url, verb, header, payload]) => {
      const response = await fetch(url, {
        method: verb,
        headers: { Authorization: header, 'Content-Type': 'application/json' },
        ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
      });
      const raw = await response.text();
      return { status: response.status, json: raw ? JSON.parse(raw) : null };
    },
    [`${API}${path}`, method, auth, body],
  );
}

const uuid = () => crypto.randomUUID();
const status = (r) => (r.status < 300 ? r.status : `${r.status} ${r.json?.error?.message ?? ''}`.slice(0, 160));

async function seedOrchard(page, auth, categoryId, productName, sortName) {
  const product = await api(page, auth, 'POST', '/products', {
    clientUuid: uuid(),
    farmId: 'f1',
    name: productName,
    categoryId,
  });
  const productId = product.json?.data?.id;
  const parcel = await api(page, auth, 'POST', '/parcels', {
    clientUuid: uuid(),
    farmId: 'f1',
    productId,
    rowSpacingCm: 400,
    treeSpacingCm: 300,
    startPoint: 'Kənd tərəfi',
    rowGroups: [{ rowCount: 10, lengthCm: 6_000 }],
  });
  const parcelId = parcel.json?.data?.id;
  const sort = await api(page, auth, 'POST', '/varieties', {
    clientUuid: uuid(),
    farmId: 'f1',
    productId,
    name: sortName,
  });
  const varietyId = sort.json?.data?.id;
  const planting = await api(page, auth, 'POST', '/plantings', {
    clientUuid: uuid(),
    farmId: 'f1',
    parcelId,
    varietyId,
    rowRanges: [{ fromRow: 1, toRow: 5 }],
    plantDate: '2024-03-15',
    treeAge: 1,
  });
  return {
    productId,
    parcelId,
    varietyId,
    productStamp: product.json?.data?.updatedAt,
    sortStamp: sort.json?.data?.updatedAt,
    statuses: [product, parcel, sort, planting].map(status),
  };
}

async function run(browser, width) {
  const page = await openApp(browser, '/registry/units', width);
  const errors = [];
  const urls = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  let auth = null;
  page.on('request', (request) => {
    if (!request.url().startsWith(API)) return;
    if (!probing) urls.push(`${request.method()} ${request.url().slice(API.length)}`);
    const header = request.headers().authorization;
    if (header) auth = header;
  });
  await go(page, '/registry/customers');
  if (!auth) throw new Error('no Authorization header seen');

  // A / B: user products, kvartals, sorts, plantings.
  const categoryId = (await api(page, auth, 'GET', '/product-categories?farmId=f1')).json?.data?.[0]?.id;
  const a = await seedOrchard(page, auth, categoryId, 'D Silinən', 'D SilSort');
  const b = await seedOrchard(page, auth, categoryId, 'D Köhnə', 'D KöhnəSort');
  const delA = [
    status(await api(page, auth, 'DELETE', `/varieties/${a.varietyId}?farmId=f1`)),
    status(await api(page, auth, 'DELETE', `/products/${a.productId}?farmId=f1`)),
  ];
  const renB = [
    status(await api(page, auth, 'PATCH', `/products/${b.productId}`, { farmId: 'f1', updatedAt: b.productStamp, name: 'D Yeni' })),
    status(await api(page, auth, 'PATCH', `/varieties/${b.varietyId}`, { farmId: 'f1', updatedAt: b.sortStamp, name: 'D YeniSort' })),
  ];

  // C: field-work rows a user can delete (system rows are refused, R-33; a category with an open balance too).
  const entries = (await api(page, auth, 'GET', '/work-entries?farmId=f1&from=2026-01-01&to=2026-12-31&limit=100')).json?.data ?? [];
  const tasks = (await api(page, auth, 'GET', '/task-types?farmId=f1')).json?.data ?? [];
  const userTaskEntry = entries.find((e) => tasks.some((t) => t.id === e.taskTypeId && !t.systemKey));
  const si8 = entries.find((e) => e.docNo === 'Sİ-008');
  const staffNames = (si8?.staffIds ?? []).map((id) => si8.names?.[id]);
  const deleted = {
    fuji: status(await api(page, auth, 'DELETE', '/varieties/var-f1-fuji?farmId=f1')),
    task: userTaskEntry
      ? { docNo: userTaskEntry.docNo, name: userTaskEntry.taskName, status: status(await api(page, auth, 'DELETE', `/task-types/${userTaskEntry.taskTypeId}?farmId=f1`)) }
      : 'no line with a user task type',
    staff: [],
    category: null,
  };
  for (const id of si8?.staffIds ?? [])
    deleted.staff.push(status(await api(page, auth, 'DELETE', `/employees/${id}?farmId=f1`)));
  const crewCats = [...new Set(entries.flatMap((e) => (e.crew ?? []).map((c) => c.categoryId)))];
  for (const id of crewCats) {
    const r = await api(page, auth, 'DELETE', `/worker-categories/${id}?farmId=f1`);
    if (r.status === 200) {
      const line = entries.find((e) => (e.crew ?? []).some((c) => c.categoryId === id));
      deleted.category = { id, name: line?.names?.[id], docNo: line?.docNo };
      break;
    }
  }
  // D: switched off (not deleted): sort Golden, the driver of Sİ-007.
  const golden = (await api(page, auth, 'GET', '/varieties?farmId=f1')).json?.data?.find((r) => r.id === 'var-f1-golden');
  const driver = (await api(page, auth, 'GET', '/employees?farmId=f1')).json?.data?.find((r) => r.id === 'emp-f1-3');
  const off = {
    golden: status(await api(page, auth, 'PATCH', '/varieties/var-f1-golden', { farmId: 'f1', updatedAt: golden?.updatedAt, active: false })),
    driver: status(await api(page, auth, 'PATCH', '/employees/emp-f1-3', { farmId: 'f1', updatedAt: driver?.updatedAt, active: false })),
    driverName: driver?.name ?? driver?.fullName ?? null,
  };
  const lists = {
    varieties: (await api(page, auth, 'GET', '/varieties?farmId=f1')).json?.data?.map((r) => `${r.name}:${r.active}`),
    products: (await api(page, auth, 'GET', '/products?farmId=f1&limit=100')).json?.data?.map((r) => `${r.name}:${r.active}`),
    taskListed: (await api(page, auth, 'GET', '/task-types?farmId=f1')).json?.data?.some((r) => r.id === userTaskEntry?.taskTypeId),
    staffListed: (await api(page, auth, 'GET', '/employees?farmId=f1')).json?.data?.filter((r) => si8?.staffIds?.includes(r.id)).length,
    categoryListed: (await api(page, auth, 'GET', '/worker-categories?farmId=f1')).json?.data?.some((r) => r.id === deleted.category?.id),
  };
  const refused = {};
  for (const path of ['/varieties', '/products', '/task-types', '/worker-categories', '/employees'])
    refused[path] = (await api(page, auth, 'GET', `${path}?farmId=f1&includeDeleted=true`)).status;
  show(`${width} setup`, { a: a.statuses, b: b.statuses, delA, renB, staffNames, deleted, off, lists, refused });
  const catName = deleted.category?.name;
  const detailDocs = [...new Set(['Sİ-007', 'Sİ-008', 'Sİ-024', userTaskEntry?.docNo, deleted.category?.docNo].filter(Boolean))];

  // Torpaq.
  await go(page, '/orchards');
  const land = await text(page);
  show(`${width} land`, {
    silinen: land.includes('D Silinən bağı'),
    yeni: land.includes('D Yeni bağı'),
    kohne: land.includes('D Köhnə'),
    dashGroup: /—\s*bağı/.test(land),
    overflow: await overflow(page),
  });
  await go(page, `/orchards/${encodeURIComponent(a.parcelId)}`);
  const detA = await text(page);
  await go(page, `/orchards/${encodeURIComponent(b.parcelId)}`);
  const detB = await text(page);
  show(`${width} land detail`, {
    a: detA.includes('D Silinən bağı'),
    aDash: /—\s*bağı/.test(detA),
    b: detB.includes('D Yeni bağı'),
    bOld: detB.includes('D Köhnə'),
    overflow: await overflow(page),
  });

  // Əkmələr list.
  await go(page, '/plantings');
  const list = await text(page);
  show(`${width} plantings list`, {
    headings: await page.evaluate(() =>
      [...document.querySelectorAll('h3')].filter((n) => n.offsetParent !== null).map((n) => n.textContent.trim()),
    ),
    silSort: list.includes('D SilSort'),
    kohneSort: list.includes('D KöhnəSort'),
    yeniSort: list.includes('D YeniSort'),
    fujiLine: list.match(/[^\n]*Fuji[^\n]*/)?.[0] ?? null,
    goldenShown: list.includes('Golden'),
    seasons: list.match(/[^\n]*→ açıq[^\n]*/g),
    dashVariety: /(^|\n|· )—( ·|\n)/.test(list),
    overflow: await overflow(page),
  });

  // f1k1 panel: Fuji (deleted) and Golden (switched off) rows, row map.
  await go(page, '/plantings?parcel=f1k1');
  const panel = page.getByRole('region', { name: 'Alma · 1-ci kvartal' });
  const panelText = (await panel.count()) ? await panel.innerText() : '';
  let fujiSegments = null;
  if (await panel.count()) {
    const map = panel.getByRole('button', { name: 'Cərgə xəritəsi' });
    if (await map.count()) {
      await map.click();
      await wait(page);
      fujiSegments = await panel.locator('[title*="Fuji"]').count();
    }
  }
  show(`${width} f1k1 panel`, {
    found: await panel.count(),
    fuji: panelText.includes('Fuji'),
    golden: panelText.includes('Golden'),
    dashContext: panelText.match(/[^\n]*\n[^\n]*\n—\n[^\n]*/g),
    sortLines: panelText.split('\n').filter((l) => /Fuji|Golden|Gala|Rozblov/.test(l)).slice(0, 12),
    fujiSegments,
    overflow: await overflow(page),
  });

  // The panels of the two new kvartals: A (sort and product deleted), B (both renamed).
  for (const [tag, parcelId, name] of [
    ['A', a.parcelId, /^D Silinən ·/],
    ['B', b.parcelId, /^D (Yeni|Köhnə) ·/],
  ]) {
    await go(page, `/plantings?parcel=${encodeURIComponent(parcelId)}`);
    const region = page.getByRole('region', { name });
    const body = (await region.count()) ? await region.innerText() : '';
    show(`${width} panel ${tag}`, {
      found: await region.count(),
      title: (await region.count()) ? await region.getAttribute('aria-label') : null,
      head: body.split('\n').slice(0, 3),
      silSort: body.includes('D SilSort'),
      kohneSort: body.includes('D KöhnəSort'),
      yeniSort: body.includes('D YeniSort'),
      overflow: await overflow(page),
    });
  }

  // Sezonlar panel sort rows.
  await go(page, '/plantings');
  const manage = page.getByRole('button', { name: 'İdarə et ›' });
  if (await manage.count()) {
    await manage.first().click();
    await wait(page);
    show(`${width} seasons`, {
      sortRows: await page.evaluate(() =>
        [...document.querySelectorAll('[data-season-sort-row]')].map((n) => n.textContent.trim().split(/\d/)[0]),
      ),
      overflow: await overflow(page),
    });
    await page.keyboard.press('Escape');
    await wait(page);
  } else show(`${width} seasons`, 'manage button not found');

  // Picker: the new planting drawer's sort options (product preset by the app).
  await go(page, '/plantings');
  await page.getByRole('button', { name: 'Yeni əkmə' }).first().click();
  const drawer = page.getByRole('dialog', { name: 'Yeni əkmə' });
  await drawer.waitFor();
  const sortSelect = drawer.getByLabel(/^Sort\s*\*?$/);
  let options = null;
  if (await sortSelect.count()) {
    await sortSelect.first().click();
    await wait(page);
    options = await page.getByRole('option').allTextContents();
  }
  show(`${width} planting drawer sort options`, options);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await wait(page);

  // Sahə işləri journal and details.
  await go(page, '/field-work');
  const clear = page.getByRole('button', { name: 'Təmizlə' });
  if (await clear.count()) {
    await clear.first().click();
    await wait(page);
  }
  const lineText = (docNo) =>
    page.evaluate((no) => {
      const row = [...document.querySelectorAll('tr, li, article')].find(
        (n) => n.offsetParent !== null && n.textContent.includes(no),
      );
      return row ? row.innerText.replace(/\s+/g, ' ').trim() : null;
    }, docNo);
  const journal = {};
  for (const docNo of detailDocs) journal[docNo] = await lineText(docNo);
  show(`${width} journal`, { ...journal, overflow: await overflow(page) });
  for (const docNo of detailDocs) {
    const view = page.getByRole('button', { name: `${docNo} — ətraflı bax` });
    if (!(await view.count())) {
      show(`${width} detail ${docNo}`, 'view button not found');
      continue;
    }
    await view.first().click();
    const dialog = page.getByRole('dialog', { name: new RegExp(docNo) });
    await dialog.waitFor();
    const body = await dialog.innerText();
    show(`${width} detail ${docNo}`, {
      text: body.replace(/\s+/g, ' ').slice(0, 900),
      dash: / — /.test(body),
      dialogOverflow: await dialog.evaluate((n) => n.scrollWidth > n.clientWidth),
    });
    await page.keyboard.press('Escape');
    await wait(page);
  }

  // The October attendance sheet.
  await page.getByRole('button', { name: 'Davamiyyət tabeli' }).first().click();
  await wait(page);
  await page.getByLabel('Ay:').fill('2026-10');
  await wait(page, 1200);
  const sheet = await text(page);
  show(`${width} attendance`, {
    category: catName ? sheet.includes(catName) : null,
    staff: staffNames.map((n) => (n ? sheet.includes(n) : null)),
    overflow: await overflow(page),
  });

  const withDeleted = urls.filter((u) => u.includes('includeDeleted'));
  const catalogue = [
    ...new Set(
      urls
        .filter((u) => /^GET \/(task-types|worker-categories|employees|products|varieties)\?/.test(u))
        .map((u) => u.replace(/farmId=[^&]+/, 'farmId=*')),
    ),
  ];
  show(`${width} wire`, { total: urls.length, includeDeleted: withDeleted, catalogueReads: catalogue });
  show(`${width} console errors`, errors);
  await page.context().close();
}

const browser = await launch();
try {
  for (const width of [1280, 390]) await run(browser, width);
} finally {
  await browser.close();
}
