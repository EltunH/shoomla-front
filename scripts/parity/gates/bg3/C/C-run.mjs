// Gate BG3 checker C: re-runs a builder live script (scripts/parity/s3-bw/bw8f<n>-app.mjs) unchanged, but with its
// browser launched through the gate's lock (../lock.mjs), so it never runs beside another checker's browser.
// Usage: node scripts/parity/gates/bg3/C/C-run.mjs <script path> <width> > scripts/parity/gates/bg3/C/out/<name>.txt
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { chromium } from '../../../proto.mjs';
import { launch } from '../lock.mjs';

const [script, width] = process.argv.slice(2);
const original = chromium.launch;
// The script's own chromium.launch() goes through the lock; lock.mjs then calls the restored original.
chromium.launch = (options) => {
  chromium.launch = original;
  return launch(options);
};
process.argv = [process.argv[0], resolve(script), width];
await import(pathToFileURL(resolve(script)).href);
