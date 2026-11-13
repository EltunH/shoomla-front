// Gate F-B12-5 round 1: the sidebar after the desktop toggle at narrow widths, prototype or app: aside box, each nav row
// (box, label box / opacity, icon x), the toggle's accessible state, the content box; then a second click. Read-only.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b12/gate-narrow-collapse.mjs proto|app [width ...]
import { chromium, openProto, openApp } from '../proto.mjs';

const side = process.argv[2];
if (!['proto', 'app'].includes(side)) throw new Error('first argument: proto or app');
const widths = process.argv.slice(3).map(Number);
const browser = await chromium.launch();
const measure = (p) =>
  p.evaluate(() => {
    const r1 = (v) => Math.round(v * 10) / 10;
    const aside = document.querySelector('aside') ?? [...document.querySelectorAll('nav')].find((n) => n.getBoundingClientRect().height > 300);
    const rows = [...aside.querySelectorAll('.agri-nav, a, button')].filter((e) => e.getBoundingClientRect().height > 20).slice(0, 4);
    const toggle = document.querySelector('header button');
    const main = document.querySelector('main');
    const first = [...main.children].find((e) => e.getBoundingClientRect().width > 0);
    return [
      `scroll x ${window.scrollX} | aside w ${r1(aside.getBoundingClientRect().width)} | toggle «${toggle.getAttribute('aria-label') ?? toggle.title ?? ''}» pressed ${toggle.getAttribute('aria-pressed')}`,
      `content x ${r1(first.getBoundingClientRect().x)} w ${r1(first.getBoundingClientRect().width)}`,
    ].concat(
      rows.map((row) => {
        const b = row.getBoundingClientRect();
        const icon = row.querySelector('svg');
        const label = [...row.querySelectorAll('span')].find((s) => s.textContent.trim() && !s.querySelector('svg'));
        const lb = label?.getBoundingClientRect();
        const lc = label ? getComputedStyle(label) : null;
        return `  row x ${r1(b.x)} w ${r1(b.width)} h ${r1(b.height)} pad ${getComputedStyle(row).padding} | icon x ${icon ? r1(icon.getBoundingClientRect().x) : '-'} | label «${label?.textContent.trim() ?? ''}» w ${lb ? r1(lb.width) : '-'} opacity ${lc?.opacity ?? '-'} clip ${lc ? lc.clip + ' ' + lc.position : '-'} | title «${row.getAttribute('title') ?? ''}» aria «${row.getAttribute('aria-label') ?? ''}»`;
      }),
    );
  });
try {
  for (const width of widths.length ? widths : [820, 959]) {
    const p = side === 'proto' ? await openProto(browser, width) : await openApp(browser, '/orchards', width, 900, 'sahib@shoomla.az');
    await p.waitForTimeout(1000);
    const toggle = side === 'proto' ? p.locator('header button').first() : p.locator('header button[aria-pressed]');
    await toggle.click();
    await p.waitForTimeout(600);
    console.log(`${side} ${width} collapsed:\n  ${(await measure(p)).join('\n  ')}`);
    await toggle.click();
    await p.waitForTimeout(600);
    console.log(`${side} ${width} expanded again:\n  ${(await measure(p)).join('\n  ')}`);
    await p.context().close();
  }
} finally {
  await browser.close();
}
