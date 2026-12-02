// Gate BF round 1, checker C: every parcel's empty rows (the rows card read `/parcels/:id/row-list`, AN-19) against the
// feed's `rows_unplanted` rows, for each farm of a login. Usage:
// node scripts/parity/gates/bf/C-5-rows-all.mjs <email> > <scratch>/C-5-<who>.txt
import { open, show, wait, go } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';

const email = process.argv[2] ?? 'sahib@shoomla.az';
const browser = await launch();
try {
  const { page: p } = await open(browser, { email, width: 1280 });
  let token = null;
  p.on('request', (r) => {
    const a = r.headers().authorization;
    if (a) token = a;
  });
  await go(p, '/alerts');
  await wait(p, 600);
  const api = (path) =>
    p.evaluate(
      async ({ path, token }) => {
        const r = await fetch('http://localhost:3000' + path, { headers: { Authorization: token, Accept: 'application/json' } });
        let j = null;
        try { j = await r.json(); } catch {}
        return { status: r.status, j };
      },
      { path, token },
    );
  const me = await api('/v1/auth/me');
  const farms = (me.j?.data?.farms ?? me.j?.farms ?? []).map((f) => f.id ?? f.farmId);
  show('farms', farms);
  for (const farm of farms) {
    const parcels = [];
    for (let pg = 1; pg <= 3; pg += 1) {
      const r = await api(`/v1/parcels?farmId=${farm}&limit=100&page=${pg}`);
      if (r.status !== 200) { show(`parcels ${farm} status`, { status: r.status, j: JSON.stringify(r.j).slice(0, 200) }); break; }
      parcels.push(...(r.j?.data ?? []));
      if ((r.j?.data ?? []).length < 100) break;
    }
    const empty = [];
    for (const parcel of parcels) {
      const r = await api(`/v1/parcels/${parcel.id}/row-list?farmId=${farm}`);
      const n = r.j?.data?.emptyRowCount;
      if (r.status !== 200) empty.push(`${parcel.id}:status ${r.status}`);
      else if (n > 0) empty.push(`${parcel.id}:${n}`);
    }
    const feed = await api(`/v1/alerts?farmId=${farm}&limit=100`);
    const rows = (feed.j?.data ?? []).filter((x) => x.code === 'rows_unplanted').map((x) => `${x.parcelId}:${x.rowsUnplanted}`);
    const leases = (feed.j?.data ?? []).filter((x) => /^lease/.test(x.code)).map((x) => `${x.code}:${x.parcelId}`);
    show(`farm ${farm}`, { parcels: parcels.length, parcelsWithEmptyRows: empty.length, sample: empty.slice(0, 12), feedRowsUnplanted: rows, feedLeases: leases, feedCount: feed.j?.meta?.total ?? (feed.j?.data ?? []).length });
  }
  await p.context().close();
} finally {
  await browser.close();
}
