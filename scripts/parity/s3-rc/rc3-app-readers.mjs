// S3 RC3 / RC4 inventory drafts: what the app (MSW mock) serves today to the readers of products and varieties.
// Logs in, opens the land list and the plantings list in each orchard the user sees, records every GET /v1/products
// and GET /v1/varieties answer (names, ids, active, colour per orchard) and the registry tabs the app has.
// Usage: node scripts/parity/s3-rc/rc3-app-readers.mjs [email]   (app dev server http://localhost:5173, `npx vite`)
import { chromium } from '@playwright/test';
import { openApp } from '../proto.mjs';

const email = process.argv[2] ?? 'sahib@shoomla.az';
const browser = await chromium.launch();
const seen = {};
try {
  const p = await openApp(browser, '/', 1280, 900, email);
  p.on('response', async (r) => {
    const u = new URL(r.url());
    if (!/\/v1\/(products|varieties)$/.test(u.pathname) || r.request().method() !== 'GET') return;
    const text = await r.text().catch((e) => `ERR ${e.message}`);
    let body = null; try { body = JSON.parse(text); } catch { body = null; }
    const items = Array.isArray(body) ? body : body?.items ?? body?.data ?? [];
    if (!items.length) console.log(`raw ${u.pathname}?${u.searchParams}: ${r.status()} ${text.slice(0, 300)}`);
    seen[`${u.pathname.split('/').pop()} farm=${u.searchParams.get('farmId')}`] = items.map((i) => [i.name, i.id, i.productId ?? '', i.active ?? '', i.color ?? '', i.lifespanYears ?? ''].filter((x) => x !== '').join('|'));
  });
  for (const path of ['/lands', '/plantings', '/registry']) { await p.goto(`http://localhost:5173${path}`); await p.waitForLoadState('networkidle'); await p.waitForTimeout(800); }
  console.log(`registry nav: ${JSON.stringify(await p.locator('main').innerText().then((t) => t.split('\n').slice(0, 8)))}`);
  for (const [k, v] of Object.entries(seen)) console.log(`${k}: ${JSON.stringify(v)}`);
} finally {
  await browser.close();
}
