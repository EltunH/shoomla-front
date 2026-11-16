// Gate term-f2: for each inventory row, does the first `file:line` ref (±3 lines) hold the row's first i18n key
// (its last segment, dynamic `${...}` keys by their stem)? Prints the rows where it does not, for a manual read.
// Usage: node scripts/parity/gate-term-f2/ref-check.mjs
import { readFileSync } from 'node:fs';

const names = [
  'plantings-term-list-f2a', 'plantings-term-drawer-f2b', 'fieldwork-term-plan-f2c', 'fieldwork-term-complete-f2d',
  'materials-term-writeoff-f2e', 'finance-term-expense-f2f', 'finance-term-maya-f2g1', 'finance-term-maya-f2g2',
];
for (const name of names) {
  const text = readFileSync(`docs/inventory/drafts/${name}.md`, 'utf8');
  for (const line of text.split('\n')) {
    const cells = line.split('|').map((c) => c.trim());
    if (!/^I-\d+$/.test(cells[1] ?? '')) continue;
    const [, id, element, , status, ref] = cells;
    const key = element.match(/`([a-zA-Z0-9_.${}]+)`/)?.[1];
    const at = ref.match(/(src\/[^\s:]+):(\d+)/);
    if (!at) {
      console.log(`${name} ${id} [${status}] no src ref: ${ref.slice(0, 120)}`);
      continue;
    }
    let src;
    try {
      src = readFileSync(at[1], 'utf8').split('\n');
    } catch {
      console.log(`${name} ${id} MISSING FILE ${at[1]}`);
      continue;
    }
    const n = Number(at[2]);
    const around = src.slice(Math.max(0, n - 4), n + 3).join('\n');
    const seg = key ? key.split('.').filter((s) => !s.includes('$')).at(-1).replace(/_(one|other)$/, '') : null;
    const ok = seg ? around.includes(seg) : null;
    if (!ok) console.log(`${name} ${id} [${status}] key ${key ?? '-'} seg ${seg} not near ${at[1]}:${n} -> «${(src[n - 1] ?? 'EOF').trim().slice(0, 110)}»`);
  }
}
