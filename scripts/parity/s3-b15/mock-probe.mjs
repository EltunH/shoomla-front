// S3 B15 inventory: what the MSW mock answers today for the reads the B15 slices need (seed values «mock answers X» or
// «guess»). Signs in on the app, takes the bearer token the app sends, then calls the mock's GET endpoints from the
// page (the service worker answers). Read-only except one write probe that the mock refuses (409) for a non-orphan.
// Usage: node mock-probe.mjs [email]
import { chromium, openApp } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';

const email = process.argv[2] ?? 'sahib@shoomla.az';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  let token = null;
  const p = await openApp(browser, '/orchards/f1k1', 1280, 900, email);
  p.on('request', (r) => { const a = r.headers().authorization; if (a) token = a; });
  await p.goto('http://localhost:5173/orchards/f1k1'); await p.waitForTimeout(2500);
  show('token seen', Boolean(token));
  const get = (path, method = 'GET', body) => p.evaluate(async ({ path, token, method, body }) => {
    // The app's API base (VITE_API_BASE_URL); MSW answers it in the page. No handler = the request leaves = fails.
    try {
      const r = await fetch('http://localhost:3000/v1' + path, { method, headers: { Authorization: token, Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
      return `${r.status} ${await r.text()}`;
    } catch (e) {
      return `no mock handler (${e.message})`;
    }
  }, { path, token, method, body });
  const cut = (s, n = 900) => (s.length > n ? s.slice(0, n) + '…' : s);
  for (const [id, farm] of [['f1k1', 'f1'], ['f1k2', 'f1'], ['f1k3', 'f1'], ['f1k4', 'f1'], ['f2k1', 'f2'], ['f2k2', 'f2'], ['f2k3', 'f2'], ['f2k4', 'f2']]) {
    show(`${id} parcel`, cut(await get(`/parcels/${id}?farmId=${farm}`), 1400));
    show(`${id} tenure`, cut(await get(`/parcels/${id}/tenure?farmId=${farm}`)));
    show(`${id} lease-schedule`, await get(`/parcels/${id}/lease-schedule?farmId=${farm}`));
    show(`${id} field-materials (AN-87)`, await get(`/parcels/${id}/field-materials`));
    show(`${id} history`, cut(await get(`/parcels/${id}/history?farmId=${farm}`)));
    show(`${id} timeline (AN-183?)`, cut(await get(`/parcels/${id}/timeline?farmId=${farm}`), 200));
  }
  show('f1 lakes', cut(await get('/lakes?farmId=f1'), 1500));
  show('f1 lakes/options', cut(await get('/lakes/options?farmId=f1'), 800));
  show('f1 parcel-summary', cut(await get('/plantings/parcel-summary?farmId=f1'), 1500));
  show('f2 parcel-summary', cut(await get('/plantings/parcel-summary?farmId=f2'), 1500));
  show('f1 field stock rows (materials)', cut(await get('/materials/field?farmId=f1'), 1500));
  // A return of a non-orphan field record (fm-1 Məftil rows 1-84 on 84 rows): the mock refuses today?
  show('fm-1 return probe', await get('/materials/field/fm-1/return', 'POST', { quantityMilli: 1000 }));
  await p.context().close();
} finally {
  await browser.close();
}
