// Gate S3 B10b (round 1) on the app (MSW mock): Texnika / Aqreqat cards and the «Reyestrə güzgü». Counterpart of
// gate-mirror-proto.mjs: styles, hover, keyboard, flows, roles, and a failing / slow machine list.
// Usage: node scripts/parity/s3-b10/gate-mirror-app.mjs [width] [email] [farm f1|f2|all|-] [styles|flows|roles|fail|slow]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const farm = process.argv[4] ?? 'f1';
const mode = process.argv[5] ?? 'styles';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const p = await openApp(browser, '/materials', width, 900, email);
await p.waitForTimeout(1200);
show('url', new URL(p.url()).pathname);
if (!/materials/.test(p.url())) { await browser.close(); process.exit(0); }
await p.getByRole('button', { name: /^Texnika/ }).first().waitFor({ timeout: 8000 }).catch(() => {});

const pickFarm = async (f) => {
  await p.locator('header button').filter({ hasText: /Quba Bağı|Şamaxı Bağı|Bütün bağlar|Test Bağı/ }).first().click();
  await p.waitForTimeout(300);
  await p.getByText(f === 'all' ? 'Bütün bağlar' : f === 'f2' ? 'Şamaxı Bağı' : 'Quba Bağı', { exact: true }).last().click();
  await p.waitForTimeout(900);
};
if (farm === 'f2' || farm === 'all') await pickFarm(farm);

const card = (label) => p.getByRole('button', { name: new RegExp(`^${label}`) }).first();
const cardStyle = (label) => card(label).evaluate((d) => {
  const c = getComputedStyle(d); const r = d.getBoundingClientRect();
  const tile = d.querySelector('span span'); const ts = tile && getComputedStyle(tile);
  const leaf = [...d.querySelectorAll('span')].filter((e) => e.children.length === 0 && e.innerText.trim()).map((e) => { const s = getComputedStyle(e); return `${e.innerText.trim().slice(0, 30)}|${s.fontSize}/${s.fontWeight}/${s.color}`; });
  return { text: d.innerText.split('\n').join(' | '), pressed: d.getAttribute('aria-pressed'), bg: c.backgroundColor, bt: c.borderTopColor, bs: `${c.borderInlineStartWidth} ${c.borderInlineStartColor}`, radius: c.borderRadius, pad: c.padding, cursor: c.cursor, outline: `${c.outlineStyle} ${c.outlineWidth} ${c.outlineColor}`, shadow: c.boxShadow, w: Math.round(r.width), h: Math.round(r.height), tile: ts && `${ts.width}x${ts.height} ${ts.backgroundColor} ${ts.color} r${ts.borderRadius}`, leaf };
});
const mirror = () => p.evaluate(() => {
  const main = document.querySelector('main') ?? document.body;
  const txt = main.innerText;
  const box = [...main.querySelectorAll('section')].find((s) => /Reyestrə güzgü/.test(s.innerText));
  const st = (e) => { if (!e) return null; const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return `${e.tagName} ${Math.round(r.width)}x${Math.round(r.height)} fs${s.fontSize}/${s.fontWeight} c${s.color} bg${s.backgroundColor} pad${s.padding} bt${s.borderTopWidth} ${s.borderTopColor} bb${s.borderBottomWidth} ${s.borderBottomColor} r${s.borderRadius} mb${s.marginBottom} cur${s.cursor}`; };
  const out = {
    hasStrip: /Anbar dəyəri:/.test(txt), hasStateCards: /Sahəyə qoyulub|Alınıb, hələ/.test(txt),
    search: (() => { const i = main.querySelector('input[aria-label="Materiallarda axtar"]'); return i ? `input value=${JSON.stringify(i.value)}` : null; })(),
    hasBanner: /alış qiyməti yoxdur/.test(txt), hasFooter: /Yararsız kimi işarələnməyən/.test(txt),
  };
  if (!box) return { mirror: null, ...out };
  const head = box.firstElementChild;
  const icon = head.querySelector('svg');
  const rows = [...box.querySelectorAll('a')].map((a) => {
    const spans = [...a.children];
    const tile = spans[0]; const ic = tile?.querySelector('svg');
    const name = a.querySelector('span span span'); const badge = [...a.querySelectorAll('span')].find((s) => /^(Özügedən|Aqreqat)$/.test(s.innerText.trim()));
    const sub = spans[1]?.children[1]; const link = spans[2]; const ch = link?.querySelector('svg');
    const lc = getComputedStyle(a);
    return { text: a.innerText.split('\n').map((t) => t.trim()).filter(Boolean), href: a.getAttribute('href'), row: st(a), tile: st(tile), icon: ic && `${getComputedStyle(ic).width} ${getComputedStyle(ic).color}`, name: st(name), badge: badge && `${st(badge)} ${getComputedStyle(badge).padding}`, sub: st(sub), link: st(link), chevron: ch && getComputedStyle(ch).width, underline: lc.textDecorationLine };
  });
  const tail = box.lastElementChild;
  return { mirror: { box: st(box), head: st(head), icon: icon && `${getComputedStyle(icon).width} ${getComputedStyle(icon).color}`, title: st(head.querySelector('h2')) + ' ' + head.querySelector('h2')?.innerText, sub: st(head.querySelector('p')), tail: rows.length ? null : `${st(tail)} ${tail.innerText.slice(0, 120)}`, rows }, ...out };
});
const click = async (label) => { await card(label).click(); await p.waitForTimeout(450); };
const heading = () => p.locator('h1').first().innerText().catch(() => null);

const inject = (kind) => p.evaluate(async (kind) => {
  const src = await (await fetch('/src/mocks/handlers/materials.ts')).text();
  const { http, HttpResponse, delay } = await import(src.match(/from "(\/node_modules\/\.vite\/deps\/msw\.js\?v=[^"]+)"/)[1]);
  const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/browser.ts'));
  const { worker } = await import(new URL(url).pathname + new URL(url).search);
  if (kind === 'fail') worker.use(http.get('*/v1/machines', () => HttpResponse.json({ error: { code: 'INTERNAL', message: 'x' } }, { status: 500 })));
  if (kind === 'slow') worker.use(http.get('*/v1/machines', async () => { await delay(4000); return undefined; }));
  if (kind === 'clear') worker.resetHandlers();
  return 'ok';
}, kind);

if (mode === 'styles') {
  for (const l of ['İnventar', 'Texnika', 'Aqreqat']) show(`S0 card ${l}`, await cardStyle(l));
  await click('Texnika');
  show('S1 Texnika on', await mirror());
  show('S1 card Texnika', await cardStyle('Texnika'));
  const row = p.locator('main section a').first();
  if (await row.count()) {
    await row.hover(); await p.waitForTimeout(200);
    show('S2 hover row bg', await row.evaluate((e) => getComputedStyle(e).backgroundColor));
  }
  await card('Texnika').hover(); await p.waitForTimeout(200);
  show('S2 hover card bg', (await cardStyle('Texnika')).bg);
  await p.mouse.move(0, 0);
  // Keyboard: focus the Aqreqat card, Tab on; read the focus ring of each stop.
  await card('Texnika').focus();
  const seen = [];
  for (let i = 0; i < 4; i++) {
    seen.push(await p.evaluate(() => { const a = document.activeElement; const c = getComputedStyle(a); return `${a.tagName}:${(a.innerText || '').trim().split('\n')[0].slice(0, 25)} outline=${c.outlineStyle} ${c.outlineWidth} ${c.outlineColor} off${c.outlineOffset} shadow=${c.boxShadow.slice(0, 60)}`; }));
    await p.keyboard.press('Tab');
  }
  show('S3 focus stops', seen);
  await card('Texnika').focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  show('S3b Enter on active Texnika', [(await cardStyle('Texnika')).pressed, (await mirror()).mirror?.title ?? null]);
  await p.keyboard.press('Space'); await p.waitForTimeout(300);
  show('S3c Space', [(await cardStyle('Texnika')).pressed, (await mirror()).mirror?.title ?? null]);
  await click('Aqreqat');
  show('S4 Aqreqat on', await mirror());
  show('S4 card Aqreqat', await cardStyle('Aqreqat'));
  show('S5 aria', await p.evaluate(() => { const s = [...document.querySelectorAll('main section')].find((x) => /Reyestrə güzgü/.test(x.innerText)); return s && { labelledby: s.getAttribute('aria-labelledby'), h2: s.querySelector('h2')?.id, links: [...s.querySelectorAll('a')].map((a) => a.getAttribute('aria-label') ?? a.innerText.replace(/\n/g, ' | ')) }; }));
}

if (mode === 'flows') {
  await click('Yararsız');
  show('F1a Yararsız on', (await cardStyle('Yararsız')).pressed);
  await click('Texnika');
  show('F1b Texnika on', [(await mirror()).mirror?.rows.length, await card('Yararsız').count()]);
  await click('Texnika');
  show('F1c Texnika off, Yararsız', (await cardStyle('Yararsız')).pressed);
  const input = p.getByRole('textbox', { name: 'Materiallarda axtar' });
  await input.fill('ting'); await p.waitForTimeout(400);
  show('F2a search', (await mirror()).search);
  await click('Texnika');
  show('F2b Texnika on', [(await mirror()).search, (await mirror()).mirror?.rows.map((r) => r.text[0])]);
  await click('Texnika');
  show('F2c Texnika off', (await mirror()).search);
  await input.fill(''); await p.waitForTimeout(300);
  await click('Ting');
  show('F3a Ting on', (await cardStyle('Ting')).pressed);
  await click('Aqreqat');
  show('F3b Aqreqat on', [(await cardStyle('Ting')).pressed, (await cardStyle('Aqreqat')).pressed, (await mirror()).mirror?.rows.map((r) => r.text.join(' · '))]);
  await click('Aqreqat');
  show('F3c Aqreqat off', [(await cardStyle('Ting')).pressed, (await mirror()).hasStrip]);
  await click('Texnika'); await click('Aqreqat');
  show('F4 Texnika→Aqreqat', [(await cardStyle('Texnika')).pressed, (await cardStyle('Aqreqat')).pressed, (await mirror()).mirror?.title]);
  await click('Aqreqat'); await click('Texnika');
  await pickFarm('f2');
  show('F5 after switch to Şamaxı', [(await cardStyle('Texnika')).text, (await cardStyle('Texnika')).pressed, await mirror()]);
  await click('Aqreqat');
  show('F5b Şamaxı Aqreqat (empty)', (await mirror()).mirror);
  await pickFarm('all');
  show('F6 Bütün bağlar', [(await cardStyle('Texnika')).text, (await cardStyle('Aqreqat')).text, (await cardStyle('Aqreqat')).pressed]);
  await click('Texnika');
  show('F6a Bütün bağlar Texnika', (await mirror()).mirror?.rows.map((r) => r.text.join(' · ') + ' @' + r.row.split(' ')[1]));
  await click('Aqreqat');
  show('F6b Bütün bağlar Aqreqat', (await mirror()).mirror?.rows.map((r) => r.text.join(' · ')));
  // module round trip
  if (width < 960) { await p.getByRole('button', { name: /menyu|Menu|naviq/i }).first().click().catch(() => {}); await p.waitForTimeout(300); }
  await p.getByRole('link', { name: 'Sahə işləri' }).first().click(); await p.waitForTimeout(600);
  if (width < 960) { await p.getByRole('button', { name: /menyu|Menu|naviq/i }).first().click().catch(() => {}); await p.waitForTimeout(300); }
  await p.getByRole('link', { name: /Materiallar/ }).first().click(); await p.waitForTimeout(900);
  show('F8 after module round trip', [(await cardStyle('Aqreqat')).pressed, (await mirror()).mirror?.title ?? null]);
  await card('Texnika').dblclick(); await p.waitForTimeout(400);
  show('F9 dblclick Texnika', [(await cardStyle('Texnika')).pressed, (await mirror()).mirror?.title ?? null]);
  await click('Texnika');
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  show('F10 Escape', (await mirror()).mirror?.title ?? null);
}

if (mode === 'roles') {
  for (const l of ['İnventar', 'Texnika', 'Aqreqat']) show(`R0 card ${l}`, await cardStyle(l).catch((e) => String(e).slice(0, 80)));
  await click('Texnika');
  show('R1 Texnika on', (await mirror()).mirror);
  await click('Aqreqat');
  show('R2 Aqreqat on', (await mirror()).mirror?.rows.map((r) => r.text.join(' · ')) ?? (await mirror()).mirror?.tail);
  const row = p.locator('main section a').first();
  if (await row.count()) {
    await row.click(); await p.waitForTimeout(900);
    show('R3 after row click', [new URL(p.url()).pathname, await heading()]);
  }
}

if (mode === 'fail' || mode === 'slow') {
  show('inject', await inject(mode));
  await p.evaluate(() => { window.__t0 = performance.now(); });
  await click('Texnika');
  await p.waitForTimeout(mode === 'slow' ? 200 : 2500);
  show('X1 mirror while ' + mode, await p.evaluate(() => { const s = [...document.querySelectorAll('main section')].find((x) => /Reyestrə güzgü/.test(x.innerText)); return s ? { text: s.innerText.split('\n').filter(Boolean), h: Math.round(s.getBoundingClientRect().height), busy: s.querySelector('[aria-busy], .animate-pulse') ? 'skeleton' : null, buttons: [...s.querySelectorAll('button')].map((b) => b.innerText.trim()) } : null; }));
  show('X1 cards', [(await cardStyle('Texnika')).text, (await cardStyle('Aqreqat')).text]);
  if (mode === 'slow') {
    await click('Texnika');
    show('X2 off while loading', [(await mirror()).mirror?.title ?? null, (await mirror()).hasStrip]);
    await click('Aqreqat'); await p.waitForTimeout(200);
    show('X3 Aqreqat while still loading', await p.evaluate(() => { const s = [...document.querySelectorAll('main section')].find((x) => /Reyestrə güzgü/.test(x.innerText)); return s?.innerText.split('\n').filter(Boolean); }));
    await p.waitForTimeout(4500);
    show('X4 after load', (await mirror()).mirror?.rows.map((r) => r.text.join(' · ')));
  } else {
    await inject('clear');
    const retry = p.locator('main section button').first();
    if (await retry.count()) { await retry.click(); await p.waitForTimeout(1500); }
    show('X2 after retry', (await mirror()).mirror?.rows.map((r) => r.text.join(' · ')) ?? null);
    await click('Texnika'); await click('Aqreqat');
    show('X3 Aqreqat after recover', (await mirror()).mirror?.rows.map((r) => r.text.join(' · ')) ?? null);
  }
}
show('scrollWidth', await p.evaluate(() => document.documentElement.scrollWidth));
await browser.close();
