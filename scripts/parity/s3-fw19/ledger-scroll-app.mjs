// S3 FW-19 group, owner Q104 b: the land ledger scroll box in the app at one or more widths: the box overflow and
// widths, the table and header row widths, the last header cell after scrolling the box to its end, the document
// scroll width. Read-only.
// Usage: node scripts/parity/s3-fw19/ledger-scroll-app.mjs [login] [widths ...]
import { chromium, openApp } from '../proto.mjs';

const login = process.argv[2] ?? 'sahib@shoomla.az';
const widths = process.argv.slice(3).length ? process.argv.slice(3).map(Number) : [820, 900, 1024, 1127, 1128, 1280];
const browser = await chromium.launch();
try {
  for (const width of widths) {
    const p = await openApp(browser, '/orchards', width, 900, login);
    await p.waitForTimeout(2500);
    const out = await p.evaluate(() => {
      const table = document.querySelector('main [role=table]');
      if (!table || !table.offsetParent) return 'no visible ledger';
      const box = table.parentElement;
      const header = table.querySelector('[role=row]');
      const before = `box ${getComputedStyle(box).overflowX} client ${box.clientWidth} scroll ${box.scrollWidth} bar ${box.offsetHeight - box.clientHeight} | table ${Math.round(table.getBoundingClientRect().width)} header row ${Math.round(header.getBoundingClientRect().width)}`;
      box.scrollLeft = box.scrollWidth;
      const heads = [...header.querySelectorAll('[role=columnheader]')];
      const last = heads[6].getBoundingClientRect();
      const b = box.getBoundingClientRect();
      const after = `after scroll: left ${Math.round(box.scrollLeft)}; «${heads[6].textContent.trim()}» right ${Math.round(last.right)} box right ${Math.round(b.right)} visible ${last.right <= b.right + 0.5}; header bg ${getComputedStyle(header).backgroundColor} right ${Math.round(header.getBoundingClientRect().right)}`;
      return `${before}\n    ${after}\n    document ${document.documentElement.scrollWidth} / ${innerWidth}`;
    });
    console.log(`${login} ${width}: ${out}`);
    await p.context().close();
  }
} finally {
  await browser.close();
}
