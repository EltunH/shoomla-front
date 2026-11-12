// Gate F-B12-2: does the land page scroll sideways at a width where the ledger grid (min 830 px) is wider than its
// panel? Reports document scrollWidth, the page's own horizontal scroll (scrollTo then scrollX), every absolutely
// positioned element inside main whose right edge passes the viewport, then the same after hiding the ledger's
// sr-only header text. Read-only (the hide is in the page, not in the repo).
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b12/gate-ledger-overflow.mjs proto|app width [farm|login]
//   proto: third argument is the farm (default «QA-SEZON»); app: the login (default sezon@shoomla.az)
import { chromium, openProto, openApp, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 1024);
if (!['proto', 'app'].includes(side)) throw new Error('first argument: proto or app');
const browser = await chromium.launch();
try {
  let p;
  if (side === 'proto') {
    p = await openProto(browser, width);
    await protoNav(p, width, 'Bağlar & Torpaq');
    await p.locator('header button').nth(1).click();
    await p.waitForTimeout(400);
    await p.locator('header .agri-row').getByText(process.argv[4] ?? 'QA-SEZON', { exact: true }).first().click();
    await p.waitForTimeout(900);
  } else {
    p = await openApp(browser, '/orchards', width, 900, process.argv[4] ?? 'sezon@shoomla.az');
    await p.waitForTimeout(1200);
  }
  const probe = () =>
    p.evaluate(() => {
      const d = document.documentElement;
      window.scrollTo(400, window.scrollY);
      const sx = window.scrollX;
      window.scrollTo(0, window.scrollY);
      const wide = [...document.querySelectorAll('body *')]
        .filter((e) => {
          const s = getComputedStyle(e);
          return (s.position === 'absolute' || s.position === 'fixed') && e.getBoundingClientRect().right > innerWidth + 0.5;
        })
        .slice(0, 8)
        .map((e) => `<${e.tagName.toLowerCase()} class="${(e.className?.baseVal ?? e.className ?? '').slice(0, 40)}"> "${e.textContent.trim().slice(0, 20)}" right ${Math.round(e.getBoundingClientRect().right)}`);
      return `doc scrollWidth ${d.scrollWidth} client ${d.clientWidth} page scrollX after scrollTo(400) ${sx}\n  ${wide.join('\n  ') || '(no absolute element past the viewport)'}`;
    });
  console.log(`${side} ${width}:\n${await probe()}`);
  const hidden = await p.evaluate(() => {
    const els = [...document.querySelectorAll('[role="columnheader"] .sr-only')];
    els.forEach((e) => (e.style.display = 'none'));
    return els.length;
  });
  if (hidden) console.log(`after hiding ${hidden} sr-only header span(s):\n${await probe()}`);
} finally {
  await browser.close();
}
