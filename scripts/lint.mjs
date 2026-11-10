// Lint: Oxlint, its type-aware rules on tsrs-lint (ADR 0007). Usage: node scripts/lint.mjs [files...]
// Oxlint picks a type-aware engine on its own (it switched silently to tsrs-lint once tsrs was installed), so the
// engine is named here and a missing one fails instead of falling back. Oxlint and tsrs-lint speak a versioned
// protocol: bump the two packages together.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const engine = join(
  root,
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'tsrs-lint.cmd' : 'tsrs-lint',
);
if (!existsSync(engine)) {
  console.error(`lint: type-aware engine not found at ${engine} (npm install?)`);
  process.exit(2);
}

const files = process.argv.slice(2);
const result = spawnSync(
  process.execPath,
  [
    join(root, 'node_modules', 'oxlint', 'bin', 'oxlint'),
    '--type-aware',
    '--deny-warnings',
    ...(files.length ? files : ['.']),
  ],
  { cwd: root, stdio: 'inherit', env: { ...process.env, OXLINT_TSGOLINT_PATH: engine } },
);
process.exit(result.status ?? 1);
