// Gate BG3 round 1, checker B: re-runs a builder script (scripts/parity/s3-bw/*.mjs, unchanged) with its browser taken
// through the gate's lock (../lock.mjs). The builder scripts call `chromium.launch()` themselves; here that call is
// routed to `launch()` of the lock, which in turn calls the real playwright launch.
// Usage: node scripts/parity/gates/bg3/B/B-run.mjs <script path> [width] > scripts/parity/gates/bg3/B/out/<name>.txt
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { chromium } from '../../../proto.mjs';
import { launch } from '../lock.mjs';

const [script, ...rest] = process.argv.slice(2);
const real = chromium.launch.bind(chromium);
async function locked(options) {
  chromium.launch = real; // lock.launch() calls chromium.launch: the real one while it runs
  try {
    return await launch(options);
  } finally {
    chromium.launch = locked;
  }
}
chromium.launch = locked;
process.argv = [process.argv[0], resolve(script), ...rest];
await import(pathToFileURL(resolve(script)).href);
