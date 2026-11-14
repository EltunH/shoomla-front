// S3 B19 / B20 inventory drafts: read-only scan of the owner data file (SHOOMLA_OWNER_DATA) for the states the live
// runs need: entries with «yaradıldı» / «tamamlandı» audit rows, finance rows linked by srcFw, below-norm and dose
// variants, attendance months, kvartals (archived, tenure fields). No browser; prints facts only.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b19/data-scan.mjs
import { readFileSync } from 'node:fs';
const raw = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
const parse = (v) => (typeof v === 'string' ? JSON.parse(v) : v);
const u = parse(raw['agriUserData.v1']);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
show('keys', Object.keys(raw));
show('user keys', Object.keys(u));
const fw = u.fwList || [];
const docNo = (w) => w.docNo || (/^\d+$/.test(String(w.id)) ? 'Sİ-' + String(w.id).padStart(3, '0') : 'Sİ-?');
const audit = u.userAudit || [];
const fin = u.userFin || [];
show('fw count by status', fw.reduce((m, w) => ((m[w.status] = (m[w.status] || 0) + 1), m), {}));
show('fw by farm', fw.reduce((m, w) => ((m[w.farm] = (m[w.farm] || 0) + 1), m), {}));
const au = (w, act) => audit.find((x) => x && x.module === 'Sahə işləri' && x.action === act && String(x.diff || '').includes(docNo(w) + ' '));
const withCr = fw.filter((w) => au(w, 'yaradıldı'));
const withDn = fw.filter((w) => au(w, 'tamamlandı'));
show('entries with yaradıldı audit', withCr.length + ' ' + withCr.slice(0, 12).map((w) => `${docNo(w)}/${w.status}/${au(w, 'yaradıldı').who}/${au(w, 'yaradıldı').when}`).join(', '));
show('entries with tamamlandı audit', withDn.length + ' ' + withDn.slice(0, 12).map((w) => `${docNo(w)}/${w.status}/${au(w, 'tamamlandı').who}`).join(', '));
show('yarımçıq entries', fw.filter((w) => w.status === 'yarımçıq').map((w) => `${docNo(w)} cr=${!!au(w, 'yaradıldı')} dn=${!!au(w, 'tamamlandı')}`));
const linked = fin.filter((f) => f && f.srcFw != null);
show('finance rows with srcFw', linked.length);
for (const f of linked) {
  const w = fw.find((x) => String(x.id) === String(f.srcFw));
  console.log(`  ${f.docNo} id=${f.id} kind=${f.kind} amount=${f.amount} party=${f.party} paid=${f.paid} odeyen=${f.odeyen} who=${f.who} tapsiran=${f.tapsiran} status=${f.status} note=${String(f.note || '').slice(0, 60)} -> ${w ? docNo(w) + '/' + w.status : 'missing entry ' + f.srcFw}`);
}
const multi = Object.entries(linked.reduce((m, f) => ((m[f.srcFw] = (m[f.srcFw] || 0) + 1), m), {})).filter(([, n]) => n > 1);
show('entries with >1 linked finance row', multi.map(([id, n]) => `${docNo(fw.find((x) => String(x.id) === id) || { id })}:${n}`));
show('normaAlti entries', fw.filter((w) => w.normaAlti).map((w) => `${docNo(w)} ${w.type} ${JSON.stringify(w.normaAlti)} workers=${(w.workers || []).map((x) => x.count).join('+')}`));
show('dozaKen entries', fw.filter((w) => w.dozaKen).map((w) => `${docNo(w)} ${w.type} ${JSON.stringify(w.dozaKen)} solL=${w.solL} tankN=${w.tankN}`));
const att = u.userAttendance || [];
show('attendance records', att.length);
show('attendance months', att.reduce((m, a) => { const k = String(a.date).slice(0, 7) + '/' + a.farm; m[k] = (m[k] || 0) + 1; return m; }, {}));
show('attendance pending', att.filter((a) => a.pending).map((a) => `${a.date}/${a.farm}/${a.who}`));
show('attendance sample', att.slice(0, 3));
show('userKvArchive', Object.keys(u.userKvArchive || {}));
const ukv = u.userKvartals || {};
show('userKvartals count', Object.keys(ukv).length);
show('userKvartals sample', Object.entries(ukv).slice(0, 2));
show('userKvartals with tenure/owner/lease', Object.entries(ukv).filter(([, k]) => k && (k.tenure || k.owner || k.leaseFee)).map(([id, k]) => `${id}:${k.farm}:${k.label}:${k.tenure}:${k.owner}:${k.leaseHa}:${k.leaseFee}`));
show('kvartalMeta keys', Object.keys(u.kvartalMeta || {}).length);
show('farms', (u.userFarms || []).map((f) => `${f.id}:${f.label}`));
show('cfgRolePerms', u.cfgRolePerms);
show('userSysUsers', (u.userSysUsers || []).map((x) => `${x.email}:${x.role}:${x.farms || x.farm || ''}`));
show('userRoles', (u.userRoles || []).map((r) => r.name));
