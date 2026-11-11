// Gate S3 B11a (round 1), prototype side: Tara tab frame and the «Tara növləri» table, measured.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate-types-proto.mjs [width] [email]
// Read-only for the repo; the toggle writes only to this browser context's localStorage.
import { readFileSync } from 'node:fs';
import { chromium, protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@agroshefa.az';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width, height: 900 } });
await ctx.addInitScript((seed) => { if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return; for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); }, seed);
const p = await ctx.newPage();
await p.goto('http://127.0.0.1:8090/agri%20FMS.dc.html');
await p.locator('input').first().fill(email);
await p.getByRole('button', { name: 'Daxil ol' }).click();
await p.waitForTimeout(1500);

const navs = await p.locator('.agri-nav').allInnerTexts();
show('N0 nav has Materiallar', navs.some((t) => /Materiallar/.test(t)));
if (!navs.some((t) => /Materiallar/.test(t)) && width >= 960) { await browser.close(); process.exit(0); }
await protoNav(p, width, 'Materiallar & Anbar');
await p.getByRole('button', { name: /^Tara$/ }).first().click();
await p.waitForTimeout(700);

const btns = () => p.locator('button').evaluateAll((all) => all.filter((b) => b.offsetParent && /^(Anbar|Tara|Sayım|Tara növü|Yeni tara qəbzi|İmport|İxrac|Alış)$/.test(b.innerText.trim())).map((e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return [e.innerText.trim(), Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), c.backgroundColor, c.color, c.borderTopColor, c.fontSize, c.fontWeight, c.padding, c.borderRadius]; }));
show('P0 segment + header', await btns());
show('P0b banner', await p.evaluate(() => [...document.querySelectorAll('span,div')].find((s) => s.offsetParent && /yalnız baxışdır/.test(s.innerText) && s.children.length < 3)?.innerText ?? null));

const measure = () => p.evaluate(() => {
  const st = (e, ...k) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); const o = { box: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)] }; for (const x of k) o[x] = c[x]; return o; };
  const out = {};
  const intro = [...document.querySelectorAll('div')].find((d) => d.offsetParent && /^Hərəkət yalnız qəbzlə/.test(d.innerText));
  out.intro = intro && { ...st(intro, 'fontSize', 'color', 'marginBottom'), text: intro.innerText };
  const empty = [...document.querySelectorAll('div')].find((d) => d.offsetParent && d.innerText.trim() === 'Hələ tara balansı yoxdur');
  out.empty = empty && { card: st(empty.parentElement, 'borderTopStyle', 'borderTopColor', 'padding', 'borderRadius', 'marginBottom', 'backgroundColor'), title: st(empty, 'fontSize', 'fontWeight', 'color'), text: { ...st(empty.nextElementSibling, 'fontSize', 'color', 'lineHeight', 'marginTop'), t: empty.nextElementSibling.innerText } };
  const title = [...document.querySelectorAll('div')].find((d) => d.offsetParent && /^Tara növləri/.test(d.innerText) && d.children.length === 1);
  if (title) {
    let card = title; while (card && getComputedStyle(card).borderTopLeftRadius !== '14px') card = card.parentElement;
    out.card = st(card, 'borderTopColor', 'borderRadius', 'marginBottom');
    out.head = st(title.parentElement.parentElement, 'padding', 'borderBottomColor', 'flexWrap');
    out.title = { ...st(title, 'fontSize', 'fontWeight', 'color'), text: title.innerText, span: st(title.querySelector('span'), 'color') };
    out.sub = { ...st(title.nextElementSibling, 'fontSize', 'color'), t: title.nextElementSibling.innerText };
    const ic = card.querySelector('svg, i'); out.icon = ic && st(ic, 'color', 'width');
    const none = [...card.querySelectorAll('div')].find((d) => /^Növ yoxdur/.test(d.innerText));
    out.none = none && { ...st(none, 'fontSize', 'color', 'padding'), t: none.innerText };
    const colh = [...card.querySelectorAll('div')].find((d) => /^AD/.test(d.innerText.trim()) && d.children.length === 5);
    out.colh = { ...st(colh, 'padding', 'backgroundColor', 'borderTopWidth', 'borderTopColor', 'gap'), spans: [...colh.children].map((s) => [s.innerText, Math.round(s.getBoundingClientRect().x), Math.round(s.getBoundingClientRect().width), getComputedStyle(s).fontSize, getComputedStyle(s).fontWeight, getComputedStyle(s).color, getComputedStyle(s).letterSpacing]) };
    out.rows = [...card.querySelectorAll('[title="Harada nə qədər — klik"]')].filter((e) => e.offsetParent).map((r) => ({
      ...st(r, 'opacity', 'padding', 'borderTopColor', 'cursor'), sw: r.scrollWidth, text: r.innerText.replace(/\n+/g, ' | '),
      kids: [...r.children].map((k) => { const c = getComputedStyle(k); const b = k.getBoundingClientRect(); return [k.tagName, (k.innerText || k.title || '').replace(/\n+/g, ' | '), Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height), c.fontSize, c.fontWeight, c.color, c.backgroundColor, c.borderTopColor, c.padding, c.borderRadius, c.cursor, k.title]; }),
      sub: [...r.querySelectorAll('span span')].map((s) => [s.innerText, getComputedStyle(s).fontSize, getComputedStyle(s).fontWeight, getComputedStyle(s).color, Math.round(s.getBoundingClientRect().y), Math.round(s.getBoundingClientRect().height)]),
    }));
  }
  out.scroll = [document.documentElement.scrollWidth, document.documentElement.clientWidth];
  return out;
});
const toasts = () => p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).zIndex === '130').map((e) => e.innerText.trim()).filter(Boolean));

show('P1 Quba', await measure());

// Toggle: hover, click, double click.
const bimRow = p.locator('[title="Harada nə qədər — klik"]').filter({ has: p.locator('span', { hasText: /^Bim$/ }) }).first();
const tog = bimRow.locator('button').filter({ hasText: /^(Aktiv|Deaktiv)$/ });
show('P2 bim rows', [await bimRow.count(), await tog.count()]);
if (await tog.count()) {
  await tog.hover();
  await p.waitForTimeout(200);
  show('P2 toggle hover', await tog.evaluate((b) => [getComputedStyle(b).backgroundColor, getComputedStyle(b).borderTopColor, getComputedStyle(b).color, getComputedStyle(b).cursor]));
  await tog.click();
  await p.waitForTimeout(400);
  show('P2 toggle 1', [await toasts(), await tog.innerText(), await tog.evaluate((b) => [getComputedStyle(b).color, getComputedStyle(b).borderTopColor, getComputedStyle(b).backgroundColor]), await bimRow.evaluate((r) => getComputedStyle(r).opacity)]);
  show('P2 modal opened?', await p.evaluate(() => [...document.querySelectorAll('div')].some((d) => d.offsetParent && /harada nə qədər$/.test(d.innerText.trim()))));
  await p.waitForTimeout(3500);
  await tog.dblclick();
  await p.waitForTimeout(500);
  show('P2 toggle dblclick', [await toasts(), await tog.innerText()]);
  await p.waitForTimeout(3500);
  await tog.click();
  await p.waitForTimeout(400);
  show('P2 toggle back', [await toasts(), await tog.innerText()]);
  await p.waitForTimeout(3500);
  // Audit row
  show('P2 audit', await p.evaluate(() => { try { const u = JSON.parse(localStorage.getItem('agriUserData.v1') || '{}'); return (u.userAudit || []).slice(0, 3); } catch (e) { return String(e); } }));
}

// Farm switch: Şamaxı, qa-bağ, Bütün bağlar (1280 only: the switcher sits in the sidebar).
async function setFarm(name) {
  if (width < 960) { await p.locator('button:visible').first().click(); await p.waitForTimeout(400); }
  await p.locator('button').filter({ has: p.locator('span', { hasText: /^(Quba Bağı|Şamaxı Bağı|Test|QA-Bağ|qa-bağ|QA-SEZON|QA-SEZON-2|Bütün bağlar)$/ }) }).first().click();
  await p.waitForTimeout(300);
  await p.locator('div.agri-row').filter({ has: p.locator('span', { hasText: new RegExp(`^${name}$`) }) }).first().click();
  await p.waitForTimeout(700);
  if (width < 960) await p.keyboard.press('Escape');
}
if (width >= 960 && /sahib/.test(email)) {
  for (const f of ['Şamaxı Bağı', 'qa-bağ', 'Bütün bağlar']) {
    await setFarm(f);
    show(`P3 ${f} tab after switch`, await p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && /^(Anbar|Tara)$/.test(b.innerText.trim())).map((b) => b.innerText.trim() + ' ' + getComputedStyle(b).backgroundColor)));
    show(`P3 ${f} header`, await btns());
    const m = await measure();
    show(`P3 ${f}`, { title: m.title?.text, empty: m.empty, colhBox: m.colh?.box, none2: m.none, none: m.none?.t, colh: m.colh?.borderTopColor, rows: m.rows?.map((r) => r.text) });
    show(`P3 ${f} view head`, await p.evaluate(() => { const v = [...document.querySelectorAll(".agri-view")].find((e) => e.offsetParent); return v.innerText.split(String.fromCharCode(10)).filter(Boolean).slice(0, 8); }));
    if (f === 'Bütün bağlar') {
      const t2 = p.locator('[title="Harada nə qədər — klik"]').first().locator('button').filter({ hasText: /^(Aktiv|Deaktiv)$/ });
      if (await t2.count()) { await t2.click(); await p.waitForTimeout(400); show('P4 all toggle', [await toasts(), await t2.innerText()]); }
    }
  }
  // Module round trip: go to Dashboard and back.
  await setFarm('Quba Bağı');
  await p.locator('.agri-nav').first().click();
  await p.waitForTimeout(600);
  await protoNav(p, width, 'Materiallar & Anbar');
  show('P5 tab after round trip', await p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && /^(Anbar|Tara)$/.test(b.innerText.trim())).map((b) => b.innerText.trim() + ' ' + getComputedStyle(b).backgroundColor)));
  await p.getByRole('button', { name: /^Anbar$/ }).first().click();
  await p.waitForTimeout(500);
  show('P6 Anbar after Tara', await p.evaluate(() => { const v = [...document.querySelectorAll('.agri-view')].find((e) => e.offsetParent); return v.innerText.split('\n').filter(Boolean).slice(0, 14); }));
  show('P6 header', await btns());
}
await browser.close();
