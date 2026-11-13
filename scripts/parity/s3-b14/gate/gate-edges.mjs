// Gate S3 B14a round 1: app edge set of the sort finder (empty orchard with and without a pick, failed / slow reads,
// pick race, orchard switch while loading, «Bütün bağlar», detail and back, another module, reload, sign-out, roles).
// Read-only. Write the output outside the repo while it runs.
// Usage: node gate-edges.mjs [width]
import { chromium, openApp } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();
const pause = (p, ms = 500) => p.waitForTimeout(ms);

const state = (p) => p.evaluate(() => {
  const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; };
  const txt = (e) => (e?.innerText ?? '').trim().replace(/\n+/g, ' | ');
  const f = [...document.querySelectorAll('main button')].find((e) => e.offsetParent && /^Filtr/.test(e.innerText.trim()));
  const s = document.querySelector('#land-sort-finder');
  return {
    filtr: f ? `«${txt(f)}» ${box(f)} disabled=${f.disabled} expanded=${f.getAttribute('aria-expanded')} title=${f.closest('[title]')?.title ?? ''}` : 'none',
    panel: s ? box(s) : null,
    prev: s ? txt(s.previousElementSibling).slice(0, 50) : null,
    next: s ? txt(s.nextElementSibling).slice(0, 50) : null,
    chips: s ? [...s.querySelectorAll('button[aria-pressed]')].map((b) => b.innerText.trim() + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')).join(', ') : null,
    status: s?.querySelector('[role=status]') ? box(s.querySelector('[role=status]')) : null,
    alert: s?.querySelector('[role=alert]') ? `${box(s.querySelector('[role=alert]'))} «${txt(s.querySelector('[role=alert]'))}»` : null,
    hits: s ? [...s.querySelectorAll('li')].map(txt) : null,
    noHit: s ? /tapılmadı/.test(s.innerText) : null,
    pageAlert: [...document.querySelectorAll('main [role=alert]')].filter((a) => !s?.contains(a)).map(txt).slice(0, 2),
    url: location.pathname,
    scroll: `${document.documentElement.scrollWidth} / ${innerWidth}`,
  };
});
/** Wrap the page fetch (MSW answers before a Playwright route): per finder request in order, 'fail', a delay, or pass. */
const plan = (p, steps) => p.evaluate((steps) => {
  window.__plan = steps;
  window.__finderUrls = window.__finderUrls ?? [];
  if (window.__wrapped) return;
  window.__wrapped = true;
  const real = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input.url;
    if (/variety-finder/.test(url)) {
      window.__finderUrls.push(decodeURIComponent(url.replace(/^.*\?/, '')));
      const step = window.__plan.shift();
      if (step === 'fail') return new Response(JSON.stringify({ error: { code: 'INTERNAL', message: 'down' } }), { status: 500, headers: { 'Content-Type': 'application/json' } });
      if (typeof step === 'number') await new Promise((r) => setTimeout(r, step));
    }
    return real(input, init);
  };
}, steps);
const urls = (p) => p.evaluate(() => { const u = window.__finderUrls ?? []; window.__finderUrls = []; return u; });
const filtr = (p) => p.locator('main button:visible').filter({ hasText: /^Filtr/ }).first();
const chip = (p, name) => p.locator('#land-sort-finder button[aria-pressed]').filter({ hasText: new RegExp(`^${name}$`) });
const retry = (p) => p.locator('#land-sort-finder [role=alert] button').first();
const farm = async (p, name) => {
  const item = p.locator('[role=menuitemradio]').filter({ hasText: name }).first();
  for (let i = 0; i < 4 && !(await item.isVisible()); i += 1) { await p.locator('header button[aria-label*=":"]').first().click(); await pause(p, 600); }
  await item.click(); await pause(p, 1500);
};
const setStore = (p, patch) => p.evaluate(async (patch) => {
  const m = await import('/src/features/land/store/useSortFinderStore.ts');
  m.useSortFinderStore.setState(patch);
}, patch);

try {
  // 1. Empty orchard (yeni@): panel with no pick, then with a pick carried in (store set from the page).
  {
    const p = await openApp(browser, '/orchards', width, 900, 'yeni@shoomla.az');
    await pause(p, 1500);
    await filtr(p).click(); await pause(p);
    show('1 empty, no pick', await state(p));
    await setStore(p, { variety: 'Fuji' }); await pause(p, 800);
    show('1 empty, picked Fuji (store set)', await state(p));
    await filtr(p).dblclick(); await pause(p);
    show('1 empty, dblclick Filtr', await state(p));
    await p.close();
  }
  // 2. Failed / slow reads (sahib@, Quba).
  const p = await openApp(browser, '/orchards', width, 900, 'sahib@shoomla.az');
  await pause(p, 1500);
  await plan(p, ['fail', 'fail', 'fail', 'fail']);
  await filtr(p).click(); await pause(p, 2500);
  show('2a sorts read fails', await state(p));
  show('2a urls', await urls(p));
  await filtr(p).click(); await pause(p, 300);
  await plan(p, []);
  await filtr(p).click(); await pause(p, 1200);
  show('2b closed on failure and reopened (second visit)', await state(p));
  show('2b urls', await urls(p));
  await plan(p, ['fail', 'fail', 'fail', 'fail']);
  await chip(p, 'Fuji').click(); await pause(p, 2500);
  show('2c hits read fails', await state(p));
  await plan(p, []);
  await retry(p).click(); await pause(p, 1200);
  show('2d retry', await state(p));
  // double click on retry
  await chip(p, 'Gala').click(); await pause(p, 200);
  await plan(p, ['fail', 'fail', 'fail', 'fail']);
  await chip(p, 'Gala').click(); await pause(p, 200);
  await chip(p, 'Rozblov').click(); await pause(p, 2500);
  show('2e Rozblov fails', await state(p));
  await plan(p, [1200, 1200, 1200]);
  await retry(p).dblclick(); await pause(p, 200);
  show('2f retry dblclick, loading', await state(p));
  await pause(p, 2500);
  show('2f retry dblclick, after', await state(p));
  show('2f urls', await urls(p));
  // 3. Pick race: a slow Golden then a fast Gala (cached? use names not read yet in this page: Cresthaven slow, Redhaven fast).
  await plan(p, [2000]);
  await chip(p, 'Cresthaven').click(); await pause(p, 200);
  show('3 slow pick loading', await state(p));
  await chip(p, 'Redhaven').click(); await pause(p, 2600);
  show('3 after both answered', await state(p));
  // 4. Orchard switch while a hits read is on its way.
  await chip(p, 'Redhaven').click(); await pause(p, 200);
  await plan(p, [2000]);
  await chip(p, 'Golden').click(); await pause(p, 100);
  await farm(p, 'Şamaxı');
  show('4 Şamaxı right after switch', await state(p));
  await pause(p, 2500);
  show('4 Şamaxı after', await state(p));
  // 5. «Bütün bağlar» and back.
  await farm(p, 'Bütün bağlar');
  show('5 all orchards', await state(p));
  await farm(p, 'Quba');
  show('5 back to Quba', await state(p));
  // 6. Detail and back; another module and back; reload.
  await p.goto('http://localhost:5173/orchards/f1k1'); await pause(p, 2000);
  show('6 detail f1k1', await state(p));
  await p.goBack(); await pause(p, 1500);
  show('6 back to list', await state(p));
  await p.locator('nav a[href="/plantings"], a[href="/plantings"]').first().click().catch((e) => show('6 nav err', e.message.slice(0, 80)));
  await pause(p, 1500);
  await p.locator('a[href="/orchards"]').first().click().catch((e) => show('6 nav err', e.message.slice(0, 80)));
  await pause(p, 1500);
  show('6 another module and back', await state(p));
  await p.reload(); await pause(p, 2500);
  show('6 reload', await state(p));
  // 7. Sign-out clears: pick, sign out, sign in as another user.
  await filtr(p).click(); await pause(p);
  await chip(p, 'Fuji').click(); await pause(p);
  show('7 picked before sign-out', (await state(p)).filtr);
  await p.close();
} finally {
  await browser.close();
}
