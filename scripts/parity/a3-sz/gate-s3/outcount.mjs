// Gate A3-SZ S3 (round 1), app: does the out-of-window count follow a window change (prototype recomputes it from the
// harvest dates, P:14432-14433, P:7295)? Rozblov (seed: 2 outside 20.08–15.12): widen to 01.01–31.12, then end it
// before today. Usage: node scripts/parity/a3-sz/gate-s3/outcount.mjs [width]
import { chromium, open, show } from '../gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const set = async (loc, v) => {
  await loc.fill(v);
  await loc.dispatchEvent('change');
  await loc.page().waitForTimeout(900);
};
try {
  const p = await open(browser, 'app', width);
  await p.getByRole('button', { name: /İdarə et/ }).first().click();
  await p.waitForTimeout(600);
  const row = p.locator('[data-season-sort-row]').filter({ hasText: 'Rozblov' }).first();
  const state = async (tag) =>
    show(tag, {
      row: (await row.innerText()).replace(/\s*\n\s*/g, ' | '),
      warn: await p.getByRole('dialog').locator('p').first().innerText().catch(() => null),
    });
  await row.click();
  await p.waitForTimeout(500);
  await state('O0 open');
  const [from, to] = [p.locator('input[type="date"]').first(), p.locator('input[type="date"]').nth(1)];
  await set(from, '2026-01-01');
  await set(to, '2026-12-31');
  await state('O1 window 01.01–31.12 (every date inside)');
  await set(to, '2026-10-01');
  await state('O2 window 01.01–01.10 (ended)');
} finally {
  await browser.close();
}
