// For every literal-term az.json key under the given prefixes, finds prototype lines holding a distinctive
// fragment of its text. Usage: node scripts/parity/s3-f1/proto-lines.mjs land. plantings.season fieldWork.journal
import { readFileSync } from 'node:fs';
const az = JSON.parse(readFileSync('src/shared/i18n/locales/az.json', 'utf8'));
const proto = readFileSync('sources/agri FMS.dc.html', 'utf8').split('\n');
const prefixes = process.argv.slice(2);
const rows = [];
const walk = (o, p) => { for (const [k, v] of Object.entries(o)) { const key = p ? `${p}.${k}` : k; if (typeof v === 'string') { if (/kvartal|seksiya/i.test(v) && prefixes.some((x) => key.startsWith(x))) rows.push([key, v]); } else walk(v, key); } };
walk(az, '');
const frags = (s) => s.replace(/<[^>]+>/g, '').split(/\{\{[^}]+\}\}|[—«»()]/).map((x) => x.trim()).filter((x) => x.length >= 8).sort((a, b) => b.length - a.length).slice(0, 3);
for (const [key, v] of rows) {
  const hits = new Set();
  for (const f of frags(v)) { const needle = f.slice(0, 28); proto.forEach((l, i) => { if (l.includes(needle)) hits.add(i + 1); }); }
  console.log(`${key}\tP:${[...hits].slice(0, 6).join(',') || 'none'}`);
}
