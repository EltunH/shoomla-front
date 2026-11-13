// Gate F-B12-5 round 1: app only. Collapse the desktop sidebar at one width, reload, and read the aside width and the
// stored nav state; then open at a phone width in the same context and come back. Read-only on the repo.
// Usage: node scripts/parity/s3-b12/gate-narrow-collapse-reload.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 900);
const browser = await chromium.launch();
try {
  const p = await openApp(browser, '/orchards', width, 900, 'sahib@shoomla.az');
  await p.waitForTimeout(1000);
  const asideW = () => p.evaluate(() => Math.round(document.querySelector('aside').getBoundingClientRect().width));
  await p.locator('header button[aria-pressed]').click();
  await p.waitForTimeout(400);
  console.log(`after click: aside ${await asideW()} | shoomla.nav ${await p.evaluate(() => localStorage.getItem('shoomla.nav'))}`);
  await p.reload();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1200);
  console.log(`after reload: aside ${await asideW()}`);
  await p.setViewportSize({ width: 390, height: 900 });
  await p.waitForTimeout(500);
  await p.setViewportSize({ width, height: 900 });
  await p.waitForTimeout(500);
  console.log(`after 390 and back: aside ${await asideW()}`);
} finally {
  await browser.close();
}
