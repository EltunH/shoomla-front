// A3-rest Y-4 on the app: Maya dəyəri kvartal rows, which carry the «yığım yoxdur» / «sortsuz yığım» chip, with their
// sorts text, kg and cost (the prototype rule: `poolOnly` = no sort rows and a cost, P:12182, P:12209).
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/maya-chip.mjs [width]
import { chromium, openApp, show } from '../a3-sz/gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  const p = await openApp(browser, width, 'sahib@shoomla.az', '/finance?tab=cost-price');
  await p.waitForTimeout(1800);
  show('Y1 kvartal rows', await p.evaluate(() =>
    [...document.querySelectorAll('button[aria-expanded]')]
      .map((b) => b.parentElement)
      .filter((row) => row && /Kvartal|kvartal/.test(row.innerText))
      .map((row) => row.innerText.split('\n').map((t) => t.trim()).filter(Boolean).join(' | '))));
} finally {
  await browser.close();
}
