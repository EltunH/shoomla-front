// Gate S3 B14b round 1 (B-26): on an «Bütün bağlar» kvartal detail loaded by URL, the other orchard's words
// (farm-settings f2) are slowed or failed from the very first request (rules armed before the page loads), then the
// finder hits are read: the Şamaxı hit must wait, never show the base word «kvartal» first. Also logs which requests
// ask for f2 settings before the panel opens. Read-only (MSW data in the page).
// Usage: node gate-app-words.mjs [width] [delay-ms|fail]
import { chromium } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const mode = process.argv[3] ?? '4000';
const APP = 'http://localhost:5173';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();
const pause = (p, ms = 600) => p.waitForTimeout(ms);

try {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript(() => {
    if (location.port !== '5173') return;
    window.__log = [];
    const raw = sessionStorage.getItem('__gateRules');
    window.__rules = raw ? JSON.parse(raw) : [];
    const real = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      if (/\/v1\//.test(url)) window.__log.push(`${Math.round(performance.now())} ${url.replace(/^.*\/v1/, '')}`);
      for (const r of window.__rules) {
        if (new RegExp(r.re).test(url)) {
          if (r.delay) await new Promise((res) => setTimeout(res, r.delay));
          if (r.fail) return new Response(JSON.stringify({ error: { code: 'INTERNAL', message: 'down' } }), { status: 500, headers: { 'Content-Type': 'application/json' } });
          break;
        }
      }
      return real(input, init);
    };
  });
  const p = await context.newPage();
  await p.goto(`${APP}/orchards`);
  await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await pause(p, 1200);
  // «Bütün bağlar» through the switcher (persisted), the panel picked open is lost on reload: open it after.
  const item = p.locator('[role=menuitemradio]').filter({ hasText: 'Bütün bağlar' }).first();
  for (let i = 0; i < 4 && !(await item.isVisible()); i += 1) { await p.locator('header button[aria-label*=":"]').first().click(); await pause(p); }
  await item.click(); await pause(p, 1500);
  const rule = mode === 'fail' ? { re: 'farm-settings\\?farmId=f2', fail: true } : { re: 'farm-settings\\?farmId=f2', delay: Number(mode) };
  await p.evaluate((r) => sessionStorage.setItem('__gateRules', JSON.stringify([r])), rule);
  await p.goto(`${APP}/orchards/f1k1`); await pause(p, 2500);
  show('requests before the panel', await p.evaluate(() => window.__log.filter((u) => /farm-settings|products/.test(u))));
  await p.locator('main button:visible').filter({ hasText: /^Filtr/ }).first().click(); await pause(p, 400);
  await p.locator('#land-sort-finder button[aria-pressed]').filter({ hasText: /^Golden$/ }).click();
  const t0 = Date.now();
  for (const at of [300, 1000, 2500, 5000]) {
    await p.waitForTimeout(Math.max(0, at - (Date.now() - t0)));
    show(`hits at ${at} ms`, await p.evaluate(() => {
      const s = document.querySelector('#land-sort-finder');
      return [...s.querySelectorAll('li')].map((li) => (li.querySelector('.animate-pulse') || !li.innerText.trim() ? '[skeleton]' : li.innerText.trim().replace(/\n+/g, ' | ')));
    }));
  }
  show('requests after', await p.evaluate(() => window.__log.filter((u) => /farm-settings/.test(u))));
  await context.close();
} finally {
  await browser.close();
}
