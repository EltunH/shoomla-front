// Gate F-B12-4 round 2: the land KPI row at several widths, prototype or app: grid height, and for every card its height
// and each text leaf (text, space char codes, line count, right edge against the card content edge). Optional value
// swap (as gate-narrow-kpi-text.mjs) to test a 4-, 5- or 6-digit tree count; also prints the az-AZ Intl grouping the
// page's browser gives for 9080 / 25080 / 124640 (what `formatNumber` builds on). Read-only.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b12/gate2-narrow-kpi.mjs proto|app <width,...> [--login=<email>] [--values=v1;v2;v3;v4;tenure]
//   «_» = normal space, «~» = no-break space; proto farm QA-SEZON; app default login sezon@shoomla.az
import { chromium, openProto, openApp, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2];
if (!['proto', 'app'].includes(side)) throw new Error('first argument: proto or app');
const widths = String(process.argv[3] ?? '820').split(',').map(Number);
const opt = (name) => process.argv.find((x) => x.startsWith(`--${name}=`))?.slice(name.length + 3) ?? null;
const login = opt('login') ?? 'sezon@shoomla.az';
const values = opt('values')?.split(';').map((t) => t.replace(/_/g, ' ').replace(/~/g, ' ')) ?? null;
const browser = await chromium.launch();
try {
  for (const width of widths) {
    let p;
    if (side === 'proto') {
      p = await openProto(browser, width);
      await protoNav(p, width, 'Bağlar & Torpaq');
      await p.locator('header button').nth(1).click();
      await p.waitForTimeout(400);
      await p.locator('header .agri-row').getByText('QA-SEZON', { exact: true }).first().click();
      await p.waitForTimeout(900);
    } else {
      p = await openApp(browser, '/orchards', width, 900, login);
      await p.waitForTimeout(1200);
    }
    const out = await p.evaluate((values) => {
      const r1 = (x) => Math.round(x * 10) / 10;
      const intl = [9080, 25080, 124640].map((n) => new Intl.NumberFormat('az-AZ', { maximumFractionDigits: 0 }).formatToParts(n).map((x) => (x.type === 'group' ? '<g>' : x.value)).join('')).join(' / ');
      const label = [...document.querySelectorAll('main *')].find((e) => e.children.length === 0 && e.textContent.trim() === 'Ümumi sahə');
      let grid = label;
      while (grid && getComputedStyle(grid).display !== 'grid') grid = grid.parentElement;
      const leavesOf = (c) => [...c.querySelectorAll('*')].filter((e) => e.children.length === 0 && e.textContent.trim());
      if (values) [...grid.children].forEach((c, i) => { const l = leavesOf(c); if (values[i]) l[l.length - 1].textContent = values[i]; });
      const codes = (t) => [...t].filter((ch) => /\s/.test(ch)).map((ch) => ch.charCodeAt(0).toString(16)).join(',');
      const gb = grid.getBoundingClientRect();
      const cards = [...grid.children].map((c) => {
        const cb = c.getBoundingClientRect();
        const cs = getComputedStyle(c);
        const contentRight = cb.right - parseFloat(cs.paddingRight) - parseFloat(cs.borderRightWidth);
        const leaves = leavesOf(c).map((e) => {
          const range = document.createRange();
          range.selectNodeContents(e);
          const rects = [...range.getClientRects()];
          const lines = new Set(rects.map((r) => Math.round(r.top))).size;
          const right = Math.max(...rects.map((r) => r.right));
          return `«${e.textContent.trim()}» [${codes(e.textContent)}] lines ${lines} past ${r1(right - contentRight)}`;
        });
        return `  card w ${r1(cb.width)} h ${r1(cb.height)} | ${leaves.join(' / ')}`;
      });
      return [`grid y ${r1(gb.y)} h ${r1(gb.height)} | scrollWidth ${document.documentElement.scrollWidth} / ${document.documentElement.clientWidth} | Intl az-AZ ${intl}`, ...cards];
    }, values);
    console.log(`${side} ${width}${values ? ' (swapped)' : ''}:\n${out.join('\n')}`);
    await p.context().close();
  }
} finally {
  await browser.close();
}
