// Gate land-row-groups round 2: the geometry that reads the changed section clipping (`segmentsOf` stops at a rest of
// ≤ 1 cm like `clipSegs`, P:7231). Per case: «Ölçü» (area, capacity, rows), «Seksiya» text, row-group chips, and the
// sections of one row of the second group (prototype row detail, P:10647-10669 / app «Cərgələr» card from GET /rows).
// Prototype: owner data, Quba «Nar bağı · 1-ci kvartal» (rowSpace 3,8, treeGap 3) set per case in agriUserData.v1.
// App: f2k2 in the page's own MSW db set to the same spacing and geometry (figures recomputed with `withFigures`).
// Usage: SHOOMLA_OWNER_DATA=<file> node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs \
//          scripts/parity/land/gate-groups/r2/geometry.mjs proto|app [width]
import { chromium, openApp, openProto } from '../../../a3-sz/gate-s1/lib.mjs';
import { protoNav } from '../../../a3-pl/gate/h.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v, null, 1)}`);
const browser = await chromium.launch();

const seks = (...lens) => lens.map((len, i) => ({ label: `${i + 1}-ci seksiya`, len }));
// [tag, groups [count, len m], sections m, gap m, row to open]
const CASES = [
  ['A tolerance: 100 × 300 m + 100 × 200,01 m over 3 × 100 m, gap 6', [[100, 300], [100, 200.01]], [100, 100, 100], 6, 150],
  ['B 2 cm rest: 100 × 300 m + 100 × 200,02 m over 3 × 100 m, gap 6', [[100, 300], [100, 200.02]], [100, 100, 100], 6, 150],
  ['C 1 cm row: 100 × 300 m + 1 × 0,01 m over 3 × 100 m, gap 6', [[100, 300], [1, 0.01]], [100, 100, 100], 6, 101],
  ['D float: 10 × 210 m + 10 × 105,01 m over 105 + 105 m, gap 0', [[10, 210], [10, 105.01]], [105, 105], 0, 15],
];

const read = (p) =>
  p.evaluate(() => {
    const vis = (e) => e.getClientRects().length > 0;
    const root = document.querySelector('[data-screen-label="Kvartal detalı"]') ?? document.querySelector('main');
    const leaves = [...root.querySelectorAll('*')].filter((e) => vis(e) && e.children.length === 0);
    const val = (labels) => {
      const l = leaves.find((e) => labels.includes((e.innerText || '').trim()) && getComputedStyle(e).fontSize === '11px');
      return l?.nextElementSibling?.innerText ?? null;
    };
    const cap = leaves.find((e) => /^Cərgə qrupları/.test((e.innerText || '').trim()));
    return {
      size: val(['Ölçü']),
      section: val(['Seksiya', 'Blok']),
      chips: cap ? [...cap.nextElementSibling.children].map((c) => c.innerText) : null,
    };
  });

try {
  for (const [tag, groups, sections, gap, row] of CASES) {
    if (side === 'proto') {
      const mutate = (u) => {
        Object.assign(u.userKvartals.u1790852415449, {
          rows: groups.reduce((a, g) => a + g[0], 0),
          rowGroups: groups.map(([count, len]) => ({ count, len, tpr: null })),
          seksiyalar: seks(...sections),
          seksGap: gap,
        });
      };
      const p = await openProto(browser, width, { mutate, noNav: true });
      await protoNav(p, width, 'Bağlar & Torpaq');
      if (await p.locator('header input').first().isVisible()) {
        await p.locator('header input').first().fill('Nar bağı · 1-ci kvartal');
        await p.waitForTimeout(500);
        await p.locator('header .agri-row').filter({ hasText: 'Nar bağı · 1-ci kvartal' }).first().click();
      } else {
        const card = await p.evaluateHandle(() => [...document.querySelectorAll('main div')].find((d) => d.offsetParent && getComputedStyle(d).borderRadius === '12px' && getComputedStyle(d).cursor === 'pointer' && d.innerText.split('\n')[0].trim() === '1-ci kvartal' && d.innerText.includes('Nar ·')));
        await card.asElement().click();
      }
      await p.waitForTimeout(1000);
      const out = await read(p);
      // The row list item and its detail (P:10647-10669: row meta, P:10748+: row detail with the section breakdown).
      const rowEl = await p.evaluateHandle((row) => [...document.querySelectorAll('div')].find((d) => d.offsetParent && getComputedStyle(d).cursor === 'pointer' && (d.innerText || '').trim().startsWith(`Cərgə ${row}\n`)), row);
      out.rowItem = (await rowEl.evaluate((e) => (e ? e.innerText.replace(/\n/g, ' | ') : null)).catch(() => null));
      if (out.rowItem) {
        await rowEl.asElement().click();
        await p.waitForTimeout(900);
        out.rowDetail = await p.evaluate(() => [...document.querySelectorAll('div, span')].filter((e) => e.offsetParent && e.children.length === 0 && /seksiya|ağac|\bm\b/i.test(e.innerText || '') && (e.innerText || '').length < 90).map((e) => e.innerText.trim()).filter((t, i, a) => a.indexOf(t) === i).slice(0, 40));
      }
      show(`P ${width} ${tag}`, out);
      await p.context().close();
    } else {
      const p = await openApp(browser, width, 'sahib@shoomla.az', '/dashboard');
      await p.waitForTimeout(800);
      await p.evaluate(async ({ groups, sections, gap }) => {
        const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/db.ts'));
        const { db, withFigures } = await import(url);
        const i = db.parcels.findIndex((x) => x.id === 'f2k2');
        const { areaM2, treeCount, rowCount, rowLengthCm, groupSectionCounts, ...seed } = db.parcels[i];
        db.parcels[i] = withFigures({
          ...seed,
          rowSpacingCm: 380,
          treeSpacingCm: 300,
          rowGroups: groups.map(([count, len]) => ({ rowCount: count, lengthCm: Math.round(len * 100), treesPerRow: null })),
          sectionLengthsCm: sections.map((s) => Math.round(s * 100)),
          sectionGapCm: Math.round(gap * 100),
        });
        const scope = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/farm-scope/store/useFarmScopeStore'));
        if (scope) { const { useFarmScopeStore } = await import(scope); useFarmScopeStore.getState().select('f2'); }
        history.pushState({}, '', '/orchards/f2k2');
        dispatchEvent(new PopStateEvent('popstate'));
      }, { groups, sections, gap });
      await p.waitForTimeout(2000);
      const out = await read(p);
      // «Cərgələr» card: every group line with its section chips (GET /rows).
      out.rowGroups = await p.evaluate(() => {
        const card = [...document.querySelectorAll('main section, main div')].find((e) => /^Cərgələr/.test((e.innerText || '').trim()) && e.querySelector('ul'));
        return card ? [...card.querySelectorAll(':scope ul > li')].filter((li) => li.querySelector('p')).map((li) => li.innerText.replace(/\n/g, ' | ')) : null;
      });
      show(`A ${width} ${tag}`, out);
      await p.context().close();
    }
  }
} finally {
  await browser.close();
}
