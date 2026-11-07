// Gate A3-PR V (app): a loss marked «yeri doldurulub» loses its trash icon (P:723 `!L.filledBy`). Rozblov on f1k1 is
// the blocked replant, so «Yeri doldurulub — işarələ» fills it. Usage: node scripts/parity/a3-pr/gate-v/filled.mjs [width]
import { chromium } from '@playwright/test';
import { openSide, show, TRASH } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const lines = (p) =>
  p.evaluate((t) => [...document.querySelectorAll('li')].filter((li) => /ağac · /.test(li.innerText) && !li.querySelector('li')).map((li) => `${li.innerText.replace(/\s+/g, ' ')} | trash ${li.querySelectorAll(`button[title="${t}"]`).length}`), TRASH);
try {
  const { p } = await openSide(browser, 'app', width);
  await p.getByRole('button', { name: /^Yenidən əkin$/ }).nth(1).click();
  await p.waitForTimeout(900);
  await p.getByRole('button', { name: /^Yeri doldurulub — işarələ$/ }).click();
  await p.waitForTimeout(1200);
  show('F lines after fill', await lines(p));
} finally {
  await browser.close();
}
