// A3-PLL gate: KPI card label, icon tile, icon and grid margin, both sides. Usage: node .../gate/kpi.mjs [proto|app] [width]
import { chromium, openApp, openProto, protoNav } from '../../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'app';
const W = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
try {
  const page = side === 'proto' ? await openProto(browser, W) : await openApp(browser, '/plantings', W);
  if (side === 'proto') await protoNav(page, W);
  await page.waitForTimeout(1000);
  const out = await page.evaluate((side) => {
    const grid = side === 'proto' ? document.querySelector('.agri-view > div:first-child') : document.querySelector('main .grid.grid-cols-3');
    const s = (el, extra = []) => {
      const c = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const o = { w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y) };
      for (const p of ['fontSize', 'fontWeight', 'lineHeight', 'color', 'backgroundColor', 'borderRadius', 'marginBottom', ...extra]) o[p] = c[p];
      return o;
    };
    return [...grid.children].map((card) => {
      const head = card.children[0];
      const tile = head.children[0];
      const icon = tile.querySelector('svg');
      return { tile: s(tile), icon: { ...s(icon), stroke: getComputedStyle(icon).stroke, cls: icon.getAttribute('class') }, label: s(head.children[1]), headMb: getComputedStyle(head).marginBottom, value: card.children[1].getBoundingClientRect().y - card.getBoundingClientRect().y };
    }).concat([{ gridMb: getComputedStyle(grid).marginBottom }]);
  }, side);
  for (const o of out) console.log(JSON.stringify(o));
} finally {
  await browser.close();
}
