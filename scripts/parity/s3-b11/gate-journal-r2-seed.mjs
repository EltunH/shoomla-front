// Gate S3 B11c round 2: do the two new seed receipts TA-033 / TA-034 move any B11a / B11b figure? Imports the mock
// `seedTaraMoves`, `seedTaraTypes` and `taraCalc` from the dev server (Vite serves the TS module) and compares every
// balance, owned share, deposit, party batch list, last send and location set with and without the two receipts.
// Usage: node scripts/parity/s3-b11/gate-journal-r2-seed.mjs
import { chromium } from '../proto.mjs';

const browser = await chromium.launch();
try {
  const p = await browser.newPage();
  await p.goto('http://localhost:5173/login');
  const out = await p.evaluate(async () => {
    const m = await import('/src/mocks/tara.ts');
    const types = m.seedTaraTypes();
    const all = m.seedTaraMoves();
    const without = all.filter((x) => x.id !== 'TA-033' && x.id !== 'TA-034');
    const farms = ['f1', 'f2'];
    const dump = (moves) => {
      const c = m.taraCalc(moves, types);
      const locs = [...c.locations].sort();
      const o = { locations: locs };
      for (const loc of locs)
        for (const t of types) {
          o[`bal ${loc} ${t.id}`] = c.balanceOf(loc, t.id);
          if (loc.startsWith('p:')) {
            for (const f of [['f1'], ['f2'], farms]) {
              o[`own ${loc} ${t.id} ${f}`] = c.ownAt(loc, t.id, f);
              o[`batches ${loc} ${t.id} ${f}`] = JSON.stringify(c.batchesAt(loc, t.id, f));
            }
            o[`last ${loc} ${t.id}`] = c.lastOutAt(loc, t.id);
          }
        }
      for (const loc of locs.filter((l) => l.startsWith('p:'))) {
        for (const f of [['f1'], ['f2'], farms]) o[`dep ${loc} ${f}`] = c.depositAt(loc, f);
        o[`last ${loc}`] = c.lastOutAt(loc);
      }
      o.hasReceipts = types.map((t) => `${t.id}:${moves.some((x) => x.typeId === t.id || x.typeIdTo === t.id)}`);
      return o;
    };
    const a = dump(all);
    const b = dump(without);
    const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])];
    const diff = keys.filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k])).map((k) => `${k}: with ${JSON.stringify(a[k])} / without ${JSON.stringify(b[k])}`);
    return { moves: [all.length, without.length], keys: keys.length, diff, sample: Object.entries(a).filter(([k]) => k.startsWith('bal ')).map(([k, v]) => `${k}=${v}`) };
  });
  console.log(JSON.stringify(out, null, 1));
} finally {
  await browser.close();
}
