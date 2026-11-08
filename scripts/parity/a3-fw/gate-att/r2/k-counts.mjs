// Gate FW-08 round 2 K: day-wage counts the G-7 fix sorts into «drop» / «error» — the summary, the click result and
// what was stored. Prototype parses with `_pnum` (P:8379-8382). Each case on a fresh dialog for today.
// Usage: SHOOMLA_OWNER_DATA=<file> node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs
//   scripts/parity/a3-fw/gate-att/r2/k-counts.mjs [proto|app] [width] [values, comma-free, «|» separated]
import { addRow, card, chromium, clearToasts, openDialog, openTab, saveBtn, show, toasts } from '../lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const values = (process.argv[4] ?? '+3|3abc|1 000|2.5.1|0,0|0.5|,5|2,5|3').split('|');
const browser = await chromium.launch();
const close = async (p) => {
  if (await card(p)) {
    await p.getByRole('button', { name: /^Ləğv et$/ }).last().click();
    await p.waitForTimeout(300);
  }
};

try {
  const p = await openTab(browser, side, width);
  for (const value of values) {
    await openDialog(p);
    await addRow(p, value);
    const c = await card(p);
    await clearToasts(p);
    await p.waitForTimeout(150);
    await saveBtn(p).click();
    await p.waitForTimeout(800);
    const after = await card(p);
    show(`K «${value}»`, { summary: c.summary, save: c.save.backgroundColor, toasts: await toasts(p), open: Boolean(after), errs: after?.errs ?? null });
    await close(p);
    await openDialog(p);
    const re = await card(p);
    show(`K «${value}» reopened`, { counts: re.counts, summary: re.summary });
    await close(p);
  }
} catch (e) {
  console.error(e);
} finally {
  await browser.close();
}
