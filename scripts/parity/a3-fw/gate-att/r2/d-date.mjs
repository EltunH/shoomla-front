// Gate FW-08 round 2 D: the date typed with the keyboard after the G-10 fix (an emptied date is today). Focus the
// date input, Backspace one segment (the value is '' while a segment is empty), then type the segment again; and
// Tab through the input without typing. Reads the value, the note and the staff count after each key.
// Usage: SHOOMLA_OWNER_DATA=<file> node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs
//   scripts/parity/a3-fw/gate-att/r2/d-date.mjs [proto|app] [width]
import { card, chromium, openDialog, openTab, show, typeNote } from '../lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
const brief = async (p, tag) => {
  const c = await card(p);
  show(tag, { date: c.date.value, banner: c.banner?.text ?? null, note: c.note, staff: c.staffLabel });
};

try {
  const p = await openTab(browser, side, width);
  await openDialog(p);
  await p.getByRole('button', { name: /^Hamısını seç$/ }).click();
  await typeNote(p, 'klaviatura');
  const d = p.locator('input[type="date"]').first();
  // The first segment (en-US headless: month).
  const box = await d.boundingBox();
  await p.mouse.click(box.x + 14, box.y + box.height / 2);
  await p.waitForTimeout(150);
  await p.keyboard.press('Tab');
  await p.keyboard.press('Shift+Tab');
  await p.waitForTimeout(200);
  await brief(p, 'D1 focus + Tab without typing');
  await p.keyboard.press('Backspace');
  await p.waitForTimeout(400);
  await brief(p, 'D2 Backspace on a segment');
  await p.keyboard.type('10');
  await p.waitForTimeout(400);
  await brief(p, 'D3 typed 10 into the segment');
} catch (e) {
  console.error(e);
} finally {
  await browser.close();
}
