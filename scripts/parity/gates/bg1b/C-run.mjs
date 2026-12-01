// Gate BG1b checker C: run an existing slice parity script under the BG1b browser lock (read only, no repo edit).
// The script's own `chromium.launch()` is routed through `launchLocked()`; its `browser.close()` releases the lock.
// Usage: SHOOMLA_OWNER_DATA=... node scripts/parity/gates/bg1b/C-run.mjs <script path from repo root> [script args...]
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '../../proto.mjs';
import { launchLocked } from './lock.mjs';

const [, , target, ...args] = process.argv;
if (!target) throw new Error('usage: C-run.mjs <script> [args]');
const original = chromium.launch.bind(chromium);
let inner = false;
chromium.launch = async (options) => {
  if (inner) return original(options);
  inner = true;
  try {
    return await launchLocked(options);
  } finally {
    inner = false;
  }
};
process.argv = [process.argv[0], resolve(target), ...args];
await import(pathToFileURL(resolve(target)).href);
