// Gate F-B12-4 round 1: does a KPI value overflow its card? For each card: card box, padding, and each text leaf's
// right edge against the card's content edge (and its scrollWidth), after optional value swaps. Read-only.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b12/gate-narrow-kpi-overflow.mjs proto|app width [--values=v1;v2;v3;v4;tenure]
//   «_» = normal space, «~» = no-break space; proto farm QA-SEZON, app sezon@shoomla.az
import { chromium, openProto, openApp, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 820);
const v = process.argv.find((x) => x.startsWith('--values='));
const values = v ? v.slice(9).split(';').map((t) => t.replace(/_/g, ' ').replace(/~/g, ' ')) : null;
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
    p = await openApp(browser, '/orchards', width, 900, 'sezon@shoomla.az');
    await p.waitForTimeout(1200);
  }
  const out = await p.evaluate((values) => {
    const r1 = (x) => Math.round(x * 10) / 10;
    const label = [...document.querySelectorAll('main *')].find((e) => e.children.length === 0 && e.textContent.trim() === 'Ümumi sahə');
    let grid = label;
    while (grid && getComputedStyle(grid).display !== 'grid') grid = grid.parentElement;
    const leavesOf = (c) => [...c.querySelectorAll('*')].filter((e) => e.children.length === 0 && e.textContent.trim());
    if (values) [...grid.children].forEach((c, i) => { const l = leavesOf(c); if (values[i]) l[l.length - 1].textContent = values[i]; });
    return [...grid.children].map((c) => {
      const cb = c.getBoundingClientRect();
      const cs = getComputedStyle(c);
      const contentRight = cb.right - parseFloat(cs.paddingRight) - parseFloat(cs.borderRightWidth);
      const leaves = leavesOf(c).map((e) => {
        const range = document.createRange();
        range.selectNodeContents(e);
        const rects = [...range.getClientRects()];
        const right = Math.max(...rects.map((r) => r.right));
        return `«${e.textContent.trim()}» lines ${rects.length} text right ${r1(right)} (${r1(right - contentRight)} past content) ws ${getComputedStyle(e).whiteSpace}`;
      });
      return `card x ${r1(cb.x)} w ${r1(cb.width)} h ${r1(cb.height)} padding ${cs.padding} overflow ${cs.overflow} | ${leaves.join(' / ')}`;
    });
  }, values);
  console.log(`${side} ${width}:\n  ${out.join('\n  ')}`);
} finally {
  await browser.close();
}
