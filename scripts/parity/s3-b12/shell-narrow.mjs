// F-B12-5: the app shell at narrow desktop widths against the prototype: sidebar (aside / nav) box, main box, the
// first content box inside main, and the nav label visibility. Read-only.
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b12/shell-narrow.mjs proto|app [width ...] [--collapsed] [--twice]
//   --collapsed: click the sidebar toggle once before measuring; --twice (with --collapsed): click it again (expanded)
//   default widths 820 900 959 960 1024 1280; app login sahib@shoomla.az on /orchards, prototype «Bağlar & Torpaq»
import { chromium, openProto, openApp } from '../a3-pl/gate/h.mjs';

const side = process.argv[2];
if (!['proto', 'app'].includes(side)) throw new Error('first argument: proto or app');
const collapsed = process.argv.includes('--collapsed');
const twice = process.argv.includes('--twice');
const widths = process.argv.slice(3).filter((a) => !a.startsWith('--')).map(Number);
const browser = await chromium.launch();
try {
  for (const width of widths.length ? widths : [820, 900, 959, 960, 1024, 1280]) {
    let p;
    if (side === 'proto') {
      p = await openProto(browser, width);
      // Not protoNav: below 960 it clicks the first button (the phone menu), which at 820-959 (desktop, M = vw < 820,
      // P:8519) collapses the sidebar to 64 instead. Pass --collapsed to reproduce that click.
      // Below 820 the same button opens the phone menu, which holds the nav.
      if (collapsed || width < 820) await p.locator('button:visible').first().click();
      await p.locator('.agri-nav', { hasText: 'Bağlar & Torpaq' }).click();
      await p.waitForTimeout(800);
    } else {
      p = await openApp(browser, '/orchards', width, 900, 'sahib@shoomla.az');
      await p.waitForTimeout(1200);
      if (collapsed) {
        await p.locator('header button[aria-pressed]').click();
        await p.waitForTimeout(500);
      }
      if (twice) {
        await p.locator('header button[aria-pressed]').click();
        await p.waitForTimeout(500);
      }
    }
    if (side === 'proto' && twice) {
      await p.locator('button:visible').first().click();
      await p.waitForTimeout(500);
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
        `doc scrollWidth ${document.documentElement.scrollWidth} | header ${r(document.querySelector('header'))} scrollWidth ${document.querySelector('header')?.scrollWidth} padding ${getComputedStyle(document.querySelector('header')).padding} gap ${getComputedStyle(document.querySelector('header')).gap}`,
      ].concat(
        [...document.querySelector('header').children]
          .filter((e) => e.getBoundingClientRect().width > 0 || getComputedStyle(e).flexGrow !== '0')
          .map((e) => {
            const c = getComputedStyle(e);
            const b = e.getBoundingClientRect();
            return `  header child x ${Math.round(b.x * 10) / 10} w ${Math.round(b.width * 10) / 10} flex ${c.flexGrow} ${c.flexShrink} ${c.flexBasis} minw ${c.minWidth} maxw ${c.maxWidth} | ${(e.innerText || e.getAttribute('aria-label') || e.title || '').trim().replace(/\s+/g, ' ').slice(0, 40)}`;
          }),
      );
    });
    console.log(`${side} ${width}:\n  ${out.join('\n  ')}`);
    await p.close();
  }
} finally {
  await browser.close();
}
