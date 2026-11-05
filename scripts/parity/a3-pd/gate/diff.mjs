// Prints only the differing properties of two `show` outputs (prototype vs app) of the same script.
// Usage: node scripts/parity/a3-pd/gate/diff.mjs <proto.txt> <app.txt>
import { readFileSync } from 'node:fs';
const parse = (f) => Object.fromEntries(readFileSync(f, 'utf8').split('\n').filter((l) => /^[^:]+: /.test(l)).map((l) => { const i = l.indexOf(': '); let v = l.slice(i + 2); try { v = JSON.parse(v); } catch {} return [l.slice(0, i), v]; }));
const [a, b] = process.argv.slice(2).map(parse);
for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
  const x = a[k], y = b[k];
  if (typeof x !== 'object' || typeof y !== 'object' || !x || !y) { if (JSON.stringify(x) !== JSON.stringify(y)) console.log(`${k}: proto=${JSON.stringify(x)} app=${JSON.stringify(y)}`); continue; }
  const d = Object.keys({ ...x, ...y }).filter((p) => JSON.stringify(x[p]) !== JSON.stringify(y[p])).map((p) => `${p} ${JSON.stringify(x[p])}|${JSON.stringify(y[p])}`);
  if (d.length) console.log(`${k}: ${d.join('; ')}`);
}
