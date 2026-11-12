// F-B12-2 side finding: the land KPI grid box (columns, y, height) and each card's height, prototype or app, one
// width; used for the 1024 px offset above the ledger. Read-only.
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b12/kpi-row-1024.mjs proto|app [width] [login]
import { chromium, openProto, openApp, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 1024);
const browser = await chromium.launch();
try {
  let p;
  if (side === 'proto') {
    p = await openProto(browser, width);
    await protoNav(p, width, 'Bağlar & Torpaq');
    await p.locator('header button').nth(1).click();
    await p.waitForTimeout(400);
    await p.locator('header .agri-row').getByText('QA-SEZON', { exact: true }).first().click();
    await p.waitForTimeout(900);
  } else {
    p = await openApp(browser, '/orchards', width, 900, process.argv[4] ?? 'sezon@shoomla.az');
    await p.waitForTimeout(1200);
  }
  const out = await p.evaluate(() => {
    const r1 = (v) => Math.round(v * 10) / 10;
    const label = [...document.querySelectorAll('main *')].find((e) => e.children.length === 0 && e.textContent.trim() === 'Ümumi sahə');
    let grid = label;
    while (grid && getComputedStyle(grid).display !== 'grid') grid = grid.parentElement;
    const g = grid.getBoundingClientRect();
    return [`grid y ${r1(g.y)} h ${r1(g.height)} cols ${getComputedStyle(grid).gridTemplateColumns} mb ${getComputedStyle(grid).marginBottom}`].concat(
      [...grid.children].map((c) => {
        const r = c.getBoundingClientRect();
        const leaves = [...c.querySelectorAll('*')]
          .filter((e) => e.children.length === 0 && e.textContent.trim())
          .map((e) => `${e.textContent.trim()} h${r1(e.getBoundingClientRect().height)}`);
        return `  ${r1(r.x)},${r1(r.y)} ${r1(r.width)}x${r1(r.height)} | ${leaves.join(' / ')}`;
      }),
    );
  });
  console.log(`${side} ${width}:\n${out.join('\n')}`);
} finally {
  await browser.close();
}
