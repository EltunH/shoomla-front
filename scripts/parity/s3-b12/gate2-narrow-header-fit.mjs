// Gate F-B12-5 round 2: does the app top bar row fit the viewport at narrow desktop widths? For one login, optionally
// with the farm button label replaced by a longer name: each header child's x / width / right, the bell width, and the
// page scrollWidth. App only (the prototype page is 908+ wide at 820-907 because of the device toggle, AR-27).
// Usage: node scripts/parity/s3-b12/gate2-narrow-header-fit.mjs <width,...> [--login=<email>] [--farm=<name>]
import { chromium, openApp } from '../proto.mjs';

const widths = String(process.argv[2] ?? '820').split(',').map(Number);
const opt = (name) => process.argv.find((x) => x.startsWith(`--${name}=`))?.slice(name.length + 3) ?? null;
const login = opt('login') ?? 'sezon@shoomla.az';
const farm = opt('farm');
const browser = await chromium.launch();
try {
  for (const width of widths) {
    const p = await openApp(browser, '/orchards', width, 900, login);
    await p.waitForTimeout(1200);
    const out = await p.evaluate((farm) => {
      const r1 = (v) => Math.round(v * 10) / 10;
      const header = document.querySelector('header');
      if (farm) {
        const span = [...header.querySelectorAll('button span')].find((s) => s.className.includes('truncate'));
        span.textContent = farm;
      }
      const kids = [...header.children].filter((e) => e.getBoundingClientRect().width > 0);
      return [
        `scrollWidth ${document.documentElement.scrollWidth} / ${document.documentElement.clientWidth}`,
        ...kids.map((e) => {
          const b = e.getBoundingClientRect();
          return `  ${e.tagName.toLowerCase()} «${(e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 24).replace(/\n/g, ' ')}» x ${r1(b.x)} w ${r1(b.width)} right ${r1(b.right)}`;
        }),
      ];
    }, farm);
    console.log(`app ${width} (${login}${farm ? `, farm «${farm}»` : ''}):\n  ${out.join('\n  ')}`);
    await p.context().close();
  }
} finally {
  await browser.close();
}
