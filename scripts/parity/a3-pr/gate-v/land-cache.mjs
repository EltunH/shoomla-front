// Gate A3-PR V (app): does the land screen (/orchards) show the live count back after a void without a reload?
// Opens /orchards first (fills its cache), voids Fuji 150 on f1k1, goes back by client navigation, then compares with
// the plantings KPI. Usage: node scripts/parity/a3-pr/gate-v/land-cache.mjs [width]
import { chromium } from '@playwright/test';
import { openSide, setVal, show } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const main = (p) => p.evaluate(() => document.querySelector('main')?.innerText.replace(/\s+/g, ' ') ?? '');
const nav = (p, u) => p.evaluate((url) => { history.pushState({}, '', url); dispatchEvent(new PopStateEvent('popstate')); }, u);
try {
  const { p, entry } = await openSide(browser, 'app', width);
  await nav(p, '/orchards');
  await p.waitForTimeout(1500);
  const before = await main(p);
  show('L0 orchards before (numbers with ağac)', [...new Set(before.match(/[\d  ]+ ağac/g) ?? [])].slice(0, 12));
  await nav(p, '/plantings?parcel=f1k1&tab=history');
  await p.waitForTimeout(1500);
  await entry(0).click();
  await p.waitForTimeout(400);
  await setVal(p.locator('input[placeholder^="məs. say səhv"]'), 'say səhv yazılıb');
  await p.getByRole('button', { name: /^Ləğv et$/ }).click();
  await p.waitForTimeout(1200);
  await nav(p, '/orchards');
  await p.waitForTimeout(1500);
  const after = await main(p);
  show('L1 orchards after void, no reload', [...new Set(after.match(/[\d  ]+ ağac/g) ?? [])].slice(0, 12));
  show('L1 changed', before !== after);
} finally {
  await browser.close();
}
