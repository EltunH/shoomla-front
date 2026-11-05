// Gate A3-SZ S1: vertical gaps between the blocks of «Sezonu bağla» (title, checklist, date grid, reason, note,
// buttons) and the card edges. Usage: node scripts/parity/a3-sz/gate-s1/spacing.mjs [proto|app] [width]
import { chromium, open, openClose, read, show } from './lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
try {
  const p = await open(browser, side, width);
  await openClose(p);
  const d = await read(p);
  const last = d.rows.at(-1);
  const btn = d.buttons.find((b) => b.t === 'Ləğv');
  show('gaps', {
    cardTop_title: d.title.y - d.card.y,
    title_rows: d.rows[0].y - (d.title.y + d.title.h),
    rowGap: d.rows[1].y - (d.rows[0].y + d.rows[0].h),
    rows_grid: d.dateLabel.y - (last.y + last.h),
    grid_reason: d.reasonLabel.y - (d.dateLabel.y + d.dateLabel.h),
    reason_note: d.note.y - (d.reasonLabel.y + d.reasonLabel.h),
    note_buttons: btn.y - (d.note.y + d.note.h),
    buttons_cardBottom: d.card.y + d.card.h - (btn.y + btn.h),
    btnGap: d.buttons[1].x - (d.buttons[0].x + d.buttons[0].w),
    rightEdge: d.card.x + d.card.w - (d.buttons[1].x + d.buttons[1].w),
    contentLeft: d.rows[0].x - d.card.x,
  });
} finally {
  await browser.close();
}
