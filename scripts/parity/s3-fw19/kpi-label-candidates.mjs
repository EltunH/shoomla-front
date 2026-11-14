// S3 FW-19 group, owner Q119 (Q105 c): measures candidate texts for the land KPI tree label in the app. For each
// width and candidate it puts the text into the label node and prints the label height (lines) and the KPI grid
// height; the prototype grid heights are in out/kpi-proto-*.txt. Read-only (DOM text only, nothing saved).
// Usage: node scripts/parity/s3-fw19/kpi-label-candidates.mjs [widths ...]
import { chromium, openApp } from '../proto.mjs';

const widths = process.argv.slice(2).length ? process.argv.slice(2).map(Number) : [840, 1000, 1024, 1280];
const candidates = ['Ümumi ağac (tutum)', 'Ümumi ağac', 'Ağac (tutum)', 'Ağac tutumu', 'Ağac sayı (tutum)', 'Ağac', 'Tutum'];
const browser = await chromium.launch();
try {
  for (const width of widths) {
    const p = await openApp(browser, '/orchards', width, 900, 'sezon@shoomla.az');
    await p.waitForTimeout(2500);
    const rows = await p.evaluate((list) => {
      const leaf = [...document.querySelectorAll('main *')].find((e) => e.children.length === 0 && e.textContent.trim() === 'Ümumi ağac (tutum)');
      let grid = leaf;
      while (grid && getComputedStyle(grid).display !== 'grid') grid = grid.parentElement;
      const lh = parseFloat(getComputedStyle(leaf).lineHeight) || 14;
      return list.map((text) => {
        leaf.textContent = text;
        const h = leaf.getBoundingClientRect().height;
        return `«${text}» label h${Math.round(h)} (${Math.round(h / lh)} lines) grid h${Math.round(grid.getBoundingClientRect().height)}`;
      });
    }, candidates);
    console.log(`app ${width}:\n  ${rows.join('\n  ')}`);
    await p.context().close();
  }
} finally {
  await browser.close();
}
