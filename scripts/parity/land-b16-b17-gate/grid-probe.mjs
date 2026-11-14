// Gate land-b16-b17: the kvartal detail grid rows at 1280 with and without a picked row (rows card height vs the left
// column). Usage: node scripts/parity/land-b16-b17-gate/grid-probe.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const probe = (p) =>
  p.evaluate(() => {
    const g = document.querySelector('[data-testid="row-line"]').closest('.grid');
    const c = getComputedStyle(g);
    return `rows ${c.gridTemplateRows} | ${[...g.children].map((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.y)}..${Math.round(r.bottom)} (${Math.round(r.height)})`; }).join(' ; ')}`;
  });
for (const [email, path] of [
  ['sahib@shoomla.az', '/orchards/f1k1'],
  ['sahib@shoomla.az', '/orchards/f1k1?row=1'],
  ['sahib@shoomla.az', '/orchards/f1k2'],
  ['sezon@shoomla.az', '/orchards/f4k1'],
  ['sezon@shoomla.az', '/orchards/f4k1?row=17'],
]) {
  const p = await openApp(browser, path, width, 900, email);
  await p.getByTestId('row-line').first().waitFor();
  await p.waitForTimeout(1200);
  console.log(`${path}: ${await probe(p)}`);
  await p.context().close();
}
await browser.close();
