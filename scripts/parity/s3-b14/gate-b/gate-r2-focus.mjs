// Gate S3 B14b round 2: side effects of the G-4 fix (the hit that opened a page takes the focus back,
// src/features/land/components/SortFinder.tsx:41-50, link `state` :71). Measures where the focus is, whether it
// matches :focus-visible, the page scroll and every focus change (time-stamped) after: Enter / click / double click on
// a hit, the same hit again, another hit from a detail, Back / Forward, chip / «Filtr» / «Təmizlə ×» by keyboard and by
// a click that does not focus (Safari / macOS Firefox emulated with el.click() after blur), orchard switch on the
// detail and back, another module and back, reload on a detail reached through a hit, a dialog on the detail,
// archived hit, «Bütün bağlar» hit of another orchard, slow and failed words of that orchard, Viewer, Aqronom.
// Read-only: MSW data lives in the page and resets on reload.
// Usage: node gate-r2-focus.mjs [width]
import { chromium } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const APP = 'http://localhost:5173';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();
const pause = (p, ms = 600) => p.waitForTimeout(ms);

async function app(email, path = '/orchards') {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript(() => {
    if (location.port !== '5173') return;
    window.__rules = [];
    const real = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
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
    // Focus recorder: every change of document.activeElement, time-stamped from the last mark.
    const desc = (e) => {
      if (!e || e === document.body) return 'BODY';
      const t = (e.innerText ?? e.value ?? '').trim().replace(/\s+/g, ' ').slice(0, 40) || e.getAttribute('aria-label') || '';
      const inF = e.closest('#land-sort-finder') ? ' [finder]' : '';
      return `${e.tagName}${e.getAttribute('href') ? ' ' + e.getAttribute('href') : ''} «${t}»${inF}`;
    };
    window.__desc = desc;
    window.__mark = () => { window.__t0 = performance.now(); window.__fl = []; window.__last = null; };
    window.__mark();
    setInterval(() => {
      const d = desc(document.activeElement);
      if (d !== window.__last) { window.__last = d; window.__fl.push(`${Math.round(performance.now() - window.__t0)}ms ${d}`); }
    }, 15);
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
const rules = (p, r) => p.evaluate((r) => { window.__rules = r; }, r);
const mark = (p) => p.evaluate(() => window.__mark());
/** Where the focus is now, plus the focus changes since the last mark. */
const focus = (p) => p.evaluate(() => {
  const e = document.activeElement;
  const r = e.getBoundingClientRect();
  const c = getComputedStyle(e);
  const inView = r.top >= 0 && r.bottom <= innerHeight;
  return {
    url: location.pathname,
    state: JSON.stringify(history.state?.usr ?? null),
    active: window.__desc(e),
    focusVisible: e !== document.body && e.matches(':focus-visible'),
    outline: e !== document.body ? `${c.outlineStyle} ${c.outlineWidth} ${c.outlineColor}` : '-',
    rect: e !== document.body ? `y ${Math.round(r.y)} h ${Math.round(r.height)} inView ${inView}` : '-',
    scrollY: Math.round(scrollY),
    panel: !!document.querySelector('#land-sort-finder'),
    changes: window.__fl.join(' -> '),
  };
});
const filtr = (p) => p.locator('main button:visible').filter({ hasText: /^Filtr/ }).first();
const chip = (p, name) => p.locator('#land-sort-finder button[aria-pressed]').filter({ hasText: new RegExp(`^${name}$`) });
const hit = (p, text, nth = 0) => p.locator('#land-sort-finder ul > li > *').filter({ hasText: text }).nth(nth);
const clear = (p) => p.locator('#land-sort-finder button').filter({ hasText: 'Təmizlə' });
/** A click that does not move the focus (Safari / macOS Firefox do not focus a button on click): blur, then el.click(). */
const quietClick = (loc) => loc.evaluate((e) => { document.activeElement?.blur?.(); e.click(); });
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
  let p = await app('sahib@shoomla.az');
  await farm(p, 'Quba');
  await filtr(p).click(); await pause(p);
  await chip(p, 'Fuji').click(); await pause(p);

  // F1 keyboard: Tab to the first hit, Enter.
  await chip(p, 'Redhaven').focus();
  await p.keyboard.press('Tab'); await pause(p, 200);
  show('F1 before Enter', await focus(p));
  await mark(p);
  await p.keyboard.press('Enter'); await pause(p, 1500);
  show('F1 after Enter on hit 1-ci', await focus(p));
  await p.keyboard.press('Tab'); await pause(p, 200);
  show('F1 next Tab', (await focus(p)).active);
  await p.keyboard.press('Shift+Tab'); await pause(p, 200);

  // F2 Enter on another hit from the detail (Tab to it).
  await hit(p, 'Alma bağı · 3-cü kvartal').focus();
  await mark(p);
  await p.keyboard.press('Enter'); await pause(p, 1500);
  show('F2 Enter on another hit from the detail', await focus(p));

  // F3 the same hit again by Enter.
  await mark(p);
  await p.keyboard.press('Enter'); await pause(p, 900);
  show('F3 the same hit again (Enter)', await focus(p));

  // F4 Back / Forward.
  await mark(p);
  await p.goBack(); await pause(p, 1200);
  show('F4 Back', await focus(p));
  await mark(p);
  await p.goBack(); await pause(p, 1200);
  show('F4 Back again (the list)', await focus(p));
  await mark(p);
  await p.goForward(); await pause(p, 1200);
  show('F4 Forward (detail f1k1)', await focus(p));
  await mark(p);
  await p.goForward(); await pause(p, 1200);
  show('F4 Forward (detail f1k3)', await focus(p));

  // F5 chip by keyboard on the detail: unpick, pick again.
  await chip(p, 'Fuji').focus();
  await mark(p);
  await p.keyboard.press('Enter'); await pause(p, 400);
  await p.keyboard.press('Enter'); await pause(p, 900);
  show('F5 chip Fuji Enter x2 (keyboard)', await focus(p));
  // F5b the same by a click that does not focus.
  await mark(p);
  await quietClick(chip(p, 'Fuji')); await pause(p, 400);
  await quietClick(chip(p, 'Fuji')); await pause(p, 900);
  show('F5b chip Fuji x2 by a non-focusing click (Safari emulated)', await focus(p));
  // F5c by a normal Chromium mouse click.
  await mark(p);
  await chip(p, 'Fuji').click(); await pause(p, 400);
  await chip(p, 'Fuji').click(); await pause(p, 900);
  show('F5c chip Fuji x2 by mouse (Chromium)', await focus(p));

  // F6 «Filtr» by keyboard: close, open.
  await filtr(p).focus();
  await mark(p);
  await p.keyboard.press('Enter'); await pause(p, 400);
  await p.keyboard.press('Enter'); await pause(p, 900);
  show('F6 «Filtr» Enter x2', await focus(p));
  await mark(p);
  await quietClick(filtr(p)); await pause(p, 400);
  await quietClick(filtr(p)); await pause(p, 900);
  show('F6b «Filtr» x2 by a non-focusing click (Safari emulated)', await focus(p));
  await mark(p);
  await filtr(p).click(); await pause(p, 400);
  await filtr(p).click(); await pause(p, 900);
  show('F6c «Filtr» x2 by mouse (Chromium)', await focus(p));

  // F7 «Təmizlə ×» by keyboard, then «Filtr» and Fuji by keyboard.
  await clear(p).focus();
  await mark(p);
  await p.keyboard.press('Enter'); await pause(p, 600);
  show('F7 «Təmizlə ×» Enter', await focus(p));
  await filtr(p).focus(); await p.keyboard.press('Enter'); await pause(p, 600);
  await chip(p, 'Fuji').focus(); await p.keyboard.press('Enter'); await pause(p, 900);
  show('F7 then «Filtr» Enter, Fuji Enter', await focus(p));

  // F8 a mouse click on a hit from the list (focus ring after a mouse click?), double click.
  await p.locator('main nav a').first().click(); await pause(p, 1200);
  await mark(p);
  await hit(p, 'Alma bağı · 1-ci kvartal').click(); await pause(p, 1500);
  show('F8 mouse click on hit 1-ci from the list', await focus(p));
  await p.locator('main nav a').first().click(); await pause(p, 1200);
  await mark(p);
  await hit(p, 'Alma bağı · 3-cü kvartal').dblclick(); await pause(p, 1500);
  show('F8b double click on hit 3-cü from the list', await focus(p));

  // F9 a dialog on the detail: «Redaktə», Escape.
  const edit = p.getByRole('button', { name: 'Redaktə' }).first();
  if (await edit.count()) {
    await edit.click(); await pause(p, 800);
    show('F9 dialog open', (await focus(p)).active);
    await mark(p);
    await p.keyboard.press('Escape'); await pause(p, 900);
    show('F9 after Escape', await focus(p));
    show('F9 drawer still open after Escape', await p.locator('[role=dialog]').count());
    if (await p.locator('[role=dialog]').count()) {
      await mark(p);
      await p.locator('[role=dialog]').getByRole('button', { name: 'Bağla' }).first().click(); await pause(p, 900);
      show('F9 after «Bağla»', await focus(p));
      if (await p.locator('[role=dialog]').count()) { await p.keyboard.press('Escape'); await pause(p, 600); }
      show('F9 dialogs left', await p.locator('[role=dialog]').count());
    }
  } else show('F9', 'no «Redaktə» on this detail');

  // F10 orchard switch on the detail and back (detail reached through the hit, state f1k3).
  await mark(p);
  await farm(p, 'Şamaxı');
  show('F10 switch to Şamaxı', await focus(p));
  await mark(p);
  await farm(p, 'Quba');
  await pause(p, 600);
  show('F10 back to Quba (the detail again)', await focus(p));

  // F11 another module and back, then browser Back to the detail.
  if (width < 820) { await p.locator('header button:visible').first().click(); await p.waitForTimeout(500); }
  await p.getByRole('link', { name: /Əkmələr/ }).first().click(); await pause(p, 1200);
  if (width < 820) { await p.locator('header button:visible').first().click(); await p.waitForTimeout(500); }
  await mark(p);
  await p.getByRole('link', { name: /Bağlar & Torpaq/ }).first().click(); await pause(p, 1200);
  show('F11 another module and back (menu link)', await focus(p));
  await mark(p);
  await p.goBack(); await pause(p, 1000);
  await p.goBack(); await pause(p, 1500);
  show('F11 Back, Back (to the detail reached through the hit)', await focus(p));

  // F12 reload on that detail; then «Filtr» and Fuji by keyboard.
  await mark(p);
  await p.reload(); await pause(p, 2500);
  show('F12 reload on the detail', await focus(p));
  if (await filtr(p).count()) {
    await filtr(p).focus(); await p.keyboard.press('Enter'); await pause(p, 700);
    if (await chip(p, 'Fuji').count()) { await chip(p, 'Fuji').focus(); await p.keyboard.press('Enter'); await pause(p, 900); }
    show('F12 then «Filtr» Enter, Fuji Enter', await focus(p));
    // F12b the same with non-focusing clicks.
    await mark(p);
    await quietClick(chip(p, 'Fuji')); await pause(p, 400);
    await quietClick(chip(p, 'Fuji')); await pause(p, 900);
    show('F12b after reload, Fuji x2 non-focusing click', await focus(p));
  }
  await p.context().close();

  // F13 scroll: scroll the list, Tab to a hit, Enter.
  p = await app('sahib@shoomla.az');
  await farm(p, 'Quba');
  await filtr(p).click(); await pause(p);
  await chip(p, 'Fuji').click(); await pause(p);
  await p.evaluate(() => window.scrollTo(0, 150)); await pause(p, 300);
  await hit(p, 'Alma bağı · 3-cü kvartal').focus(); await pause(p, 200);
  show('F13 before Enter (list scrolled)', await focus(p));
  await mark(p);
  await p.keyboard.press('Enter'); await pause(p, 1800);
  show('F13 after Enter (first visit of f1k3)', await focus(p));
  await p.locator('main nav a').first().click(); await pause(p, 1200);
  await p.evaluate(() => window.scrollTo(0, 150)); await pause(p, 300);
  await hit(p, 'Alma bağı · 3-cü kvartal').focus(); await pause(p, 200);
  await mark(p);
  await p.keyboard.press('Enter'); await pause(p, 1500);
  show('F13b after Enter (second visit, cached)', await focus(p));

  // F14 archived hit: archive f1k4 through the app, then the hit on the list and from a detail; then Back onto
  // the list entry that holds the archived opener.
  await p.goto(`${APP}/orchards/f1k4`); await pause(p, 1500);
  await p.getByRole('button', { name: 'Sil' }).click(); await pause(p, 500);
  await p.getByRole('button', { name: 'Arxivə göndər' }).click(); await pause(p, 1500);
  if (!(await p.locator('#land-sort-finder').count())) { await filtr(p).click(); await pause(p); }
  await chip(p, 'Cresthaven').click(); await pause(p);
  await hit(p, 'Şaftalı bağı · 1-ci kvartal').focus();
  await mark(p);
  await p.keyboard.press('Enter'); await pause(p, 1000);
  show('F14 archived hit Enter on the list', await focus(p));
  await chip(p, 'Fuji').click(); await pause(p);
  await hit(p, 'Alma bağı · 1-ci kvartal').click(); await pause(p, 1200);
  await chip(p, 'Cresthaven').click(); await pause(p);
  await hit(p, 'Şaftalı bağı · 1-ci kvartal').focus();
  await mark(p);
  await p.keyboard.press('Enter'); await pause(p, 1500);
  show('F14b archived hit Enter from a detail', await focus(p));
  // Open a kvartal through its ledger link (not the finder), then Back onto this list entry.
  const href = await p.evaluate(() => { const a = [...document.querySelectorAll('main a[href^="/orchards/f"]')].find((e) => !e.closest('#land-sort-finder') && e.offsetParent); a?.setAttribute('data-gate', 'row'); return a?.getAttribute('href'); });
  await p.locator('[data-gate=row]').click(); await pause(p, 1500);
  show('F14c ledger link opened', `${href} -> ${(await focus(p)).url}`);
  await mark(p);
  await p.goBack(); await pause(p, 1500);
  show('F14c Back to the list entry of the archived opener', await focus(p));
  await p.context().close();

  // F15 «Bütün bağlar»: Enter on the Şamaxı hit, then Back.
  p = await app('sahib@shoomla.az');
  await farm(p, 'Bütün bağlar');
  await filtr(p).click(); await pause(p);
  await chip(p, 'Golden').click(); await pause(p, 1200);
  await hit(p, 'Şamaxı Bağı').focus();
  await mark(p);
  await p.keyboard.press('Enter'); await pause(p, 1800);
  show('F15 «Bütün bağlar» Enter on the Şamaxı hit', await focus(p));

  // F16 reload on that detail (state f2k3 kept), Şamaxı words slow 3 s: «Filtr», Golden by keyboard, Tab away.
  await p.reload(); await pause(p, 200);
  await rules(p, [{ re: 'farm-settings\\?farmId=f2', n: 1, delay: 3000 }]);
  await pause(p, 2500);
  show('F16 after reload', await focus(p));
  await filtr(p).focus(); await p.keyboard.press('Enter'); await pause(p, 700);
  await chip(p, 'Golden').focus(); await p.keyboard.press('Enter'); await pause(p, 300);
  await p.keyboard.press('Tab'); await pause(p, 100);
  await mark(p);
  show('F16 while the words are on their way (Tab moved on)', await focus(p));
  await pause(p, 3500);
  show('F16 after the words came', await focus(p));
  const shamaxi = await hit(p, 'Şamaxı Bağı').evaluate((e) => `${e.tagName} «${e.innerText.trim().replace(/\s+/g, ' ')}»`).catch(() => 'none');
  show('F16 Şamaxı hit', shamaxi);

  // F16b the same, but focus on nothing (a click on blank page space) while the words are on their way.
  await p.reload(); await pause(p, 200);
  await rules(p, [{ re: 'farm-settings\\?farmId=f2', n: 1, delay: 3000 }]);
  await pause(p, 2500);
  await filtr(p).focus(); await p.keyboard.press('Enter'); await pause(p, 700);
  await chip(p, 'Golden').focus(); await p.keyboard.press('Enter'); await pause(p, 200);
  await p.evaluate(() => document.activeElement?.blur?.());
  await mark(p);
  show('F16b while waiting, focus on the body', await focus(p));
  await pause(p, 3500);
  show('F16b after the words came', await focus(p));

  // F16c the words fail.
  await p.reload(); await pause(p, 200);
  await rules(p, [{ re: 'farm-settings\\?farmId=f2', n: 6, fail: true }]);
  await pause(p, 2500);
  await filtr(p).focus(); await p.keyboard.press('Enter'); await pause(p, 700);
  await chip(p, 'Golden').focus(); await p.keyboard.press('Enter'); await pause(p, 200);
  await p.evaluate(() => document.activeElement?.blur?.());
  await mark(p);
  await pause(p, 3500);
  show('F16c words failed, focus was on the body', await focus(p));
  const shamaxi2 = await hit(p, 'Şamaxı Bağı').evaluate((e) => `${e.tagName} «${e.innerText.trim().replace(/\s+/g, ' ')}»`).catch(() => 'none');
  show('F16c Şamaxı hit', shamaxi2);
  await p.context().close();

  // F17 roles: Viewer Enter on a hit; Aqronom Tab after the last chip and Enter.
  for (const email of ['baxis@shoomla.az', 'aqronom@shoomla.az']) {
    p = await app(email);
    await filtr(p).click(); await pause(p);
    await chip(p, 'Golden').click(); await pause(p, 900);
    const chips = p.locator('#land-sort-finder button[aria-pressed]');
    await chips.last().focus();
    await p.keyboard.press('Tab'); await pause(p, 200);
    show(`F17 ${email} Tab after the last chip`, (await focus(p)).active);
    await mark(p);
    await p.keyboard.press('Enter'); await pause(p, 1500);
    show(`F17 ${email} after Enter`, await focus(p));
    await p.context().close();
  }
} finally {
  await browser.close();
}
