// Lists every audit operation code of the backend (`*_OPERATION` constants), with its suffix (group LG, slice LG2).
// Usage: node scripts/parity/lg/lg2-dump-be-operations.cjs <backend src/modules dir>
const fs = require('fs');
const path = require('path');

const root = process.argv[2];
if (!root) throw new Error('Usage: node lg2-dump-be-operations.cjs <backend src/modules dir>');
const files = [
  'agronomy/agronomy.constant.ts',
  'field-work/field-work.constant.ts',
  'finance/finance.constant.ts',
  'imports/imports.constant.ts',
  'irrigation/irrigation.constant.ts',
  'land/land.constant.ts',
  'machinery/machinery.constant.ts',
  'materials/materials.constant.ts',
  'plantings/plantings.constant.ts',
  'platform/platform.constant.ts',
  'registry/registry.constant.ts',
  'settings/settings.constant.ts',
  'tenure/tenure.constant.ts',
  'users/users.constant.ts',
];
const codes = new Set();
for (const file of files) {
  const text = fs.readFileSync(path.join(root, file), 'utf8');
  for (const block of text.matchAll(/export const \w+_OPERATION = \{([\s\S]*?)\n\}/g))
    for (const value of block[1].matchAll(/:\s*'([a-z0-9_:-]+)'/g)) codes.add(value[1]);
}
const sorted = [...codes].sort();
const suffix = {};
for (const code of sorted) {
  const last = code.split('_').at(-1);
  suffix[last] = (suffix[last] ?? 0) + 1;
}
console.log(`codes ${sorted.length}`);
console.log(sorted.join('\n'));
console.log('\nsuffixes');
for (const [key, count] of Object.entries(suffix).sort((a, b) => b[1] - a[1])) console.log(`${key} ${count}`);
