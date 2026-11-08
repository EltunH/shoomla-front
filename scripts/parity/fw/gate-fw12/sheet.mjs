// Gate FW-12 round 1: side effects of the seeded today attendance record (src/mocks/attendance.ts) on the field work
// page: the today card and the monthly attendance sheet, as Sahib and Operator.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fw/gate-fw12/sheet.mjs [width] [email]
import { chromium, openApp, show } from '../../a3-sz/gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const browser = await chromium.launch();
try {
  const p = await openApp(browser, width, email, '/field-work');
  await p.waitForTimeout(1200);
  const lines = () => p.evaluate(() => document.body.innerText.split('\n').map((t) => t.trim()).filter(Boolean));
  show('tabs/buttons', await p.evaluate(() => [...document.querySelectorAll('button, [role="tab"], a')].map((b) => b.innerText.trim()).filter((t) => /Davamiyyət|tabel/i.test(t))));
  await p.getByText('Davamiyyət tabeli', { exact: false }).first().click();
  await p.waitForTimeout(1500);
  const all = await lines();
  show('today card', all.filter((t) => /Bu gün|Günlük davamiyyət|təsdiq gözləyir/.test(t)));
  show('sheet (first 60 lines after the card)', all.slice(all.findIndex((t) => /Günlük davamiyyət/.test(t)), all.findIndex((t) => /Günlük davamiyyət/.test(t)) + 60));
} finally {
  await browser.close();
}
