// Gate A3-SZ S3 (round 1): the clickable sort row box and cells on the prototype or the app (panel I-73, I-85).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-sz/gate-s3/rowbox.mjs [proto|app] [width]
import { chromium, open, show } from '../gate-s1/lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
try {
  const p = await open(browser, side, width);
  await p.getByRole('button', { name: /İdarə et/ }).first().click();
  await p.waitForTimeout(600);
  const row = p.locator(side === 'app' ? '[data-season-sort-row]' : '.agri-row').filter({ hasText: 'Fuji' }).first();
  show('R1', await row.evaluate((r) => {
    const c = getComputedStyle(r);
    const b = r.getBoundingClientRect();
    return {
      box: [Math.round(b.x), Math.round(b.width), Math.round(b.height)],
      pad: c.padding, font: `${c.fontSize} ${c.fontWeight} ${c.color}`, border: `${c.borderTopWidth} ${c.borderTopColor}`,
      cells: [...r.children].map((e) => { const q = e.getBoundingClientRect(); return `${Math.round(q.x - b.x)}+${Math.round(q.width)} ${getComputedStyle(e).fontSize}`; }),
    };
  }));
} finally {
  await browser.close();
}
