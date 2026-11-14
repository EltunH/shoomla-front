// S3 B14d «LND-27» inventory: the prototype land module for the Aqronom against the Baxış (owner data, QA-SEZON):
// list blocks (banner, KPI row, group totals, archive, lakes card), the ledger row / phone card click, the kvartal
// detail (every line and button), the rows card click, «Tarixçə», the sort finder hit. Prints both roles and the
// lines that differ between them. Throwaway contexts seeded with the owner export; nothing is written.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b14d/roles-proto.mjs [width] [emails ...]
import { readFileSync } from 'node:fs';
import { chromium, PROTO_URL } from '../proto.mjs';
import { protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const phone = width < 820;
const emails = process.argv.slice(3).length ? process.argv.slice(3) : ['qa-aqronom@qa.az', 'qa-baxis@qa.az'];
const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
const browser = await chromium.launch();

const mainLines = (p) => p.evaluate(() => document.querySelector('main').innerText.split('\n').map((t) => t.trim()).filter(Boolean));
const buttons = (p) => p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent).map((b) => { const r = b.getBoundingClientRect(); return `«${(b.innerText.trim() || b.title || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').slice(0, 40)}» ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} cur ${getComputedStyle(b).cursor}`; }));
const blocks = (p) => p.evaluate(() => {
  const vis = (e) => e.offsetParent !== null;
  const box = (e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; };
  const find = (re) => [...document.querySelectorAll('main div')].filter((d) => vis(d) && re.test(d.innerText.trim())).sort((a, b) => a.innerText.length - b.innerText.length)[0];
  const out = {};
  const banner = [...document.querySelectorAll('div')].find((e) => vis(e) && /^Bu modulda rolunuz/.test(e.innerText.trim()) && e.querySelector('i, svg'));
  out.banner = banner ? `${box(banner)} «${banner.innerText.trim()}»` : null;
  const kpi = find(/^Bağ\s*\n/);
  out.kpi = kpi ? `${box(kpi)} ${kpi.innerText.replace(/\n/g, ' | ')}` : null;
  const arch = find(/^Arxiv/);
  out.archive = arch ? `${box(arch)} ${arch.innerText.replace(/\n/g, ' | ').slice(0, 200)}` : null;
  const lakes = find(/^Göllər & Suvarma/);
  out.lakes = lakes ? `${box(lakes)} ${lakes.innerText.replace(/\n/g, ' | ').slice(0, 200)}` : null;
  out.scroll = `${document.documentElement.scrollWidth} / ${innerWidth}`;
  return out;
});
const rowCursor = (p) => p.evaluate(() => { const e = [...document.querySelectorAll('main *')].find((d) => d.offsetParent && d.children.length && /^1-ci kvartal/.test(d.innerText.trim()) && getComputedStyle(d).cursor === 'pointer'); return e ? `${e.tagName} cur pointer ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}` : 'no pointer row'; });

const result = {};
try {
  for (const email of emails) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    await context.addInitScript((s) => { if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return; for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); }, seed);
    const p = await context.newPage();
    const log = [];
    const say = (t, v) => log.push(`${t}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
    try {
      await p.goto(PROTO_URL);
      await p.locator('input').first().fill(email);
      await p.locator('input[type=password]').fill('demo1234');
      await p.getByRole('button', { name: 'Daxil ol' }).click();
      await p.waitForTimeout(1500);
      say('L0 nav', (await p.locator('.agri-nav').allInnerTexts()).map((n) => n.trim()));
      await protoNav(p, width, 'Bağlar & Torpaq');
      say('L1 header', (await p.locator('header').innerText()).replace(/\s+/g, ' ').slice(0, 80));
      say('L2 blocks', await blocks(p));
      say('L3 list lines', (await mainLines(p)).slice(0, 60).join(' | '));
      say('L4 list buttons', await buttons(p));
      say('L5 row pointer', await rowCursor(p));
      // Archive toggle when there is one.
      const arch = p.locator('main').getByText(/^Arxiv/).first();
      if (await arch.count()) { await arch.click(); await p.waitForTimeout(500); say('L6 archive open', (await blocks(p)).archive); }
      // Sort finder: first chip, first hit cursor.
      const filtr = p.locator('main button', { hasText: /^Filtr/ }).first();
      if (await filtr.count()) {
        await filtr.click(); await p.waitForTimeout(400);
        const chip = p.locator('main button', { hasText: /^Golden$/ }).first();
        if (await chip.count()) { await chip.click(); await p.waitForTimeout(500); }
        say('L7 finder hits', await p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => d.offsetParent && /kvartal\s*\n\s*cərgə/.test(d.innerText) && d.innerText.length < 80).map((d) => `${d.innerText.replace(/\n/g, ' | ')} cur ${getComputedStyle(d).cursor}`).slice(0, 3)));
        const clear = p.locator('main button', { hasText: /Təmizlə/ }).first();
        if (await clear.count()) await clear.click();
        await filtr.click(); await p.waitForTimeout(300);
      }
      // Open the first kvartal from the ledger / card.
      const row = p.locator('main').getByText(/^1-ci kvartal$/).locator('visible=true').first();
      await row.click();
      await p.waitForTimeout(1200);
      say('D1 blocks', await blocks(p));
      say('D2 detail lines', (await mainLines(p)).join(' | '));
      say('D3 detail buttons', await buttons(p));
      // Rows card: first row group / row item.
      const rowItem = p.locator('main').getByText(/^Cərgə 1$/).locator('visible=true').first();
      if (await rowItem.count()) { await rowItem.click(); await p.waitForTimeout(800); say('D4 row detail lines', (await mainLines(p)).slice(0, 40).join(' | ')); say('D5 row detail buttons', await buttons(p)); }
      else say('D4 row item', 'no «Cərgə 1» text');
      const hist = p.locator('main span', { hasText: /^Tarixçə$/ }).last();
      if (await hist.count()) { await hist.click(); await p.waitForTimeout(500); say('D6 timeline lines', (await mainLines(p)).slice(-25).join(' | ')); }
    } catch (e) {
      say('ERR', e.message.slice(0, 300));
    } finally {
      await context.close();
    }
    result[email] = log;
    console.log(`== ${email} ${width}`);
    for (const l of log) console.log('  ' + l);
  }
  if (emails.length === 2) {
    const [a, b] = emails.map((e) => result[e]);
    console.log(`== differences ${emails[0]} vs ${emails[1]}`);
    for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) console.log(`  A ${a[i]?.slice(0, 600)}\n  B ${b[i]?.slice(0, 600)}`);
    console.log('  (end)');
  }
} finally {
  await browser.close();
}
