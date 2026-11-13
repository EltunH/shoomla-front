// Gate F-B12-4 / F-B12-5 round 2: which elements reach past the viewport (page scrollWidth > clientWidth), app or
// prototype, on the land screen at given widths: the 12 widest offenders with their tag, class / text head, right edge,
// overflow-x of their scroll container. Read-only.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b12/gate2-narrow-overflow.mjs proto|app <width,...> [--login=<email>]
import { chromium, openProto, openApp, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2];
if (!['proto', 'app'].includes(side)) throw new Error('first argument: proto or app');
const widths = String(process.argv[3] ?? '820').split(',').map(Number);
const login = process.argv.find((x) => x.startsWith('--login='))?.slice(8) ?? 'sezon@shoomla.az';
const browser = await chromium.launch();
try {
  for (const width of widths) {
    let p;
    if (side === 'proto') {
      p = await openProto(browser, width);
      await protoNav(p, width, 'Bağlar & Torpaq');
    } else {
      p = await openApp(browser, '/orchards', width, 900, login);
      await p.waitForTimeout(1500);
    }
    const out = await p.evaluate(() => {
      const vw = document.documentElement.clientWidth;
      const clipped = (e) => {
        for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
          const o = getComputedStyle(a).overflowX;
          if (o !== 'visible') return `${a.tagName.toLowerCase()} ${o}`;
        }
        return 'page';
      };
      const offenders = [...document.querySelectorAll('body *')]
        .map((e) => ({ e, r: e.getBoundingClientRect() }))
        .filter(({ r }) => r.width > 0 && r.right > vw + 0.5)
        .map(({ e, r }) => `${e.tagName.toLowerCase()}.${String(e.className).slice(0, 60)} «${(e.innerText ?? '').trim().slice(0, 30).replace(/\n/g, ' ')}» right ${Math.round(r.right * 10) / 10} clip ${clipped(e)}`);
      return [`scrollWidth ${document.documentElement.scrollWidth} / ${vw} | offenders ${offenders.length}`, ...offenders.filter((s) => s.endsWith('page')).slice(0, 12)];
    });
    console.log(`${side} ${width} (${login}):\n  ${out.join('\n  ')}`);
    await p.context().close();
  }
} finally {
  await browser.close();
}
