// Gate S3 B13a round 1 (B-12, I-22, I-23): under «Bütün bağlar» open the first paging group, click a row / card link,
// print what the detail URL shows, then browser Back: is the list (and the opened group) still there? Read-only.
// Usage: node scripts/parity/s3-b13/gate-app-rowclick.mjs [width] [login] [row text]
//   row text: the visible label to click (default «1-ci parsel», the first row of the second orchard for sahib@)
import { chromium, openApp } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const login = process.argv[3] ?? 'sahib@shoomla.az';
const rowText = process.argv[4] ?? '1-ci parsel';
const browser = await chromium.launch();
const main = (p) => p.evaluate(() => document.querySelector('main').innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 18).join(' | '));
try {
  const p = await openApp(browser, '/orchards', width, 900, login);
  await p.waitForTimeout(1200);
  await p.locator('header button[aria-label*=":"]').first().click();
  await p.waitForTimeout(300);
  await p.locator('[role=menuitemradio]').filter({ hasText: 'Bütün bağlar' }).click();
  await p.waitForTimeout(1500);
  const more = p.locator('main button:visible').filter({ hasText: /^(Göstər|Daha)/ });
  if (await more.count()) { console.log(`open group «${await more.first().innerText()}»`); await more.first().click(); await p.waitForTimeout(500); }
  const link = p.locator('main a:visible').filter({ hasText: rowText }).first();
  console.log(`click «${rowText}» → href ${await link.getAttribute('href')}`);
  await link.click();
  await p.waitForTimeout(1500);
  console.log(`detail ${new URL(p.url()).pathname}: ${await main(p)}`);
  await p.goBack();
  await p.waitForTimeout(1500);
  console.log(`back ${new URL(p.url()).pathname}: ${(await main(p)).slice(0, 400)}`);
  console.log(`paging buttons after back: ${JSON.stringify(await more.allInnerTexts())}`);
} finally {
  await browser.close();
}
