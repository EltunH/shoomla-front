// Gate S3 B13a round 2 (G-3: B-16, B-22 .. B-25): one per-orchard read fails or is slow, under «Bütün bağlar» or with
// one orchard chosen. Same fetch wrapper as gate-app-fail.mjs (round 1), plus: the scope to switch to, a retry click
// while the read still fails, then the read let through and every retry clicked. Read-only (the MSW DB is in the page).
// Usage: node scripts/parity/s3-b13/gate2-fail.mjs <pattern> [mode 500|503|net|slow] [width] [login] [scope]
//   pattern: RegExp source matched against the request URL, e.g. '/farms/f2($|\?)', 'products\?.*farmId=f2'
//   scope: «all» (default) = «Bütün bağlar», else the orchard name to pick (e.g. «Şamaxı Bağı»)
import { chromium, APP_URL } from '../proto.mjs';

const pattern = process.argv[2];
const mode = process.argv[3] ?? '500';
const width = Number(process.argv[4] ?? 1280);
const login = process.argv[5] ?? 'sahib@shoomla.az';
const scope = process.argv[6] ?? 'all';
if (!pattern) throw new Error('pattern required');
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript(
    ([src, m]) => {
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
          if (window.__mode === 'slow') {
            await new Promise((r) => setTimeout(r, 4000));
            return real(input, init);
          }
          const status = Number(window.__mode);
          return new Response(
            JSON.stringify({ error: { code: status === 503 ? 'UNAVAILABLE' : 'INTERNAL', message: 'gate' } }),
            { status, headers: { 'content-type': 'application/json' } },
          );
        }
        return real(input, init);
      };
    },
    [pattern, mode],
  );
  const p = await context.newPage();
  await p.goto(APP_URL + '/login');
  await p.getByLabel('E-poçt').fill(login);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForURL((url) => !url.pathname.startsWith('/login'));
  await p.waitForTimeout(800);
  // The post-login redirect can land after a too-early pushState: repeat until the land page is shown.
  for (let i = 0; i < 5 && !(await p.locator('main', { hasText: 'Bağlar & Torpaq' }).count()); i += 1) {
    await p.evaluate(() => {
      history.pushState({}, '', '/orchards');
      dispatchEvent(new PopStateEvent('popstate'));
    });
    await p.waitForTimeout(1000);
  }
  await p.evaluate(() => {
    window.__gate = 'fail';
  });
  await p.locator('header button[aria-label*=":"]').first().click();
  await p.waitForTimeout(300);
  await p
    .locator('[role=menuitemradio]')
    .filter({ hasText: scope === 'all' ? 'Bütün bağlar' : scope })
    .first()
    .click();
  const t0 = Date.now();
  const state = () =>
    p.evaluate(() => {
      const main = document.querySelector('main');
      const vis = (e) => e.offsetParent !== null;
      const table = main.querySelector('[role=table]');
      const tableVisible = table && vis(table);
      return {
        path: location.pathname,
        text: main.innerText.replace(/\s+/g, ' ').slice(0, 160),
        callouts: [...main.querySelectorAll('[role=status], [role=note]')].filter(vis).length,
        skeletons: [...main.querySelectorAll('.animate-pulse')]
          .filter(vis)
          .map((e) => `${Math.round(e.getBoundingClientRect().y)} ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`),
        alerts: [...main.querySelectorAll('[role=alert]')]
          .filter(vis)
          .map((e) => `${Math.round(e.getBoundingClientRect().y)} ${e.innerText.replace(/\s+/g, ' ').slice(0, 40)}`),
        rows: tableVisible ? table.querySelectorAll('[role=row]').length : 0,
        cards: [...main.querySelectorAll('a[href^="/orchards/"]')].filter(vis).length,
        heads: tableVisible
          ? [...table.querySelectorAll('[role=row]')]
              .filter((r) => !r.className.includes('grid'))
              .map((r) => r.innerText.replace(/\s+/g, ' '))
              .slice(1, 8)
          : [],
        phoneHeads: [...main.querySelectorAll('h2, h3')].filter(vis).map((h) => h.innerText.replace(/\s+/g, ' ')).slice(0, 8),
        hasKpi: /Ümumi sahə/.test(main.innerText),
        lakes: /Göllər & Suvarma/.test(main.innerText),
        archive: /Arxiv ·/.test(main.innerText),
        hits: window.__hits,
      };
    });
  for (const ms of [200, 1500, 4500, 9000]) {
    const wait = ms - (Date.now() - t0);
    if (wait > 0) await p.waitForTimeout(wait);
    console.log(`${mode} ${scope} t+${ms}ms`, JSON.stringify(await state()));
  }
  const retry = p.getByRole('button', { name: /Yenidən cəhd et/ });
  console.log(`retry buttons: ${await retry.count()}`);
  if (mode !== 'slow' && (await retry.count())) {
    // Retry while the read still fails: the error comes back (no blank, no stuck skeleton).
    await retry.first().click();
    await p.waitForTimeout(300);
    console.log('retry, still failing +300ms', JSON.stringify(await state()));
    await p.waitForTimeout(5500);
    console.log('retry, still failing +5.8s', JSON.stringify(await state()));
  }
  await p.evaluate(() => {
    window.__gate = 'ok';
  });
  if (await retry.count()) {
    for (let i = 0; i < 3 && (await retry.count()); i += 1) {
      await retry.first().click();
      await p.waitForTimeout(2000);
    }
    console.log('after retry (read through)', JSON.stringify(await state()));
  }
} finally {
  await browser.close();
}
