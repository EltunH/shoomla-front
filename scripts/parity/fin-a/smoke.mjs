// Smoke check of scripts/parity/fin-a/lib.mjs: opens Maliyyə as Sahib, lists the sub-tabs, the lock chip and the header.
// Maps: wiki/prototype/Finance * Logic.md. Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fin-a/smoke.mjs [width]
import { chromium, openFin, show, finTab } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  const p = await openFin(browser, width);
  show('title', await p.locator('h1').first().innerText().catch(() => null));
  show('body head', (await p.locator('main').first().innerText().catch(() => '')).split('\n').slice(0, 12));
  await finTab(p, 'Kassa');
  show('kassa head', (await p.locator('main').first().innerText().catch(() => '')).split('\n').slice(0, 12));
} finally {
  await browser.close();
}
