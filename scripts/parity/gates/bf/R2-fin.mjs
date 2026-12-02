// Gate BF round 2 (G-13 re-check): the «Maliyyə» rows of f2 and of «Bütün bağlar» against the module reads the same
// mock serves (salaries pending, balances today / nisyə, payroll today, farm settings), per login.
// Usage: node scripts/parity/gates/bf/R2-fin.mjs <email> <farmIds comma> > scripts/parity/gates/bf/out/R2-fin-<who>.txt
import { go, open, show, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';

const email = process.argv[2] ?? 'sahib@shoomla.az';
const farms = (process.argv[3] ?? 'f2,all').split(',');
const browser = await launch();
const keep = (r) => {
  const out = {};
  for (const k of ['code', 'farmId', 'severity', 'partyName', 'dueDate', 'overdueDays', 'amountOpen', 'salaryMonth', 'count', 'docNo', 'lotId', 'storageLotId', 'businessDate', 'userName', 'lockDateNew'])
    if (r[k] !== null && r[k] !== undefined) out[k] = r[k];
  return out;
};
try {
  const { page: p } = await open(browser, { email, width: 1280 });
  let token = null;
  p.on('request', (r) => {
    const a = r.headers().authorization;
    if (a) token = a;
  });
  await go(p, '/alerts');
  await wait(p, 1000);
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
  for (const farm of farms) {
    const all = await api(`/v1/alerts?farmId=${farm}&limit=100${farm === 'all' ? '' : '&belowNormDays=7'}`);
    const rows = (all.j?.data ?? []).filter((r) => r.category === 'FINANCE');
    show(`${farm} alerts status / all / finance`, [all.status, (all.j?.data ?? []).length, rows.length]);
    rows.forEach((r, i) => show(`${farm} fin ${i + 1}`, keep(r)));
    const sum = await api(`/v1/alerts/summary?farmId=${farm}${farm === 'all' ? '' : '&belowNormDays=7'}`);
    show(`${farm} summary`, JSON.stringify(sum.j?.data ?? sum.j).slice(0, 400));
    for (const path of [
      `/v1/finance/salaries/pending?farmId=${farm}&dueOnly=true&page=1&limit=100`,
      `/v1/balances/today?farmId=${farm}`,
      `/v1/finance/payroll-today?farmId=${farm}`,
      `/v1/balances/summary?farmId=${farm}`,
    ]) {
      const r = await api(path);
      show(`${farm} read ${path.split('?')[0]}`, [r.status, JSON.stringify(r.j?.data ?? r.j).slice(0, 900)]);
    }
    const nis = await api(`/v1/balances/nisye?farmId=${farm}&page=1&limit=100`);
    show(`${farm} nisye due rows`, [nis.status, (nis.j?.data ?? []).filter((x) => x.overdueDays > 0 || x.dueToday).map((x) => `${x.partyName}|${x.farmId}|${x.docNo}|open ${x.open}|late ${x.overdueDays}`)]);
    if (farm !== 'all') {
      const fs = await api(`/v1/farm-settings?farmId=${farm}`);
      const d = fs.j?.data ?? fs.j;
      show(`${farm} farm-settings`, { status: fs.status, salaryStartMonth: d?.salaryStartMonth, lockDate: d?.lockDate, lockNotice: d?.lockNotice });
    }
  }
} finally {
  await browser.close();
}
