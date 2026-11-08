// A3-rest (F3 gate G-9) on the app: Kassa › Verəcək — kənar › a crew «Ödə», the breakdown rows (doc, date, description).
// Prototype: map wiki/prototype/Finance Payment Logic.md §2 (desc «{cat}[ · note ≤ 64]», note P:15192).
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/crew-pay.mjs [width]
import { chromium, openApp, show } from '../a3-sz/gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  const p = await openApp(browser, width, 'sahib@shoomla.az', '/finance?tab=cash&section=payable');
  await p.waitForTimeout(1500);
  await p.getByRole('button', { name: 'Ödə — Həmyəlidən gələnlər' }).first().click();
  await p.waitForTimeout(1200);
  show('C1 breakdown rows', await p.evaluate(() => [...document.querySelectorAll('[role="dialog"] li')].map((li) => li.innerText.split('\n').join(' | '))));
} finally {
  await browser.close();
}
