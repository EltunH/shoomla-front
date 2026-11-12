// F-B12-5: the app shell at narrow desktop widths against the prototype: sidebar (aside / nav) box, main box, the
// first content box inside main, and the nav label visibility. Read-only.
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b12/shell-narrow.mjs proto|app [width ...] [--collapsed]
//   default widths 820 900 959 960 1024 1280; app login sahib@shoomla.az on /orchards, prototype «Bağlar & Torpaq»
import { chromium, openProto, openApp } from '../a3-pl/gate/h.mjs';

const side = process.argv[2];
if (!['proto', 'app'].includes(side)) throw new Error('first argument: proto or app');
const collapsed = process.argv.includes('--collapsed');
const widths = process.argv.slice(3).filter((a) => a !== '--collapsed').map(Number);
const browser = await chromium.launch();
try {
  for (const width of widths.length ? widths : [820, 900, 959, 960, 1024, 1280]) {
    let p;
    if (side === 'proto') {
      p = await openProto(browser, width);
      // Not protoNav: below 960 it clicks the first button (the phone menu), which at 820-959 (desktop, M = vw < 820,
      // P:8519) collapses the sidebar to 64 instead. Pass --collapsed to reproduce that click.
      if (collapsed) await p.locator('button:visible').first().click();
      await p.locator('.agri-nav', { hasText: 'Bağlar & Torpaq' }).click();
      await p.waitForTimeout(800);
    } else {
      p = await openApp(browser, '/orchards', width, 900, 'sahib@shoomla.az');
      await p.waitForTimeout(1200);
    }
    const out = await p.evaluate(() => {
      const r = (e) => {
        if (!e) return 'none';
        const b = e.getBoundingClientRect();
        return `x ${Math.round(b.x)} w ${Math.round(b.width)}`;
      };
      const main = document.querySelector('main');
      let aside = document.querySelector('aside');
      if (!aside) {
        const nav = [...document.querySelectorAll('nav')].find((n) => n.getBoundingClientRect().height > 300);
        aside = nav;
      }
      const label = [...(aside?.querySelectorAll('*') ?? [])].find((e) => e.children.length === 0 && /Bağlar & Torpaq/.test(e.textContent));
      const first = main && [...main.children].find((e) => e.getBoundingClientRect().width > 0);
      const asideStyle = aside ? getComputedStyle(aside) : null;
      return [
        `aside ${r(aside)} display ${asideStyle?.display ?? '-'} position ${asideStyle?.position ?? '-'}`,
        `nav label «Bağlar & Torpaq» ${label ? `w ${Math.round(label.getBoundingClientRect().width)} opacity ${getComputedStyle(label).opacity}` : 'none'}`,
        `main ${r(main)} padding ${main ? getComputedStyle(main).padding : '-'}`,
        `first content ${r(first)}`,
        `toggle buttons in header: ${[...document.querySelectorAll('header button')].slice(0, 1).map((b) => b.getAttribute('aria-label') || b.title || b.innerText.trim()).join(', ')}`,
      ];
    });
    console.log(`${side} ${width}:\n  ${out.join('\n  ')}`);
    await p.close();
  }
} finally {
  await browser.close();
}
