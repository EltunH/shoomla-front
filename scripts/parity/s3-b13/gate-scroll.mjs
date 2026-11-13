// Gate S3 B13a round 1 (B-21): document scroll width under «Bütün bağlar» at several widths, prototype or app, and the
// widest element past the viewport (header or main). Read-only besides the orchard switcher.
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b13/gate-scroll.mjs proto|app [login] [widths comma list]
import { chromium, openProto, openApp, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2];
const login = process.argv[3] ?? 'sahib@shoomla.az';
const widths = (process.argv[4] ?? '820,850,880,900,960,1024,1100,1128,1200,1280').split(',').map(Number);
const browser = await chromium.launch();
const read = (p) => p.evaluate(() => {
  const over = [...document.querySelectorAll('body *')]
    .filter((e) => e.offsetParent && e.getBoundingClientRect().right > innerWidth + 0.5)
    .sort((a, b) => b.getBoundingClientRect().right - a.getBoundingClientRect().right)
    .map((e) => `${e.tagName}${e.closest('header') ? '@header' : e.closest('main') ? '@main' : ''} right ${Math.round(e.getBoundingClientRect().right)} "${(e.innerText ?? '').trim().slice(0, 24)}"`);
  const head = over.filter((t) => t.includes('@header')).slice(0, 2);
  return `${document.documentElement.scrollWidth} / ${innerWidth}${over.length ? ` | ${over.length} past: ${over.slice(0, 2).join(' ; ')}` : ''}${head.length ? ` | header: ${head.join(' ; ')}` : ''}`;
});
try {
  for (const w of widths) {
    let p;
    if (side === 'proto') {
      p = await openProto(browser, w);
      await protoNav(p, w, 'Bağlar & Torpaq');
      await p.locator('header button').nth(w < 820 ? 2 : 1).click().catch(() => {});
      await p.waitForTimeout(400);
      await p.locator('header .agri-row').getByText('Bütün bağlar', { exact: true }).first().click();
      await p.waitForTimeout(900);
    } else {
      p = await openApp(browser, '/orchards', w, 900, login);
      await p.waitForTimeout(1200);
      await p.locator('header button[aria-label*=":"]').first().click();
      await p.waitForTimeout(300);
      await p.locator('[role=menuitemradio]').filter({ hasText: 'Bütün bağlar' }).click();
      await p.waitForTimeout(1500);
    }
    console.log(`${w}: ${await read(p)}`);
    await p.context().close();
  }
} finally {
  await browser.close();
}
