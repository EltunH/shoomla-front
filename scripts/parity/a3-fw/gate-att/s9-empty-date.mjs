// Gate FW-08 S9: an emptied date after an edit — what the dialog shows and what «Saxla» does (prototype: the day falls
// back to today and the staff / day-wage drafts are dropped, the note stays).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-fw/gate-att/s9-empty-date.mjs [proto|app] [width]
import { card, chromium, clearToasts, openDialog, openTab, saveBtn, setDate, show, toasts, typeNote } from './lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
try {
  const p = await openTab(browser, side, width);
  await openDialog(p);
  await p.getByRole('button', { name: /^Hamısını seç$/ }).click();
  await typeNote(p, 'boş tarix');
  await setDate(p, '');
  show('Z1 emptied date after edits', await card(p));
  await clearToasts(p);
  await saveBtn(p).click();
  await p.waitForTimeout(900);
  const c = await card(p);
  show('Z2 save', { toasts: await toasts(p), open: Boolean(c), errs: c?.errs ?? null, date: c?.date?.value ?? null });
} finally {
  await browser.close();
}
