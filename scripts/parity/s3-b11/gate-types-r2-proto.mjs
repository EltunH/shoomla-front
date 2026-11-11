// Gate S3 B11a (round 2), prototype side: the Tara blocks in order (head icon / title / sub, box), the types column
// header against the row cells (writer and reader), and the header buttons (1280 / 390).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate-types-r2-proto.mjs [width] [email] [farm]
import { readFileSync } from 'node:fs';
import { chromium, protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@agroshefa.az';
const farm = process.argv[4] ?? '';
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
if (!navs.some((t) => /Materiallar/.test(t)) && width >= 960) { show('no nav', email); await browser.close(); process.exit(0); }
if (farm && width >= 960) {
  await p.locator('button').filter({ has: p.locator('span', { hasText: /^(Quba Bağı|Şamaxı Bağı|qa-bağ|Bütün bağlar)$/ }) }).first().click();
  await p.waitForTimeout(300);
  await p.locator('div.agri-row').filter({ has: p.locator('span', { hasText: new RegExp(`^${farm}$`) }) }).first().click();
  await p.waitForTimeout(700);
}
await protoNav(p, width, 'Materiallar & Anbar');
const header = () => p.locator('button').evaluateAll((all) => all.filter((b) => b.offsetParent && /^(Anbar|Tara|Sayım|Tara növü|Yeni tara qəbzi|İmport|İxrac|Alış)$/.test(b.innerText.trim())).map((e) => { const r = e.getBoundingClientRect(); return [e.innerText.trim(), Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; }));
show('H0 Anbar header', await header());
show('H0 Anbar notice', await p.evaluate(() => [...document.querySelectorAll('div')].filter((d) => d.offsetParent && /Bütün bağlar seçilib|yalnız baxışdır/.test(d.innerText) && d.children.length < 3).map((d) => d.innerText.slice(0, 120))));
await p.getByRole('button', { name: /^Tara$/ }).first().click();
await p.waitForTimeout(700);
show('H1 Tara header', await header());
show('H1 Tara notice', await p.evaluate(() => [...document.querySelectorAll('div')].filter((d) => d.offsetParent && /Bütün bağlar seçilib/.test(d.innerText) && d.children.length < 3).map((d) => d.innerText.slice(0, 120))));
show('B1 blocks', await p.evaluate(() => {
  const intro = [...document.querySelectorAll('div')].find((d) => d.offsetParent && /^Hərəkət yalnız qəbzlə/.test(d.innerText));
  const out = [];
  for (let el = intro.nextElementSibling; el; el = el.nextElementSibling) {
    const cards = el.matches('div') ? [el] : [...el.querySelectorAll(':scope > div')];
    for (const c of cards) {
      if (!c.offsetParent) continue;
      const r = c.getBoundingClientRect();
      const head = c.firstElementChild;
      const ic = c.querySelector('svg, i');
      const t = head?.querySelector('div > div');
      out.push({ box: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)], border: getComputedStyle(c).borderTopStyle, title: t?.innerText, sub: t?.nextElementSibling?.innerText, icon: ic && [getComputedStyle(ic).color, Math.round(ic.getBoundingClientRect().width)], head: head && [Math.round(head.getBoundingClientRect().height), getComputedStyle(head).flexWrap, getComputedStyle(head).padding, head.innerText.replace(/\n+/g, ' | ').slice(0, 140)], tw: t && getComputedStyle(t).whiteSpace });
    }
  }
  return out;
}));
show('C1 types align', await p.evaluate(() => {
  const colh = [...document.querySelectorAll('div')].find((d) => d.offsetParent && /^AD/.test(d.innerText.trim()) && d.children.length === 5);
  const head = [...colh.children].map((s) => [s.innerText, Math.round(s.getBoundingClientRect().x), Math.round(s.getBoundingClientRect().right)]);
  const rows = [...document.querySelectorAll('[title="Harada nə qədər — klik"]')].filter((e) => e.offsetParent).map((r) => [Math.round(r.getBoundingClientRect().height), r.scrollWidth, ...[...r.children].map((k) => [(k.innerText || k.title || '').split('\n')[0], Math.round(k.getBoundingClientRect().x), Math.round(k.getBoundingClientRect().right)])]);
  return { head, rows };
}));
await browser.close();
