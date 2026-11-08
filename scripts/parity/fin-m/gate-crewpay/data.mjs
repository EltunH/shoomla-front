// Gate finance-crew-pay-names: the owner's wage records (auto, srcFw) and their notes, lengths and breakdown desc.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fin-m/gate-crewpay/data.mjs
import { readFileSync } from 'node:fs';
const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
const u = typeof data['agriUserData.v1'] === 'string' ? JSON.parse(data['agriUserData.v1']) : data['agriUserData.v1'];
const fin = u.userFin ?? [];
const auto = fin.filter((r) => r.srcFw || /^Avto/.test(String(r.note || '')));
console.log('userFin', fin.length, 'auto', auto.length);
for (const r of auto) {
  const desc = (r.cat || '') + (r.note ? ' · ' + String(r.note).slice(0, 64) : '');
  console.log(JSON.stringify({ doc: r.docNo, kind: r.kind, party: r.party, cat: r.cat, paid: r.paid, amount: r.amount, noteLen: String(r.note || '').length, note: r.note, desc }));
}
const fw = u.fwList ?? [];
console.log('fwList', fw.length);
const blocks = [...new Set(fw.map((w) => w.block))];
console.log('blocks', JSON.stringify(blocks));
