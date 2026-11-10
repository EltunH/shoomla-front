// Type check with tsrs, the Rust port of the TypeScript 7 checker (ADR 0007), default mode (never --fast: it can
// change diagnostics). Usage: node scripts/typecheck.mjs [extra tsc args]. `npm run typecheck:tsc` keeps the
// TypeScript 6 checker as the cross-check.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const tsrs = join(root, 'node_modules', 'tsrs', 'bin', 'tsrs');
if (!existsSync(tsrs)) {
  console.error(`typecheck: tsrs not found at ${tsrs} (npm install?)`);
  process.exit(2);
}

let status = 0;
for (const project of ['tsconfig.json', 'tsconfig.node.json']) {
  const r = spawnSync(
    process.execPath,
    [tsrs, '--noEmit', '-p', project, ...process.argv.slice(2)],
    { cwd: root, stdio: 'inherit' },
  );
  status ||= r.status ?? 1;
}
process.exit(status);
