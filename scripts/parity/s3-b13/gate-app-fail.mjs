// Gate S3 B13a round 1 (B-16, B-17, B-18): one read under «Bütün bağlar» fails or is slow. The page's fetch is wrapped
// before the app loads; requests whose path + query match the pattern answer the status (or 'net' = network error,
// 'slow' = 4 s delay). Prints the main text at time points, the retry buttons, then lets the read through and clicks
// every retry. Read-only.
// Usage: node scripts/parity/s3-b13/gate-app-fail.mjs <pattern> [mode 500|503|net|slow] [width] [login]
//   pattern: a RegExp source matched against «/v1/...» with query, e.g. 'farms/rollup' or 'parcels\?farmId=f2&status=ACTIVE'
import { chromium, APP_URL } from '../proto.mjs';

const pattern = process.argv[2];
const mode = process.argv[3] ?? '500';
const width = Number(process.argv[4] ?? 1280);
const login = process.argv[5] ?? 'sahib@shoomla.az';
if (!pattern) throw new Error('pattern required');
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript(([src, m]) => {
    window.__gate = 'ok';
    window.__mode = m;
    window.__hits = 0;
    const re = new RegExp(src);
    const real = window.fetch;
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      if (re.test(url) && window.__gate !== 'ok') {
        window.__hits += 1;
        if (window.__mode === 'net') throw new TypeError('Failed to fetch');
        if (window.__mode === 'slow') { await new Promise((r) => setTimeout(r, 4000)); return real(input, init); }
        const status = Number(window.__mode);
        return new Response(JSON.stringify({ error: { code: status === 503 ? 'UNAVAILABLE' : 'INTERNAL', message: 'gate' } }), { status, headers: { 'content-type': 'application/json' } });
      }
      return real(input, init);
    };
  }, [pattern, mode]);
  const p = await context.newPage();
  await p.goto(APP_URL + '/login');
  await p.getByLabel('E-poçt').fill(login);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.evaluate(() => { history.pushState({}, '', '/orchards'); dispatchEvent(new PopStateEvent('popstate')); });
  await p.waitForTimeout(1000);
  // Fail only from the switch on, so the one-orchard view loaded normally first.
  await p.evaluate(() => { window.__gate = 'fail'; });
  await p.locator('header button[aria-label*=":"]').first().click();
  await p.waitForTimeout(300);
  await p.locator('[role=menuitemradio]').filter({ hasText: 'Bütün bağlar' }).click();
  const t0 = Date.now();
  const state = () => p.evaluate(() => {
    const main = document.querySelector('main');
    const vis = (e) => e.offsetParent !== null;
    return {
      text: main.innerText.replace(/\s+/g, ' ').slice(0, 260),
      skeletons: [...main.querySelectorAll('.animate-pulse')].filter(vis).map((e) => `${Math.round(e.getBoundingClientRect().y)} ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`),
      alerts: [...main.querySelectorAll('[role=alert]')].filter(vis).map((e) => `${Math.round(e.getBoundingClientRect().y)} ${e.innerText.replace(/\s+/g, ' ')}`),
      rows: main.querySelectorAll('[role=table] [role=row]').length,
      // Orchard and fruit-group header texts (rows without the 8-column grid).
      heads: [...main.querySelectorAll('[role=table] [role=row]')].filter((r) => !r.className.includes('grid')).map((r) => r.innerText.replace(/\s+/g, ' ')).slice(1, 8),
      hasKpi: /Ümumi sahə/.test(main.innerText),
      lakes: /Göllər & Suvarma/.test(main.innerText),
      hits: window.__hits,
    };
  });
  for (const ms of [200, 1500, 4500, 9000]) {
    const wait = ms - (Date.now() - t0);
    if (wait > 0) await p.waitForTimeout(wait);
    console.log(`${mode} t+${ms}ms`, JSON.stringify(await state()));
  }
  const retry = p.getByRole('button', { name: /Yenidən cəhd et/ });
  console.log(`retry buttons: ${await retry.count()}`);
  await p.evaluate(() => { window.__gate = 'ok'; });
  if (await retry.count()) {
    await retry.first().click();
    await p.waitForTimeout(2000);
    console.log('after retry', JSON.stringify(await state()));
  }
} finally {
  await browser.close();
}
