// BG6 round 2, G-18 / G-20 and lead 2: an organisation Owner (bos@ only the empty Test Bağı, teskilat@ Sezon + Böyük)
// and sahib@ (reference, Quba + Şamaxı). Per user, a fresh sign-in through the form (no reload): every /v1 answer >= 400
// from the first request on, with its query and the page at that moment; every Maliyyə tab under «Bütün bağlar» and on
// the user's own first orchard (text after the notice, rows, demo names Quba / Şamaxı / Box Pak / Bakı Marketləri);
// «Yeni məsrəf» on the own orchard (pickers' reads and 4xx); then Əkmələr, Materiallar and Reyestr › Tənzimləmələr
// under «Bütün bağlar» (demo names in the text, `/v1/plantings/kpis` answer); and direct reads with the page's own
// token of the routes the G-18 pattern may affect (plantings KPIs, a Quba parcel's field records, farm settings).
// Usage: node scripts/parity/gates/bg6/r2/scope.mjs <width> [emails,comma] > <scratch>/scope-<w>.txt
import { launch } from '../lock.mjs';
import { APP_URL, go, pickFarm, show, wait } from '../lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const emails = (process.argv[3] ?? 'bos@shoomla.az,teskilat@shoomla.az,sahib@shoomla.az').split(',');
const OWN = { 'bos@shoomla.az': 'Test Bağı', 'teskilat@shoomla.az': 'Sezon Bağı', 'sahib@shoomla.az': 'Quba Bağı' };
const TABS = ['income', 'opex', 'cash', 'cost-price', 'capex', 'shipments', 'storage-lots', 'write-offs'];
const DEMO = /Quba|Şamaxı|Box Pak|Bakı Marketləri|AgroKimya|Elşən Quliyev/g;
const t0 = Date.now();
// The page's bearer token, read from the app's own requests (apiClient sets it on each).
const AUTH = () => {
  const orig = window.fetch.bind(window);
  window.fetch = (input, init) => {
    try {
      const h = new Headers(init?.headers ?? (typeof input === 'object' && 'headers' in input ? input.headers : undefined));
      if (h.get('Authorization')) window.__auth = h.get('Authorization');
    } catch {
      /* no headers */
    }
    return orig(input, init);
  };
};
const browser = await launch();
try {
  for (const email of emails) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    await context.addInitScript(AUTH);
    const p = await context.newPage();
    const bad = [];
    const errors = [];
    const kpis = [];
    p.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 140)));
    p.on('load', () => console.log(`RELOAD: ${p.url()}`));
    p.on('response', async (r) => {
      const u = new URL(r.url());
      if (!u.pathname.startsWith('/v1/')) return;
      if (u.pathname === '/v1/plantings/kpis') kpis.push(`${u.search} ${(await r.text().catch(() => '')).slice(0, 260)}`);
      if (r.status() < 400 || u.pathname.includes('/auth/')) return;
      const j = await r.json().catch(() => null);
      const at = new URL(p.url());
      bad.push(`${r.status()} ${r.request().method()} ${u.pathname}${u.search} ${j?.error?.code ?? ''} @ ${at.pathname}${at.search}`);
    });
    const view = () =>
      p.evaluate((src) => {
        const main = document.querySelector('main');
        const text = main.innerText.replace(/\s*\n+\s*/g, ' | ');
        const at = text.indexOf('bir bağ seçin.');
        const from = at < 0 ? 0 : at + 14;
        return {
          text: text.slice(from, from + 220),
          rows: main.querySelectorAll('tbody tr').length,
          demo: [...new Set(text.match(new RegExp(src, 'g')) ?? [])],
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      }, DEMO.source);
    console.log(`===== ${email} @ ${width}`);
    await p.goto(`${APP_URL}/finance`);
    await p.getByLabel('E-poçt').fill(email);
    await p.getByLabel('Parol').fill('demo1234');
    await p.getByRole('button', { name: 'Daxil ol' }).click();
    await p.waitForLoadState('networkidle');
    await wait(p, 1500);
    show('after sign-in 4xx', bad.splice(0));
    show('after sign-in console errors', errors.splice(0));
    await pickFarm(p, 'Bütün bağlar');
    await wait(p, 1000);
    for (const tab of TABS) {
      await go(p, `/finance?tab=${tab}`);
      await wait(p, 800);
      show(`all ${tab}`, await view());
      show(`all ${tab} 4xx`, bad.splice(0));
    }
    const own = OWN[email];
    await pickFarm(p, own);
    await wait(p, 1000);
    for (const tab of TABS) {
      await go(p, `/finance?tab=${tab}`);
      await wait(p, 800);
      show(`${own} ${tab}`, await view());
      show(`${own} ${tab} 4xx`, bad.splice(0));
    }
    await go(p, '/finance?tab=opex');
    const add = p.getByRole('button', { name: 'Yeni məsrəf' }).first();
    if (await add.count()) {
      await add.click();
      await wait(p, 1500);
      show(`${own} «Yeni məsrəf» dialog`, await p.evaluate(() => [...document.querySelectorAll('[role=dialog]')].at(-1)?.innerText.replace(/\s+/g, ' ').slice(0, 200)));
      show(`${own} «Yeni məsrəf» 4xx`, bad.splice(0));
      await p.keyboard.press('Escape');
      await wait(p, 400);
    } else show(`${own} «Yeni məsrəf»`, 'no button');
    show('console errors (finance)', errors.splice(0));
    // Lead 2: other modules under «Bütün bağlar».
    await pickFarm(p, 'Bütün bağlar');
    await wait(p, 800);
    for (const path of ['/plantings', '/materials', '/orchards', '/registry/config']) {
      kpis.length = 0;
      await go(p, path);
      await wait(p, 1200);
      show(`all ${path}`, await view());
      show(`all ${path} 4xx`, bad.splice(0));
      if (kpis.length) show(`all ${path} /v1/plantings/kpis`, kpis.splice(0));
    }
    // Direct reads with the page's own token (no UI path asks a farm the user does not hold).
    show(
      'direct reads',
      await p.evaluate(async () => {
        const out = {};
        for (const path of [
          '/v1/plantings/kpis',
          '/v1/plantings/kpis?farmId=f1',
          '/v1/parcels/f1k4/field-records',
          '/v1/farm-settings?farmId=f1',
          '/v1/finance/events?farmId=f1&kind=EXPENSE&page=1&limit=5',
          '/v1/finance/events?farmId=all&kind=EXPENSE&page=1&limit=5',
        ]) {
          // VITE_API_BASE_URL (.env.development); the MSW worker answers it.
          const r = await fetch(`http://localhost:3000${path}`, { headers: { Authorization: window.__auth ?? '' } });
          const body = await r.text();
          out[path] = `${r.status} ${body.replace(/\s+/g, ' ').slice(0, 200)}`;
        }
        return out;
      }),
    );
    show('console errors (end)', errors.splice(0));
    await context.close();
  }
} finally {
  await browser.close();
  show('script seconds', Math.round((Date.now() - t0) / 1000));
}
