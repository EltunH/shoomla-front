// Print a result file compactly. Usage: node dump.mjs <file> [keyPrefix] [chars]
import { readFileSync } from 'node:fs';
const [file, prefix = '', chars = '1200'] = process.argv.slice(2);
const data = JSON.parse(readFileSync(file, 'utf8'));
for (const [k, v] of Object.entries(data)) {
  if (prefix && !k.startsWith(prefix)) continue;
  console.log('## ' + k + ': ' + JSON.stringify(v).slice(0, Number(chars)));
}
