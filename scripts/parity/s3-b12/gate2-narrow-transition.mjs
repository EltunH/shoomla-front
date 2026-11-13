// Gate F-B12-5 round 2: the sidebar width change in time, prototype or app: aside width, content x / width and page
// scrollWidth sampled every ~30 ms after a toggle click (collapse, then expand), plus the aside transition value.
// Read-only.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b12/gate2-narrow-transition.mjs proto|app [width ...]
import { chromium, openProto, openApp } from '../proto.mjs';

const side = process.argv[2];
if (!['proto', 'app'].includes(side)) throw new Error('first argument: proto or app');
const widths = process.argv.slice(3).map(Number);
const browser = await chromium.launch();
const sample = (p) =>
  p.evaluate(
    () =>
      new Promise((resolve) => {
        const out = [];
        const t0 = performance.now();
        const main = document.querySelector('main');
        const tick = () => {
          const a = document.querySelector('aside').getBoundingClientRect();
          const first = [...main.children].find((e) => e.getBoundingClientRect().width > 0).getBoundingClientRect();
          out.push(`${Math.round(performance.now() - t0)}ms a${Math.round(a.width)} x${Math.round(first.x)} w${Math.round(first.width)} sw${document.documentElement.scrollWidth}`);
          if (performance.now() - t0 < 320) requestAnimationFrame(tick);
          else resolve(out);
        };
        tick();
      }),
  );
try {
  for (const width of widths.length ? widths : [820, 959, 1280]) {
    const p = side === 'proto' ? await openProto(browser, width) : await openApp(browser, '/orchards', width, 900, 'sahib@shoomla.az');
    await p.waitForTimeout(1000);
    const toggle = side === 'proto' ? p.locator('header button').first() : p.locator('header button[aria-pressed]');
    const tr = await p.evaluate(() => getComputedStyle(document.querySelector('aside')).transition);
    const [, collapse] = await Promise.all([toggle.click(), sample(p)]);
    await p.waitForTimeout(500);
    const [, expand] = await Promise.all([toggle.click(), sample(p)]);
    console.log(`${side} ${width} transition «${tr}»\n  collapse: ${collapse.filter((_, i) => i % 2 === 0).join(' | ')}\n  expand: ${expand.filter((_, i) => i % 2 === 0).join(' | ')}`);
    await p.context().close();
  }
} finally {
  await browser.close();
}
