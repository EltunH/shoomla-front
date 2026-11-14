// S3 B14d «LND-27»: the app land module for the Aqronom against the Viewer (MSW mock data): list blocks (banner, KPI
// row, group totals, archive, lakes), the ledger / card link, the kvartal detail (lines, buttons, links), the rows
// card, «Tarixçə», the sort finder hit, «Bütün bağlar», the requests that fail. Prints both roles and the lines that
// differ between them. Read-only.
// Usage: node scripts/parity/s3-b14d/roles-app.mjs [width] [emails ...]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const emails = process.argv.slice(3).length ? process.argv.slice(3) : ['aqronom@shoomla.az', 'baxis@shoomla.az'];
const browser = await chromium.launch();

const mainLines = (p) => p.evaluate(() => document.querySelector('main').innerText.split('\n').map((t) => t.trim()).filter(Boolean));
const controls = (p) => p.evaluate(() => [...document.querySelectorAll('main button, main a')].filter((b) => b.offsetParent).map((b) => { const r = b.getBoundingClientRect(); return `${b.tagName === 'A' ? 'a' : 'b'}«${(b.innerText.trim() || b.title || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').slice(0, 40)}»${b.tagName === 'A' ? ' ' + b.getAttribute('href') : ''} ${Math.round(r.width)}x${Math.round(r.height)}`; }));
const blocks = (p) => p.evaluate(() => {
  const vis = (e) => e.offsetParent !== null;
  const box = (e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; };
  const has = (re) => [...document.querySelectorAll('main *')].filter((d) => vis(d) && re.test(d.innerText?.trim() ?? '')).sort((a, b) => a.innerText.length - b.innerText.length)[0];
  const o = {};
  const banner = has(/^Bu modulda rolunuz/);
  o.banner = banner ? box(banner) : null;
  const kpi = has(/^Bağ\s*\n\s*\d/);
  o.kpi = kpi ? `${box(kpi)} ${kpi.innerText.replace(/\n/g, ' | ')}` : null;
  const arch = has(/Arxiv kvartallar/);
  o.archive = arch ? `${box(arch)} ${arch.innerText.replace(/\n/g, ' | ').slice(0, 120)}` : null;
  const lakes = has(/^Göllər & Suvarma/);
  o.lakes = lakes ? `${box(lakes)} ${lakes.innerText.replace(/\n/g, ' | ').slice(0, 160)}` : null;
  o.scroll = `${document.documentElement.scrollWidth} / ${innerWidth}`;
  return o;
});

const result = {};
try {
  for (const email of emails) {
    const failed = [];
    const p = await openApp(browser, '/orchards', width, 900, email);
    p.on('response', (r) => { if (r.url().includes('/v1/') && r.status() >= 400) failed.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`); });
    const log = [];
    const say = (t, v) => log.push(`${t}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
    try {
      await p.goto(`http://localhost:5173/orchards`);
      await p.waitForLoadState('networkidle');
      await p.waitForTimeout(800);
      say('L1 header', (await p.locator('header').innerText()).replace(/\s+/g, ' ').slice(0, 80));
      say('L2 blocks', await blocks(p));
      say('L3 list lines', (await mainLines(p)).slice(0, 60).join(' | '));
      say('L4 list controls', await controls(p));
      const arch = p.getByRole('button', { name: /Arxiv kvartallar/ }).first();
      if (await arch.count()) { await arch.click(); await p.waitForTimeout(600); say('L6 archive open', (await mainLines(p)).filter((l) => /Arxiv|Geri qaytar|səbəb/.test(l)).slice(0, 8)); }
      const filtr = p.getByRole('button', { name: /^Filtr/ }).first();
      if (await filtr.count()) {
        await filtr.click(); await p.waitForTimeout(500);
        const chip = p.locator('main button[aria-pressed]').first();
        if (await chip.count()) { await chip.click(); await p.waitForTimeout(800); }
        say('L7 finder hits', await p.evaluate(() => [...document.querySelectorAll('main [data-finder-hit], main a, main span')].filter((e) => e.offsetParent && /cərgə \d/.test(e.innerText) && e.innerText.length < 90).map((e) => `${e.tagName} ${e.getAttribute('href') ?? ''} ${e.innerText.replace(/\n/g, ' | ')}`).slice(0, 3)));
        const clear = p.getByRole('button', { name: /Təmizlə/ }).first();
        if (await clear.count()) await clear.click();
        await filtr.click(); await p.waitForTimeout(300);
      }
      const link = p.locator('main a[href^="/orchards/"]').first();
      say('L8 first kvartal link', (await link.count()) ? await link.getAttribute('href') : 'none');
      await p.goto(`http://localhost:5173/orchards/f1k1`);
      await p.waitForLoadState('networkidle');
      await p.waitForTimeout(1000);
      say('D0 url', new URL(p.url()).pathname);
      say('D1 blocks', await blocks(p));
      say('D2 detail lines', (await mainLines(p)).join(' | '));
      say('D3 detail controls', await controls(p));
      const hist = p.getByText(/^Tarixçə/).first();
      if (await hist.count()) { await hist.click(); await p.waitForTimeout(500); say('D6 history', (await mainLines(p)).slice(-8).join(' | ')); }
      // «Bütün bağlar» when the switcher offers it.
      await p.locator('header button').filter({ hasText: /Bağı|Bütün/ }).first().click().catch(() => {});
      await p.waitForTimeout(400);
      const all = p.getByRole('menuitemradio', { name: /Bütün bağlar/ }).or(p.getByRole('option', { name: /Bütün bağlar/ })).first();
      if (await all.count()) {
        await all.click(); await p.waitForTimeout(1200);
        say('A1 all-orchards url / blocks', `${new URL(p.url()).pathname} ${JSON.stringify(await blocks(p))}`);
        say('A2 all-orchards lines', (await mainLines(p)).slice(0, 30).join(' | '));
      } else { await p.keyboard.press('Escape'); say('A1 all-orchards', 'not offered'); }
      say('F failed requests', [...new Set(failed)]);
    } catch (e) {
      say('ERR', e.message.slice(0, 300));
    } finally {
      await p.context().close();
    }
    result[email] = log;
    console.log(`== ${email} ${width}`);
    for (const l of log) console.log('  ' + l);
  }
  if (emails.length === 2) {
    const [a, b] = emails.map((e) => result[e]);
    console.log(`== differences ${emails[0]} vs ${emails[1]}`);
    for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) console.log(`  A ${a[i]?.slice(0, 900)}\n  B ${b[i]?.slice(0, 900)}`);
    console.log('  (end)');
  }
} finally {
  await browser.close();
}
