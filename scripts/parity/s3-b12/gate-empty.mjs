// S3 B12a gate: on an orchard with no kvartal, the vertical order of the empty-orchard card and the KPI grid
// (top / bottom of each, page coordinates), prototype «Test» farm (owner data) or app yeni@ «Test Bağı».
// Read-only: no click besides navigation and the orchard switcher.
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b12/gate-empty.mjs proto|app [width]
import { chromium, openProto, openApp, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 1280);
if (!['proto', 'app'].includes(side)) throw new Error('first argument: proto or app');
const browser = await chromium.launch();

const measure = (p) =>
  p.evaluate(() => {
    const vis = (e) => e.offsetParent !== null;
    const main = document.querySelector('main') ?? document.body;
    const box = (e) => {
      if (!e) return null;
      const r = e.getBoundingClientRect();
      return { top: Math.round(r.top + scrollY), bottom: Math.round(r.bottom + scrollY), h: Math.round(r.height) };
    };
    const grid = [...main.querySelectorAll('div')].find(
      (d) => vis(d) && getComputedStyle(d).display === 'grid' && /Ümumi sahə/.test(d.innerText),
    );
    // The empty card: the smallest visible block holding the empty-orchard title.
    const title = [...main.querySelectorAll('*')].find(
      (e) => vis(e) && e.children.length === 0 && /hələ (kvartal|parsel) yoxdur/i.test(e.textContent),
    );
    let card = title;
    while (card && card !== main && !/dashed|solid/.test(getComputedStyle(card).borderTopStyle)) card = card.parentElement;
    return {
      title: title?.textContent.trim() ?? null,
      titleBox: box(title),
      emptyCard: box(card),
      kpiGrid: box(grid),
      order: grid && title ? (box(title).top < box(grid).top ? 'empty card above KPI' : 'KPI above empty card') : 'n-a',
    };
  });

try {
  let p;
  if (side === 'proto') {
    p = await openProto(browser, width);
    await protoNav(p, width, 'Bağlar & Torpaq');
    await p.locator('header button').nth(1).click();
    await p.waitForTimeout(400);
    await p.locator('header .agri-row').getByText('Test', { exact: true }).first().click();
    await p.waitForTimeout(900);
  } else {
    p = await openApp(browser, '/orchards', width, 900, 'yeni@shoomla.az');
    await p.waitForTimeout(1500);
  }
  console.log(`${side} ${width}: ${JSON.stringify(await measure(p))}`);
} finally {
  await browser.close();
}
