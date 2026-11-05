// A3-PL list slice: computed styles of the KPI cards and the first two list rows on both sides.
// Usage: node scripts/parity/a3-pl-list/measure.mjs [proto|app] [width]
import { chromium, openApp, openProto, protoNav, PLIST } from '../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'proto';
const W = Number(process.argv[3] ?? 1280);
const PROPS = ['fontSize', 'fontWeight', 'lineHeight', 'color', 'backgroundColor', 'padding', 'borderRadius', 'gap'];

const browser = await chromium.launch();
try {
  const page = side === 'proto' ? await openProto(browser, W) : await openApp(browser, '/plantings', W);
  if (side === 'proto') await protoNav(page, W);
  await page.waitForTimeout(1000);
  const out = await page.evaluate(
    ({ props, side, list }) => {
      const pick = (el) => {
        if (!el) return null;
        const c = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return { text: el.innerText.replace(/\n+/g, ' / ').slice(0, 40), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), ...Object.fromEntries(props.map((p) => [p, c[p]])) };
      };
      const grid =
        side === 'proto'
          ? document.querySelector('.agri-view > div:first-child')
          : document.querySelector('main .grid.grid-cols-3');
      const card = grid?.children[0];
      const rows = side === 'proto' ? [...document.querySelectorAll(`${list} .agri-row`)] : [...document.querySelectorAll('main li')];
      const row = rows[0];
      const cells = row ? [...row.children] : [];
      return {
        grid: pick(grid),
        card: pick(card),
        cardValue: pick(card?.children[1]),
        cardSub: pick(card?.children[2]),
        row: pick(row),
        nameBlock: pick(cells[0]),
        areaTrees: pick(cells[1]),
        chip: pick(cells[2]),
        yield: pick(cells[3]),
      };
    },
    { props: PROPS, side, list: PLIST },
  );
  for (const [key, value] of Object.entries(out)) console.log(key.padEnd(10), JSON.stringify(value));
} finally {
  await browser.close();
}
