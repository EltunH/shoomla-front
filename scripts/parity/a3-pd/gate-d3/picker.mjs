// A3-PD D3 gate round 1: the open range sort picker (box, list, items, selected item), both sides.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d3/picker.mjs [proto|app] [width]
import { chromium, openHeaderCreate, openPlantings, pick } from '../h.mjs';
import { clickBtn, d, fill, pickRange, show } from './g.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
const listState = (p) =>
  p.evaluate((side) => {
    const box = (e, ...k) => {
      if (!e) return null;
      const r = e.getBoundingClientRect();
      const c = getComputedStyle(e);
      const o = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
      for (const x of k) o[x] = c[x];
      return o;
    };
    const items =
      side === 'app'
        ? [...document.querySelectorAll('[role="listbox"] > [role="option"]')]
        : [...document.querySelectorAll('[data-selbox] > div > div')].filter((x) => x.offsetParent);
    const list = items[0]?.parentElement;
    return {
      list: box(list, 'borderTopColor', 'borderTopLeftRadius', 'maxHeight', 'boxShadow', 'zIndex'),
      items: items.map((i) => ({ t: i.innerText.trim(), ...box(i, 'paddingTop', 'paddingLeft', 'fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderTopColor', 'cursor') })),
      page: `${document.documentElement.scrollWidth}/${innerWidth}`,
    };
  }, side);
try {
  const p = await openPlantings(browser, side, width);
  await openHeaderCreate(p, side);
  if (side === 'app') await pick(p, side, 'sort axtar…', 'Golden');
  await fill(p, side, 0, '1', '5', '');
  await clickBtn(p, side, /sort\/tarix fərqləndir/);
  await pickRange(p, side, 0, 'Gala');
  await d(p, side).getByPlaceholder('sort axtar…').nth(1).click();
  await p.waitForTimeout(400);
  show(`open ${side} ${width}`, await listState(p));
  const hoverTarget = side === 'app' ? p.locator('[role="listbox"] > [role="option"]').nth(1) : p.locator('[data-selbox] > div > div:visible').nth(1);
  await hoverTarget.hover();
  await p.waitForTimeout(250);
  show('hover item 2', await hoverTarget.evaluate((e) => getComputedStyle(e).backgroundColor));
} finally {
  await browser.close();
}
