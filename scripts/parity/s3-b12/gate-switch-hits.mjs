// Gate F-B12-3: dev-server request hits (counts parcel reads on a detail open). Read-only.
// Usage: node scripts/parity/s3-b12/gate-switch-hits.mjs
import { chromium, APP_URL } from '../proto.mjs';
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
await context.addInitScript(() => {
  window.__hits = [];
  const real = window.fetch;
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input.url;
    if (/\/parcels\//.test(url)) window.__hits.push(url);
    return real(input, init);
  };
});
const p = await context.newPage();
await p.goto(APP_URL + '/login');
await p.getByLabel('E-poçt').fill('sezon@shoomla.az');
await p.getByLabel('Parol').fill('demo1234');
await p.getByRole('button', { name: 'Daxil ol' }).click();
await p.waitForLoadState('networkidle');
await p.evaluate(() => { window.__hits = []; history.pushState({}, '', '/orchards/f4k1'); dispatchEvent(new PopStateEvent('popstate')); });
await p.waitForTimeout(2500);
console.log((await p.evaluate(() => window.__hits)).join('\n'));
await browser.close();
