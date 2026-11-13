// Gate S3 B14b round 2: the opener hit while its orchard's words are still on their way (SortFinder.tsx:40-50,
// `isWaiting` in the effect deps). «Bütün bağlar», Enter on the Şamaxı hit (history state finderHit f2k3), then the
// Şamaxı words (farm-settings f2) are slowed 8 s or failed from the first request of a reload (rules armed in
// sessionStorage before the page loads). Within the wait: «Filtr» and «Golden» by keyboard, then either Tab on to
// another control (mode tab) or the focus left on the page body (mode body). Logs every focus change.
// Usage: node gate-r2-wait.mjs [width] [tab|body] [delay-ms|fail]
import { chromium } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const how = process.argv[3] ?? 'tab';
const mode = process.argv[4] ?? '8000';
const APP = 'http://localhost:5173';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();
const pause = (p, ms = 600) => p.waitForTimeout(ms);

try {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript(() => {
    if (location.port !== '5173') return;
    const raw = sessionStorage.getItem('__gateRules');
    window.__rules = raw ? JSON.parse(raw) : [];
    const real = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      for (const r of window.__rules) {
        if (new RegExp(r.re).test(url)) {
          if (r.delay) await new Promise((res) => setTimeout(res, r.delay));
          if (r.fail) return new Response(JSON.stringify({ error: { code: 'INTERNAL', message: 'down' } }), { status: 500, headers: { 'Content-Type': 'application/json' } });
          break;
        }
      }
      return real(input, init);
    };
    const desc = (e) => {
      if (!e || e === document.body) return 'BODY';
      const t = (e.innerText ?? '').trim().replace(/\s+/g, ' ').slice(0, 40);
      return `${e.tagName}${e.getAttribute('href') ? ' ' + e.getAttribute('href') : ''} «${t}»${e.closest('#land-sort-finder') ? ' [finder]' : ''}`;
    };
    window.__desc = desc;
    window.__t0 = performance.now(); window.__fl = []; window.__last = null;
    setInterval(() => {
      const d = desc(document.activeElement);
      if (d !== window.__last) { window.__last = d; window.__fl.push(`${Math.round(performance.now() - window.__t0)}ms ${d}`); }
    }, 15);
  });
  const p = await context.newPage();
  await p.goto(`${APP}/orchards`);
  await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await pause(p, 1200);
  const item = p.locator('[role=menuitemradio]').filter({ hasText: 'Bütün bağlar' }).first();
  for (let i = 0; i < 4 && !(await item.isVisible()); i += 1) { await p.locator('header button[aria-label*=":"]').first().click(); await pause(p); }
  await item.click(); await pause(p, 1500);
  const filtr = p.locator('main button:visible').filter({ hasText: /^Filtr/ }).first();
  const golden = p.locator('#land-sort-finder button[aria-pressed]').filter({ hasText: /^Golden$/ });
  await filtr.click(); await pause(p);
  await golden.click(); await pause(p, 1200);
  await p.locator('#land-sort-finder ul > li > *').filter({ hasText: 'Şamaxı Bağı' }).first().focus();
  await p.keyboard.press('Enter'); await pause(p, 1500);
  show('opened', await p.evaluate(() => `${location.pathname} state ${JSON.stringify(history.state?.usr)} focus ${window.__desc(document.activeElement)}`));
  const rule = mode === 'fail' ? { re: 'farm-settings\\?farmId=f2', fail: true } : { re: 'farm-settings\\?farmId=f2', delay: Number(mode) };
  await p.evaluate((r) => sessionStorage.setItem('__gateRules', JSON.stringify([r])), rule);
  await p.reload(); await p.waitForTimeout(1500);
  show('after reload', await p.evaluate(() => `${location.pathname} state ${JSON.stringify(history.state?.usr)} panel ${!!document.querySelector('#land-sort-finder')}`));
  await filtr.focus(); await p.keyboard.press('Enter'); await pause(p, 500);
  await golden.focus(); await p.keyboard.press('Enter'); await pause(p, 300);
  const snap = () => p.evaluate(() => {
    const s = document.querySelector('#land-sort-finder');
    const li = s ? [...s.querySelectorAll('li')].map((l) => (l.querySelector('.animate-pulse') ? '[skeleton]' : l.innerText.trim().replace(/\s+/g, ' ').slice(0, 50))) : [];
    return { focus: window.__desc(document.activeElement), scrollY: Math.round(scrollY), hits: li };
  });
  show('Golden picked, words on their way', await snap());
  if (how === 'tab') await p.keyboard.press('Tab');
  else await p.evaluate(() => document.activeElement?.blur?.());
  await pause(p, 200);
  await p.evaluate(() => { window.__t0 = performance.now(); window.__fl = []; window.__last = null; });
  show(`after ${how}`, await snap());
  await p.waitForTimeout(mode === 'fail' ? 4000 : Number(mode) + 1500);
  show('after the words came (or failed)', await snap());
  show('focus changes since', await p.evaluate(() => window.__fl.join(' -> ')));
  await context.close();
} finally {
  await browser.close();
}
