// Gate F-B12-3 B-5: GET /parcels/<id> answers 503 / 500 / network failure (fetch wrapped before the app loads), then
// the read recovers and «Yenidən cəhd et» is clicked. Read-only.
// Usage: node g-err.mjs [width] [mode 503|500|net|slow] [login] [parcel]
import { chromium, APP_URL } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const mode = process.argv[3] ?? '503';
const login = process.argv[4] ?? 'sezon@shoomla.az';
const parcel = process.argv[5] ?? 'f4k1';
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript(([m, id]) => {
    window.__gate = m;
    window.__hits = 0;
    const real = window.fetch;
    window.fetch = async (input, init) => {
      const url = (typeof input === 'string' ? input : input.url).split('?')[0];
      if (new RegExp(`/parcels/${id}$`).test(url) && window.__gate !== 'ok') {
        window.__hits += 1;
        if (window.__gate === 'net') throw new TypeError('Failed to fetch');
        if (window.__gate === 'slow') { await new Promise((r) => setTimeout(r, 5000)); return real(input, init); }
        const status = Number(window.__gate);
        return new Response(JSON.stringify({ error: { code: status === 503 ? 'UNAVAILABLE' : 'INTERNAL', message: 'gate' } }), { status, headers: { 'content-type': 'application/json' } });
      }
      return real(input, init);
    };
  }, [mode, parcel]);
  const p = await context.newPage();
  await p.goto(APP_URL + '/login');
  await p.getByLabel('E-poçt').fill(login);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.evaluate((u) => { history.pushState({}, '', u); dispatchEvent(new PopStateEvent('popstate')); }, `/orchards/${parcel}`);
  const t0 = Date.now();
  const flat = async () => (await p.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 220);
  for (const ms of [300, 1500, 4000, 9000]) {
    await p.waitForTimeout(ms - (Date.now() - t0) > 0 ? ms - (Date.now() - t0) : 0);
    console.log(`${mode} t+${ms}ms hits ${await p.evaluate(() => window.__hits)}: ${new URL(p.url()).pathname} | ${await flat()}`);
  }
  const retry = p.getByRole('button', { name: /Yenidən cəhd et/ });
  console.log(`retry buttons: ${await retry.count()}`);
  if (await retry.count()) {
    await p.evaluate(() => { window.__gate = 'ok'; });
    await retry.first().click();
    await p.waitForTimeout(1500);
    console.log(`after retry: ${new URL(p.url()).pathname} | ${await flat()}`);
  }
} finally {
  await browser.close();
}
