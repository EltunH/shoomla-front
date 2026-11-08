// Gate FW-08 S3: a day-wage row with count '' / 0 / 2,5 / 2.5 / -3 / abc / 3 — the summary, «Saxla» colour and what a
// click does (toast, dialog open, row error). Each case on a fresh dialog for today; a saved case is reopened to read
// what was stored. Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-fw/gate-att/s3-counts.mjs [proto|app] [width]
import { addRow, card, chromium, clearToasts, openDialog, openTab, saveBtn, show, toasts } from './lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
const close = async (p) => {
  if (await card(p)) {
    await p.getByRole('button', { name: /^Ləğv et$/ }).last().click();
    await p.waitForTimeout(300);
  }
};

try {
  const p = await openTab(browser, side, width);
  for (const value of ['', '0', '2,5', '2.5', '-3', 'abc', '3']) {
    await openDialog(p);
    await addRow(p, value);
    const c = await card(p);
    await clearToasts(p);
    await p.waitForTimeout(150);
    await saveBtn(p).click();
    await p.waitForTimeout(800);
    const after = await card(p);
    show(`C «${value}»`, { summary: c.summary, save: c.save.backgroundColor, toasts: await toasts(p), open: Boolean(after), errs: after?.errs ?? null });
    await close(p);
    await openDialog(p);
    const re = await card(p);
    show(`C «${value}» reopened`, { banner: re.banner?.text ?? null, counts: re.counts, summary: re.summary });
    await close(p);
  }
} finally {
  await browser.close();
}
