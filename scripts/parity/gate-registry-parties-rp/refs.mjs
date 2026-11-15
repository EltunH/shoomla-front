// Gate RP round 1: print every `src/...:line` (and `:a-b`, `, :n` follow-ups) an inventory cites, with the line text,
// so each ref can be checked against what its row says.
// Usage: node scripts/parity/gate-registry-parties-rp/refs.mjs <inventory.md>...
import { readFileSync } from 'node:fs';

for (const file of process.argv.slice(2)) {
  console.log(`== ${file}`);
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const id = line.match(/^\|\s*(I-\d+)/)?.[1];
    if (!id) continue;
    let current = null;
    for (const m of line.matchAll(/(src\/[\w/.-]+\.(?:tsx?|json))(?::(\d+)(?:-(\d+))?)?|(?<![\w/]):(\d+)(?:-(\d+))?/g)) {
      if (m[1]) current = m[1];
      const n = Number(m[2] ?? m[4]);
      if (!current || !n) continue;
      const text = readFileSync(current, 'utf8').split('\n')[n - 1]?.trim().slice(0, 110);
      console.log(`${id} ${current}:${n} -> ${text}`);
    }
  }
}
