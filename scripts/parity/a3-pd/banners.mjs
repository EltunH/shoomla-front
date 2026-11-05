// A3-PD slice D4: the pre-save banners (needCnt, same, rangeBad, mix, add, overCap, carve, clip), both sides.
// Map: wiki/prototype/Planting Drawer Logic.md §5. f1k1 = «Alma bağı · 1-ci kvartal» on both sides.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/banners.mjs [proto|app] [width]
import { chromium, drawerOf, openHeaderCreate, openPlantings, pick, show } from './h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
const d = (p) => drawerOf(p, side);

/** Every banner between the strip and «Əkim tarixi»: colours, icon, lines with their weight. */
const banners = (p) =>
  d(p).evaluate((root) => {
    const vis = (e) => e && e.offsetParent !== null;
    const boxes = [...root.querySelectorAll('div, [role="status"], [role="alert"]')].filter((e) => {
      if (!vis(e)) return false;
      const c = getComputedStyle(e);
      return /^(rgb\(255, 251, 235\)|rgb\(254, 242, 242\)|rgb\(240, 253, 244\)|rgb\(239, 246, 255\))$/.test(c.backgroundColor) && c.borderTopWidth !== '0px' && e.querySelector(':scope > svg');
    });
    return boxes.map((b) => {
      const c = getComputedStyle(b);
      const svg = b.querySelector(':scope > svg');
      const leaves = [...b.querySelectorAll('span, div, p, b, strong')].filter((x) => x.children.length === 0 && x.innerText.trim());
      return {
        box: `${c.backgroundColor} ${c.borderTopColor} r${c.borderTopLeftRadius} p${c.paddingTop} ${c.paddingLeft}`,
        icon: svg ? `${svg.getAttribute('class')?.match(/lucide-[\w-]+/)?.[0] ?? svg.getAttribute('data-lucide')} ${getComputedStyle(svg).color} ${Math.round(svg.getBoundingClientRect().width)}` : null,
        text: b.innerText.replace(/\s+/g, ' ').trim(),
        bold: leaves.filter((x) => Number(getComputedStyle(x).fontWeight) >= 700).map((x) => x.innerText.trim()),
        font: leaves[0] ? `${getComputedStyle(leaves[0]).fontSize} ${getComputedStyle(leaves[0]).color}` : null,
      };
    });
  });

const fill = async (p, i, from, to, tpr = '') => {
  await d(p).getByPlaceholder('başlanğıc').nth(i).fill(from);
  await d(p).getByPlaceholder('son').nth(i).fill(to);
  await d(p).locator('[title^="Hər cərgədə ağac sayı"]').nth(i).fill(tpr);
  await p.waitForTimeout(800);
};
const scope = async (p, index) => {
  await d(p).locator('select').filter({ hasText: 'Bütün cərgə boyu' }).selectOption({ index });
  await p.waitForTimeout(600);
};

try {
  const p = await openPlantings(browser, side, width);
  await openHeaderCreate(p, side);
  await pick(p, side, 'kvartal axtar…', 'Alma bağı · 1-ci kvartal');
  await pick(p, side, 'sort axtar…', 'Gala');
  await fill(p, 0, '6', '9');
  show('S1 Gala 6-9 (needCnt)', await banners(p));
  await fill(p, 0, '10', '10');
  show('S3 Gala row 10 (Rozblov, loss)', await banners(p));
  await fill(p, 0, '60', '62');
  show('S3b Gala 60-62 (Fuji, loss 150)', await banners(p));
  await fill(p, 0, '6', '9', '3');
  show('S6 Gala 6-9 with 3 (add + overCap)', await banners(p));
  await fill(p, 0, '6', '9', '');
  await pick(p, side, 'sort axtar…', 'Golden');
  await fill(p, 0, '1', '5');
  show('S2 Golden 1-5 (same)', await banners(p));
  await fill(p, 0, '0', '5');
  show('S4 0-5 (rangeBad)', await banners(p));
  await fill(p, 0, '9', '3');
  show('S4b 9-3 (rangeBad + reverse)', await banners(p));
  await fill(p, 0, '1', '5');
  await scope(p, 1);
  show('S9 section 1, Golden 1-5 (carve)', await banners(p));
  await pick(p, side, 'sort axtar…', 'Gala');
  await p.waitForTimeout(600);
  show('S7 section 1, Gala 1-5 (carve)', await banners(p));
  await scope(p, 0);
  await d(p).getByRole('button', { name: /İnterval əlavə et/ }).click();
  await fill(p, 1, '4', '8', '3');
  show('S5 Gala 1-5 + 4-8 with 3 (mix + needCnt + add)', await banners(p));
} finally {
  await browser.close();
}
