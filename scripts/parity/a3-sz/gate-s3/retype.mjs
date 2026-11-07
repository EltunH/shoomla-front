// Gate A3-SZ S3 (round 2): retype the saved day of «Yığım pəncərəsi — başlanğıc» of Fuji («25» over 25.09) from the
// keyboard with a given delay between the keys. After «2» the field is 2026-09-02 (saved), after «5» 2026-09-25 again:
// the last value must be the saved one (P:7296-7300 compares with the stored value, P:8482-8484 keeps the typing).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-sz/gate-s3/retype.mjs [proto|app] [delayMs] [width]
import { chromium, open, show } from '../gate-s1/lib.mjs';

const side = process.argv[2] ?? 'proto';
const delay = Number(process.argv[3] ?? 0);
const width = Number(process.argv[4] ?? 1280);
const browser = await chromium.launch();
const rowsOf = (p) =>
  p.locator(side === 'app' ? '[data-season-sort-row]' : '.agri-row').filter({ hasText: /davam edir|bitdi|pəncərə/ });
const fujiRow = async (p) =>
  (await rowsOf(p).allInnerTexts()).map((t) => t.replace(/\s*\n\s*/g, ' | ')).find((t) => t.startsWith('Fuji'));
try {
  const p = await open(browser, side, width);
  const puts = [];
  p.on('request', (r) => { if (r.method() === 'PUT') puts.push(r.postData()); });
  await p.getByRole('button', { name: /İdarə et/ }).first().click();
  await p.waitForTimeout(600);
  await rowsOf(p).filter({ hasText: 'Fuji' }).first().click();
  await p.waitForTimeout(500);
  const from = p.locator('input[type="date"]').first();
  const box = await from.boundingBox();
  await p.mouse.click(box.x + 16, box.y + box.height / 2); // month segment (en-US mm/dd/yyyy)
  await p.keyboard.press('ArrowRight'); // day segment
  await p.keyboard.type('25', { delay });
  await p.waitForTimeout(1500);
  show(`R1 ${side} delay ${delay}`, {
    field: await p.locator('input[type="date"]').first().inputValue(),
    focus: await p.evaluate(() => `${document.activeElement?.tagName}:${document.activeElement?.value ?? ''}`),
    row: await fujiRow(p),
    puts,
  });
  // Close and open again: what the store holds.
  await p.getByRole('button', { name: /^Bağla$/ }).last().click();
  await p.waitForTimeout(300);
  await rowsOf(p).filter({ hasText: 'Fuji' }).first().click();
  await p.waitForTimeout(500);
  show(`R2 ${side} reopened`, { field: await p.locator('input[type="date"]').first().inputValue(), row: await fujiRow(p) });
} finally {
  await browser.close();
}
