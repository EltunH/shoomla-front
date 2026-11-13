// Gate S3 B14b round 1, app edge set of the sort finder hit links: scroll after a hit click, Escape / outside click on
// the detail, «Bütün bağlar» slow / failed finder reads (sorts and hits), second visit after a failure, the slow words
// and fruit names of another orchard on an «Bütün bağlar» detail, orchard switch from an «Bütün bağlar» detail,
// breadcrumb back, browser Back, double click, hover. The page's fetch is wrapped (the MSW worker answers before a
// Playwright route). Read-only: MSW data lives in the page and resets on reload.
// Usage: node gate-app.mjs [width]
import { chromium } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const APP = 'http://localhost:5173';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();
const pause = (p, ms = 600) => p.waitForTimeout(ms);

/** Every page of the context gets a fetch wrapper driven by `window.__rules` ({re, n, fail?, delay?}). */
async function app(email, path = '/orchards') {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript(() => {
    if (location.port !== '5173') return;
    window.__rules = [];
    window.__log = [];
    const real = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      if (/\/v1\//.test(url)) window.__log.push(url.replace(/^.*\/v1/, ''));
      for (const r of window.__rules) {
        if (r.n > 0 && new RegExp(r.re).test(url)) {
          r.n -= 1;
          if (r.delay) await new Promise((res) => setTimeout(res, r.delay));
          if (r.fail) return new Response(JSON.stringify({ error: { code: 'INTERNAL', message: 'down' } }), { status: 500, headers: { 'Content-Type': 'application/json' } });
          break;
        }
      }
      return real(input, init);
    };
  });
  const p = await context.newPage();
  await p.goto(APP + path);
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await pause(p, 1200);
  return p;
}
const rules = (p, r) => p.evaluate((r) => { window.__rules = r; window.__log = []; }, r);
const log = (p, re) => p.evaluate((re) => window.__log.filter((u) => new RegExp(re).test(u)), re);
const state = (p) => p.evaluate(() => {
  const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; };
  const txt = (e) => (e?.innerText ?? '').trim().replace(/\n+/g, ' | ');
  const s = document.querySelector('#land-sort-finder');
  const f = [...document.querySelectorAll('main button')].find((e) => e.offsetParent && /^Filtr/.test(e.innerText.trim()));
  const crumb = document.querySelector('main nav[aria-label] ol');
  return {
    url: location.pathname,
    filtr: f ? `«${txt(f)}» expanded=${f.getAttribute('aria-expanded')}` : 'none',
    panel: s ? box(s) : null,
    chips: s ? [...s.querySelectorAll('button[aria-pressed]')].map((b) => b.innerText.trim() + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')).join(', ') : null,
    status: s ? [...s.querySelectorAll('[role=status], .animate-pulse')].map(box) : null,
    alert: s?.querySelector('[role=alert]') ? `${box(s.querySelector('[role=alert]'))} «${txt(s.querySelector('[role=alert]')).slice(0, 80)}»` : null,
    hits: s ? [...s.querySelectorAll('li')].map((li) => `${li.firstElementChild?.tagName} «${txt(li)}» ${box(li)}`) : null,
    noHit: s ? /tapılmadı/.test(s.innerText) : null,
    crumb: crumb ? `«${txt(crumb)}» y ${Math.round(crumb.getBoundingClientRect().y)}` : null,
    writeBtns: [...document.querySelectorAll('main button')].filter((b) => b.offsetParent && /^(Redaktə|Sil|Əkmə qeyd et)$/.test(b.innerText.trim())).map((b) => b.innerText.trim()),
    pageBelow: txt(document.querySelector('main')).includes('Ümumi sahə') || !!crumb,
    scroll: `${document.documentElement.scrollWidth} / ${innerWidth} y ${Math.round(scrollY)}`,
  };
});
const filtr = (p) => p.locator('main button:visible').filter({ hasText: /^Filtr/ }).first();
const chip = (p, name) => p.locator('#land-sort-finder button[aria-pressed]').filter({ hasText: new RegExp(`^${name}$`) });
const hit = (p, text, nth = 0) => p.locator('#land-sort-finder ul > li > *').filter({ hasText: text }).nth(nth);
const retry = (p) => p.locator('#land-sort-finder [role=alert] button').first();
const farm = async (p, name) => {
  const item = p.locator('[role=menuitemradio]').filter({ hasText: name }).first();
  for (let i = 0; i < 4 && !(await item.isVisible()); i += 1) {
    await p.locator('header button[aria-label*=":"]').first().click();
    await p.waitForTimeout(600);
  }
  await item.click();
  await p.waitForTimeout(1500);
};

try {
  // S7 scroll after a hit click; S8 Escape / outside click; S11 browser Back; S18 hover on «Təmizlə ×».
  let p = await app('sahib@shoomla.az');
  await farm(p, 'Quba');
  await filtr(p).click(); await pause(p);
  await chip(p, 'Fuji').click(); await pause(p);
  await p.evaluate(() => window.scrollTo(0, 120)); await pause(p, 300);
  show('S7 before hit click', await p.evaluate(() => `window ${Math.round(scrollY)}`));
  await hit(p, 'Alma bağı · 1-ci kvartal').click(); await pause(p, 1200);
  show('S7 after hit click', await state(p));
  await p.keyboard.press('Escape'); await pause(p, 300);
  show('S8 Escape: panel', (await state(p)).panel);
  await p.mouse.click(width - 20, 880); await pause(p, 300);
  show('S8 outside click: panel', (await state(p)).panel);
  const clear = p.locator('#land-sort-finder button').filter({ hasText: 'Təmizlə' });
  show('S18 «Təmizlə ×» rest', await clear.evaluate((e) => `${getComputedStyle(e).filter} ${getComputedStyle(e).cursor}`));
  await clear.hover(); await pause(p, 200);
  show('S18 «Təmizlə ×» hover', await clear.evaluate((e) => getComputedStyle(e).filter));
  await p.goBack(); await pause(p, 1000);
  show('S11 browser Back after the hit click', await state(p));

  // S1 «Bütün bağlar», slow sorts read without farmId.
  await farm(p, 'Bütün bağlar');
  await filtr(p).click(); await pause(p, 300);
  await p.reload(); await pause(p, 2500);
  await rules(p, [{ re: 'variety-finder(?!.*farmId)', n: 1, delay: 2000 }]);
  await filtr(p).click(); await pause(p, 400);
  show('S1 slow sorts read (0.4 s)', await state(p));
  await pause(p, 2200);
  show('S1 after it answers', await state(p));
  show('S1 finder requests', await log(p, 'variety-finder'));

  // S2 failed sorts read, page usable, retry.
  await p.reload(); await pause(p, 2500);
  await rules(p, [{ re: 'variety-finder', n: 1, fail: true }]);
  await filtr(p).click(); await pause(p, 1500);
  show('S2 failed sorts read', await state(p));
  await rules(p, []);
  await retry(p).click(); await pause(p, 1200);
  show('S2 after retry', await state(p));

  // S3 second visit after a failure: fail, close, open again.
  await p.reload(); await pause(p, 2500);
  await rules(p, [{ re: 'variety-finder', n: 3, fail: true }]);
  await filtr(p).click(); await pause(p, 1500);
  show('S3 failed', (await state(p)).alert);
  await rules(p, []);
  await filtr(p).click(); await pause(p, 300);
  await filtr(p).click(); await pause(p, 1500);
  show('S3 second visit after the failure', await state(p));

  // S4 failed hits read under «Bütün bağlar», retry; then a hit of another orchard.
  await rules(p, [{ re: 'variety-finder.*variety=Golden', n: 3, fail: true }]);
  await chip(p, 'Golden').click(); await pause(p, 1500);
  show('S4 failed hits read', await state(p));
  await rules(p, []);
  await retry(p).click(); await pause(p, 1200);
  show('S4 after retry', await state(p));
  await hit(p, 'Şamaxı Bağı').dblclick(); await pause(p, 1500);
  show('S17 double click on the Şamaxı hit', await state(p));
  // S10 breadcrumb orchard under «Bütün bağlar».
  await p.locator('main nav[aria-label] a').first().click(); await pause(p, 1200);
  show('S10 breadcrumb orchard', await state(p));
  // S9 orchard switch from an «Bütün bağlar» detail of Şamaxı.
  await hit(p, 'Şamaxı Bağı').click(); await pause(p, 1500);
  await farm(p, 'Quba');
  show('S9 switch to Quba', await state(p));
  await farm(p, 'Bütün bağlar');
  show('S9 back to «Bütün bağlar»', await state(p));
  await farm(p, 'Şamaxı');
  show('S9 switch to its own orchard', await state(p));
  await p.context().close();

  // S5 / S6 an «Bütün bağlar» detail loaded directly: Şamaxı words and fruit names slow, then failed.
  p = await app('sahib@shoomla.az');
  await farm(p, 'Bütün bağlar');
  await p.evaluate(() => sessionStorage.setItem('gate', '1'));
  await p.goto(`${APP}/orchards/f1k1`); await pause(p, 300);
  await rules(p, [{ re: 'farm-settings\\?farmId=f2', n: 1, delay: 3000 }, { re: 'products.*farmId=f2', n: 1, delay: 1500 }]);
  await pause(p, 2000);
  await filtr(p).click(); await pause(p, 300);
  await chip(p, 'Golden').click(); await pause(p, 600);
  show('S5 slow Şamaxı fruit names / words (0.9 s)', await state(p));
  show('S5 requests', await log(p, 'farm-settings|products|variety'));
  await pause(p, 1500);
  show('S5 at 2.4 s', await state(p));
  await pause(p, 2000);
  show('S5 at 4.4 s', await state(p));
  await p.reload(); await pause(p, 300);
  await rules(p, [{ re: 'farm-settings\\?farmId=f2', n: 5, fail: true }, { re: 'products.*farmId=f2', n: 5, fail: true }]);
  await pause(p, 2500);
  await filtr(p).click(); await pause(p, 300);
  await chip(p, 'Golden').click(); await pause(p, 2500);
  show('S6 failed Şamaxı fruit names and words', await state(p));
  await rules(p, []);
  if (await retry(p).count()) { await retry(p).click(); await pause(p, 1500); }
  show('S6 after retry', await state(p));
  await p.context().close();

  // S12 teskilat@, S13 bos@, S14 sezonbaxis@, S15 aqronom@ under «Bütün bağlar» (when they have it).
  for (const email of ['teskilat@shoomla.az', 'bos@shoomla.az', 'sezonbaxis@shoomla.az', 'aqronom@shoomla.az', 'baxis@shoomla.az']) {
    p = await app(email);
    const hasAll = await p.locator('header button[aria-label*=":"]').first().click().then(() => p.waitForTimeout(500)).then(() => p.locator('[role=menuitemradio]').filter({ hasText: 'Bütün bağlar' }).count());
    await p.keyboard.press('Escape');
    if (hasAll) await farm(p, 'Bütün bağlar');
    await filtr(p).click(); await pause(p, 1200);
    const st = await state(p);
    show(`S12 ${email} «Bütün bağlar»=${hasAll}`, st);
    const first = st.chips ? st.chips.split(', ')[0] : '';
    if (first) {
      await chip(p, first).click(); await pause(p, 1200);
      show(`S12 ${email} pick ${first}`, await state(p));
      const h = p.locator('#land-sort-finder ul > li > *').first();
      if (await h.count()) { await h.click(); await pause(p, 1500); show(`S12 ${email} hit click`, await state(p)); }
    }
    await p.context().close();
  }

  // S16 keyboard at this width: focus ring of a hit, Enter, where focus lands.
  p = await app('sahib@shoomla.az');
  await farm(p, 'Quba');
  await filtr(p).click(); await pause(p);
  await chip(p, 'Fuji').click(); await pause(p);
  await chip(p, 'Redhaven').focus();
  await p.keyboard.press('Tab'); await pause(p, 200);
  show('S16 Tab after the last chip', await p.evaluate(() => { const e = document.activeElement; const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return `${e.tagName} «${e.innerText?.trim().replace(/\n+/g, ' | ').slice(0, 50)}» ${Math.round(r.width)}x${Math.round(r.height)} outline ${c.outlineStyle} ${c.outlineWidth} ${c.outlineColor} offset ${c.outlineOffset}`; }));
  await p.keyboard.press('Enter'); await pause(p, 1200);
  show('S16 after Enter', await p.evaluate(() => `${location.pathname} focus ${document.activeElement?.tagName} «${(document.activeElement?.innerText ?? '').trim().slice(0, 40)}»`));
  await p.keyboard.press('Tab'); await pause(p, 200);
  show('S16 next Tab', await p.evaluate(() => `${document.activeElement?.tagName} «${(document.activeElement?.innerText ?? document.activeElement?.getAttribute('aria-label') ?? '').trim().slice(0, 40)}»`));
  await p.context().close();
} finally {
  await browser.close();
}
