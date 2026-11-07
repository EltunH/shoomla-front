// Gate A3-PR V: trash icons and the open void card on both sides, measured.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pr/gate-v/measure.mjs <app|proto> [width]
import { chromium } from '@playwright/test';
import { openSide, measure, trashes, show } from './lib.mjs';

const side = process.argv[2] ?? 'app';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
try {
  const { p, entry } = await openSide(browser, side, width);
  show(`${side} ${width} trash`, await trashes(p));
  await entry(0).hover();
  await p.waitForTimeout(200);
  show(`${side} ${width} trash hover bg`, await entry(0).evaluate((b) => getComputedStyle(b).backgroundColor));
  await entry(0).click();
  await p.waitForTimeout(600);
  show(`${side} ${width} card`, await measure(p));
  const submit = p.getByRole('button', { name: /^Ləğv et$/ }).last();
  await submit.hover();
  await p.waitForTimeout(200);
  show(`${side} ${width} Ləğv et hover`, await submit.evaluate((b) => `${getComputedStyle(b).backgroundColor} ${getComputedStyle(b).cursor}`));
  const cancel = p.getByRole('button', { name: /^İmtina$/ }).last();
  await cancel.hover();
  await p.waitForTimeout(200);
  show(`${side} ${width} İmtina hover`, await cancel.evaluate((b) => `${getComputedStyle(b).backgroundColor} ${getComputedStyle(b).cursor}`));
  // Focus of the reason field.
  const input = p.locator('input[placeholder^="məs. say səhv"]').last();
  await input.focus();
  await p.waitForTimeout(150);
  show(`${side} ${width} input focus`, await input.evaluate((i) => { const c = getComputedStyle(i); return `border ${c.borderTopColor} outline ${c.outlineStyle} ${c.outlineColor} ${c.outlineWidth} shadow ${c.boxShadow}`; }));
  // Tab order from the input.
  const order = [];
  for (let i = 0; i < 4; i++) {
    await p.keyboard.press('Tab');
    order.push(await p.evaluate(() => { const a = document.activeElement; return `${a.tagName.toLowerCase()} ${(a.innerText || a.value || a.getAttribute('aria-label') || '').trim().slice(0, 25)}`; }));
  }
  show(`${side} ${width} tab order from input`, order);
} finally {
  await browser.close();
}
