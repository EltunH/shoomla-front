// Usage: node scripts/parity/gates/agv/sa-a-r2/rows.mjs. Lists every inventory row of SA-A with its status and checks
// that each `src/...:N` ref points inside its file. Out: stdout.
import { existsSync, readFileSync } from 'node:fs';

const names = ['sa-shell', 'sa-overview', 'sa-customers', 'sa-licences', 'sa-sessions', 'sa-audit', 'sa-tenant'];
const allowed = /^(built|coming-soon|api-need|deferred|n-a)\b/;
for (const name of names) {
  const text = readFileSync(`docs/inventory/drafts/${name}.md`, 'utf8');
  const head = text.split('\n').slice(0, 8).filter((l) => /^Status:/.test(l));
  const rows = text.split('\n').filter((l) => /^\| [A-Z]{2}-\d+[a-z]? /.test(l));
  const counts = {};
  const bad = [];
  for (const line of rows) {
    const cells = line.split('|').map((c) => c.trim());
    const id = cells[1];
    const status = cells[4] ?? '';
    const key = status.split(/[\s(]/)[0];
    counts[key] = (counts[key] ?? 0) + 1;
    if (!allowed.test(status)) bad.push(`${id}: «${status}»`);
    if (/^deferred/.test(status)) bad.push(`(deferred) ${id}: «${status}» gap: ${(cells[6] ?? '').slice(0, 160)}`);
    for (const m of line.matchAll(/(src\/[\w/.-]+\.(?:tsx?|json)):(\d+)/g)) {
      const file = m[1];
      if (!existsSync(file)) {
        bad.push(`${id}: missing file ${file}`);
        continue;
      }
      const n = readFileSync(file, 'utf8').split('\n').length;
      if (Number(m[2]) > n) bad.push(`${id}: ${file}:${m[2]} beyond ${n} lines`);
    }
  }
  console.log(`== ${name} ${head.join(' ')} rows ${rows.length} ${JSON.stringify(counts)}`);
  for (const b of bad) console.log('  ' + b);
}
