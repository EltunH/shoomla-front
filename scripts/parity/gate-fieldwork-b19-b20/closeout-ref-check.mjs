// Group gate B19 + B20 closeout (G-19): the r2-ref-check.mjs read over the whole files, not one commit's diff, so every
// I-n / B-n row of the six inventories is listed with each `path:line` it cites and that line's text.
// Usage: node scripts/parity/gate-fieldwork-b19-b20/closeout-ref-check.mjs [dir]   (dir default docs/inventory)
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2] ?? 'docs/inventory';
const NAMES = [
  'fieldwork-detail-authors-b19a',
  'fieldwork-norm-dose-b19b',
  'fieldwork-export-journal-b20a',
  'fieldwork-export-tabel-b20b',
  'land-export-kvartal-b20c',
  'land-term-texts-b17r',
];
for (const name of NAMES) {
  const file = join(dir, `${name}.md`);
  console.log(`\n==== ${file}`);
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (!/^\|\s*[IB]-\d+/.test(line)) continue;
    const cells = line.split('|').map((c) => c.trim());
    const refs = [...line.matchAll(/(src\/[\w./-]+\.(?:tsx?|json|css)):(\d+)/g)];
    if (refs.length === 0) continue;
    console.log(`\n${cells[1]} [${cells[4] ?? ''}] ${(cells[2] ?? '').slice(0, 90)}`);
    for (const [, path, from] of refs) {
      if (!existsSync(path)) { console.log(`   ${path}:${from} MISSING FILE`); continue; }
      const text = readFileSync(path, 'utf8').split('\n')[Number(from) - 1];
      console.log(`   ${path}:${from} -> ${text === undefined ? 'NO LINE' : text.trim().slice(0, 130)}`);
    }
  }
}
