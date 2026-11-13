// Gate S3 B13b round 1: entries into the kvartal detail from other modules under «Bütün bağlar» (prototype P:16710
// Əkmələr «Bağlar & Torpaq›», P:13794 Ziyan detail). App: the plantings panel link «Bağlar & Torpaqda cərgə-cərgə aç ›».
// Usage: node scripts/parity/s3-b13/gate-b13b-entries.mjs [width] [login]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const login = process.argv[3] ?? 'sahib@shoomla.az';
const browser = await chromium.launch();
const go = (p, path) => p.evaluate((u) => { history.pushState({}, '', u); dispatchEvent(new PopStateEvent('popstate')); }, path);
try {
  const p = await openApp(browser, '/orchards', width, 900, login);
  await p.waitForTimeout(1000);
  await p.locator('header button[aria-label*=":"]').first().click();
  await p.waitForTimeout(500);
  await p.locator('[role=menuitemradio]').filter({ hasText: 'Bütün bağlar' }).first().click();
  await p.waitForTimeout(1000);
  for (const path of ['/plantings?parcel=f2k1', '/plantings?parcel=f1k1', '/plantings']) {
    await go(p, path);
    await p.waitForTimeout(1800);
    const link = p.locator('main a', { hasText: 'Bağlar & Torpaqda cərgə-cərgə aç' });
    // The panel opens on a parcel row click; then its first row (row map) may be needed.
    if (!(await link.count())) {
      const row = p.locator('main').getByText(/1-ci parsel|1-ci kvartal/).locator('visible=true').first();
      if (await row.count()) { await row.click(); await p.waitForTimeout(1200); }
      const rowBtn = p.locator('main section li > button').first();
      if (!(await link.count()) && await rowBtn.count()) { await rowBtn.click(); await p.waitForTimeout(800); }
    }
    const head = (await p.locator('main').innerText()).split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 8).join(' | ');
    console.log(`${path}: links ${await link.count()} | ${head.slice(0, 220)}`);
    if (await link.count()) {
      await link.first().click();
      await p.waitForTimeout(1800);
      const main = (await p.locator('main').innerText()).split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 14).join(' | ');
      console.log(`  → ${new URL(p.url()).pathname} | ${main.slice(0, 320)}`);
      break;
    }
  }
} finally {
  await browser.close();
}
