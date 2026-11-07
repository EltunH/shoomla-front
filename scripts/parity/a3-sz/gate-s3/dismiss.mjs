// Gate A3-SZ S3 (round 1), app: a click outside closes the sort modal (OQ-18 / OQ-24), focus goes back to the row, and
// the read-only date inputs of a viewer (Q56). Usage: node scripts/parity/a3-sz/gate-s3/dismiss.mjs [width]
import { chromium, open, show } from '../gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  for (const email of ['sahib@shoomla.az', 'baxis@shoomla.az']) {
    const p = await open(browser, 'app', width, { email });
    await p.getByRole('button', { name: /İdarə et/ }).first().click();
    await p.waitForTimeout(600);
    const row = p.locator('[data-season-sort-row]').filter({ hasText: 'Fuji' }).first();
    await row.click();
    await p.waitForTimeout(400);
    const inputs = await p.getByRole('dialog').locator('input').evaluateAll((els) =>
      els.map((e) => { const c = getComputedStyle(e); return `${e.disabled} ${c.backgroundColor} ${c.color} ${c.opacity} ${c.cursor}`; }),
    );
    await p.mouse.click(5, 5);
    await p.waitForTimeout(400);
    show(email, {
      inputs,
      openAfterOutside: await p.getByRole('dialog').count(),
      focus: await p.evaluate(() => document.activeElement?.innerText?.split('\n')[0] ?? document.activeElement?.tagName),
    });
    await p.context().close();
  }
} finally {
  await browser.close();
}
