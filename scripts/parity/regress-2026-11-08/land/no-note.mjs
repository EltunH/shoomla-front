// Regression 2026-11-08 (land-material-note B row «a parcel without a note → no box»): counts [data-material-note]
// on seed parcels f1k1 and f2k2 (no materialNote in the seed).
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/regress-2026-11-08/land/no-note.mjs [width]
import { chromium, openApp, show } from '../../a3-sz/gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  for (const id of ['f1k1', 'f2k2']) {
    const p = await openApp(browser, width, 'sahib@shoomla.az', `/orchards/${id}`);
    await p.waitForTimeout(1500);
    show(`${width} ${id}`, await p.evaluate(() => ({
      grid: !!document.querySelector('main dl'),
      noteBoxes: document.querySelectorAll('[data-material-note]').length,
    })));
    await p.close();
  }
} finally {
  await browser.close();
}
