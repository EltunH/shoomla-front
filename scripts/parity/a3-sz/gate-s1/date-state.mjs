// Gate A3-SZ S1: «Son tarix» input look when focused, blurred, and with each date error (blurred).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-sz/gate-s1/date-state.mjs [proto|app]
import { chromium, open, openClose, show } from './lib.mjs';

const side = process.argv[2] ?? 'proto';
const browser = await chromium.launch();
const look = (loc) => loc.evaluate((e) => { const c = getComputedStyle(e); return `border ${c.borderTopColor} bg ${c.backgroundColor} outline ${c.outlineStyle} ${c.outlineColor} shadow ${c.boxShadow}`; });
try {
  const p = await open(browser, side, 1280);
  await openClose(p);
  const date = p.locator('input[type="date"]').last();
  await date.focus();
  show('focused', await look(date));
  for (const v of ['2099-01-01', '2000-01-01', '']) {
    await date.fill(v);
    await p.locator('body').evaluate(() => document.activeElement?.blur());
    await p.waitForTimeout(400);
    show(`blurred «${v}»`, await look(date));
  }
  await date.fill('2026-11-06');
  await p.locator('body').evaluate(() => document.activeElement?.blur());
  await p.waitForTimeout(300);
  show('blurred valid', await look(date));
  const ta = p.locator('textarea').last();
  await ta.focus();
  show('textarea focused', await look(ta));
} finally {
  await browser.close();
}
