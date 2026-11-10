// S3 B5 gate round 2: reference check of the inventory as if it lived in docs/inventory/. Runs the inventory guard on
// the draft file, prints the cited line of every `built` row, and flags every `src/...` path named anywhere in a row
// (status, reference or note) that does not exist.
// Usage: node scripts/parity/s3-b5/gate-r2-refs.mjs [inventory path]
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..', '..', '..');
const file = process.argv[2] ?? 'docs/inventory/drafts/finance-income-drawer-stock.md';

try {
  execFileSync(process.execPath, [join(ROOT, 'scripts', 'check-inventory.mjs'), file], { cwd: ROOT, stdio: 'pipe' });
  console.log('guard: ok');
} catch (error) {
  console.log(`guard: ${`${error.stdout}${error.stderr}`.trim()}`);
}

const rows = readFileSync(join(ROOT, file), 'utf8')
  .split('\n')
  .filter((line) => /^\|\s*I-\d+\s*\|/.test(line))
  .map((line) => line.split('|').slice(1, -1).map((cell) => cell.trim()));
for (const [id, , , status, reference = '', note = ''] of rows) {
  const ref = /^(\S+\.(?:tsx?|json|css)):(\d+)/.exec(reference);
  if (status === 'built' && ref) {
    const lines = existsSync(join(ROOT, ref[1])) ? readFileSync(join(ROOT, ref[1]), 'utf8').split('\n') : null;
    console.log(`${id} ${reference} -> ${lines ? (lines[Number(ref[2]) - 1] ?? '<no such line>').trim() : '<no such file>'}`);
  }
  for (const [path] of `${reference} ${note}`.matchAll(/src\/[\w./-]+\.(?:tsx?|json|css)/g)) {
    if (!existsSync(join(ROOT, path))) console.log(`${id} missing path: ${path}`);
  }
}
