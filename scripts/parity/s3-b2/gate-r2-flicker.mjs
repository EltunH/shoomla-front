// S3 B2 gate round 2: with the normal mock latency (no artificial delay), how long the ÖD strip is missing and how far
// the table moves after a chip switch and after a search (side effect of the G-3 fix: no previous summary answer).
// Usage: node scripts/parity/s3-b2/gate-r2-flicker.mjs [width]
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width, height: 900 } });
const p = await context.newPage();
await p.goto('http://localhost:5173/finance?tab=cash');
await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
await p.getByLabel('Parol').fill('demo1234');
await p.getByRole('button', { name: 'Daxil ol' }).click();
await p.waitForLoadState('networkidle');
await p.waitForTimeout(1200);

// Records every frame: strip present?, table top. Returns the gaps (ms) and the top values seen.
const watch = () =>
  p.evaluate(() => {
    window.__w = { frames: [], stop: false };
    const t0 = performance.now();
    const tick = () => {
      const s = [...document.querySelectorAll('main p span')].some((e) => /^Cəmi (alınan|verilən):/.test(e.textContent.trim()));
      const wrap = document.querySelector('main table')?.parentElement;
      window.__w.frames.push([Math.round(performance.now() - t0), s, wrap ? Math.round(wrap.getBoundingClientRect().top + scrollY) : null]);
      if (!window.__w.stop) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
const result = () =>
  p.evaluate(() => {
    window.__w.stop = true;
    const f = window.__w.frames;
    const missing = f.filter((x) => !x[1]);
    return {
      frames: f.length,
      stripMissingFrom: missing[0]?.[0] ?? null,
      stripMissingTo: missing.at(-1)?.[0] ?? null,
      tops: [...new Set(f.map((x) => x[2]))],
    };
  });
const chip = (name) => p.getByRole('button', { name, exact: true }).click();

await chip('ÖD — alınan'); await p.waitForTimeout(1500);
await watch(); await chip('ÖD — verilən'); await p.waitForTimeout(1500);
show('switch in→out (first time)', await result());
await watch(); await p.getByPlaceholder('hərəkətlərdə axtar…').fill('ÖD'); await p.waitForTimeout(1500);
show('search «ÖD»', await result());
await watch(); await p.getByPlaceholder('hərəkətlərdə axtar…').fill('ÖD-0'); await p.waitForTimeout(1500);
show('search «ÖD-0»', await result());
await watch(); await chip('ÖD — alınan'); await p.waitForTimeout(1500);
show('switch out→in (cached in, other search)', await result());
await browser.close();
