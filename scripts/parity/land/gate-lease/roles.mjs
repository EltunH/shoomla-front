// Gate LND-04 round 1: the kvartal «İcarə şərtləri» value and the expiry notice of f1k3 for every demo role (app).
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/land/gate-lease/roles.mjs [width]
import { chromium, openApp } from '../../a3-sz/gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  for (const who of ['sahib', 'muhasib', 'menecer', 'aqronom', 'operator', 'baxis']) {
    try {
      const p = await openApp(browser, width, `${who}@shoomla.az`, '/orchards/f1k3');
      await p.waitForTimeout(1500);
      const r = await p.evaluate(() => {
        const t = (document.querySelector('main')?.innerText ?? '').split('\n').map((l) => l.trim());
        return { url: location.pathname, term: t.find((l) => l.includes('müqavilə:')) ?? null, notice: t.find((l) => /^İcarə müqavil/.test(l)) ?? null, h1: document.querySelector('main h1, main h2')?.innerText ?? null };
      });
      console.log(`${who}: ${JSON.stringify(r)}`);
      await p.context().close();
    } catch (e) {
      console.log(`${who}: FAILED ${String(e).slice(0, 160)}`);
    }
  }
} finally {
  await browser.close();
}
