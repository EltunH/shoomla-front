// Gate F-B12-5 round 2: the phone menu (it renders the same sidebar rows), prototype or app, at one phone width: each
// row box, padding, icon x, the Registry chevron, «Çıxış»; page scrollWidth. Read-only.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b12/gate2-narrow-phone-menu.mjs proto|app [width]
import { chromium, openProto, openApp } from '../proto.mjs';

const side = process.argv[2];
if (!['proto', 'app'].includes(side)) throw new Error('first argument: proto or app');
const width = Number(process.argv[3] ?? 390);
const browser = await chromium.launch();
try {
  const p = side === 'proto' ? await openProto(browser, width) : await openApp(browser, '/orchards', width, 900, 'sahib@shoomla.az');
  await p.waitForTimeout(1000);
  if (side === 'proto') await p.locator('button:visible').first().click();
  else await p.locator('header button').first().click();
  await p.waitForTimeout(700);
  const out = await p.evaluate((side) => {
    const r1 = (v) => Math.round(v * 10) / 10;
    const nav = side === 'proto' ? document.querySelector('aside') : document.querySelector('[role=dialog] nav');
    const rows = side === 'proto' ? [...nav.querySelectorAll('.agri-nav')] : [...nav.querySelectorAll('a'), ...nav.querySelectorAll(':scope > button')];
    const nb = nav.getBoundingClientRect();
    return [`menu x ${r1(nb.x)} w ${r1(nb.width)} | page scrollWidth ${document.documentElement.scrollWidth} / ${document.documentElement.clientWidth}`].concat(
      rows
        .filter((r) => r.getBoundingClientRect().height > 0)
        .map((row) => {
          const b = row.getBoundingClientRect();
          const c = getComputedStyle(row);
          const icon = row.querySelector('svg, i');
          return `  «${row.innerText.trim()}» x ${r1(b.x)} w ${r1(b.width)} h ${r1(b.height)} pad ${c.padding} justify ${c.justifyContent} | icon x ${icon ? r1(icon.getBoundingClientRect().x) : '-'}`;
        }),
    );
  }, side);
  console.log(`${side} ${width} phone menu:\n  ${out.join('\n  ')}`);
} finally {
  await browser.close();
}
