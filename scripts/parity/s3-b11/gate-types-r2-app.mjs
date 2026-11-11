// Gate S3 B11a (round 2), app side (MSW mock): the Tara blocks in order with their «Tezliklə» placeholders, the types
// column header against the row cells, the header on both tabs, the «Bütün bağlar» notice per tab, a long type name
// (types GET overridden in the MSW worker), and a failed / slow summary read with its retry.
// Usage: node scripts/parity/s3-b11/gate-types-r2-app.mjs [width] [email] [main|long|zero|sumfail|sumslow|allfarms]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const mode = process.argv[4] ?? 'main';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const p = await openApp(browser, '/materials', width, 900, email);
await p.waitForTimeout(1200);
if (!/materials/.test(p.url())) { show('no materials', p.url()); await browser.close(); process.exit(0); }

const header = () => p.locator('main button').evaluateAll((all) => all.filter((b) => b.offsetParent && /^(Anbar|Tara|Sayım|Tara növü|Yeni tara qəbzi|İmport|İxrac|Alış)$/.test(b.innerText.trim()) && b.getBoundingClientRect().y < 320).map((e) => { const r = e.getBoundingClientRect(); const w = e.parentElement.getBoundingClientRect(); return [e.innerText.trim(), Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), e.disabled, e.parentElement.tagName === 'SPAN' ? ['wrap', Math.round(w.x), Math.round(w.width), e.parentElement.title] : null]; }));
const notices = () => p.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => e.offsetParent && e.children.length === 0 && /Bütün bağlar seçilib|yalnız baxışdır/.test(e.textContent)).map((e) => e.textContent.slice(0, 90)));
async function override(kind) {
  await p.evaluate(async (kind) => {
    const src = await (await fetch('/src/mocks/handlers/tara.ts')).text();
    const mswUrl = src.match(/from "(\/node_modules\/\.vite\/deps\/msw\.js\?v=[^"]+)"/)[1];
    const { http, HttpResponse, delay } = await import(mswUrl);
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/browser.ts'));
    const { worker } = await import(new URL(url).pathname + new URL(url).search);
    window.__sum = 0;
    if (kind === 'sumfail') worker.use(http.get('*/tara/summary', () => { window.__sum += 1; return HttpResponse.json({ error: { code: 'INTERNAL', message: 'gate' } }, { status: 500 }); }));
    if (kind === 'sumslow') worker.use(http.get('*/tara/summary', async () => { window.__sum += 1; await delay(3000); return undefined; }));
  }, kind);
}
async function setFarm(name) {
  await p.locator('button[aria-label^="Bağ seçimi:"]:visible').first().click();
  await p.waitForTimeout(300);
  await p.getByRole('menuitemradio', { name: new RegExp(`^${name}`) }).click();
  await p.waitForTimeout(1000);
}
const blocks = () => p.evaluate(() => {
  const intro = [...document.querySelectorAll('main p')].find((d) => /^Hərəkət yalnız qəbzlə/.test(d.innerText));
  const out = [];
  for (let el = intro.nextElementSibling; el; el = el.nextElementSibling) {
    const r = el.getBoundingClientRect();
    const h = el.querySelector('h2');
    const head = h?.parentElement?.parentElement;
    const ic = el.querySelector('svg');
    const soon = [...el.querySelectorAll('span')].find((s) => s.innerText === 'Tezliklə' && !s.className.includes('sr-only') && !s.closest('li'));
    out.push({ tag: el.tagName, box: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)], title: h?.innerText ?? el.innerText.split('\n')[0].slice(0, 60), sub: h?.nextElementSibling?.innerText, icon: ic && [getComputedStyle(ic).color, Math.round(ic.getBoundingClientRect().width)], head: head && [Math.round(head.getBoundingClientRect().height), getComputedStyle(head).flexWrap, getComputedStyle(head).padding], soon: soon && [soon.parentElement.title, getComputedStyle(soon.parentElement.parentElement).fontSize, getComputedStyle(soon.parentElement.parentElement).color, getComputedStyle(soon.parentElement).cursor, Math.round(soon.parentElement.parentElement.getBoundingClientRect().height)], alert: [...el.querySelectorAll('[role="alert"], button')].map((a) => a.innerText.slice(0, 60)) });
  }
  return out;
});
const align = () => p.evaluate(() => {
  const sec = [...document.querySelectorAll('section')].find((s) => /Tara növləri/.test(s.querySelector('h2')?.innerText ?? ''));
  const colh = sec.querySelector('div[aria-hidden]');
  const head = colh ? [...colh.children].map((s) => [s.innerText, Math.round(s.getBoundingClientRect().x), Math.round(s.getBoundingClientRect().right), getComputedStyle(s).display]) : null;
  const rows = [...sec.querySelectorAll('li')].map((li) => ({ h: Math.round(li.getBoundingClientRect().height), sw: li.scrollWidth, right: Math.round(li.getBoundingClientRect().right), kids: [...li.children].map((k) => [(k.innerText || '').split('\n')[0], Math.round(k.getBoundingClientRect().x), Math.round(k.getBoundingClientRect().right), Math.round(k.getBoundingClientRect().y)]), btns: [...li.querySelectorAll('button')].map((b) => [b.innerText.trim() || b.title, Math.round(b.getBoundingClientRect().x), Math.round(b.getBoundingClientRect().right)]), name: (() => { const s = li.querySelector('span span'); const w = s.parentElement; return [s.innerText, Math.round(s.getBoundingClientRect().width), s.scrollWidth, getComputedStyle(s).textOverflow, Math.round(w.getBoundingClientRect().width), w.title, getComputedStyle(w).cursor, getComputedStyle(w).overflow]; })() }));
  return { head, rows, page: [document.documentElement.scrollWidth, document.documentElement.clientWidth] };
});

if (mode === 'long' || mode === 'zero') {
  // Rename (long) or price 0 (zero) a type through the mock db module (Vite serves it; the worker reads the same module instance).
  await p.evaluate((zero) => { window.__zero = zero; }, mode === 'zero');
  await p.evaluate(async () => {
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/db.ts'));
    const { db } = await import(new URL(url).pathname + new URL(url).search);
    db.taraTypes = db.taraTypes.map((t) => (t.id === 'tt-f1-box' ? (window.__zero ? { ...t, price: 0 } : { ...t, name: 'Plastik yeşik böyük qırmızı 60x40 ixrac üçün çoxdəfəlik qapaqlı model' }) : t));
  });
}
if (mode === 'sumfail' || mode === 'sumslow') await override(mode);
show('H0 Anbar header', await header());
show('H0 Anbar notices', await notices());
if (mode === 'allfarms') {
  await setFarm('Bütün bağlar');
  show('H0b Anbar all header', await header());
  show('H0b Anbar all notices', await notices());
}
await p.getByRole('button', { name: 'Tara', exact: true }).click();
await p.waitForTimeout(mode === 'sumslow' ? 700 : 1500);
show('H1 Tara header', await header());
show('H1 Tara notices', await notices());
show('B1 blocks', await blocks());
if (mode !== 'sumfail') show('C1 align', await align());
if (mode === 'sumslow') { await p.waitForTimeout(3500); show('B2 blocks after slow', await blocks()); }
if (mode === 'sumfail') {
  await p.waitForTimeout(5000);
  show('B2 blocks after retries', [await blocks(), await p.evaluate(() => window.__sum)]);
  const retry = p.getByRole('button', { name: 'Yenidən cəhd et' });
  show('B3 retry count', await retry.count());
  if (await retry.count()) { await retry.first().click(); await p.waitForTimeout(4000); show('B3 after retry', [await p.evaluate(() => window.__sum), (await blocks()).map((b) => b.title)]); }
}
if (mode === 'allfarms') { show('H2 Tara all notices', await notices()); show('H2 Tara all header', await header()); }
await browser.close();
