// Gate S3 B10b (round 1) on the prototype, owner data: the Texnika / Aqreqat cards and the «Reyestrə güzgü».
// Styles of cards, header and rows; hover; keyboard; flows (state card filter before, search before, a stock card
// before, farm switch with the mirror on, Tara round trip, «Bütün bağlar»); row click per role.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b10/gate-mirror-proto.mjs [width] [role] [farm] [flows|styles|roles]
import { chromium, openFin, show, LOGINS, finFarm } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const role = process.argv[3] ?? 'sahib';
const farm = process.argv[4] ?? 'Quba Bağı';
const mode = process.argv[5] ?? 'styles';
const browser = await chromium.launch();
const p = await openFin(browser, width, { email: LOGINS[role], noNav: true });
if (farm !== '-') await finFarm(p, farm);
const openNav = async () => { if (width < 820) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); } };
await openNav();
const nav = p.locator('.agri-nav', { hasText: 'Materiallar' });
show('nav Materiallar', await nav.count());
if (!(await nav.count())) { show('nav items', await p.locator('.agri-nav').allInnerTexts()); await browser.close(); process.exit(0); }
await nav.click();
await p.waitForTimeout(900);

const card = async (label) => {
  await p.evaluate((label) => {
    for (const d of document.querySelectorAll('.agri-view div')) {
      d.removeAttribute('data-card');
    }
    for (const d of document.querySelectorAll('.agri-view div')) {
      if (getComputedStyle(d).borderLeftWidth === '5px' && d.innerText.split(String.fromCharCode(10))[0].trim() === label) d.setAttribute('data-card', label);
    }
  }, label);
  return p.locator('[data-card="' + label + '"]').first();
};
const cardStyle = async (label) => (await card(label)).evaluate((d) => {
  const c = getComputedStyle(d); const r = d.getBoundingClientRect();
  const kids = [...d.querySelectorAll('div,span')].map((e) => { const s = getComputedStyle(e); return `${e.innerText.trim().slice(0, 30)}|${s.fontSize}/${s.fontWeight}/${s.color}`; });
  const tile = d.querySelector('span'); const ts = tile && getComputedStyle(tile);
  return { text: d.innerText.split('\n').join(' | '), bg: c.backgroundColor, bt: c.borderTopColor, bl: `${c.borderLeftWidth} ${c.borderLeftColor}`, radius: c.borderRadius, pad: c.padding, cursor: c.cursor, tabIndex: d.tabIndex, role: d.getAttribute('role'), w: Math.round(r.width), h: Math.round(r.height), tile: ts && `${ts.width}x${ts.height} ${ts.backgroundColor} ${ts.color} r${ts.borderRadius}`, kids };
});
const mirror = () => p.evaluate(() => {
  const v = document.querySelector('.agri-view') ?? document.body;
  const txt = v.innerText;
  const head = [...v.querySelectorAll('div')].find((d) => getComputedStyle(d).backgroundColor === 'rgb(255, 251, 235)' && /Reyestrə güzgü/.test(d.innerText));
  const box = head?.parentElement;
  const st = (e) => { if (!e) return null; const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return `${e.tagName} ${Math.round(r.width)}x${Math.round(r.height)} fs${s.fontSize}/${s.fontWeight} c${s.color} bg${s.backgroundColor} pad${s.padding} bt${s.borderTopWidth} ${s.borderTopColor} bb${s.borderBottomWidth} ${s.borderBottomColor} r${s.borderRadius} mb${s.marginBottom} cur${s.cursor}`; };
  const out = {
    hasStrip: /Anbar dəyəri:/.test(txt), hasStateCards: /Sahəyə qoyulub|Alınıb, hələ/.test(txt),
    search: (() => { const i = v.querySelector('input[placeholder*="axtar"]'); return i ? `input value=${JSON.stringify(i.value)}` : null; })(),
    hasBanner: /alış qiyməti yoxdur/.test(txt), hasFooter: /Qeyd:/.test(txt),
  };
  if (!box) return { mirror: null, ...out };
  const icon = head.querySelector('svg,i');
  const title = head.querySelector('div > div');
  const sub = head.querySelector('div > div + div');
  const rows = [...box.querySelectorAll('.agri-row')].map((row) => {
    const tile = row.querySelector('span'); const ic = tile?.querySelector('svg,i');
    const name = row.querySelector('div span'); const badge = [...row.querySelectorAll('span')].find((s) => /^(Özügedən|Aqreqat)$/.test(s.innerText.trim()));
    const subE = [...row.querySelectorAll('div')].find((d) => d.children.length === 0 && d.innerText.includes('·')) ?? [...row.querySelectorAll('div')].at(-1);
    const link = [...row.querySelectorAll('span')].find((s) => /Reyestrdə bax/.test(s.innerText)); const ch = link?.querySelector('svg,i');
    return { text: row.innerText.split('\n').map((t) => t.trim()).filter(Boolean), row: st(row), tile: st(tile), icon: ic && `${getComputedStyle(ic).width} ${getComputedStyle(ic).color}`, name: st(name), badge: badge && `${st(badge)} ${getComputedStyle(badge).padding}`, sub: st(subE), link: st(link), chevron: ch && getComputedStyle(ch).width, tabIndex: row.tabIndex };
  });
  const empty = [...box.querySelectorAll('div')].find((d) => /qeydi yoxdur/.test(d.innerText) && d.children.length === 0);
  return { mirror: { box: st(box), head: st(head), icon: icon && `${getComputedStyle(icon).width} ${getComputedStyle(icon).color}`, title: st(title) + ' ' + title?.innerText, sub: st(sub), empty: empty ? st(empty) + ' ' + empty.innerText : null, rows }, ...out };
});
const click = async (label) => { await (await card(label)).click(); await p.waitForTimeout(450); };
const lines = () => p.evaluate(() => (document.querySelector('.agri-view')?.innerText ?? '').split(/\n/).map((t) => t.trim()).filter(Boolean).slice(0, 8));

if (mode === 'styles') {
  for (const l of ['İnventar', 'Texnika', 'Aqreqat']) show(`S0 card ${l}`, await cardStyle(l));
  await click('Texnika');
  show('S1 Texnika on', await mirror());
  show('S1 card Texnika', await cardStyle('Texnika'));
  const row = p.locator('.agri-row', { hasText: 'Reyestrdə bax' }).first();
  if (await row.count()) {
    await row.hover(); await p.waitForTimeout(200);
    show('S2 hover row bg', await row.evaluate((e) => getComputedStyle(e).backgroundColor));
  }
  await (await card('Texnika')).hover(); await p.waitForTimeout(200);
  show('S2 hover card', await cardStyle('Texnika'));
  await p.mouse.move(0, 0);
  // Keyboard: Tab from the body, where does focus go?
  await p.evaluate(() => document.activeElement?.blur());
  const seen = [];
  for (let i = 0; i < 40; i++) { await p.keyboard.press('Tab'); seen.push(await p.evaluate(() => { const a = document.activeElement; return a ? `${a.tagName}.${(a.className || '').toString().slice(0, 20)}:${(a.innerText || a.value || a.placeholder || '').trim().slice(0, 25)}` : null; })); }
  show('S3 tab order', seen);
  await click('Aqreqat');
  show('S4 Aqreqat on', await mirror());
  show('S4 card Aqreqat', await cardStyle('Aqreqat'));
}

if (mode === 'flows') {
  // F1 a state card filter before
  await click('Yararsız');
  show('F1a Yararsız on', (await cardStyle('Yararsız')).bg);
  await click('Texnika');
  show('F1b Texnika on', [(await mirror()).mirror?.rows.length, (await cardStyle('Yararsız').catch(() => null))?.bg ?? 'state card gone']);
  await click('Texnika');
  show('F1c Texnika off, Yararsız', (await cardStyle('Yararsız')).bg);
  // F2 a search typed before
  const input = p.locator('.agri-view input[placeholder*="axtar"]').first();
  await input.fill('ting'); await p.waitForTimeout(400);
  show('F2a search', [(await mirror()).search, (await lines()).slice(0, 3)]);
  await click('Texnika');
  show('F2b Texnika on', [(await mirror()).search, (await mirror()).mirror?.rows.map((r) => r.text[0])]);
  await click('Texnika');
  show('F2c Texnika off', [(await mirror()).search, await p.evaluate(() => /qeydi uyğun|tapılmadı|uyğun/.test(document.querySelector('.agri-view').innerText))]);
  await input.fill(''); await p.waitForTimeout(300);
  // F3 a stock card before
  await click('Ting');
  show('F3a Ting on', (await cardStyle('Ting')).bg);
  await click('Aqreqat');
  show('F3b Aqreqat on', [(await cardStyle('Ting')).bg, (await cardStyle('Aqreqat')).bg, (await mirror()).mirror?.rows.map((r) => r.text.join(' · '))]);
  await click('Aqreqat');
  show('F3c Aqreqat off', [(await cardStyle('Ting')).bg, (await mirror()).hasStrip]);
  // F4 Texnika then Aqreqat directly
  await click('Texnika'); await click('Aqreqat');
  show('F4 Texnika→Aqreqat', [(await cardStyle('Texnika')).bg, (await cardStyle('Aqreqat')).bg, (await mirror()).mirror?.title]);
  // F5 farm switch with the mirror on
  await click('Aqreqat'); await click('Texnika');
  await finFarm(p, 'Şamaxı Bağı');
  show('F5 after switch to Şamaxı', [(await cardStyle('Texnika')).text, (await cardStyle('Texnika')).bg, await mirror()]);
  await finFarm(p, 'Bütün bağlar');
  show('F6 Bütün bağlar', [(await cardStyle('Texnika')).text, (await cardStyle('Aqreqat')).text, (await mirror()).mirror?.rows.map((r) => r.text.join(' · ') + ' @' + r.row.split(' ')[1])]);
  await click('Aqreqat');
  show('F6b Bütün bağlar Aqreqat', (await mirror()).mirror?.rows.map((r) => r.text.join(' · ')));
  // F7 Tara round trip
  await p.locator('.agri-view button', { hasText: /^Tara$/ }).first().click(); await p.waitForTimeout(400);
  await p.locator('.agri-view button', { hasText: /^Anbar$/ }).first().click(); await p.waitForTimeout(400);
  show('F7 after Tara and back', [(await cardStyle('Aqreqat')).bg, (await mirror()).mirror?.title]);
  // F8 module round trip
  await openNav();
  await p.locator('.agri-nav', { hasText: 'Sahə işləri' }).first().click(); await p.waitForTimeout(500);
  await openNav();
  await p.locator('.agri-nav', { hasText: 'Materiallar' }).click(); await p.waitForTimeout(600);
  show('F8 after module round trip', [(await cardStyle('Aqreqat')).bg, (await mirror()).mirror?.title]);
  // F9 double click on a card
  await (await card('Texnika')).dblclick(); await p.waitForTimeout(400);
  show('F9 dblclick Texnika', [(await cardStyle('Texnika')).bg, (await mirror()).mirror?.title ?? null]);
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  show('F10 Escape', (await mirror()).mirror?.title ?? null);
}

if (mode === 'roles') {
  for (const l of ['İnventar', 'Texnika', 'Aqreqat']) show(`R0 card ${l}`, await cardStyle(l));
  show('R0 page head', await lines());
  await click('Texnika');
  show('R1 Texnika on', await mirror());
  await click('Aqreqat');
  show('R2 Aqreqat on', (await mirror()).mirror?.rows.map((r) => r.text.join(' · ')) ?? (await mirror()).mirror?.empty);
  const row = p.locator('.agri-row', { hasText: 'Reyestrdə bax' }).first();
  if (await row.count()) {
    await row.click(); await p.waitForTimeout(900);
    show('R3 after row click', await lines());
    await openNav();
    show('R3 nav active', await p.evaluate(() => [...document.querySelectorAll('.agri-nav')].filter((n) => getComputedStyle(n).backgroundColor !== 'rgba(0, 0, 0, 0)').map((n) => n.innerText.trim())));
  }
}
show('scrollWidth', await p.evaluate(() => document.documentElement.scrollWidth));
await browser.close();
