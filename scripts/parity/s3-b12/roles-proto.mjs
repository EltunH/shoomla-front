// S3 B12 land list per role on the prototype (owner data QA users, scope QA-SEZON): KPI cards, split label, group
// summaries, paging buttons, and whether a «Göstər» click works for a view role (it writes only UI state `lgOver`).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b12/roles-proto.mjs [width]
import { readFileSync } from 'node:fs';
import { chromium, PROTO_URL } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));

async function protoAs(email) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((seed) => { if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return; for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); }, seed);
  const p = await context.newPage();
  await p.goto(PROTO_URL);
  await p.locator('input').first().fill(email);
  await p.locator('input[type=password]').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  return p;
}
const lines = (p) => p.evaluate(() => document.querySelector('main').innerText.split('\n').map((t) => t.trim()).filter(Boolean));
const pick = (l) => [
  ...l.slice(l.indexOf('Bağ'), l.indexOf('Bağ') + 9),
  ...l.filter((t) => /^Mülkiyyət \d+%|BAĞI$|^\d+ kvartal · |kvartal göstər|^Göstər — /.test(t)),
];

for (const email of ['qa-aqronom@qa.az', 'qa-muhasib@qa.az', 'qa-baxis@qa.az', 'qa-operator@qa.az']) {
  try {
    const p = await protoAs(email);
    if (width < 820) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
    const navs = await p.locator('.agri-nav').allInnerTexts();
    const has = navs.some((n) => n.includes('Bağlar & Torpaq'));
    show(`${email} nav has land`, has);
    if (!has) { await p.context().close(); continue; }
    await p.locator('.agri-nav', { hasText: 'Bağlar & Torpaq' }).click(); await p.waitForTimeout(900);
    show(`${email} list`, pick(await lines(p)));
    const more = p.locator('main button', { hasText: /kvartal göstər|Göstər — / });
    if (await more.count()) {
      await more.first().click(); await p.waitForTimeout(500);
      show(`${email} after first more click`, pick(await lines(p)).filter((t) => /BAĞI$|kvartal göstər|Göstər —/.test(t)));
      show(`${email} toasts`, await p.evaluate(() => [...document.querySelectorAll('span')].filter((s) => s.style.wordBreak === 'break-word').map((s) => s.innerText)));
    }
    await p.context().close();
  } catch (e) {
    show(`${email} error`, String(e).slice(0, 200));
  }
}
await browser.close();
