// Summarises the mock answers that differ from the backend contract, as recorded by a vitest run with
// VITE_CONTRACT_ANSWERS=record (src/test/contractAnswers.ts).
// Usage: node scripts/parity/backend/answers-report.mjs [path prefix, e.g. /v1/finance]
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = join(import.meta.dirname, 'out', 'answers');
const prefix = process.argv[2] ?? '';
const byOp = new Map();
for (const file of readdirSync(dir)) {
  for (const line of readFileSync(join(dir, file), 'utf8').split('\n').filter(Boolean)) {
    const { op, path, code, message } = JSON.parse(line);
    if (prefix && !op.split(' ')[1].startsWith(prefix)) continue;
    if (!byOp.has(op)) byOp.set(op, new Set());
    byOp.get(op).add(`${path || '(root)'}: ${code}: ${message}`);
  }
}
for (const [op, issues] of [...byOp].sort(([a], [b]) => a.localeCompare(b))) {
  console.log(`## ${op} (${issues.size})`);
  for (const issue of [...issues].sort()) console.log(`  - ${issue}`);
}
console.log(`\n${byOp.size} operations, ${[...byOp.values()].reduce((n, set) => n + set.size, 0)} differences`);
