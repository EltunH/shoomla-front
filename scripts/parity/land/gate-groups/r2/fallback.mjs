// Gate land-row-groups round 2, G-4: the kvartal detail when the backend sends no `groupSectionCounts` (AN-153 not
// shipped). The page's own MSW worker gets a one-off GET /v1/parcels/:id override that nulls the counts; f2k4 (two
// groups, sections 60 + 40 m) and f2k1 set with a gap. Prints the «Seksiya» value and the chips.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/land/gate-groups/r2/fallback.mjs [width]
import { chromium, openApp } from '../../../a3-sz/gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  for (const [id, gap] of [['f2k4', 0], ['f2k1', 250], ['f2k3', 0]]) {
    const p = await openApp(browser, width, 'sahib@shoomla.az', '/dashboard');
    await p.waitForTimeout(800);
    await p.evaluate(async ({ id, gap }) => {
      const res = performance.getEntriesByType('resource').map((e) => e.name);
      const { db, withFigures } = await import(res.find((n) => n.includes('/src/mocks/db.ts')));
      if (id === 'f2k1') {
        const i = db.parcels.findIndex((x) => x.id === id);
        const { areaM2, treeCount, rowCount, rowLengthCm, groupSectionCounts, ...seed } = db.parcels[i];
        db.parcels[i] = withFigures({ ...seed, rowGroups: [{ rowCount: 10, lengthCm: 20_500 }, { rowCount: 5, lengthCm: 15_000 }], sectionGapCm: gap });
      }
      const { worker } = await import(res.find((n) => n.includes('/src/mocks/browser.ts')));
      const { http, HttpResponse, bypass } = await import(res.find((n) => /\/deps\/msw\.js/.test(n)));
      worker.use(
        http.get(new RegExp(`/v1/parcels/${id}$`), async ({ request }) => {
          const real = await fetch(bypass(request)).catch(() => null);
          const body = real && real.ok ? await real.json() : null;
          if (body) { body.data.groupSectionCounts = null; return HttpResponse.json(body); }
          // No network backend: build the answer from the db like the handler does.
          const parcel = db.parcels.find((x) => x.id === id);
          return HttpResponse.json({ data: { ...parcel, groupSectionCounts: null, tenure: 'OWNED' } });
        }),
      );
      const scope = res.find((n) => n.includes('/farm-scope/store/useFarmScopeStore'));
      if (scope) { const { useFarmScopeStore } = await import(scope); useFarmScopeStore.getState().select('f2'); }
      history.pushState({}, '', '/orchards/' + id);
      dispatchEvent(new PopStateEvent('popstate'));
    }, { id, gap });
    await p.waitForTimeout(2000);
    const out = await p.evaluate(() => {
      const dt = [...document.querySelectorAll('main dt')].find((e) => /^(Seksiya|Blok)$/.test(e.innerText.trim()));
      return { value: dt?.nextElementSibling?.innerText ?? null, chips: [...document.querySelectorAll('[data-row-groups] li')].map((li) => li.innerText) };
    });
    console.log(`A ${width} ${id} counts null: ${JSON.stringify(out)}`);
    await p.context().close();
  }
} finally {
  await browser.close();
}
