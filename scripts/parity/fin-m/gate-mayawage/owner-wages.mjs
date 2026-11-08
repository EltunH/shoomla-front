// Gate finance-maya-wage-records: list the owner data's automatic wage records (auto:1) with their shape — kind, cat,
// paid, status, lines (kvId · sort · rows), source work entry status / sorts / capex — to know which states the
// prototype run can show. Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fin-m/gate-mayawage/owner-wages.mjs
import { readFileSync } from 'node:fs';

const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
const raw = data['agriUserData.v1'];
const u = typeof raw === 'string' ? JSON.parse(raw) : raw;
const fw = new Map((u.fwList ?? []).map((w) => [String(w.id), w]));
const recs = (u.userFin ?? []).filter((r) => r.auto);
console.log('auto records', recs.length, 'fin total', (u.userFin ?? []).length);
for (const r of recs) {
  const w = r.srcFw != null ? fw.get(String(r.srcFw)) : null;
  console.log(JSON.stringify({ doc: r.docNo, kind: r.kind, cat: r.cat, amt: r.amount, paid: r.paid, st: r.status ?? '', date: r.date, party: r.party, taps: r.tapsiran, od: r.odeyen, lines: (r.lines ?? []).map((l) => `${l.kvId}|${l.sort}|${l.rows}|${l.amount}`), kvId: r.kvId, drv: !!r.drvDay || /sürücü/.test(r.note ?? ''), note: (r.note ?? '').slice(0, 70), fw: w ? `${w.docNo ?? w.id} ${w.status} ${w.type} ${w.block} sorts=${JSON.stringify(w.sorts ?? w.sort ?? null)} pay=${w.payMode ?? ''}` : 'none' }));
}
