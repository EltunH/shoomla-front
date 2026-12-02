// Gate BF round 1, checker C: the module reads behind the fixed rows (rows of f1k4, tara at parties, the tank balance)
// and the min-stock row before / after a purchase that lifts the stock over its minimum (mock API in the page).
// Usage: node scripts/parity/gates/bf/C-3-data.mjs > <scratch>/C-3.txt
import { open, show, wait, go } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';

const browser = await launch();
try {
  const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width: 1280 });
  let token = null;
  p.on('request', (r) => {
    const a = r.headers().authorization;
    if (a) token = a;
  });
  await go(p, '/alerts');
  await wait(p, 600);
  const api = (method, path, body) =>
    p.evaluate(
      async ({ method, path, body, token }) => {
        const r = await fetch('http://localhost:3000' + path, { method, headers: { Authorization: token, 'Content-Type': 'application/json', Accept: 'application/json' }, body: body ? JSON.stringify(body) : undefined });
        let j = null;
        try { j = await r.json(); } catch {}
        return { status: r.status, j };
      },
      { method, path, body, token },
    );
  const feed = async (farmId, codes) => {
    const r = await api('GET', `/v1/alerts?farmId=${farmId}&limit=100`);
    return (r.j?.data ?? []).filter((x) => codes.includes(x.code)).map((x) => ({ code: x.code, parcelId: x.parcelId, rowsUnplanted: x.rowsUnplanted, materialId: x.materialId, inStockMilli: x.inStockMilli, minMilli: x.minMilli, partyName: x.partyName, ageDays: x.ageDays, names: x.names }));
  };
  for (const [farm, id] of [['f1', 'f1k4'], ['f2', 'f2k4'], ['f2', 'f2k3'], ['f1', 'f1k1'], ['f1', 'f1k2'], ['f1', 'f1k3']]) {
    const r = await api('GET', `/v1/parcels/${id}/row-list?farmId=${farm}`);
    const d = r.j?.data ?? r.j;
    show(`row-list ${id}`, { status: r.status, emptyRowCount: d?.emptyRowCount, emptySections: d?.emptySections, rows: Array.isArray(d?.rows) ? d.rows.length : null });
  }
  show('feed f1 rows_unplanted', await feed('f1', ['rows_unplanted']));
  show('feed f2 rows_unplanted', await feed('f2', ['rows_unplanted']));

  const tara = await api('GET', '/v1/tara/balances?farmId=f1&limit=50');
  for (const r of tara.j?.data ?? []) if (r.partyId) show('tara at party', { party: r.partyName, type: r.typeName, balance: r.balanceMilli / 1000, ageDays: r.ageDays, isWarn: r.isWarn, batches: (r.batches ?? []).map((b) => `${b.date}:${b.qtyMilli / 1000}`) });
  show('feed f1 tara_out_long', await feed('f1', ['tara_out_long']));

  show('W3 before', await feed('f2', ['stock_below_min']));
  const today = new Date();
  const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const b = await api('POST', '/v1/purchases', { clientUuid: crypto.randomUUID(), farmId: 'f2', materialId: 'mat-f2-topaz', quantityMilli: 5000, kind: 'EXPENSE', businessDate: iso, retro: true });
  show('W3 purchase retro +5', { status: b.status, err: b.j?.error ? `${b.j.error.code} ${b.j.error.message}` : null });
  show('W3 after', await feed('f2', ['stock_below_min']));
  await p.context().close();
} finally {
  await browser.close();
}
