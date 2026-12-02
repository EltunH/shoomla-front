// Gate BF round 1, checker C: does the mock derive the field / land / stock / machinery alerts from its own data, or
// serve fixed demo rows? Reads the feed and the module reads the rows stand on, then changes the data through the mock
// API (in the page) and reads the feed again. Usage: node scripts/parity/gates/bf/C-1-derived.mjs > <scratch>/C-1.txt
import { open, show, wait, go } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';

const browser = await launch();
const pick = (rows, codes) =>
  rows
    .filter((r) => codes.includes(r.code))
    .map((r) => {
      const keep = {};
      for (const k of ['code', 'farmId', 'severity', 'parcelId', 'planId', 'businessDate', 'userName', 'names', 'leftMilli', 'minMilli', 'inStockMilli', 'materialId', 'materialName', 'partyName', 'ageDays', 'rowsUnplanted', 'safeOn', 'tankName', 'machineName', 'docNo', 'workEntryId'])
        if (r[k] !== null && r[k] !== undefined) keep[k] = r[k];
      return keep;
    });
const FIELD = ['attendance_unassigned_today', 'attendance_pending', 'phi_window', 'phi_sold', 'rei_hand_window', 'rei_machine_window', 'wash_window', 'irrigation_due_today', 'irrigation_overdue', 'irrigation_plan_ended_by_other', 'lease_expired', 'lease_expiring', 'rows_unplanted', 'stock_below_min', 'tara_out_long', 'fuel_tank_low', 'machine_service_due', 'machine_inspection_due'];

try {
  const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width: 1280 });
  let token = null;
  p.on('request', (r) => {
    const a = r.headers().authorization;
    if (a) token = a;
  });
  await go(p, '/alerts');
  await wait(p, 800);
  show('token', token ? 'captured' : 'MISSING');
  const api = (method, path, body) =>
    p.evaluate(
      async ({ method, path, body, token }) => {
        const r = await fetch("http://localhost:3000" + path, { method, headers: { Authorization: token, 'Content-Type': 'application/json', Accept: 'application/json' }, body: body ? JSON.stringify(body) : undefined });
        let j = null;
        try { j = await r.json(); } catch {}
        return { status: r.status, j };
      },
      { method, path, body, token },
    );
  const feed = async (farmId) => {
    const r = await api('GET', `/v1/alerts?farmId=${farmId}&limit=100&belowNormDays=0`);
    if (r.status !== 200) show(`feed ${farmId} status`, { status: r.status, j: JSON.stringify(r.j).slice(0, 300) });
    return r.j?.data ?? r.j?.items ?? r.j?.content ?? r.j;
  };
  const rowsOf = (f) => (Array.isArray(f) ? f : f?.items ?? f?.content ?? []);

  const f1 = rowsOf(await feed('f1'));
  const f2 = rowsOf(await feed('f2'));
  show('F1 count', f1.length);
  pick(f1, FIELD).forEach((r, i) => show(`F1 ${i + 1}`, r));
  pick(f2, FIELD).forEach((r, i) => show(`F2 ${i + 1}`, r));

  // 1. Fuel: the tank options read the tanks' balances (purchases - issues).
  const tanks = await api('GET', '/v1/fuel-tanks/options?farmId=f1');
  show('fuel-tanks/options f1', tanks.j?.data ?? tanks.j);

  // 2. Rows: the parcel rows read of f1k4 (the rows_unplanted row) and of f2k4 (no planting).
  for (const [farm, id] of [['f1', 'f1k4'], ['f2', 'f2k4'], ['f1', 'f1k1']]) {
    const r = await api('GET', `/v1/parcels/${id}/rows?farmId=${farm}`);
    const d = r.j?.data ?? r.j;
    show(`rows ${id}`, { status: r.status, keys: d && typeof d === 'object' ? Object.keys(d) : null, text: JSON.stringify(d).slice(0, 400) });
  }

  // 3. Attendance: the days on record (pending, today), and the unassigned staff of today.
  const att = await api('GET', '/v1/attendance-days?farmId=f1&limit=50');
  if (att.status !== 200) show('attendance-days status', { status: att.status, j: JSON.stringify(att.j).slice(0, 300) });
  const days = att.j?.data ?? att.j;
  (Array.isArray(days) ? days : days?.items ?? []).forEach((d) =>
    show('attendance-day f1', { day: d.day, status: d.status, by: d.createdByName ?? d.authorName ?? d.byName ?? null, staff: (d.staffIds ?? d.staff ?? []).length }),
  );
  const today = new Date();
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const month = iso(today).slice(0, 7);
  const sheet = await api('GET', `/v1/work-entries/attendance?farmId=f1&month=${month}`);
  show('work-entries/attendance status', sheet.status);
  const s = JSON.stringify(sheet.j?.data ?? sheet.j ?? null);
  const at = s.indexOf('unassignedStaffIds');
  show('attendance sheet unassigned (excerpt)', at >= 0 ? s.slice(Math.max(0, at - 120), at + 200) : s.slice(0, 300));

  // 4. Tara: the balances at parties.
  const tara = await api('GET', '/v1/tara/balances?farmId=f1&limit=50');
  const tb = tara.j?.data ?? tara.j;
  show('tara/balances f1', JSON.stringify(tb).slice(0, 1500));

  // 5. Work entries with PHI / re-entry flags in the window (completed sprays of the last 30 days).
  const arr = [];
  for (let pg = 1; pg <= 4; pg += 1) {
    const we = await api('GET', `/v1/work-entries?farmId=f1&limit=100&page=${pg}`);
    if (we.status !== 200) { show('work-entries status', { status: we.status, j: JSON.stringify(we.j).slice(0, 300) }); break; }
    const list = we.j?.data ?? [];
    arr.push(...list);
    if (list.length < 100) break;
  }
  show('work-entries f1 last 40 days', arr.length);
  arr.filter((w) => w.phiFlag || w.reiFlag || /Dərman/.test(w.taskName ?? '')).forEach((w) => show('we', { docNo: w.docNo, date: w.businessDate, parcel: w.parcelId, task: w.taskName, status: w.status, phi: w.phiFlag ? JSON.stringify(w.phiFlag).slice(0, 120) : null, rei: w.reiFlag ? JSON.stringify(w.reiFlag).slice(0, 120) : null }));

  // ---- Writes: change the data, read the feed again. ----
  // W1 irrigation: end the plan of the «due today» / «overdue» row.
  const irr = f1.filter((r) => r.code === 'irrigation_due_today' || r.code === 'irrigation_overdue');
  for (const r of irr) {
    const end = await api('POST', `/v1/irrigation/plans/${r.planId}/end`, { farmId: 'f1', reason: 'gate C test' });
    show(`W1 end ${r.planId}`, { status: end.status, err: end.j?.error?.code ?? null });
  }
  const f1b = rowsOf(await feed('f1'));
  show('W1 irrigation rows after end', pick(f1b, ['irrigation_due_today', 'irrigation_overdue']));

  // W2 attendance: approve the real pending day(s) on record.
  for (const d of (Array.isArray(days) ? days : days?.items ?? []).filter((d) => d.status === 'PENDING')) {
    const ap = await api('POST', `/v1/attendance-days/${d.day}/approve`, { farmId: 'f1' });
    show(`W2 approve ${d.day}`, { status: ap.status, err: ap.j?.error?.code ?? null });
  }
  const f1c = rowsOf(await feed('f1'));
  show('W2 attendance rows after approve', pick(f1c, ['attendance_pending', 'attendance_unassigned_today']));

  // W3 stock: buy the f2 material below its minimum.
  const below = f2.filter((r) => r.code === 'stock_below_min');
  for (const r of below) {
    const need = Math.max(0, (r.minMilli ?? 0) - (r.inStockMilli ?? 0)) + 10_000;
    const tries = [
      { payMethod: 'CASH', unitPrice: 1 },
      { payMethod: 'CREDIT', unitPrice: 1, partyId: 'pty-s-01', dueDate: iso(today) },
      {},
    ];
    for (const extra of tries) {
      const b = await api('POST', '/v1/purchases', { clientUuid: crypto.randomUUID(), farmId: 'f2', materialId: r.materialId, quantityMilli: need, kind: 'EXPENSE', businessDate: iso(today), ...extra });
      show(`W3 purchase ${r.materialId} ${JSON.stringify(extra)}`, { status: b.status, err: b.j?.error ? `${b.j.error.code} ${b.j.error.message ?? ''}`.slice(0, 140) : null });
      if (b.status < 300) break;
    }
  }
  const f2b = rowsOf(await feed('f2'));
  show('W3 stock rows f2 after purchase', pick(f2b, ['stock_below_min']));
  await p.context().close();
} finally {
  await browser.close();
}
