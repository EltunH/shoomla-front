// A3-PD slice D3 at 390px: the range line with «sort/tarix fərqləndir» on wraps inside the drawer, no sideways scroll.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/ranges-phone.mjs [proto|app]
import { chromium, drawerOf, openHeaderCreate, openPlantings, show } from './h.mjs';

const side = process.argv[2] ?? 'app';
const browser = await chromium.launch();
try {
  const p = await openPlantings(browser, side, 390);
  await openHeaderCreate(p, side);
  const d = drawerOf(p, side);
  await d.getByRole('button', { name: /sort\/tarix fərqləndir/ }).first().click();
  await p.waitForTimeout(400);
  show(
    'phone',
    await d.evaluate((root) => {
      const body = root.querySelector('.agri-drawer-body') ?? root;
      const scroller = [...root.querySelectorAll('*')].find((e) => e.scrollHeight > e.clientHeight + 4 && getComputedStyle(e).overflowY === 'auto') ?? body;
      const inputs = [...root.querySelectorAll('input')].filter((i) => i.offsetParent && /yaş|sort axtar|əkim tarixi/.test(i.placeholder + i.title));
      return {
        scroll: `${scroller.scrollWidth}/${scroller.clientWidth}`,
        page: `${document.documentElement.scrollWidth}/${innerWidth}`,
        diffInputs: inputs.map((i) => {
          const r = i.getBoundingClientRect();
          return `${i.placeholder || i.type} x${Math.round(r.x)} w${Math.round(r.width)} h${Math.round(r.height)}`;
        }),
      };
    }),
  );
} finally {
  await browser.close();
}
