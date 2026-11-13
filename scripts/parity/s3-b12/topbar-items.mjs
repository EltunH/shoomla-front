// F-B12-5: every visible control of the top bar (buttons, links, the logo, the avatar), prototype or app, one width:
// x, y, width, height. Read-only.
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b12/topbar-items.mjs proto|app [width ...] [--login=<login>]
import { chromium, openProto, openApp } from '../a3-pl/gate/h.mjs';

const side = process.argv[2];
if (!['proto', 'app'].includes(side)) throw new Error('first argument: proto or app');
const loginArg = process.argv.find((a) => a.startsWith('--login='));
const widths = process.argv.slice(3).filter((a) => !a.startsWith('--')).map(Number);
const browser = await chromium.launch();
try {
  for (const width of widths.length ? widths : [1280, 390]) {
    const p = side === 'proto' ? await openProto(browser, width) : await openApp(browser, '/orchards', width, 900, loginArg ? loginArg.slice(8) : 'sahib@shoomla.az');
    await p.waitForTimeout(1200);
    const out = await p.evaluate(() => {
      const r1 = (v) => Math.round(v * 10) / 10;
      const header = document.querySelector('header');
      const items = [...header.querySelectorAll('button, a, img, svg, input, [title]')].filter((e) => {
        const b = e.getBoundingClientRect();
        return b.width > 0 && b.height > 0 && !e.closest('button svg, a svg') && !(e.tagName === 'svg' && e.closest('button, a, label'));
      });
      return [`doc scrollWidth ${document.documentElement.scrollWidth}`].concat(
        items.map((e) => {
          const b = e.getBoundingClientRect();
          const name = (e.getAttribute('aria-label') || e.title || e.innerText || e.getAttribute('alt') || e.getAttribute('placeholder') || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 30);
          return `  ${e.tagName.toLowerCase()} x ${r1(b.x)} y ${r1(b.y)} ${r1(b.width)}x${r1(b.height)} | ${name}`;
        }),
      );
    });
    console.log(`${side} ${width}:\n${out.join('\n')}`);
    await p.close();
  }
} finally {
  await browser.close();
}
