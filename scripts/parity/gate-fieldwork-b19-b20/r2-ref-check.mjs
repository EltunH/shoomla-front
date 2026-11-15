// Group gate B19 + B20 round 2 (G-1, G-7, G-8, G-12, G-14, G-18 re-check): every inventory row the docs commit
// changed, with each `path:line` it cites and the first cited line's text, so a ref that points at the wrong code shows.
// Usage: node scripts/parity/gate-fieldwork-b19-b20/r2-ref-check.mjs [commit]
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const commit = process.argv[2] ?? '02a075d';
const diff = execSync(`git show ${commit} -- docs/inventory/drafts`, { encoding: 'utf8' });
let file = '';
for (const line of diff.split('\n')) {
  const head = /^\+\+\+ b\/(.*)$/.exec(line);
  if (head) { file = head[1]; console.log(`\n==== ${file}`); continue; }
  if (!line.startsWith('+|')) continue;
  const cells = line.slice(1).split('|').map((c) => c.trim());
  console.log(`\n${cells[1]} [${cells[4] ?? ''}] ${(cells[2] ?? '').slice(0, 90)}`);
  for (const [, path, from] of line.matchAll(/(src\/[\w./-]+\.(?:tsx?|json|css)):(\d+)/g)) {
    if (!existsSync(path)) { console.log(`   ${path}:${from} MISSING FILE`); continue; }
    const text = readFileSync(path, 'utf8').split('\n')[Number(from) - 1];
    console.log(`   ${path}:${from} -> ${text === undefined ? 'NO LINE' : text.trim().slice(0, 130)}`);
  }
}
