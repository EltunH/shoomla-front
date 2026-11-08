// Gate land-row-groups round 2: the planting drawer's row capacity on a kvartal whose second group ends 1 cm past a
// section end (100 × 300 m + 100 × 200,01 m over 3 × 100 m, gap 6), after the mock's `segmentsOf` took the 1 cm
// tolerance of `clipSegs` (P:7231). Per section option and range: the line placeholders («avto …»), the strip and the
// drawer's figure lines. Prototype: Quba «Nar bağı · 1-ci kvartal» set in agriUserData.v1; app: f2k2 set in the page's
// MSW db («Üzüm bağı · 2-ci parsel», Şamaxı Bağı).
// Usage: SHOOMLA_OWNER_DATA=<file> node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs \
//          scripts/parity/land/gate-groups/r2/drawer.mjs proto|app [rest]   (rest: 200.01 default, or 200.02)
import { openApp, openProto } from '../../../a3-sz/gate-s1/lib.mjs';
import { chromium, protoNav } from '../../../a3-pl/gate/h.mjs';
import { openHeaderCreate, pick } from '../../../a3-pd/h.mjs';
import { d, fill, clickBtn, state, show } from '../../../a3-pd/gate-d3/g.mjs';

const side = process.argv[2];
const len = Number(process.argv[3] ?? 200.01);
const GROUPS = [[100, 300], [100, len]];
const browser = await chromium.launch();
try {
  let p;
  let kv;
  if (side === 'app') {
    p = await openApp(browser, 1280, 'sahib@shoomla.az', '/plantings');
    await p.waitForTimeout(800);
    await p.evaluate(async (groups) => {
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/db.ts'));
      const { db, withFigures } = await import(url);
      const i = db.parcels.findIndex((x) => x.id === 'f2k2');
      const { areaM2, treeCount, rowCount, rowLengthCm, groupSectionCounts, ...seed } = db.parcels[i];
      db.parcels[i] = withFigures({ ...seed, rowSpacingCm: 380, treeSpacingCm: 300, rowGroups: groups.map(([c, l]) => ({ rowCount: c, lengthCm: Math.round(l * 100), treesPerRow: null })), sectionLengthsCm: [10_000, 10_000, 10_000], sectionGapCm: 600 });
    }, GROUPS);
    await openHeaderCreate(p, side);
    await d(p, side).locator('select').first().selectOption({ label: 'Şamaxı Bağı' });
    await p.waitForTimeout(900);
    kv = 'Üzüm bağı · 2-ci parsel';
  } else {
    const mutate = (u) => Object.assign(u.userKvartals.u1790852415449, { rows: 200, rowGroups: GROUPS.map(([count, l]) => ({ count, len: l, tpr: null })), seksiyalar: [1, 2, 3].map((n) => ({ label: `${n}-ci seksiya`, len: 100 })), seksGap: 6 });
    p = await openProto(browser, 1280, { mutate, noNav: true });
    await protoNav(p, 1280);
    await openHeaderCreate(p, side);
    kv = 'Nar bağı · 1-ci kvartal';
  }
  await pick(p, side, 'kvartal axtar…', kv);
  await p.waitForTimeout(800);
  const ranges = [['101', '200'], ['1', '100']];
  for (let i = 0; i < ranges.length; i += 1) {
    if (i > 0) await clickBtn(p, side, /İnterval əlavə et/);
    await fill(p, side, i, ranges[i][0], ranges[i][1]);
  }
  const sel = d(p, side).locator('select').filter({ has: p.locator('option', { hasText: 'Bütün cərgə boyu' }) }).first();
  const opts = await sel.locator('option').allInnerTexts();
  show('section options', opts);
  for (let k = 0; k < opts.length; k += 1) {
    await sel.selectOption({ index: k });
    await p.waitForTimeout(1300);
    const s = await state(p, side);
    const figures = await d(p, side).evaluate((root) => [...root.querySelectorAll('div, span, p')].filter((e) => e.offsetParent && e.children.length === 0 && /ağac|\bha\b|m²|seçil/.test(e.innerText || '') && (e.innerText || '').length < 120).map((e) => e.innerText.trim()).filter((t, i, a) => a.indexOf(t) === i));
    show(`${side} ${len} «${opts[k]}»`, { lines: s.lines.map((l) => l.replace(/ trash=\d.*$/, '')), segs: s.segs, figures });
  }
} finally {
  await browser.close();
}
