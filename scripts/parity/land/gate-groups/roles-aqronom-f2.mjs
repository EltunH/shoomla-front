// Gate land-row-groups round 1: roles.mjs for aqronom on f2k4 (aqronom has no f1 access).
// parcel opened by SPA navigation; reports the «Seksiya» value and the row-group chips per demo login.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/land/gate-groups/roles.mjs [width]
import { chromium, openApp, show } from '../../a3-sz/gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  for (const who of ['aqronom']) {
    const p = await openApp(browser, width, `${who}@shoomla.az`, '/dashboard');
    await p.evaluate(async () => {
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/db.ts'));
      const { db, withFigures } = await import(url);
      const i = db.parcels.findIndex((x) => x.id === 'f2k4');
      const { areaM2, treeCount, rowCount, rowLengthCm, groupSectionCounts, ...seed } = db.parcels[i];
      db.parcels[i] = withFigures({ ...seed, rowGroups: [{ rowCount: 2, lengthCm: 11_800 }, { rowCount: 50, lengthCm: 30_500 }], sectionLengthsCm: [10_000, 10_000, 10_000, 10_000], sectionGapCm: 0 });
      history.pushState({}, '', '/orchards/f2k4');
      dispatchEvent(new PopStateEvent('popstate'));
    });
    await p.waitForTimeout(1800);
    show(who, {
      url: new URL(p.url()).pathname,
      ...(await p.evaluate(() => {
        const dt = [...document.querySelectorAll('main dt')].find((e) => e.innerText.trim() === 'Blok');
        return {
          value: dt?.nextElementSibling?.innerText ?? null,
          caption: document.querySelector('[data-row-groups] p')?.innerText ?? null,
          chips: [...document.querySelectorAll('[data-row-groups] li')].map((li) => li.innerText),
        };
      })),
    });
    await p.context().close();
  }
} finally {
  await browser.close();
}
