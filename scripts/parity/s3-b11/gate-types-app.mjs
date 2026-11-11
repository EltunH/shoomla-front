// Gate S3 B11a (round 1), app side (MSW mock): Tara tab frame and the «Tara növləri» table, measured; the toggle with
// a slow / failing PATCH, «Bütün bağlar», the segment across a farm switch and a module round trip.
// Usage: node scripts/parity/s3-b11/gate-types-app.mjs [width] [email] [mode: main|fail|slow]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const mode = process.argv[4] ?? 'main';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const p = await openApp(browser, '/materials', width, 900, email);
await p.waitForTimeout(1200);
show('A0 url', p.url());
if (!/materials/.test(p.url())) { await browser.close(); process.exit(0); }

const btns = () => p.locator('main button').evaluateAll((all) => all.filter((b) => b.offsetParent && /^(Anbar|Tara|Sayım|Tara növü|Yeni tara qəbzi|İmport|İxrac|Alış)$/.test(b.innerText.trim())).map((e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return [e.innerText.trim(), Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), c.backgroundColor, c.color, c.borderTopColor, c.fontSize, c.fontWeight, c.padding, c.borderRadius, e.disabled, c.cursor]; }));
const segColors = () => p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent && /^(Anbar|Tara)$/.test(b.innerText.trim())).map((b) => b.innerText.trim() + ' ' + getComputedStyle(b).backgroundColor));
const toasts = () => p.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((e) => [e.innerText.trim().split('\n').join(' | '), e.getAttribute('data-toast'), e.getAttribute('role'), e.className.slice(0, 80)]));
const measure = () => p.evaluate(() => {
  const st = (e, ...k) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); const o = { box: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)] }; for (const x of k) o[x] = c[x]; return o; };
  const out = {};
  const m = document.querySelector('main');
  const intro = [...m.querySelectorAll('p')].find((d) => /^Hərəkət yalnız qəbzlə/.test(d.innerText));
  out.intro = intro && { ...st(intro, 'fontSize', 'color', 'marginBottom'), text: intro.innerText };
  const empty = [...m.querySelectorAll('p')].find((d) => d.innerText.trim() === 'Hələ tara balansı yoxdur');
  out.empty = empty && { card: st(empty.parentElement, 'borderTopStyle', 'borderTopColor', 'padding', 'borderRadius', 'marginBottom', 'backgroundColor'), title: st(empty, 'fontSize', 'fontWeight', 'color'), text: { ...st(empty.nextElementSibling, 'fontSize', 'color', 'lineHeight', 'marginTop'), t: empty.nextElementSibling.innerText } };
  const h = [...m.querySelectorAll('h2')].find((x) => /^Tara növləri/.test(x.innerText));
  if (h) {
    const card = h.closest('section');
    out.card = st(card, 'borderTopColor', 'borderRadius', 'marginBottom');
    out.head = st(h.parentElement.parentElement, 'padding', 'borderBottomColor', 'flexWrap');
    out.title = { ...st(h, 'fontSize', 'fontWeight', 'color', 'lineHeight'), text: h.innerText, span: st(h.querySelector('span'), 'color') };
    out.sub = { ...st(h.nextElementSibling, 'fontSize', 'color'), t: h.nextElementSibling.innerText };
    const ic = card.querySelector('svg'); out.icon = st(ic, 'color', 'width');
    const none = [...card.querySelectorAll('p')].find((d) => /^Növ yoxdur/.test(d.innerText));
    out.none = none && { ...st(none, 'fontSize', 'color', 'padding'), t: none.innerText };
    const colh = card.querySelector('div[aria-hidden]');
    out.colh = colh && { ...st(colh, 'padding', 'backgroundColor', 'borderTopWidth', 'borderTopColor', 'gap'), spans: [...colh.children].map((s) => [s.innerText, Math.round(s.getBoundingClientRect().x), Math.round(s.getBoundingClientRect().width), getComputedStyle(s).fontSize, getComputedStyle(s).fontWeight, getComputedStyle(s).color, getComputedStyle(s).letterSpacing, getComputedStyle(s).display]) };
    out.skeleton = card.querySelectorAll('[class*="animate-pulse"]').length;
    out.alert = [...card.querySelectorAll('[role="alert"]')].map((a) => a.innerText);
    out.rows = [...card.querySelectorAll('li')].map((r) => ({
      ...st(r, 'opacity', 'padding', 'borderTopColor', 'cursor'), sw: r.scrollWidth, title: r.title, text: r.innerText.replace(/\n+/g, ' | '),
      kids: [...r.children].map((k) => { const c = getComputedStyle(k); const b = k.getBoundingClientRect(); return [k.tagName, (k.innerText || '').replace(/\n+/g, ' | '), Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height), c.fontSize, c.fontWeight, c.color, c.padding]; }),
      sub: [...r.querySelectorAll('span span')].map((s) => [s.innerText, getComputedStyle(s).fontSize, getComputedStyle(s).fontWeight, getComputedStyle(s).color, Math.round(s.getBoundingClientRect().y), Math.round(s.getBoundingClientRect().height)]),
      buttons: [...r.querySelectorAll('button')].map((b) => { const c = getComputedStyle(b); const bb = b.getBoundingClientRect(); return [b.innerText.trim() || b.title, Math.round(bb.x), Math.round(bb.y), Math.round(bb.width), Math.round(bb.height), c.fontSize, c.fontWeight, c.color, c.backgroundColor, c.borderTopColor, c.padding, c.borderRadius, c.cursor, b.disabled, b.title, c.opacity]; }),
    }));
  }
  out.scroll = [document.documentElement.scrollWidth, document.documentElement.clientWidth];
  return out;
});
async function setFarm(name) {
  await p.locator('button[aria-label^="Bağ seçimi:"]:visible').first().click();
  await p.waitForTimeout(300);
  await p.getByRole('menuitemradio', { name: new RegExp(`^${name}`) }).click();
  await p.waitForTimeout(1000);
}

await p.getByRole('button', { name: 'Tara', exact: true }).click();
await p.waitForTimeout(900);
show('A1 segment + header', await btns());
if (await p.locator('main button', { hasText: 'Sayım' }).count()) show('A1c Sayım inner', await p.locator('main button', { hasText: 'Sayım' }).first().evaluate((b) => [...b.querySelectorAll('*')].map((e) => [e.tagName, getComputedStyle(e).color, getComputedStyle(e).opacity]).concat([['BTN', getComputedStyle(b).opacity, getComputedStyle(b).backgroundColor]])));
show('A1b banners', await p.evaluate(() => [...document.querySelectorAll('main [role="note"], main [role="status"], main aside')].map((e) => e.innerText)));
show('A2 view', await measure());

if (mode === 'fail' || mode === 'slow') {
  await p.evaluate(async (mode) => {
    const src = await (await fetch('/src/mocks/handlers/tara.ts')).text();
    const mswUrl = src.match(/from "(\/node_modules\/\.vite\/deps\/msw\.js\?v=[^"]+)"/)[1];
    const { http, HttpResponse, delay } = await import(mswUrl);
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/browser.ts'));
    const { worker } = await import(new URL(url).pathname + new URL(url).search);
    window.__patches = 0;
    worker.use(
      http.patch('*/tara/types/:id', async () => {
        window.__patches += 1;
        if (mode === 'slow') { await delay(2500); return undefined; }
        return HttpResponse.json({ error: { code: 'INTERNAL', message: 'gate' } }, { status: 500 });
      }),
    );
  }, mode);
  const row = p.locator('main li').filter({ has: p.locator('span', { hasText: /^Bim$/ }) }).first();
  const tog = row.locator('button').filter({ hasText: /^(Aktiv|Deaktiv)$/ });
  await tog.dblclick();
  await p.waitForTimeout(200);
  show('X1 during', [await tog.evaluate((b) => [b.disabled, b.getAttribute('aria-busy'), b.innerText, b.querySelector('svg') ? 'spinner/svg' : 'no svg', Math.round(b.getBoundingClientRect().width)]), await p.evaluate(() => window.__patches)]);
  await tog.click({ force: true }).catch(() => {});
  await p.waitForTimeout(3500);
  show('X2 after', [await tog.innerText(), await tog.evaluate((b) => b.disabled), await toasts(), await p.evaluate(() => window.__patches)]);
  await browser.close();
  process.exit(0);
}

const row = p.locator('main li').filter({ has: p.locator('span', { hasText: /^Bim$/ }) }).first();
const tog = row.locator('button').filter({ hasText: /^(Aktiv|Deaktiv)$/ });
if (await tog.count()) {
  await tog.hover();
  await p.waitForTimeout(250);
  show('A3 toggle hover', await tog.evaluate((b) => [getComputedStyle(b).backgroundColor, getComputedStyle(b).borderTopColor, getComputedStyle(b).color, getComputedStyle(b).cursor]));
  await tog.click();
  await p.waitForTimeout(900);
  show('A3 toggle 1', [await toasts(), await tog.innerText(), await tog.evaluate((b) => [getComputedStyle(b).color, getComputedStyle(b).borderTopColor, getComputedStyle(b).backgroundColor]), await row.evaluate((r) => getComputedStyle(r).opacity), p.url()]);
  await tog.dblclick();
  await p.waitForTimeout(1200);
  show('A3 toggle dblclick', [await toasts(), await tog.innerText()]);
  if ((await tog.innerText()) !== 'Aktiv') { await tog.click(); await p.waitForTimeout(900); }
  show('A3 toggle back', await tog.innerText());
  // Keyboard: focus + Enter.
  await p.locator('main').click({ position: { x: 5, y: 5 } }); await row.locator('span').first().click(); await p.keyboard.press('Tab'); await p.keyboard.press('Shift+Tab');
  show('A3 focused', await p.evaluate(() => document.activeElement?.innerText));
  show('A3 focus ring', await tog.evaluate((b) => [getComputedStyle(b).outlineStyle, getComputedStyle(b).outlineColor, getComputedStyle(b).boxShadow]));
}
// Coming-soon icons: hover title / tooltip.
const edit = p.locator('main li').first().locator('button[title="Redaktə"]');
if (await edit.count()) {
  await edit.hover({ force: true });
  await p.waitForTimeout(500);
  show('A4 edit hover', await p.evaluate(() => [...document.querySelectorAll('[role="tooltip"]')].map((t) => t.innerText)));
  const wrap = await edit.evaluate((b) => [b.parentElement.tagName, b.parentElement.getAttribute('title'), b.parentElement.className, b.parentElement.outerHTML.slice(0, 300)]);
  show('A4 edit wrapper', wrap);
}
const hdr = p.getByRole('button', { name: 'Yeni tara qəbzi' });
if (await hdr.count()) show('A5 header primary', await hdr.evaluate((b) => [b.disabled, b.parentElement.outerHTML.slice(0, 300)]));

if (width >= 960 || true) {
  for (const f of ['Şamaxı Bağı', 'Bütün bağlar']) {
    try { await setFarm(f); } catch (e) { show(`A6 ${f} switch failed`, String(e).slice(0, 120)); continue; }
    show(`A6 ${f} segment`, await segColors());
    show(`A6 ${f} header`, (await btns()).map((b) => [b[0], b[3], b[12]]));
    const m = await measure();
    show(`A6 ${f}`, { title: m.title?.text, empty: !!m.empty, none: m.none?.t, rows: m.rows?.map((r) => r.text), notice: await p.evaluate(() => document.querySelector('main').innerText.split('\n').filter((l) => /Bütün bağlar|bağ seçin/.test(l))) });
    if (f === 'Bütün bağlar') {
      const t2 = p.locator('main li').first().locator('button').filter({ hasText: /^(Aktiv|Deaktiv)$/ });
      if (await t2.count()) { await t2.click(); await p.waitForTimeout(700); show('A7 all toggle', [await toasts(), await t2.innerText()]); }
    }
  }
  await setFarm('Quba Bağı');
  // Module round trip.
  show('A8 nav links', await p.locator('a[href]').evaluateAll((a) => a.filter((x) => x.offsetParent).map((x) => x.getAttribute('href')).slice(0, 20)));
  await p.locator('a[href="/"]:visible, a[href="/dashboard"]:visible').first().click();
  await p.waitForTimeout(800);
  show('A8 at', p.url());
  await p.locator('a[href="/materials"]:visible').first().click();
  await p.waitForTimeout(1200);
  show('A8 after round trip (SPA nav)', await segColors());
  await p.getByRole('button', { name: 'Anbar', exact: true }).click();
  await p.waitForTimeout(900);
  show('A9 Anbar after Tara', await p.evaluate(() => document.querySelector('main').innerText.split('\n').filter(Boolean).slice(0, 16)));
  show('A9 header', (await btns()).map((b) => [b[0], b[3], b[12]]));
}
await browser.close();
