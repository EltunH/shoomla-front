// S3 IM1a: prints every measured value of im1a-geom.mjs that differs between the prototype and the app.
// Boxes differ when x, y, width or height is more than 1px apart.
// Usage: node scripts/parity/s3-im/im1a-compare.mjs [width]
import { readFileSync } from 'node:fs';

const width = process.argv[2] ?? '1280';
const read = (side) => JSON.parse(readFileSync(`scripts/parity/s3-im/out/im1a-geom-${side}-${width}.json`, 'utf8'));
const proto = read('proto');
const app = read('app');
const nums = (box) => box.match(/-?\d+/g).map(Number);
const same = (key, a, b) =>
  key === 'box' && typeof a === 'string' && typeof b === 'string'
    ? nums(a).every((n, i) => Math.abs(n - nums(b)[i]) <= 1)
    : JSON.stringify(a) === JSON.stringify(b);
let diffs = 0;
for (const state of ['empty', 'rows']) {
  for (const [part, protoValue] of Object.entries(proto[state] ?? {})) {
    const appValue = app[state]?.[part];
    if (protoValue === null && appValue === null) continue;
    if (protoValue === null || appValue === null || typeof protoValue !== 'object') {
      if (!same(part, protoValue, appValue)) { diffs += 1; console.log(`${state} ${part}: proto ${JSON.stringify(protoValue)} | app ${JSON.stringify(appValue)}`); }
      continue;
    }
    for (const [key, value] of Object.entries(protoValue)) {
      if (!same(key, value, appValue[key])) {
        diffs += 1;
        console.log(`${state} ${part}.${key}: proto ${JSON.stringify(value)} | app ${JSON.stringify(appValue[key])}`);
      }
    }
  }
}
console.log(`${diffs} differences at ${width}`);
