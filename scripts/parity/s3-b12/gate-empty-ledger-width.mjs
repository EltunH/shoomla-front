// Gate F-B12-1 round 1: the desktop ledger box at mid widths, prototype (owner data) or app: the box width, its content
// width (scrollWidth), whether it scrolls, and the right edge of the last visible header text against the box. Empty
// orchard («Test» / yeni@) and a filled one («Quba Bağı» / sahib@). Read-only.
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b12/gate-empty-ledger-width.mjs proto|app width [farm|login]
import { chromium, openProto, openApp, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 1000);
if (!['proto', 'app'].includes(side)) throw new Error('first argument: proto or app');
const browser = await chromium.launch();

try {
  let p;
  if (side === 'proto') {
    p = await openProto(browser, width);
    await protoNav(p, width, 'Bağlar & Torpaq');
    await p.locator('header button').nth(1).click();
    await p.waitForTimeout(400);
    await p.locator('header .agri-row').getByText(process.argv[4] ?? 'Test', { exact: true }).first().click();
    await p.waitForTimeout(900);
  } else {
    p = await openApp(browser, '/orchards', width, 900, process.argv[4] ?? 'yeni@shoomla.az');
    await p.waitForTimeout(1500);
  }
  const out = await p.evaluate(() => {
    const leaf = [...document.querySelectorAll('main *')].find(
      (e) => e.children.length === 0 && /^suvarma$/i.test(e.textContent.trim()) && e.offsetParent,
    );
    if (!leaf) return null;
    let box = leaf.parentElement;
    while (box && getComputedStyle(box).borderTopLeftRadius !== '14px') box = box.parentElement;
    if (!box) return 'no box';
    const r = box.getBoundingClientRect();
    const scroller = [box, ...box.querySelectorAll('*')].find((e) => e.scrollWidth > e.clientWidth + 1 && ['auto', 'scroll'].includes(getComputedStyle(e).overflowX));
    const lr = leaf.getBoundingClientRect();
    return {
      main: Math.round(document.querySelector('main').getBoundingClientRect().width),
      box: [Math.round(r.x), Math.round(r.width)],
      boxOverflow: getComputedStyle(box).overflowX,
      contentW: Math.max(...[...box.querySelectorAll('*')].map((e) => e.getBoundingClientRect().right)) - r.x,
      scroller: scroller ? [scroller.tagName, scroller.scrollWidth, scroller.clientWidth] : null,
      suvarma: [Math.round(lr.x), Math.round(lr.right)],
      boxRight: Math.round(r.right),
      pageScrollX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  console.log(`${side} ${width} ${process.argv[4] ?? ''}: ${JSON.stringify(out)}`);
} finally {
  await browser.close();
}
