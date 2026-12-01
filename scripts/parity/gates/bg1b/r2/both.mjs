// Gate BG1b round 2: runs one checker while holding BOTH browser locks of the repo (bg3/lock.mjs here, then the
// checker's own bg1b/lock.mjs), so this gate never runs a browser beside BG2 / BG3 whichever lock they use.
// Usage: node scripts/parity/gates/bg1b/r2/both.mjs <checker.mjs> [args...] > <scratchpad>/<name>.txt
// (write the output outside the repo while the run lasts; copy it into r2/out/ afterwards.)
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch } from '../../bg3/lock.mjs';

const [, , target, ...rest] = process.argv;
if (!target) throw new Error('usage: both.mjs <checker.mjs> [args...]');
const t0 = Date.now();
const holder = await launch({ headless: true });
console.log(`LOCKS: bg3 held after ${Math.round((Date.now() - t0) / 1000)} s`);
process.argv = [process.argv[0], resolve(target), ...rest];
try {
  await import(pathToFileURL(resolve(target)).href);
} finally {
  await holder.close();
  console.log(`RUN: ${Math.round((Date.now() - t0) / 1000)} s`);
}
