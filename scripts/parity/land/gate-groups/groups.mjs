// Gate land-row-groups round 1: the kvartal detail «Seksiya» attribute text (P:10671-10674) and the row groups block
// (caption + chips, P:601-610, P:10703-10704) on both sides, at one width. For every case it reads the «Seksiya»
// value (text, font, rect, overflow) and the row groups block (rule, gap above, caption style, every chip's text and
// computed style, chip gaps, wrap) plus horizontal page overflow.
// Prototype: owner data with rowGroups / seksiyalar / seksGap / terminology changed in agriUserData.v1 (this browser
// only). App: the page's own MSW db parcels changed (figures recomputed with db.ts `withFigures`), SPA navigation.
// Usage: SHOOMLA_OWNER_DATA=<file> node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs \
//          scripts/parity/land/gate-groups/groups.mjs proto|app [width] [blok]
import { chromium, openApp, openProto } from '../../a3-sz/gate-s1/lib.mjs';
import { protoNav } from '../../a3-pl/gate/h.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 1280);
const blok = process.argv[4] === 'blok';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v, null, 1)}`);
const browser = await chromium.launch();

// Reads the attribute whose label is one of `labels` and the row-groups block, inside the visible detail.
const read = (p, labels) =>
  p.evaluate((labels) => {
    const vis = (e) => e.getClientRects().length > 0;
    const f = (n) => Math.round(n * 10) / 10;
    const rootSel = document.querySelector('[data-screen-label="Kvartal detalı"]') ?? document.querySelector('main') ?? document.body;
    const leaves = [...rootSel.querySelectorAll('*')].filter((e) => vis(e) && e.children.length === 0);
    const labelEl = leaves.find((e) => labels.includes((e.innerText || '').trim()) && getComputedStyle(e).fontSize === '11px');
    const valueEl = labelEl?.nextElementSibling;
    const vs = valueEl && getComputedStyle(valueEl);
    const vr = valueEl?.getBoundingClientRect();
    const value = valueEl
      ? {
          text: valueEl.innerText,
          font: `${vs.fontSize}/${vs.fontWeight} ${vs.color} lh ${vs.lineHeight} fvn ${vs.fontVariantNumeric}`,
          rect: `${f(vr.x)},${f(vr.y)} ${f(vr.width)}x${f(vr.height)}`,
          lines: Math.round(vr.height / (parseFloat(vs.lineHeight) || parseFloat(vs.fontSize) * 1.2)),
          overflow: f(valueEl.scrollWidth - valueEl.clientWidth),
          // Unwrapped text width (tabular vs proportional digits): a nowrap clone in the same element.
          textWidth: (() => { const c = valueEl.cloneNode(true); c.style.cssText += ';position:absolute;visibility:hidden;white-space:nowrap;width:auto'; valueEl.parentElement.appendChild(c); const w = c.getBoundingClientRect().width; c.remove(); return f(w); })(),
          label: `${labelEl.innerText} ${getComputedStyle(labelEl).color}`,
        }
      : null;
    const cap = leaves.find((e) => /^(Cərgə qrupları|Row groups)/.test((e.innerText || '').trim()));
    let block = null;
    if (cap) {
      const box = cap.parentElement;
      const bs = getComputedStyle(box);
      const br = box.getBoundingClientRect();
      const cs = getComputedStyle(cap);
      const cr = cap.getBoundingClientRect();
      const list = cap.nextElementSibling;
      const ls = getComputedStyle(list);
      const chips = [...list.children].map((c) => {
        const s = getComputedStyle(c);
        const r = c.getBoundingClientRect();
        return `«${c.innerText}» ${f(r.x)},${f(r.y)} ${f(r.width)}x${f(r.height)} bg ${s.backgroundColor} border ${s.borderTopWidth} ${s.borderTopColor} r ${s.borderRadius} pad ${s.padding} ${s.fontSize}/${s.fontWeight} ${s.color} lh ${s.lineHeight} fvn ${s.fontVariantNumeric} disp ${s.display}`;
      });
      const prev = [...rootSel.querySelectorAll('*')].filter((e) => vis(e) && !e.contains(box) && !box.contains(e) && e.getBoundingClientRect().bottom <= br.top + 0.5 && e.getBoundingClientRect().height > 0).sort((a, z) => z.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom)[0];
      block = {
        box: `${f(br.x)},${f(br.y)} ${f(br.width)}x${f(br.height)} borderTop ${bs.borderTopWidth} ${bs.borderTopColor} padTop ${bs.paddingTop}`,
        gapAbove: prev ? f(br.top - prev.getBoundingClientRect().bottom) : null,
        above: prev ? `${prev.tagName} «${(prev.innerText || '').trim().slice(0, 40).replace(/\n/g, ' | ')}»` : null,
        caption: `«${cap.innerText}» ${cs.fontSize}/${cs.fontWeight} ${cs.color} lh ${cs.lineHeight} ${f(cr.width)}x${f(cr.height)} capToList ${f(list.getBoundingClientRect().top - cr.bottom)}`,
        list: `${ls.display} gap ${ls.rowGap}/${ls.columnGap} wrap ${ls.flexWrap} ${f(list.getBoundingClientRect().width)}x${f(list.getBoundingClientRect().height)}`,
        chips,
      };
    }
    return { value, block, pageOverflow: document.documentElement.scrollWidth > innerWidth };
  }, labels);

// ---- prototype ----
const openKv = async (p, name, farm) => {
  // Narrow widths hide the header search: pick the farm, then click the kvartal card (gate-note/note.mjs).
  if (!(await p.locator('header input').first().isVisible())) {
    await p.locator('header button').nth(1).click(); await p.waitForTimeout(300);
    await p.locator('header .agri-row').getByText(farm, { exact: true }).first().click(); await p.waitForTimeout(800);
    const [prod, label] = name.split(' bağı · ');
    const card = await p.evaluateHandle(({ prod, label }) => [...document.querySelectorAll('main div')].find((d) => d.offsetParent && getComputedStyle(d).borderRadius === '12px' && getComputedStyle(d).cursor === 'pointer' && d.innerText.split('\n')[0].trim() === label && d.innerText.includes(prod + ' ·')), { prod, label });
    await card.asElement().click();
    await p.waitForTimeout(900);
    return;
  }
  await p.locator('header input').first().fill(name);
  await p.waitForTimeout(500);
  await p.locator('header .agri-row').filter({ hasText: name }).filter({ hasText: farm + ' · kvartal' }).first().click();
  await p.waitForTimeout(900);
};
const seks = (...lens) => lens.map((len, i) => ({ label: `${i + 1}-ci seksiya`, len }));
const mutate = (u) => {
  const k = u.userKvartals;
  // Group shorter than one section (144 < 150 → 1 section), two sections, no gap.
  Object.assign(k.f1k2, { rows: 60, rowGroups: [{ count: 40, len: 180, tpr: null }, { count: 20, len: 144, tpr: null }], seksiyalar: seks(150, 150), seksGap: 0 });
  // Decimal lengths and gap.
  Object.assign(k.u1784120320989, { rows: 15, rowGroups: [{ count: 10, len: 200, tpr: null }, { count: 5, len: 160.5, tpr: null }], seksiyalar: seks(112.5, 87.5), seksGap: 2.5 });
  // A group longer than all sections; a 1 cm leftover past two sections (clipSegs `rem<=0.01`, P:7231).
  Object.assign(k.u1790852415449, { rows: 3, rowGroups: [{ count: 1, len: 200.01, tpr: null }, { count: 1, len: 50, tpr: null }, { count: 1, len: 400, tpr: null }], seksiyalar: seks(100, 100, 100), seksGap: 0 });
  if (blok) u.terminology = { l2: 'Kvartal', l3: 'Blok' };
};
const PROTO_CASES = [
  ['one group, 2 sections (f1k1, unchanged)', 'Alma bağı · 1-ci kvartal'],
  ['3 groups, 6 sections, gap 6 (Şaftalı 2-ci, owner data)', 'Şaftalı bağı · 2-ci kvartal'],
  ['3 groups, no sections (Alma 4-cü, owner data)', 'Alma bağı · 4-cü kvartal'],
  ['2 groups, group shorter than a section (f1k2 set)', 'Alma bağı · 2-ci kvartal'],
  ['2 groups, decimals + gap 2.5 (Şaftalı 3-cü set)', 'Şaftalı bağı · 3-cü kvartal'],
  ['3 groups, 200.01 / 50 / 400 m over 3 × 100 (Nar 1-ci set)', 'Nar bağı · 1-ci kvartal'],
];

// ---- app ----
// Same shapes in cm; f2 parcels carry the tenant term «Blok».
const APP_SET = {
  f1k2: { rowGroups: [{ rowCount: 50, lengthCm: 30_500 }, { rowCount: 10, lengthCm: 50_000 }, { rowCount: 5, lengthCm: 60_000 }], sectionLengthsCm: [10_000, 10_000, 10_000, 10_000, 10_000, 10_000], sectionGapCm: 600 },
  f1k3: { rowGroups: [{ rowCount: 2, lengthCm: 11_800 }, { rowCount: 1, lengthCm: 15_000 }, { rowCount: 1, lengthCm: 15_300 }], sectionLengthsCm: null, sectionGapCm: 0 },
  f1k4: { rowGroups: [{ rowCount: 40, lengthCm: 18_000 }, { rowCount: 20, lengthCm: 14_400 }], sectionLengthsCm: [15_000, 15_000], sectionGapCm: 0 },
  f2k1: { rowGroups: [{ rowCount: 10, lengthCm: 20_000 }, { rowCount: 5, lengthCm: 16_050 }], sectionLengthsCm: [11_250, 8_750], sectionGapCm: 250 },
  f2k4: { sectionLengthsCm: null, sectionGapCm: 0 },
  f2k2: { rowGroups: [{ rowCount: 1, lengthCm: 20_001 }, { rowCount: 1, lengthCm: 5_000 }, { rowCount: 1, lengthCm: 40_000 }], sectionLengthsCm: [10_000, 10_000, 10_000], sectionGapCm: 0 },
};
const APP_CASES = [
  ['one group, 2 sections (f1k1, unchanged)', 'f1k1', 'pre'],
  ['one group, no sections (f1k2 before set)', 'f1k2', 'pre'],
  ['one group, 2 sections, Blok (f2k3 unchanged)', 'f2k3', 'pre'],
  ['2 groups, 2 sections, Blok term (f2k4 seed)', 'f2k4', 'pre'],
  ['3 groups, 6 sections, gap 6 (f1k2 set)', 'f1k2'],
  ['3 groups, no sections (f1k3 set)', 'f1k3'],
  ['2 groups, group shorter than a section (f1k4 set)', 'f1k4'],
  ['2 groups, decimals + gap 2.5, Blok (f2k1 set)', 'f2k1'],
  ['3 groups, 200.01 / 50 / 400 m over 3 × 100, Blok (f2k2 set)', 'f2k2'],
  ['2 groups, no sections, Blok (f2k4 set)', 'f2k4'],
];

try {
  if (side === 'proto') {
    let p = null;
    for (const [tag, name, farm = 'Quba Bağı'] of PROTO_CASES) {
      try {
        if (!p || width < 960) {
          if (p) await p.context().close();
          p = await openProto(browser, width, { mutate, noNav: true });
          await protoNav(p, width, 'Bağlar & Torpaq');
        }
        await openKv(p, name, farm);
        show(`P ${width}${blok ? ' blok' : ''} ${tag}`, await read(p, ['Seksiya', 'Blok']));
      } catch (e) {
        show(`P ${width} ${tag} FAILED`, String(e).slice(0, 300));
      }
    }
  } else {
    // Two contexts: the unchanged parcels first (the query cache would keep them), then the set ones.
    for (const phase of ['pre', 'set']) {
      const p = await openApp(browser, width, 'sahib@shoomla.az', '/dashboard');
      await p.waitForTimeout(800);
      if (phase === 'set')
        await p.evaluate(async (sets) => {
          const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/db.ts'));
          const { db, withFigures } = await import(url);
          for (const [id, patch] of Object.entries(sets)) {
            const i = db.parcels.findIndex((x) => x.id === id);
            const { areaM2, treeCount, rowCount, rowLengthCm, groupSectionCounts, ...seed } = db.parcels[i];
            db.parcels[i] = withFigures({ ...seed, ...patch });
          }
        }, APP_SET);
      for (const [tag, id, pre] of APP_CASES) {
        if ((phase === 'pre') !== Boolean(pre)) continue;
        await p.evaluate(async (id) => {
          const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/farm-scope/store/useFarmScopeStore'));
          if (url) { const { useFarmScopeStore } = await import(url); useFarmScopeStore.getState().select(id.slice(0, 2)); }
          history.pushState({}, '', '/orchards/' + id);
          dispatchEvent(new PopStateEvent('popstate'));
        }, id);
        await p.waitForTimeout(1800);
        show(`A ${width} ${tag} url=${new URL(p.url()).pathname}`, await read(p, ['Seksiya', 'Blok']));
      }
      await p.context().close();
    }
  }
} finally {
  await browser.close();
}
