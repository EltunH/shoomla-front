// Gate followups-f1: print every path:line reference of the given inventories with the cited line's text.
// Usage: node scripts/parity/gate-followups-f1/refs.mjs <inventory.md>...
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, sep } from 'node:path';

const files = process.argv.slice(2);
const all = [];
const walk = (d) => {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) {
      if (!/node_modules|\.git|[\\/]out$/.test(p)) walk(p);
    } else all.push(p.split(sep).join('/'));
  }
};
['src', 'e2e', 'docs', 'scripts', 'wiki'].forEach(walk);
const resolve = (name) => all.filter((p) => p === name || p.endsWith('/' + name));

for (const inv of files) {
  console.log(`\n##### ${inv}`);
  const text = readFileSync(inv, 'utf8');
  const re = /([\w./-]+\.(?:tsx?|mjs|md|json|py))((?::\d+(?:-\d+)?)(?:,\s*:\d+(?:-\d+)?)*)/g;
  let m;
  while ((m = re.exec(text))) {
    const [, name, lines] = m;
    const cands = resolve(name);
    if (cands.length !== 1) {
      console.log(`?? ${name}${lines} -> ${cands.length} candidates ${cands.slice(0, 3).join(' ')}`);
      continue;
    }
    const src = readFileSync(cands[0], 'utf8').split(/\r?\n/);
    for (const part of lines.split(/,\s*/)) {
      const [a, b] = part.replace(':', '').split('-').map(Number);
      for (let n = a; n <= (b || a); n++) console.log(`${cands[0]}:${n} | ${(src[n - 1] ?? '<<EOF>>').trim().slice(0, 170)}`);
    }
  }
}
