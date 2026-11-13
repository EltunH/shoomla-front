// Gate S3 B13b round 2, B-14 slow-then-success for any orchard: the words and fruit names of <farm> answer after <ms>,
// full load of /orchards/<parcel> in the chosen scope; logs every distinct state of <main> from the first paint.
// Usage: node gate2-b13b-slow.mjs <parcel> <farm> <login> <scope all|orchard name> [ms] [width]
import { chromium, APP_URL } from '../proto.mjs';

const [parcel, farm, login, scope] = process.argv.slice(2, 6);
const ms = Number(process.argv[6] ?? 3000);
const width = Number(process.argv[7] ?? 1280);
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript(() => {
    let rule = null;
    try { rule = JSON.parse(localStorage.getItem('__gateRule') || 'null'); } catch { rule = null; }
    const real = window.fetch;
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      if (rule && new RegExp(rule.re).test(url)) await new Promise((r) => setTimeout(r, rule.ms));
      return real(input, init);
    };
    window.__log = [];
    const t0 = performance.now();
    const snap = () => {
      const main = document.querySelector('main');
      const h = [...(main?.querySelectorAll('h2') ?? [])].map((x) => x.innerText.trim()).filter((x) => x.includes('·')).join('/');
      const crumb = main?.querySelector('nav[aria-label]')?.innerText.replace(/\s+/g, ' ') ?? '';
      const label = ((main?.innerText ?? '').match(/\n(Seksiya|Blok|Sıra|Cərgə qrupu)\n/) ?? ['', ''])[1];
      const k = `${location.pathname} crumb=${crumb} title=${h} level3=${label} pulse=${main ? main.querySelectorAll('[class*=animate-pulse]').length : 0}`;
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
  await p.evaluate((r) => localStorage.setItem('__gateRule', JSON.stringify(r)), { re: `(farm-settings|products)\\?.*farmId=${farm}(&|$)`, ms });
  await p.goto(`${APP_URL}/orchards/${parcel}`);
  await p.waitForTimeout(ms + 3000);
  console.log(`slow ${ms} ms words+names of ${farm}, ${parcel}, ${login}, scope ${scope}, width ${width}`);
  console.log('states', JSON.stringify(await p.evaluate(() => window.__log), null, 1));
  await p.evaluate(() => localStorage.removeItem('__gateRule'));
} finally {
  await browser.close();
}
