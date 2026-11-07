// Gate A3-PR V: hover look of the trash icon, «İmtina» and «Ləğv et» (background, filter, colour) on one side.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pr/gate-v/hover.mjs <app|proto> [width]
import { chromium } from '@playwright/test';
import { openSide, show } from './lib.mjs';

const side = process.argv[2] ?? 'app';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
const look = (loc) =>
  loc.evaluate((b) => {
    const c = getComputedStyle(b);
    const i = b.querySelector('svg, i');
    return `bg ${c.backgroundColor} filter ${c.filter} border ${c.borderTopColor} fg ${c.color}${i ? ` icon ${getComputedStyle(i).color}` : ''}`;
  });
try {
  const { p, entry } = await openSide(browser, side, width);
  await p.mouse.move(1, 1);
  show(`${side} trash rest`, await look(entry(0)));
  await entry(0).hover();
  await p.waitForTimeout(300);
  show(`${side} trash hover`, await look(entry(0)));
  await entry(0).click();
  await p.waitForTimeout(500);
  for (const name of ['İmtina', 'Ləğv et']) {
    const b = p.getByRole('button', { name: new RegExp(`^${name}$`) }).last();
    await p.mouse.move(1, 1);
    await p.waitForTimeout(200);
    show(`${side} ${name} rest`, await look(b));
    await b.hover();
    await p.waitForTimeout(300);
    show(`${side} ${name} hover`, await look(b));
  }
} finally {
  await browser.close();
}
