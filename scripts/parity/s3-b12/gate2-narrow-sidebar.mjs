// Gate F-B12-5 round 2: every sidebar row in the expanded and the collapsed state, prototype or app, on the land
// screen: row box, padding, icon x, label text / width, the Registry chevron box, «Çıxış», the active row style and a
// hovered row style; page scrollWidth. Read-only.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b12/gate2-narrow-sidebar.mjs proto|app [width ...]
import { chromium, openProto, openApp } from '../proto.mjs';

const side = process.argv[2];
if (!['proto', 'app'].includes(side)) throw new Error('first argument: proto or app');
const widths = process.argv.slice(3).map(Number);
const browser = await chromium.launch();
const measure = (p) =>
  p.evaluate((side) => {
    const r1 = (v) => Math.round(v * 10) / 10;
    const aside = document.querySelector('aside');
    const rows =
      side === 'proto'
        ? [...aside.querySelectorAll('.agri-nav')]
        : [...aside.querySelectorAll('nav a'), ...[...aside.querySelectorAll('nav > button')]].filter((e) => !e.closest('.ms-\\[22px\\]'));
    const ab = aside.getBoundingClientRect();
    const main = document.querySelector('main');
    const first = [...main.children].find((e) => e.getBoundingClientRect().width > 0);
    const out = [
      `aside w ${r1(ab.width)} padding ${getComputedStyle(aside).padding} | content x ${r1(first.getBoundingClientRect().x)} w ${r1(first.getBoundingClientRect().width)} | page scrollWidth ${document.documentElement.scrollWidth} / ${document.documentElement.clientWidth} | aside scrollWidth ${aside.scrollWidth}`,
    ];
    for (const row of rows) {
      const b = row.getBoundingClientRect();
      if (b.height === 0) continue;
      const c = getComputedStyle(row);
      const icon = row.querySelector('svg, i');
      const text = row.innerText.trim();
      const label = [...row.querySelectorAll('span')].find((s) => s.textContent.trim() && !s.querySelector('svg')) ?? null;
      const lb = label?.getBoundingClientRect();
      const lop = label ? getComputedStyle(label).opacity : '-';
      const caret =
        side === 'proto'
          ? [...row.querySelectorAll('span')].find((s) => s.querySelector('svg') && getComputedStyle(s).display !== 'none')
          : row.parentElement.querySelector('button[aria-expanded]');
      const cb = caret?.getBoundingClientRect();
      out.push(
        `  «${text || row.getAttribute('aria-label') || row.title}» x ${r1(b.x)} w ${r1(b.width)} h ${r1(b.height)} pad ${c.padding} justify ${c.justifyContent} bg ${c.backgroundColor} color ${c.color} fw ${c.fontWeight} | icon x ${icon ? r1(icon.getBoundingClientRect().x) : '-'} | label w ${lb ? r1(lb.width) : '-'} op ${lop}${cb ? ` | chevron x ${r1(cb.x)} y-mid ${r1(cb.y + cb.height / 2 - (b.y + b.height / 2))} ${r1(cb.width)}x${r1(cb.height)}` : ''} | title «${row.getAttribute('title') ?? ''}» aria «${row.getAttribute('aria-label') ?? ''}»`,
      );
    }
    return out;
  }, side);
const hoverRow = async (p) => {
  const loc = side === 'proto' ? p.locator('aside .agri-nav').nth(2) : p.locator('aside nav a').nth(2);
  await loc.hover();
  await p.waitForTimeout(300);
  const s = await loc.evaluate((e) => { const c = getComputedStyle(e); return `«${e.innerText.trim() || e.getAttribute('aria-label') || e.title}» bg ${c.backgroundColor} color ${c.color} filter ${c.filter}`; });
  const lo = side === 'proto' ? p.locator('aside .agri-nav').last() : p.locator('aside nav > button').last();
  await lo.hover();
  await p.waitForTimeout(300);
  const s2 = await lo.evaluate((e) => { const c = getComputedStyle(e); return `«${e.innerText.trim() || e.getAttribute('aria-label') || e.title}» bg ${c.backgroundColor} color ${c.color} filter ${c.filter}`; });
  await p.mouse.move(600, 5);
  return `hover: ${s} || logout hover: ${s2}`;
};
try {
  for (const width of widths.length ? widths : [820, 959, 1280]) {
    const p = side === 'proto' ? await openProto(browser, width) : await openApp(browser, '/orchards', width, 900, 'sahib@shoomla.az');
    await p.waitForTimeout(1000);
    if (side === 'proto') {
      await p.locator('.agri-nav', { hasText: 'Bağlar & Torpaq' }).click();
      await p.waitForTimeout(800);
    }
    console.log(`${side} ${width} expanded:\n  ${(await measure(p)).join('\n  ')}\n  ${await hoverRow(p)}`);
    const toggle = side === 'proto' ? p.locator('header button').first() : p.locator('header button[aria-pressed]');
    await toggle.click();
    await p.waitForTimeout(600);
    console.log(`${side} ${width} collapsed:\n  ${(await measure(p)).join('\n  ')}\n  ${await hoverRow(p)}`);
    await toggle.click();
    await p.waitForTimeout(600);
    await p.context().close();
  }
} finally {
  await browser.close();
}
