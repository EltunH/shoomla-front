// Gate F-B12-5 round 2: the sidebar rows DURING the width transition, prototype or app: starting collapsed, click the
// toggle and sample every animation frame for ~300 ms: aside width / scrollWidth / scrollHeight, the tallest and the
// first nav row height, and the third row's text line count. Then the same for a collapse. Read-only.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b12/gate2-narrow-expand-rows.mjs proto|app [width]
import { chromium, openProto, openApp } from '../proto.mjs';

const side = process.argv[2];
if (!['proto', 'app'].includes(side)) throw new Error('first argument: proto or app');
const width = Number(process.argv[3] ?? 900);
const browser = await chromium.launch();
const sample = (p, side) =>
  p.evaluate(
    (side) =>
      new Promise((resolve) => {
        const out = [];
        const t0 = performance.now();
        const tick = () => {
          const a = document.querySelector('aside');
          const rows = side === 'proto' ? [...a.querySelectorAll('.agri-nav')] : [...a.querySelectorAll('nav a')];
          const hs = rows.map((r) => Math.round(r.getBoundingClientRect().height));
          const row = rows[2];
          const range = document.createRange();
          range.selectNodeContents(row);
          const lines = new Set([...range.getClientRects()].filter((r) => r.width > 0 && r.height > 12).map((r) => Math.round(r.top))).size;
          out.push(`${Math.round(performance.now() - t0)}ms a${Math.round(a.getBoundingClientRect().width)} sw${a.scrollWidth} sh${a.scrollHeight} rowmax${Math.max(...hs)} row0 ${hs[0]} Əkmələr-lines ${lines}`);
          if (performance.now() - t0 < 300) requestAnimationFrame(tick);
          else resolve(out);
        };
        tick();
      }),
    side,
  );
try {
  const p = side === 'proto' ? await openProto(browser, width) : await openApp(browser, '/orchards', width, 900, 'sahib@shoomla.az');
  await p.waitForTimeout(1000);
  const toggle = side === 'proto' ? p.locator('header button').first() : p.locator('header button[aria-pressed]');
  await toggle.click();
  await p.waitForTimeout(600);
  const [, expand] = await Promise.all([toggle.click(), sample(p, side)]);
  await p.waitForTimeout(500);
  const [, collapse] = await Promise.all([toggle.click(), sample(p, side)]);
  console.log(`${side} ${width}\n  expand: ${expand.join(' | ')}\n  collapse: ${collapse.join(' | ')}`);
} finally {
  await browser.close();
}
