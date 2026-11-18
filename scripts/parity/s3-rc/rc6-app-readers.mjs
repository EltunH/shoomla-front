// Group RC slice RC6 readers, app side: the screens that read the material catalogue after RC6 widened its rows and
// seeded two f1 materials (Əlcək, Mis kuporosu off): the stock list (names, the minimum flag) and the purchase picker.
// Usage: node scripts/parity/s3-rc/rc6-app-readers.mjs [width=1280]
//   (outputs saved by the caller as out/rc6-app-readers-{width}.txt)
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const p = await openApp(browser, '/materials', width, 900, 'sahib@shoomla.az');
  await p.waitForTimeout(1500);
  show('S stock list text with the RC6 names', await p.evaluate(() => {
    const text = document.querySelector('main').innerText;
    return ['Əlcək', 'Mis kuporosu', 'Topaz 100 EC', 'Anker'].map((name) => `${name}: ${text.includes(name)}`);
  }));
  show('S horizontal scroll', await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth));
  await p.locator('main').getByRole('button', { name: 'Alış', exact: true }).first().click();
  await p.waitForTimeout(800);
  const dialog = p.locator('[role="dialog"]').last();
  await dialog.getByLabel(/^Material/).first().click();
  await p.waitForTimeout(400);
  show('S purchase options', await p.evaluate(() => [...document.querySelectorAll('[role="listbox"] [role="option"]')].map((o) => o.textContent)));
} finally {
  await browser.close();
}
