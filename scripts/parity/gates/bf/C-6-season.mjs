// Gate BF round 1, checker C: P:14678 shows a dose row only while the work's season is open. Close the f1 Alma season
// through the mock API (in the page) and read the feed's dose_deviation rows before / after.
// Usage: node scripts/parity/gates/bf/C-6-season.mjs > <scratch>/C-6.txt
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
  const dose = async () => ((await api('GET', '/v1/alerts?farmId=f1&limit=100')).j?.data ?? []).filter((x) => x.code === 'dose_deviation').map((x) => `${x.docNo} ${x.businessDate} ${x.parcelId}`);
  show('dose rows before', await dose());
  const seasons = await api('GET', '/v1/seasons?farmId=f1&limit=50');
  show('seasons f1', (seasons.j?.data ?? []).map((s) => `${s.id} ${s.productName ?? ''} ${s.status} ${s.startOn}..${s.endOn ?? ''}`));
  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const r = await api('POST', '/v1/seasons/sz-f1-alma/close', { farmId: 'f1', endOn: today, reason: 'gate C test' });
  show('close sz-f1-alma', { status: r.status, err: r.j?.error ? `${r.j.error.code} ${r.j.error.message} ${JSON.stringify(r.j.error.details ?? '').slice(0, 200)}` : null, now: r.j?.data?.status });
  show('dose rows after', await dose());
  await p.context().close();
} finally {
  await browser.close();
}
