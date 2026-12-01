// Gate BG3 round 1, checker D: follow-up of D-names-live.mjs for Torpaq (/orchards) and the «—» seen on the Əkmələr
// list. Per width, as the Sahib in one page: product «D Silinən» + kvartal + sort + planting, then sort and product
// deleted; product «D Köhnə» + kvartal renamed «D Yeni». Then /orchards and /plantings: the lines that name the D
// products (textContent, case as written, and innerText as shown) and the lines around a lone «—».
// Usage: node scripts/parity/gates/bg3/D/D-land-list.mjs > scripts/parity/gates/bg3/D/out/D-land-list.txt
import { openApp } from '../../../proto.mjs';
import { launch } from '../lock.mjs';

const API = 'http://localhost:3000/v1';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);

async function go(page, path) {
  await page.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1200);
}

const api = (page, auth, method, path, body) =>
  page.evaluate(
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

async function orchard(page, auth, categoryId, name, sort) {
  const product = (await api(page, auth, 'POST', '/products', { clientUuid: crypto.randomUUID(), farmId: 'f1', name, categoryId })).json?.data;
  const parcel = (await api(page, auth, 'POST', '/parcels', {
    clientUuid: crypto.randomUUID(),
    farmId: 'f1',
    productId: product.id,
    rowSpacingCm: 400,
    treeSpacingCm: 300,
    startPoint: 'Kənd tərəfi',
    rowGroups: [{ rowCount: 10, lengthCm: 6_000 }],
  })).json?.data;
  const variety = (await api(page, auth, 'POST', '/varieties', { clientUuid: crypto.randomUUID(), farmId: 'f1', productId: product.id, name: sort })).json?.data;
  await api(page, auth, 'POST', '/plantings', {
    clientUuid: crypto.randomUUID(),
    farmId: 'f1',
    parcelId: parcel.id,
    varietyId: variety.id,
    rowRanges: [{ fromRow: 1, toRow: 5 }],
    plantDate: '2024-03-15',
    treeAge: 1,
  });
  return { product, parcel, variety };
}

const lines = (page, re) =>
  page.evaluate(
    (source) => {
      const pattern = new RegExp(source, 'i');
      const visible = [...document.querySelectorAll('body *')].filter(
        (n) => n.children.length === 0 && n.offsetParent !== null && pattern.test(n.textContent ?? ''),
      );
      return visible.slice(0, 20).map((n) => ({ text: n.textContent.trim().slice(0, 120), shown: n.innerText.trim().slice(0, 120) }));
    },
    re.source,
  );

async function run(browser, width) {
  const page = await openApp(browser, '/registry/units', width);
  let auth = null;
  page.on('request', (r) => {
    const h = r.headers().authorization;
    if (h && r.url().startsWith(API)) auth = h;
  });
  await go(page, '/registry/customers');
  const categoryId = (await api(page, auth, 'GET', '/product-categories?farmId=f1')).json?.data?.[0]?.id;
  const a = await orchard(page, auth, categoryId, 'D Silinən', 'D SilSort');
  const b = await orchard(page, auth, categoryId, 'D Köhnə', 'D KöhnəSort');
  const statuses = [
    (await api(page, auth, 'DELETE', `/varieties/${a.variety.id}?farmId=f1`)).status,
    (await api(page, auth, 'DELETE', `/products/${a.product.id}?farmId=f1`)).status,
    (await api(page, auth, 'PATCH', `/products/${b.product.id}`, { farmId: 'f1', updatedAt: b.product.updatedAt, name: 'D Yeni' })).status,
  ];
  show(`${width} setup`, { statuses, parcels: [a.parcel?.id, b.parcel?.id] });

  await go(page, '/orchards');
  show(`${width} orchards url`, page.url());
  show(`${width} orchards D lines`, await lines(page, /D (Silinən|Köhnə|Yeni)/));
  show(`${width} orchards group lines`, await lines(page, /bağı/));
  show(`${width} orchards dash lines`, await lines(page, /^\s*—\s*$/));

  await go(page, '/plantings');
  const ctx = await page.evaluate(() => {
    const out = [];
    for (const n of document.querySelectorAll('body *')) {
      if (n.children.length === 0 && n.offsetParent !== null && n.textContent.trim() === '—') {
        const row = n.closest('li, tr, article, [role="row"], div');
        out.push((row?.parentElement?.innerText ?? '').replace(/\s+/g, ' ').slice(0, 200));
      }
    }
    return out.slice(0, 10);
  });
  show(`${width} plantings dash context`, ctx);
  await page.context().close();
}

const browser = await launch();
try {
  for (const width of [1280, 390]) await run(browser, width);
} finally {
  await browser.close();
}
