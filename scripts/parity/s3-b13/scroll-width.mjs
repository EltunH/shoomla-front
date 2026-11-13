// S3 B13a: document scroll width of the app's land list at one width, one orchard against «Bütün bağlar», and the
// elements whose right edge passes the viewport (who widens the page). Read-only.
// Usage: node scripts/parity/s3-b13/scroll-width.mjs [width] [login]
import { chromium, openApp } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 820);
const login = process.argv[3] ?? 'teskilat@shoomla.az';
const browser = await chromium.launch();
const read = (p) => p.evaluate(() => {
  const over = [...document.querySelectorAll('body *')]
    .filter((e) => e.offsetParent && e.getBoundingClientRect().right > innerWidth + 0.5)
    .map((e) => `${e.tagName}.${String(e.className).slice(0, 40)} right ${Math.round(e.getBoundingClientRect().right)} in ${e.closest('header') ? 'header' : e.closest('main') ? 'main' : 'other'}`);
  return { scroll: `${document.documentElement.scrollWidth} / ${innerWidth}`, over: over.slice(0, 6) };
});
try {
  const p = await openApp(browser, '/orchards', width, 900, login);
  await p.waitForTimeout(1500);
  console.log('one orchard', JSON.stringify(await read(p), null, 1));
  await p.locator('header button').filter({ hasText: /Bağ/ }).first().click();
  await p.waitForTimeout(400);
  await p.getByText('Bütün bağlar', { exact: true }).last().click();
  await p.waitForTimeout(1500);
  console.log('all orchards', JSON.stringify(await read(p), null, 1));
} finally {
  await browser.close();
}
