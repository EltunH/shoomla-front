// Gate A3-PR R round 2 (app): «Cərgə xəritəsi» of Alma «1-ci kvartal» rows 58-64 before and after a replant of 140 on
// the Fuji loss (rows 60-62), to see what the row map says about the places the mock's replant-check calls taken.
// Usage: node scripts/parity/a3-pr/gate-r/r2-rowmap.mjs
import { chromium } from '@playwright/test';
import { openSide, setVal, show } from './lib.mjs';

const browser = await chromium.launch();
const rowMap = async (p) => {
  await p.getByRole('button', { name: /^Cərgə xəritəsi$/ }).first().click();
  await p.waitForTimeout(1200);
  return p.evaluate(() => {
    const region = [...document.querySelectorAll('section[aria-label]')].at(-1);
    const out = [];
    for (const e of region.querySelectorAll('*')) {
      const t = (e.getAttribute('title') || e.getAttribute('aria-label') || '').trim();
      if (/(^|\D)(5[89]|6[0-4])(\D|$)/.test(t) && /cərgə|Cərgə/.test(t)) out.push(t.replace(/\s+/g, ' '));
    }
    return [...new Set(out)].slice(0, 20);
  });
};
try {
  const { p, entry } = await openSide(browser, 'app', 1280, 'open');
  show('before', await rowMap(p));
  await p.getByRole('button', { name: /^Tarixçə$/ }).first().click();
  await p.waitForTimeout(1000);
  await entry().click();
  await p.waitForTimeout(900);
  await setVal(p.locator('input[type="number"]').last(), '140');
  await p.locator('button', { hasText: /^Əkildi qeyd et$/ }).last().click();
  await p.waitForTimeout(1500);
  show('after 140', await rowMap(p));
} finally {
  await browser.close();
}
