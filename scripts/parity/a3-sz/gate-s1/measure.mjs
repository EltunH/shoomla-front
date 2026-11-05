// Gate A3-SZ S1: every element of «Sezonu bağla» with computed styles, on open and with each date error / reason.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-sz/gate-s1/measure.mjs [proto|app] [width] [pending]
import { chromium, open, openClose, read, show } from './lib.mjs';
import { pendingWork } from './lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
try {
  const p = await open(browser, side, width, { mutate: process.argv[4] === 'pending' ? pendingWork : undefined });
  await openClose(p);
  await p.waitForTimeout(500);
  const d = await read(p);
  for (const [k, v] of Object.entries(d)) show(k, v);
  await p.locator('input[type="date"]').last().fill('2000-01-01');
  await p.waitForTimeout(600);
  const e = await read(p);
  show('err 2000', e.err);
  show('rows 2000', e.rows.map((r) => r.text));
  await p.screenshot({ path: `scripts/parity/a3-sz/gate-s1/shot-${side}-${width}.png`, fullPage: false });
} finally {
  await browser.close();
}
