// Gate A3-PR V: touch device (pointer: coarse, P:65-72): heights of the trash icon, «İmtina», «Ləğv et», the reason
// field and its font size, on one side. Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pr/gate-v/coarse.mjs <app|proto> [width]
import { chromium } from '@playwright/test';
import { openSide, show } from './lib.mjs';

const side = process.argv[2] ?? 'app';
const width = Number(process.argv[3] ?? 390);
const real = await chromium.launch();
const browser = { newContext: (o) => real.newContext({ ...o, hasTouch: true, isMobile: true }) };
const box = (loc) =>
  loc.evaluate((e) => {
    const r = e.getBoundingClientRect();
    return `${Math.round(r.width)}x${Math.round(r.height)} font ${getComputedStyle(e).fontSize}`;
  });
try {
  const { p, entry } = await openSide(browser, side, width);
  show(`${side} coarse`, await p.evaluate(() => matchMedia('(pointer: coarse)').matches));
  show(`${side} trash`, await box(entry(0)));
  await entry(0).click();
  await p.waitForTimeout(500);
  show(`${side} İmtina`, await box(p.getByRole('button', { name: /^İmtina$/ }).last()));
  show(`${side} Ləğv et`, await box(p.getByRole('button', { name: /^Ləğv et$/ }).last()));
  show(`${side} reason`, await box(p.locator('input[placeholder^="məs. say səhv"]').last()));
} finally {
  await real.close();
}
