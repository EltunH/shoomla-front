// Gate F1 app: the first click on the party detail's sale row, layers over time (A2 of app.mjs showed none).
// Usage: node scripts/parity/fin-m/gate-f1/app-first-click.mjs [width] [hover:1|0]
import { chromium, openApp } from '../../a3-sz/gate-s1/lib.mjs';
import { layers, show } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const hover = process.argv[3] !== '0';
const browser = await chromium.launch();
try {
  const p = await openApp(browser, width, 'sahib@shoomla.az', '/finance?tab=cash');
  await p.waitForTimeout(1200);
  await p.getByRole('button', { name: /^Alacaq — kənar/ }).first().click();
  await p.waitForTimeout(600);
  await p.getByRole('button', { name: /Aaf Meyvə MMC/ }).first().click();
  await p.waitForTimeout(900);
  const item = p.locator('[role="dialog"] button[title="Sətrə klik — satışın tam detalı"]').first();
  if (hover) await item.hover();
  await item.click();
  for (const ms of [50, 200, 500, 1000, 2000]) {
    await p.waitForTimeout(ms);
    show(`after +${ms}`, await layers(p));
  }
  show('url', p.url());
  show('dialogs in DOM', await p.evaluate(() => [...document.querySelectorAll('[role="dialog"]')].map((d) => `${d.querySelector('h2')?.innerText} rects=${d.getClientRects().length} op=${getComputedStyle(d).opacity}`)));
} finally {
  await browser.close();
}
