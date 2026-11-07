// Gate A3-PR R round 2: odd counts in «Əkilən ağac sayı» on both sides after the leading-digits read (G-10 fix).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pr/gate-r/r2-qty.mjs <proto|app> [width]
import { chromium } from '@playwright/test';
import { measure, openSide, setVal, show } from './lib.mjs';

const side = process.argv[2] ?? 'app';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
try {
  const { p, entry } = await openSide(browser, side, width, 'open');
  await entry().click();
  await p.waitForTimeout(900);
  const qty = p.locator('input[type="number"]').last();
  for (const v of ['.5', '0.5', '.4', '1.', '5e-1', '-0.5', '1e1', '2e1', '1.5', '0,5', '+3']) {
    await setVal(qty, v).catch((e) => show(`Q fill «${v}» failed`, e.message.split('\n')[0]));
    const d = await measure(p);
    show(`Q «${v}»`, {
      value: await qty.inputValue(),
      errs: d.errs.map((e) => e.split(' | ')[0]),
      save: d.buttons.at(-1).match(/bg (rgb\([^)]+\))/)[1],
    });
  }
} finally {
  await browser.close();
}
