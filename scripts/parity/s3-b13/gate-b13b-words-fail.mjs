// Gate S3 B13b round 1, B-14 / B-20: one read of the parcel's orchard fails (503 or network) from the first request of
// a full load of the kvartal URL; logs every state of <main> over 25 s and every matching request with its time.
// Usage: node scripts/parity/s3-b13/gate-b13b-words-fail.mjs <pattern> [mode 503|net] [scope all|orchard name] [parcelId] [login]
import { chromium, APP_URL } from '../proto.mjs';

const re = process.argv[2] ?? 'farm-settings\\?.*farmId=f2';
const mode = process.argv[3] ?? '503';
const scope = process.argv[4] ?? 'all';
const parcelId = process.argv[5] ?? 'f2k1';
const login = process.argv[6] ?? 'sahib@shoomla.az';
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await context.addInitScript(() => {
    let rule = null;
    try { rule = JSON.parse(localStorage.getItem('__gateRule') || 'null'); } catch { rule = null; }
    window.__req = [];
    const t0 = performance.now();
    const real = window.fetch;
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      if (rule && new RegExp(rule.re).test(url)) {
        window.__req.push(`${Math.round(performance.now() - t0)} ${url.replace(/^https?:\/\/[^/]+/, '')}`);
        if (rule.mode === 'net') throw new TypeError('Failed to fetch');
        return new Response(JSON.stringify({ error: { code: 'UNAVAILABLE', message: 'gate' } }), { status: 503, headers: { 'content-type': 'application/json' } });
      }
      return real(input, init);
    };
    window.__log = [];
    const snap = () => {
      const main = document.querySelector('main');
      const h = [...(main?.querySelectorAll('h2') ?? [])].map((x) => x.innerText.trim()).filter((x) => x.includes('·')).join('/');
      const crumb = main?.querySelector('nav')?.innerText.replace(/\s+/g, ' ') ?? '';
      const errs = (main?.innerText.match(/Yenidən cəhd et/g) ?? []).length;
      const labels = (main?.innerText.match(/\n(Seksiya|Blok)\n/) ?? ['', ''])[1];
      const k = `${location.pathname} crumb=${crumb} title=${h} sectionLabel=${labels} retryButtons=${errs} pulse=${main ? main.querySelectorAll('[class*=animate-pulse]').length : 0}`;
      if (window.__log.at(-1)?.k !== k) window.__log.push({ ms: Math.round(performance.now() - t0), k });
    };
    document.addEventListener('DOMContentLoaded', () => { snap(); new MutationObserver(snap).observe(document.body, { subtree: true, childList: true, characterData: true }); });
  });
  const p = await context.newPage();
  await p.goto(APP_URL + '/login');
  await p.getByLabel('E-poçt').fill(login);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForURL((u) => !u.pathname.startsWith('/login'));
  await p.waitForTimeout(1200);
  await p.locator('header button[aria-label*=":"]').first().click();
  await p.waitForTimeout(500);
  await p.locator('[role=menuitemradio]').filter({ hasText: scope === 'all' ? 'Bütün bağlar' : scope }).first().click();
  await p.waitForTimeout(1000);
  await p.evaluate((r) => localStorage.setItem('__gateRule', JSON.stringify(r)), { re, mode });
  await p.goto(`${APP_URL}/orchards/${parcelId}`);
  await p.waitForTimeout(25000);
  console.log(`pattern ${re} mode ${mode} scope ${scope} parcel ${parcelId}`);
  console.log('requests', JSON.stringify(await p.evaluate(() => window.__req)));
  console.log('states', JSON.stringify(await p.evaluate(() => window.__log), null, 1));
  await p.evaluate(() => localStorage.removeItem('__gateRule'));
} finally {
  await browser.close();
}
