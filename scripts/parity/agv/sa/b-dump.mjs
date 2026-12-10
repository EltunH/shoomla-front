// Print an out/ JSON file key by key, each value cut to N chars. Usage: node b-dump.mjs <file> [N] [keyPrefix]
import { readFileSync } from 'node:fs';

const [file, n = '1500', prefix = ''] = process.argv.slice(2);
const data = JSON.parse(readFileSync(new URL('./out/' + file, import.meta.url), 'utf8'));
for (const [k, v] of Object.entries(data)) {
  if (prefix && !k.startsWith(prefix)) continue;
  console.log('==', k, JSON.stringify(v).slice(0, Number(n)));
}
