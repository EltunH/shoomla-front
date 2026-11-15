// Gate followups-f1: print every prototype P:line cited by the given inventories (first 220 chars, or the part
// around a keyword given with --kw=<regex>).
// Usage: node scripts/parity/gate-followups-f1/proto-refs.mjs [--kw=kvartal|seksiya] <inventory.md>...
import { readFileSync } from 'node:fs';

const args = process.argv.slice(2);
const kw = args.find((a) => a.startsWith('--kw='))?.slice(5);
const files = args.filter((a) => !a.startsWith('--'));
const proto = readFileSync('sources/agri FMS.dc.html', 'utf8').split(/\r?\n/);
const show = (n) => {
  const line = proto[n - 1] ?? '<<EOF>>';
  if (kw) {
    const m = new RegExp(kw, 'i').exec(line);
    if (m) return line.slice(Math.max(0, m.index - 90), m.index + 130).trim();
  }
  return line.trim().slice(0, 220);
};
for (const inv of files) {
  console.log(`\n##### ${inv}`);
  const text = readFileSync(inv, 'utf8');
  const seen = new Set();
  for (const m of text.matchAll(/P:(\d+)(?:-(\d+))?/g)) {
    const key = m[0];
    if (seen.has(key)) continue;
    seen.add(key);
    const a = Number(m[1]);
    const b = m[2] ? Number(m[2]) : a;
    for (let n = a; n <= b && n < a + 12; n++) console.log(`P:${n} (${key}) | ${show(n)}`);
  }
}
