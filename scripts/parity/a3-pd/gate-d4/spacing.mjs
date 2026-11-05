// A3-PD D4 gate round 1: vertical gaps strip axis → banners → «Əkim tarixi» grid, and «add» on a kvartal without
// sections (no «1-ci seksiyanın xanasında» sentence, P:13410). Both sides.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d4/spacing.mjs [proto|app] [width]
import { chromium, openHeaderCreate, openPlantings, pick } from '../h.mjs';
import { addRange, banners, d, fill, short, show } from './g.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
const gaps = (p) =>
  d(p, side).evaluate((root) => {
    const vis = (e) => e && e.offsetParent !== null;
    const axis = [...root.querySelectorAll('div, p')].findLast((x) => vis(x) && /^cərgə 1\s*cərgə \d+$/.test(x.innerText.trim()));
    const boxes = [...root.querySelectorAll('div')].filter((e) => vis(e) && /^(rgb\(255, 251, 235\)|rgb\(254, 242, 242\)|rgb\(240, 253, 244\)|rgb\(239, 246, 255\))$/.test(getComputedStyle(e).backgroundColor) && getComputedStyle(e).borderTopWidth !== '0px' && e.querySelector(':scope > svg'));
    const date = [...root.querySelectorAll('label')].find((l) => l.innerText.trim().startsWith('Əkim tarixi'));
    const marks = [axis, ...boxes, date].filter(Boolean).map((e) => e.getBoundingClientRect());
    return marks.slice(1).map((r, i) => Math.round(r.top - marks[i].bottom));
  });
try {
  const p = await openPlantings(browser, side, width);
  await openHeaderCreate(p, side);
  await pick(p, side, 'kvartal axtar…', 'Alma bağı · 1-ci kvartal');
  await pick(p, side, 'sort axtar…', 'Gala');
  await fill(p, side, 0, '1', '5', '');
  await addRange(p, side);
  await fill(p, side, 1, '4', '8', '3');
  show('G1 gaps axis→b1→b2→b3→b4→date label', await gaps(p));
  await fill(p, side, 1, '', '', '');
  await pick(p, side, 'kvartal axtar…', 'Alma bağı · 2-ci kvartal');
  await pick(p, side, 'sort axtar…', 'Fuji');
  await fill(p, side, 0, '1', '5', '3');
  show('G2 f1k2 (no sections) Fuji 1-5 with 3', short(await banners(p, side)));
  show('G2 gaps', await gaps(p));
} finally {
  await browser.close();
}
