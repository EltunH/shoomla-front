// Gate A3-PR R: measure the replant card on one side, one width, one state, with and without both errors.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pr/gate-r/measure.mjs <proto|app> <width> <open|blocked>
import { chromium } from '@playwright/test';
import { measure, openSide, setVal, show } from './lib.mjs';

const [side = 'app', w = '1280', state = 'open'] = process.argv.slice(2);
const width = Number(w);
const browser = await chromium.launch();
try {
  const { p, entry } = await openSide(browser, side, width, state);
  await entry().click();
  await p.waitForTimeout(800);
  show('M1 card', await measure(p));
  if (state === 'open') {
    const max = Number((await p.locator('input[type="number"]').last().inputValue()) || 0);
    await setVal(p.locator('input[type="number"]').last(), String(max + 1));
    await setVal(p.locator('input[type="date"]').last(), '2099-01-01');
    show('M2 both errors', await measure(p));
    // Hover on the grey save and on İmtina.
    const btns = p.locator('button', { hasText: /^(İmtina|Əkildi qeyd et)$/ });
    for (const name of ['Əkildi qeyd et', 'İmtina']) {
      const b = p.locator('button', { hasText: new RegExp(`^${name}$`) }).last();
      await b.hover();
      await p.waitForTimeout(250);
      show(`M3 hover ${name}`, await b.evaluate((e) => `${getComputedStyle(e).backgroundColor} ${getComputedStyle(e).filter} ${getComputedStyle(e).cursor}`));
    }
    await setVal(p.locator('input[type="number"]').last(), String(max));
    await setVal(p.locator('input[type="date"]').last(), '2026-11-01');
    const save = p.locator('button', { hasText: /^Əkildi qeyd et$/ }).last();
    await save.hover();
    await p.waitForTimeout(250);
    show('M3 hover green save', await save.evaluate((e) => `${getComputedStyle(e).backgroundColor} ${getComputedStyle(e).filter} ${getComputedStyle(e).cursor}`));
    void btns;
  } else {
    const b = p.locator('button', { hasText: /^Yeri doldurulub — işarələ$/ }).last();
    await b.hover();
    await p.waitForTimeout(250);
    show('M3 hover fill', await b.evaluate((e) => `${getComputedStyle(e).backgroundColor} ${getComputedStyle(e).filter} ${getComputedStyle(e).cursor}`));
  }
} finally {
  await browser.close();
}
