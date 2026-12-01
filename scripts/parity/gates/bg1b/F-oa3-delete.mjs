// Gate BG1b round 1, checker F: oa3-current-product-name.md C-12 through the UI. A user product «F3D Meyvə» with a
// kvartal (app API), renamed «F3D Yeni» in Reyestr › Məhsullar (UI), then deleted there (UI, its confirm); Torpaq and
// Əkmələr read after each step by client navigation (the mock lives in the page).
// Usage: node scripts/parity/gates/bg1b/F-oa3-delete.mjs [width] > scripts/parity/gates/bg1b/out/F-oa3-delete-<width>.txt
import { openApp } from '../../proto.mjs';
import { launchLocked } from './lock.mjs';

const API = 'http://localhost:3000/v1';
const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 600) => p.waitForTimeout(ms);
async function go(page, path) {
  await page.evaluate((to) => { window.history.pushState({}, '', to); window.dispatchEvent(new PopStateEvent('popstate')); }, path);
  await page.waitForLoadState('networkidle');
  await wait(page, 900);
}
const lines = (p, re) => p.evaluate((src) => { const r = new RegExp(src); return [...new Set(document.body.innerText.split('\n').map((t) => t.trim()).filter((t) => r.test(t)))].slice(0, 12); }, re);
async function api(page, auth, method, path, body) {
  return page.evaluate(async ([url, verb, header, payload]) => {
    const response = await fetch(url, { method: verb, headers: { Authorization: header, 'Content-Type': 'application/json' }, ...(payload === undefined ? {} : { body: JSON.stringify(payload) }) });
    const text = await response.text();
    return { status: response.status, json: text ? JSON.parse(text) : null };
  }, [`${API}${path}`, method, auth, body]);
}
const editRow = async (page, name) => {
  await page.locator('tr, li, article').filter({ hasText: name }).getByRole('button', { name: /Redaktə/ }).locator('visible=true').first().click();
  await wait(page, 600);
};

const browser = await launchLocked();
try {
  const page = await openApp(browser, '/registry/units', width);
  const failed = [];
  page.on('response', (r) => r.url().includes('/v1/') && r.status() >= 400 && failed.push(`${r.status()} ${r.request().method()} ${r.url().replace(/^.*\/v1/, '/v1')}`));
  let auth = null;
  page.on('request', (r) => { const h = r.headers().authorization; if (h && r.url().startsWith(API)) auth = h; });
  await go(page, '/registry/customers');
  const product = await api(page, auth, 'POST', '/products', { clientUuid: crypto.randomUUID(), farmId: 'f1', name: 'F3D Meyvə', categoryId: 'pc-f1-fruit', unitId: null });
  const productId = product.json?.data?.id;
  const parcel = await api(page, auth, 'POST', '/parcels', { clientUuid: crypto.randomUUID(), farmId: 'f1', productId, rowSpacingCm: 400, treeSpacingCm: 300, irrigation: 'DRIP', startPoint: 'Kənd tərəfi', rowGroups: [{ rowCount: 10, lengthCm: 6_000 }], sectionGapCm: 0 });
  show('setup', { product: product.status, parcel: parcel.status });
  await go(page, '/registry/products');
  await editRow(page, 'F3D Meyvə');
  const form = page.getByRole('dialog', { name: 'Redaktə — məhsul' });
  await form.getByLabel(/^Ad/).fill('F3D Yeni');
  await form.getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(page, 900);
  await go(page, '/orchards');
  show('after rename land', await lines(page, 'F3D'));
  await go(page, '/registry/products');
  await editRow(page, 'F3D Yeni');
  show('edit dialog buttons', await page.locator('[role=dialog] button:visible').allInnerTexts());
  await page.locator('[role=dialog]').last().getByRole('button', { name: /^Sil$/ }).click();
  await wait(page, 600);
  show('confirm', (await page.locator('[role=dialog]').last().innerText()).split('\n').slice(0, 6));
  await page.locator('[role=dialog]').last().getByRole('button', { name: /^Sil/ }).last().click();
  await wait(page, 1200);
  show('after delete toasts', await page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((t) => t.innerText.trim())));
  show('products API', (await api(page, auth, 'GET', '/products?farmId=f1&limit=100')).json?.data?.filter((p) => /F3D/.test(p.name)).map((p) => `${p.name}|${p.active}`));
  await go(page, '/orchards');
  show('after delete land', await lines(page, 'F3D'));
  await go(page, '/plantings');
  show('after delete plantings', await lines(page, 'F3D'));
  show('/v1 >= 400', failed);
} catch (e) {
  show('ERR', String(e).split('\n')[0]);
} finally {
  await browser.close();
}
