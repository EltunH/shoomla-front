// Gate A3-PR R: what the app lists after a replant of 25 on Fuji (I-11 «the new planting is listed»), and after the mark.
// Usage: node scripts/parity/a3-pr/gate-r/after-save.mjs [width]
import { chromium } from '@playwright/test';
import { openSide, setVal, show } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const panelText = (p) =>
  p.evaluate(() => {
    const region = [...document.querySelectorAll('section[aria-label]')].at(-1);
    return region ? region.innerText.split('\n').map((t) => t.trim()).filter(Boolean) : null;
  });
try {
  const { p, entry } = await openSide(browser, 'app', width, 'open');
  await p.goto('http://localhost:5173/plantings?parcel=f1k1');
  await p.waitForTimeout(1500);
  show('S0 panel before', await panelText(p));
  await p.goto('http://localhost:5173/plantings?parcel=f1k1&tab=history');
  await p.waitForTimeout(1500);
  await entry().click();
  await p.waitForTimeout(800);
  await setVal(p.locator('input[type="number"]').last(), '25');
  await setVal(p.locator('input[type="date"]').last(), '2026-11-01');
  await p.locator('button', { hasText: /^Əkildi qeyd et$/ }).last().click();
  await p.waitForTimeout(1500);
  show('S1 history after save', await panelText(p));
  // Back to the plantings tab of the same panel (client-side, the MSW state stays).
  await p.getByRole('button', { name: /^Sortlar$/ }).first().click();
  await p.waitForTimeout(1500);
  show('S2 panel after save', await panelText(p));
} finally {
  await browser.close();
}
