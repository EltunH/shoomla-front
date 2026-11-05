// A3-PD slice D4 at 390px: the add + overCap banners wrap inside the drawer, no sideways scroll; banner boxes measured.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/banners-phone.mjs [proto|app]
import { chromium, drawerOf, openHeaderCreate, openPlantings, pick, show } from './h.mjs';

const side = process.argv[2] ?? 'app';
const browser = await chromium.launch();
try {
  const p = await openPlantings(browser, side, 390);
  await openHeaderCreate(p, side);
  const d = drawerOf(p, side);
  await pick(p, side, 'kvartal axtar…', 'Alma bağı · 1-ci kvartal');
  await pick(p, side, 'sort axtar…', 'Gala');
  await d.getByPlaceholder('başlanğıc').first().fill('6');
  await d.getByPlaceholder('son').first().fill('9');
  await d.locator('[title^="Hər cərgədə ağac sayı"]').first().fill('3');
  await p.waitForTimeout(900);
  show(
    'phone',
    await d.evaluate((root) => {
      const boxes = [...root.querySelectorAll('div')].filter((e) => e.offsetParent && /^(rgb\(240, 253, 244\)|rgb\(255, 251, 235\))$/.test(getComputedStyle(e).backgroundColor) && e.querySelector(':scope > svg'));
      return {
        page: `${document.documentElement.scrollWidth}/${innerWidth}`,
        boxes: boxes.map((b) => {
          const r = b.getBoundingClientRect();
          return `x${Math.round(r.x)} w${Math.round(r.width)} h${Math.round(r.height)}`;
        }),
      };
    }),
  );
} finally {
  await browser.close();
}
