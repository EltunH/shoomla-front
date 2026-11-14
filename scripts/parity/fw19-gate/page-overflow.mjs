// Gate FW-19 group: which elements stick out past the window on /orchards (page-level horizontal scroll), per login
// and width; lists the deepest elements whose right edge passes innerWidth, outside any scroll box. Read-only.
// Usage: node scripts/parity/fw19-gate/page-overflow.mjs <login> <width ...>
import { chromium, openApp } from '../proto.mjs';

const login = process.argv[2];
const widths = process.argv.slice(3).map(Number);
const browser = await chromium.launch();
try {
  for (const width of widths) {
    const p = await openApp(browser, '/orchards', width, 900, login);
    await p.waitForTimeout(3500);
    const out = await p.evaluate(() => {
      const inScroller = (e) => {
        for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
          const o = getComputedStyle(a).overflowX;
          if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') return true;
        }
        return false;
      };
      const hits = [...document.querySelectorAll('body *')]
        .filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5 && !inScroller(e))
        .filter((e) => ![...e.children].some((c) => c.getBoundingClientRect().right > innerWidth + 0.5))
        .map((e) => {
          const b = e.getBoundingClientRect();
          return `${e.tagName.toLowerCase()}.${String(e.className).slice(0, 60)} «${(e.innerText || '').trim().slice(0, 40)}» ${Math.round(b.left)}-${Math.round(b.right)}`;
        });
      return `document ${document.documentElement.scrollWidth} / ${innerWidth}; sticking out: ${JSON.stringify(hits.slice(0, 8))}`;
    });
    console.log(`${login} ${width}: ${out}`);
    await p.context().close();
  }
} finally {
  await browser.close();
}
