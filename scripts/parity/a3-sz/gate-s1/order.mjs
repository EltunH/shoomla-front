// Gate A3-SZ S1: «Sezonlar» block order and season strip before and after a close of the first block (reason «abc»).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-sz/gate-s1/order.mjs [proto|app]
import { chromium, open, openClose, saveBtn, show } from './lib.mjs';

const side = process.argv[2] ?? 'proto';
const browser = await chromium.launch();
const blocks = (p) =>
  p.evaluate(() => document.body.innerText.split(/\n/).map((t) => t.trim()).filter((t) => /^Quba Bağı · /.test(t) && t.length < 60));
try {
  const p = await open(browser, side, 1280);
  await p.getByRole('button', { name: /İdarə et/ }).first().click();
  await p.waitForTimeout(600);
  show('before', await blocks(p));
  await p.getByRole('button', { name: /^Sezonu bağla$/ }).first().click();
  await p.waitForTimeout(700);
  if (await p.locator('textarea').count()) await p.locator('textarea').last().fill('abc');
  await p.waitForTimeout(400);
  await saveBtn(p).click();
  await p.waitForTimeout(1500);
  show('after', await blocks(p));
  void openClose;
} finally {
  await browser.close();
}
