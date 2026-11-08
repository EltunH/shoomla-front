// Gate FW-08 S1: untouched save, tick + untick (empty day), record banner, whitespace note, correction banner, date
// change with edits, window edges (today+1, today-3, today-4), an emptied date, a saved day outside the window.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-fw/gate-att/s1-flow.mjs [proto|app] [width]
import { addRow, card, chromium, clearToasts, iso, openDialog, openTab, saveBtn, setDate, show, tick, toasts, typeNote } from './lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
const staffName = side === 'proto' ? 'Elnur Məmmədov' : null;
const step = async (p, tag) => show(tag, await card(p));
const click = async (p, tag) => {
  await clearToasts(p);
  await p.waitForTimeout(150);
  await saveBtn(p).click();
  await p.waitForTimeout(700);
  show(tag, { toasts: await toasts(p), open: Boolean(await card(p)) });
};

try {
  const p = await openTab(browser, side, width);
  await openDialog(p);
  await step(p, 'S1 open');
  await click(p, 'S2 untouched save');
  // A staff name: the first name of the list on the app side.
  const name = staffName ?? (await p.evaluate(() => null));
  await p.getByPlaceholder(/işçi axtar və seç/).click();
  await p.waitForTimeout(200);
  const dlg = p.locator('[role="dialog"], .agri-modal-card').last();
  const first = name ?? (await dlg.locator('button[aria-pressed]').first().innerText()).trim();
  show('S3 picked name', first);
  await tick(p, first);
  await step(p, 'S3 ticked');
  await tick(p, first);
  await step(p, 'S4 unticked');
  await click(p, 'S5 save tick+untick');
  await openDialog(p);
  await step(p, 'S6 reopen');
  await typeNote(p, '   ');
  await step(p, 'S7 whitespace note');
  await click(p, 'S8 save whitespace note');
  await typeNote(p, 'yağış');
  await step(p, 'S9 note typed');
  await typeNote(p, '');
  await step(p, 'S10 note cleared');
  // Date change with edits: a ticked name, a row of 3 and a note.
  await tick(p, first);
  await addRow(p, '3');
  await typeNote(p, 'qeyd1');
  await step(p, 'S11 edits before date change');
  await setDate(p, iso(-1));
  await step(p, 'S12 after date change to yesterday');
  await click(p, 'S12b save after date change (only note left?)');
  if (await card(p)) {
    await setDate(p, iso(1));
  } else {
    await openDialog(p);
    await setDate(p, iso(1));
  }
  await step(p, 'S13 tomorrow');
  await click(p, 'S14 save tomorrow');
  await setDate(p, iso(-3));
  await step(p, 'S15 today-3');
  await setDate(p, iso(-4));
  await step(p, 'S16 today-4');
  await tick(p, first);
  await step(p, 'S17 today-4 ticked');
  await click(p, 'S18 save today-4 ticked');
  await setDate(p, '');
  await p.waitForTimeout(300);
  await step(p, 'S19 emptied date');
  await click(p, 'S19b save with emptied date');
  if (!(await card(p))) await openDialog(p);
  // A saved day outside the window: owner data 2026-10-30 (Həmyəlidən 1), app seed 2026-10-25 (1 staff, 3 + 2).
  await setDate(p, side === 'proto' ? '2026-10-30' : '2026-10-25');
  await step(p, 'S20 saved day outside window');
} finally {
  await browser.close();
}
