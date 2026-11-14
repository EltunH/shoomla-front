// Gate FW-19 group: the three attendance sheet cards (staff, day-wage crews, days) as text per role and month, to see
// whether the crew ₼ sums show for Sahib / Baxış and are masked for the Operator / Aqronom (Q120 a, Q121 a).
// Usage: node scripts/parity/fw19-gate/fw-sheet-money.mjs <width> <month YYYY-MM ...> -- <email ...>
import { chromium, APP_URL } from '../proto.mjs';

const args = process.argv.slice(2);
const width = Number(args[0]);
const cut = args.indexOf('--');
const months = args.slice(1, cut);
const emails = args.slice(cut + 1);
const browser = await chromium.launch();
try {
  for (const email of emails) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const p = await context.newPage();
    await p.goto(APP_URL + '/field-work');
    await p.getByLabel('E-poçt').fill(email);
    await p.getByLabel('Parol').fill('demo1234');
    await p.getByRole('button', { name: 'Daxil ol' }).click();
    await p.waitForLoadState('networkidle');
    await p.waitForTimeout(3000);
    await p.getByRole('button', { name: 'Davamiyyət tabeli' }).first().click();
    await p.waitForLoadState('networkidle');
    await p.waitForTimeout(1500);
    for (const month of months) {
      await p.locator('#attendance-month').fill(month);
      await p.waitForLoadState('networkidle');
      await p.waitForTimeout(1200);
      const cards = await p.evaluate(() =>
        [...document.querySelectorAll('main section')].map((s) => s.innerText.replace(/\s+/g, ' ').slice(0, 420)),
      );
      console.log(`== ${email} ${width} ${month}`);
      for (const c of cards) console.log('  ' + c);
    }
    await context.close();
  }
} finally {
  await browser.close();
}
