// S3 B15a: the app's new detail cells after the slice: every cell (label, value, styles, box), the «Bu sezon su» link
// (box, fonts, colours, title, cursor, href), the contract-area warning box, scroll width; Sahib on f1k1 / f1k2 / f1k3,
// Şamaxı f2k1 / f2k4, Mühasib and Aqronom on f1k2. Read-only (no write is clicked; the season link click is a navigation).
// Usage: node cells-app-b15a.mjs [width]
import { chromium, openApp } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();
const settle = (p, ms = 1500) => p.waitForTimeout(ms);
const measure = (p) =>
  p.evaluate(() => {
    const box = (e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; };
    const sty = (e) => { const c = getComputedStyle(e); return `${c.fontSize}/${c.fontWeight} ${c.color} mt ${c.marginTop}`; };
    const dl = document.querySelector('main dl');
    if (!dl) return null;
    const c = getComputedStyle(dl);
    const out = { grid: `${box(dl)} cols ${c.gridTemplateColumns} gap ${c.rowGap}/${c.columnGap}`, cells: [] };
    for (const cell of dl.children) {
      const dt = cell.querySelector('dt'); const dd = cell.querySelector('dd');
      out.cells.push(`${dt?.innerText} = ${dd?.innerText.replace(/\n/g, ' | ')} [${sty(dd)} | ${box(cell)}]`);
    }
    const link = [...dl.querySelectorAll('a')][0];
    if (link) {
      const lc = getComputedStyle(link);
      const spans = [...link.querySelectorAll('span')].map((s) => `${s.innerText} ${sty(s)} ${box(s)}`);
      out.seasonLink = `${box(link)} title «${link.title}» href ${link.getAttribute('href')} cursor ${lc.cursor} align ${lc.textAlign} | ${spans.join(' | ')}`;
    }
    const warn = [...dl.querySelectorAll('dd span')].find((s) => s.innerText.startsWith('Müqavilədəki'));
    if (warn) {
      const w = getComputedStyle(warn);
      out.warning = `${box(warn)} ${w.fontSize}/${w.fontWeight} ${w.color} bg ${w.backgroundColor} border ${w.borderTopWidth} ${w.borderTopColor} radius ${w.borderRadius} pad ${w.padding} mt ${w.marginTop} line ${w.lineHeight}`;
    }
    out.scroll = `${document.documentElement.scrollWidth} / ${innerWidth}`;
    return out;
  });

async function detail(p, id, tag) {
  await p.goto(`http://localhost:5173/orchards/${id}`);
  await settle(p);
  show(`${tag} ${id}`, await measure(p));
}

try {
  let p = await openApp(browser, '/orchards/f1k1', width, 900, 'sahib@shoomla.az');
  await settle(p);
  for (const id of ['f1k1', 'f1k2', 'f1k3']) await detail(p, id, 'S');
  // The season link: click → the irrigation route.
  await p.goto('http://localhost:5173/orchards/f1k2'); await settle(p);
  await p.locator('main dl a').first().click(); await settle(p, 800);
  show('S f1k2 season click → path', new URL(p.url()).pathname);
  await p.context().close();
  for (const [email, ids] of [['muhasib@shoomla.az', ['f1k2']], ['aqronom@shoomla.az', ['f1k2']]]) {
    p = await openApp(browser, `/orchards/${ids[0]}`, width, 900, email);
    for (const id of ids) await detail(p, id, email.split('@')[0]);
    await p.context().close();
  }
  // Şamaxı: f2k1 (contract basis, warning), f2k4 (no planting).
  p = await openApp(browser, '/orchards', width, 900, 'sahib@shoomla.az');
  await settle(p);
  const item = p.locator('[role=menuitemradio]').filter({ hasText: 'Şamaxı Bağı' }).first();
  for (let i = 0; i < 4 && !(await item.isVisible()); i += 1) {
    await p.locator('header button[aria-label*=":"]').first().click();
    await p.waitForTimeout(600);
  }
  await item.click(); await settle(p);
  for (const id of ['f2k1', 'f2k4']) await detail(p, id, 'S');
  await p.context().close();
} finally {
  await browser.close();
}
