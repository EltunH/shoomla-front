// Prints the code line each inventory row cites (file:line), so a gate can judge stale refs.
// Usage: node scripts/parity/gates/bg4/ir/refs.mjs > scripts/parity/gates/bg4/ir/out/refs.txt
import { readFileSync } from 'node:fs';
const inv = readFileSync('docs/inventory/drafts/irrigation-ir.md', 'utf8').split('\n');
const base = 'src/features/irrigation/components/';
for (const row of inv.filter((l) => /^\| I-\d+/.test(l))) {
  const id = row.split('|')[1].trim();
  const refs = [...row.matchAll(/((?:src\/[\w/.-]+)|(?:\b[A-Z]\w+\.tsx)|(?:permissions\.ts)):(\d+)/g)];
  for (const [, file, line] of refs) {
    const path = file.startsWith('src/') ? file : file === 'permissions.ts' ? 'src/features/irrigation/permissions.ts' : base + file;
    let text;
    try { text = readFileSync(path, 'utf8').split('\n')[Number(line) - 1]?.trim().slice(0, 110); } catch { text = 'MISSING FILE'; }
    console.log(`${id} ${file}:${line} | ${text}`);
  }
}
