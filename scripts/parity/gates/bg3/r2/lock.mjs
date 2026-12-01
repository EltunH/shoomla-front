// Gate BG3 round 2 (copy of bg2/r2/lock.mjs): one headless browser at a time on this machine. Earlier gates and fix
// runs use two locks (BG1b `bg1b/out/.browser.lock` directory, BG3 / fix-r1-f2 `bg3/out/.browser.lock` file); BG5
// round 1 runs at the same time. This helper takes both (always in this order), launches chromium, and releases both
// when the browser closes or the process exits. A stale lock (holder gone, or older than 15 min) is taken over.
import { closeSync, mkdirSync, openSync, readFileSync, rmSync, statSync, writeFileSync, writeSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '../../../proto.mjs';

const gates = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DIR_LOCK = join(gates, 'bg1b', 'out', '.browser.lock');
const FILE_LOCK = join(gates, 'bg3', 'out', '.browser.lock');
const STALE_MS = 15 * 60 * 1000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const owner = () => `${process.pid} ${new Date().toISOString()} ${process.argv[1] ?? ''}`;
const old = (path) => {
  try {
    return Date.now() - statSync(path).mtimeMs > STALE_MS;
  } catch {
    return false;
  }
};
const pidGone = (text) => {
  try {
    process.kill(Number(text.split(' ')[0]), 0);
    return false;
  } catch (e) {
    return e.code === 'ESRCH';
  }
};

let held = { dir: false, file: false };
function release() {
  if (held.file) rmSync(FILE_LOCK, { force: true });
  if (held.dir) rmSync(DIR_LOCK, { recursive: true, force: true });
  held = { dir: false, file: false };
}
process.on('exit', release);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGBREAK']) process.on(sig, () => process.exit(130));

async function takeDir() {
  mkdirSync(dirname(DIR_LOCK), { recursive: true });
  for (;;) {
    try {
      mkdirSync(DIR_LOCK);
      writeFileSync(join(DIR_LOCK, 'owner.txt'), owner());
      held.dir = true;
      return;
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      let text = '';
      try {
        text = readFileSync(join(DIR_LOCK, 'owner.txt'), 'utf8');
      } catch {
        /* being written */
      }
      if (old(DIR_LOCK) || (text && pidGone(text))) rmSync(DIR_LOCK, { recursive: true, force: true });
      else await sleep(2000);
    }
  }
}
async function takeFile() {
  mkdirSync(dirname(FILE_LOCK), { recursive: true });
  for (;;) {
    try {
      const fd = openSync(FILE_LOCK, 'wx');
      writeSync(fd, owner());
      closeSync(fd);
      held.file = true;
      return;
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      let text = '';
      try {
        text = readFileSync(FILE_LOCK, 'utf8');
      } catch {
        /* raced */
      }
      if (old(FILE_LOCK) || (text && pidGone(text))) rmSync(FILE_LOCK, { force: true });
      else await sleep(2000);
    }
  }
}

export async function launch(options) {
  const start = Date.now();
  await takeDir();
  await takeFile();
  console.log(`(lock wait ${Math.round((Date.now() - start) / 1000)} s)`);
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
