// Gate BG1b: one headless browser at a time across the BG1b checkers (another gate runs on the same machine).
// Usage in a checker script:
//   import { launchLocked } from './lock.mjs';
//   const browser = await launchLocked();   // waits for the lock, then launches chromium
//   ... await browser.close();              // closes the browser AND releases the lock
// The lock is a directory (mkdir is atomic). A lock older than 8 minutes is treated as stale and broken.
import { mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '../../proto.mjs';

const LOCK = join(dirname(fileURLToPath(import.meta.url)), 'out', '.browser.lock');
const STALE_MS = 8 * 60 * 1000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function release() {
  try {
    rmSync(LOCK, { recursive: true, force: true });
  } catch {
    /* already gone */
  }
}

export async function launchLocked(options = {}) {
  mkdirSync(dirname(LOCK), { recursive: true });
  for (;;) {
    try {
      mkdirSync(LOCK);
      writeFileSync(join(LOCK, 'owner.txt'), `${process.pid} ${process.argv[1]} ${new Date().toISOString()}`);
      break;
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      try {
        if (Date.now() - statSync(LOCK).mtimeMs > STALE_MS) release();
      } catch {
        /* raced with a release */
      }
      await sleep(2000);
    }
  }
  process.on('exit', release);
  process.on('SIGINT', () => {
    release();
    process.exit(130);
  });
  let browser;
  try {
    browser = await chromium.launch(options);
  } catch (error) {
    release();
    throw error;
  }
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
