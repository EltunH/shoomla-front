// Gate S3 B14b round 1: app scroll position after a hit click, first visit of the detail (not cached) and second visit
// (cached), with the document height while the detail loads. Compare gate-proto.mjs P1 (prototype keeps scrollY).
// Usage: node gate-app-scroll.mjs [width]
import { chromium, openApp } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();
const at = (p) => p.evaluate(() => `${location.pathname} scrollY ${Math.round(scrollY)} docH ${document.documentElement.scrollHeight} innerH ${innerHeight}`);
const hit = (p, text) => p.locator('#land-sort-finder ul > li > *').filter({ hasText: text }).first();

try {
  const p = await openApp(browser, '/orchards', width, 900, 'sahib@shoomla.az');
  await p.waitForTimeout(1500);
  const farmBtn = p.locator('header button[aria-label*=":"]').first();
  await farmBtn.click(); await p.waitForTimeout(500);
  await p.locator('[role=menuitemradio]').filter({ hasText: 'Quba' }).first().click(); await p.waitForTimeout(1500);
  await p.locator('main button:visible').filter({ hasText: /^Filtr/ }).first().click(); await p.waitForTimeout(600);
  await p.locator('#land-sort-finder button[aria-pressed]').filter({ hasText: /^Fuji$/ }).click(); await p.waitForTimeout(600);
  for (const [label, text] of [['first visit f1k3', 'Alma bağı · 3-cü kvartal'], ['first visit f1k1', 'Alma bağı · 1-ci kvartal'], ['second visit f1k3', 'Alma bağı · 3-cü kvartal']]) {
    await p.evaluate(() => window.scrollTo(0, 120)); await p.waitForTimeout(300);
    const before = await at(p);
    await hit(p, text).click();
    await p.waitForTimeout(30);
    const early = await at(p);
    await p.waitForTimeout(1500);
    show(label, { before, early, after: await at(p) });
  }
} finally {
  await browser.close();
}
