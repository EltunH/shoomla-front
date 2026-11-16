// Gate term-f2 round 2, G-5: at 1280 the phone back button «‹ T siyahısı» stays hidden (md:hidden), panel open.
// Usage: node scripts/parity/gate-term-f2/r2-back-1280.mjs
import { APP_URL, chromium } from '../proto.mjs';

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
await context.addInitScript(() =>
  localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: 'f1' }, version: 1 })));
const page = await context.newPage();
await page.goto(`${APP_URL}/plantings?parcel=f1k1`);
await page.locator('input[type="email"], input[autocomplete="username"]').first().fill('sahib@shoomla.az');
await page.locator('input[type="password"]').fill('demo1234');
await page.locator('button[type="submit"]').click();
await page.locator('main h1').first().waitFor();
await page.waitForLoadState('networkidle');
await page.locator('main section[aria-label] h2', { hasText: /1-ci kvartal/ }).first().waitFor();
console.log(JSON.stringify(await page.evaluate(() =>
  [...document.querySelectorAll('main button')].filter((b) => b.textContent.trim().startsWith('‹')).map((b) => ({
    text: b.textContent.trim(), display: getComputedStyle(b).display, width: b.getBoundingClientRect().width,
  })))));
await browser.close();
