// S3 B15 draft: the app's kvartal detail before the slice, measured like cells-proto.mjs: the field grid (dt / dd text
// and style), the lease value, the «Tarixçə» block (closed / open, rows, paging), the lakes card, scroll width, at one
// width, for the owner, a viewer and «Bütün bağlar». Read-only (no write is clicked).
// Usage: node cells-app.mjs [width]
import { chromium, openApp } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();
const settle = (p, ms = 1200) => p.waitForTimeout(ms);
const farm = async (p, name) => {
  const item = p.locator('[role=menuitemradio]').filter({ hasText: name }).first();
  for (let i = 0; i < 4 && !(await item.isVisible()); i += 1) {
    await p.locator('header button[aria-label*=":"]').first().click();
    await p.waitForTimeout(600);
  }
  await item.click();
  await p.waitForTimeout(1500);
};
const grid = (p) => p.evaluate(() => {
  const dl = document.querySelector('main dl');
  if (!dl) return null;
  const box = (e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; };
  const sty = (e) => { const c = getComputedStyle(e); return `${c.fontSize}/${c.fontWeight} ${c.color} mt ${c.marginTop}`; };
  const c = getComputedStyle(dl);
  return { grid: `${box(dl)} cols ${c.gridTemplateColumns} gap ${c.rowGap}/${c.columnGap}`,
    cells: [...dl.children].map((cell) => { const dt = cell.querySelector('dt'); const dd = cell.querySelector('dd'); return `${dt?.innerText} = ${dd?.innerText.replace(/\n/g, ' | ')} [${dt ? sty(dt) : ''} | ${dd ? sty(dd) : ''} | ${box(cell)}]`; }) };
});
const card = (p) => p.evaluate(() => {
  const h = document.querySelector('main h2');
  const c = h?.closest('[class*="p-[18px]"]') ?? h?.parentElement?.parentElement;
  if (!c) return null;
  const r = c.getBoundingClientRect();
  return { box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`, blocks: [...c.children].map((e) => `${e.tagName}${e.dataset ? Object.keys(e.dataset).map((k) => '[' + k + ']').join('') : ''} «${(e.innerText || '').replace(/\n/g, ' | ').slice(0, 140)}»`) };
});
const history = (p) => p.evaluate(() => {
  const d = document.querySelector('main details');
  if (!d) return null;
  const s = d.querySelector('summary'); const sc = getComputedStyle(s); const dc = getComputedStyle(d);
  const rows = [...d.querySelectorAll('li')].map((li) => li.innerText.replace(/\n/g, ' | '));
  const li = d.querySelector('li'); const lc = li ? getComputedStyle(li) : null;
  return { open: d.open, summary: `${s.innerText.replace(/\n/g, ' | ')} ${sc.fontSize}/${sc.fontWeight} ${sc.color}`, block: `mt ${dc.marginTop} pt ${dc.paddingTop} bt ${dc.borderTopWidth} ${dc.borderTopColor}`, rows, rowStyle: li ? `${Math.round(li.getBoundingClientRect().height)} pad ${lc.padding} gap ${lc.gap}` : null, buttons: [...d.querySelectorAll('button')].map((b) => b.innerText) };
});
const lakes = (p) => p.evaluate(() => { const h = [...document.querySelectorAll('main h2')].find((e) => e.innerText.includes('Göllər')); return h ? h.closest('section, div[class*="mt-"]')?.innerText.replace(/\n/g, ' | ').slice(0, 200) : null; });
const scrollW = (p) => p.evaluate(() => `${document.documentElement.scrollWidth} / ${innerWidth}`);

async function detail(p, id, tag) {
  await p.goto(`http://localhost:5173/orchards/${id}`); await settle(p, 1800);
  show(`${tag} ${id} path`, new URL(p.url()).pathname);
  show(`${tag} ${id} grid`, await grid(p));
  show(`${tag} ${id} card`, await card(p));
  show(`${tag} ${id} history closed`, await history(p));
  const sum = p.locator('main details summary');
  if (await sum.count()) {
    await sum.click(); await settle(p, 800);
    show(`${tag} ${id} history open`, await history(p));
    await sum.dblclick(); await settle(p, 500);
    show(`${tag} ${id} summary dblclick open`, (await history(p))?.open);
  }
  show(`${tag} ${id} lakes`, await lakes(p));
  show(`${tag} ${id} scroll`, await scrollW(p));
}

try {
  let p = await openApp(browser, '/orchards/f1k1', width, 900, 'sahib@shoomla.az');
  await settle(p, 1500);
  for (const id of ['f1k1', 'f1k2', 'f1k3', 'f1k4']) await detail(p, id, 'S');
  await farm(p, 'Şamaxı Bağı');
  for (const id of ['f2k1', 'f2k2', 'f2k3']) await detail(p, id, 'S');
  await farm(p, 'Bütün bağlar');
  await detail(p, 'f1k1', 'S-ALL');
  await p.context().close();
  p = await openApp(browser, '/orchards/f1k3', width, 900, 'baxis@shoomla.az');
  await detail(p, 'f1k3', 'V');
  await p.context().close();
  p = await openApp(browser, '/orchards/f4k1', width, 900, 'teskilat@shoomla.az');
  await detail(p, 'f4k1', 'T');
  await p.context().close();
} finally {
  await browser.close();
}
