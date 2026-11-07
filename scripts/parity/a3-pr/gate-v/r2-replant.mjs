// Gate A3-PR V round 2 (app): the history loss lines and their «Yenidən əkin» / trash buttons before and after a void
// of Fuji's loss, and the Tarixçə planting rows. Usage: node scripts/parity/a3-pr/gate-v/r2-replant.mjs [width]
import { chromium } from '@playwright/test';
import { openSide, setVal, show, TRASH } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const lines = (p) =>
  p.evaluate((t) => [...document.querySelectorAll('li')]
    .filter((li) => /ağac · /.test(li.innerText) && !li.querySelector('li'))
    .map((li) => `${li.innerText.replace(/\s+/g, ' ')} | trash ${li.querySelectorAll(`button[title="${t}"]`).length}`), TRASH);
const rows = (p) =>
  p.evaluate(() => [...document.querySelectorAll('section li')].filter((li) => li.querySelector('li')).map((li) => li.innerText.replace(/\s+/g, ' ').slice(0, 90)));
try {
  const { p, entry } = await openSide(browser, 'app', width);
  show('B lines', await lines(p));
  show('B rows', await rows(p));
  await entry(0).click();
  await p.waitForTimeout(400);
  await setVal(p.locator('input[placeholder^="məs. say səhv"]'), 'say səhv yazılıb');
  await p.getByRole('button', { name: /^Ləğv et$/ }).click();
  await p.waitForTimeout(1500);
  show('A lines', await lines(p));
  show('A rows', await rows(p));
  show('A replant buttons', await p.getByRole('button', { name: 'Yenidən əkin' }).count());
} finally {
  await browser.close();
}
