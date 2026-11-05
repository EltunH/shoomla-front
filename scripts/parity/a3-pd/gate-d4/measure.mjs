// A3-PD D4 gate round 1: banner boxes, icons, fonts and bold parts measured on «Alma bağı · 1-ci kvartal», both sides.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d4/measure.mjs [proto|app] [width]
import { chromium, openHeaderCreate, openPlantings, pick } from '../h.mjs';
import { addRange, banners, d, fill, show } from './g.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
const page = (p) => p.evaluate(() => `${document.documentElement.scrollWidth}/${innerWidth}`);
try {
  const p = await openPlantings(browser, side, width);
  await openHeaderCreate(p, side);
  await pick(p, side, 'kvartal axtar…', 'Alma bağı · 1-ci kvartal');
  await pick(p, side, 'sort axtar…', 'Gala');
  await fill(p, side, 0, '6', '9', '');
  show('M1 needCnt', await banners(p, side, true));
  // the colon after the row label: inside the bold element?
  show(
    'M1 bold label',
    await d(p, side).evaluate((root) =>
      [...root.querySelectorAll('b, strong')].filter((x) => x.offsetParent && /^Cərgə/.test(x.innerText)).map((x) => JSON.stringify(x.innerText)),
    ),
  );
  await fill(p, side, 0, '1', '5', '');
  await addRange(p, side);
  await fill(p, side, 1, '4', '8', '3');
  show('M2 four banners', await banners(p, side, true));
  show('M2 page', await page(p));
  await fill(p, side, 1, '', '', '');
  await pick(p, side, 'sort axtar…', 'Golden');
  await fill(p, side, 0, '1', '5', '');
  show('M3 same', await banners(p, side, true));
  await d(p, side).locator('select').filter({ hasText: 'Bütün cərgə boyu' }).selectOption({ index: 1 });
  await p.waitForTimeout(900);
  show('M4 carve', await banners(p, side, true));
  show('M4 page', await page(p));
} finally {
  await browser.close();
}
