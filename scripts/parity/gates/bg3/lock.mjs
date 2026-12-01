// Gate BG3 round 1: one headless browser at a time across this gate's checkers (BG1b runs on the same machine).
// `launch()` waits for the lock file `out/.browser.lock` (pid + script), launches chromium and releases the lock when
// the browser closes or the process exits. A lock whose pid no longer runs, or older than 15 min, is taken over.
// Usage in a checker script:
//   import { launch } from '../lock.mjs';           // or './lock.mjs' from this folder
//   const browser = await launch();
//   try { ... } finally { await browser.close(); }
import { closeSync, mkdirSync, openSync, readFileSync, statSync, unlinkSync, writeSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '../../proto.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const LOCK = join(here, 'out', '.browser.lock');
const STALE_MS = 15 * 60 * 1000;
const WAIT_MS = 45 * 60 * 1000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let held = false;
function release() {
  if (!held) return;
  held = false;
  try {
    unlinkSync(LOCK);
  } catch {
    /* already gone */
  }
}
process.on('exit', release);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGBREAK']) process.on(sig, () => process.exit(130));

function holderGone() {
  try {
    const [pid] = readFileSync(LOCK, 'utf8').split(' ');
    if (Date.now() - statSync(LOCK).mtimeMs > STALE_MS) return true;
    process.kill(Number(pid), 0);
    return false;
  } catch (e) {
    return e.code === 'ESRCH' || e.code === 'ENOENT';
  }
}

export async function launch(options) {
  mkdirSync(join(here, 'out'), { recursive: true });
  const start = Date.now();
  for (;;) {
    try {
      const fd = openSync(LOCK, 'wx');
      writeSync(fd, `${process.pid} ${new Date().toISOString()} ${process.argv[1] ?? ''}`);
      closeSync(fd);
      held = true;
      break;
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      if (holderGone()) {
        try {
          unlinkSync(LOCK);
        } catch {
          /* raced */
        }
        continue;
      }
      if (Date.now() - start > WAIT_MS) throw new Error(`browser lock wait > 45 min, held by: ${readFileSync(LOCK, 'utf8')}`);
      await sleep(2000);
    }
  }
  const browser = await chromium.launch(options);
  const close = browser.close.bind(browser);
  browser.close = async () => {
    try {
      await close();
    } finally {
      release();
    }
  };
  return browser;
}
