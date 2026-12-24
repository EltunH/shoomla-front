// Summarises the mock answers that differ from the backend contract, as recorded by a vitest run with
// VITE_CONTRACT_ANSWERS=record (src/test/contractAnswers.ts).
// Usage: node scripts/parity/backend/answers-report.mjs [path prefix, e.g. /v1/finance]
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = join(import.meta.dirname, 'out', 'answers');
// Git Bash rewrites an argument «/v1/...» to «C:/Program Files/Git/v1/...», which matched nothing and read as 0 differences.
const prefix = (process.argv[2] ?? '').replace(/^[A-Za-z]:.*?(?=\/v1)/, '');
if (prefix && !prefix.startsWith('/v1')) throw new Error(`Not a path prefix: ${prefix}`);
const byOp = new Map();
for (const file of readdirSync(dir)) {
  for (const line of readFileSync(join(dir, file), 'utf8').split('\n').filter(Boolean)) {
    const { op, path, code, message, testFile } = JSON.parse(line);
    if (prefix && !op.split(' ')[1].startsWith(prefix)) continue;
    if (!byOp.has(op)) byOp.set(op, new Map());
    const issue = `${path || '(root)'}: ${code}: ${message}`;
    byOp.get(op).set(issue, (byOp.get(op).get(issue) ?? new Set()).add(testFile));
  }
}
for (const [op, issues] of [...byOp].sort(([a], [b]) => a.localeCompare(b))) {
  console.log(`## ${op} (${issues.size})`);
  // The test files that saw it: one file alone is often that test's own made-up answer, many files are the mock.
  for (const [issue, files] of [...issues].sort(([a], [b]) => a.localeCompare(b)))
    console.log(`  - ${issue} [${files.size > 3 ? `${files.size} files` : [...files].join(', ')}]`);
}
console.log(`\n${byOp.size} operations, ${[...byOp.values()].reduce((n, set) => n + set.size, 0)} differences`);
