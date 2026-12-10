// Round 2 output folder (the round 1 lib writes to r1/out).
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out');
mkdirSync(OUT, { recursive: true });
export const save = (name, data) => writeFileSync(join(OUT, name), JSON.stringify(data, null, 2));
