// Gate F-B12-5 round 2: what the «phone menu» click of the saved app-side scripts hits at a narrow desktop width:
// `getByRole('button', { name: /menyu|Menu|naviq/i }).first()` (scripts/parity/s3-b10/gate-mirror-r2-app.mjs:20,
// scripts/parity/s3-b11/gate-money-app-flow.mjs:21): its label, then the aside width after the click. Read-only.
// Usage: node scripts/parity/s3-b12/gate2-narrow-menu-click.mjs [width ...]
import { chromium, openApp } from '../proto.mjs';

const widths = process.argv.slice(2).map(Number);
const browser = await chromium.launch();
try {
  for (const width of widths.length ? widths : [900]) {
    const p = await openApp(browser, '/orchards', width, 900, 'sahib@shoomla.az');
    await p.waitForTimeout(1000);
    const btn = p.getByRole('button', { name: /menyu|Menu|naviq/i }).first();
    const label = await btn.getAttribute('aria-label');
    await btn.click();
    await p.waitForTimeout(500);
    const aside = await p.evaluate(() => Math.round(document.querySelector('aside').getBoundingClientRect().width));
    const dialog = await p.locator('[role=dialog]').count();
    console.log(`app ${width}: clicked «${label}» | aside ${aside} | dialog open ${dialog}`);
    await p.context().close();
  }
} finally {
  await browser.close();
}
