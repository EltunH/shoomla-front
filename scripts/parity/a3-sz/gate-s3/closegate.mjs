// Gate A3-SZ S3 (round 2): the block status chip and the «Sezonu bağla» checks read the marks the sort modal writes
// (P:14449 notDone / ready, P:14476 statusStr). Marks every not-done sort of the first block «Yığım bitdi», then reads
// the chip and the close dialog; then «Geri al» on one and reads them again.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-sz/gate-s3/closegate.mjs [proto|app] [width]
import { brief, chromium, open, show } from '../gate-s1/lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
const rowsOf = (p) =>
  p.locator(side === 'app' ? '[data-season-sort-row]' : '.agri-row').filter({ hasText: /davam edir|bitdi|pəncərə/ });
const chip = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('span, div')]
      .filter((e) => e.getClientRects().length && /^(açıq · \d+\/\d+ sort bitdi|bağlamağa hazır)$/.test(e.innerText.trim()))
      .map((e) => e.innerText.trim())
      .slice(0, 1)[0],
  );
const closeDialog = async (p) => {
  await p.getByRole('button', { name: /^Sezonu bağla$/ }).first().click();
  await p.waitForTimeout(700);
  const b = await brief(p);
  const cancel = p.getByRole('button', { name: /^Ləğv$/ }).last();
  await cancel.click();
  await p.waitForTimeout(400);
  return b?.checks.find((c) => /sort/i.test(c)) ?? b?.checks;
};
try {
  const p = await open(browser, side, width);
  await p.getByRole('button', { name: /İdarə et/ }).first().click();
  await p.waitForTimeout(600);
  // Only the first block: its rows end where the second block's header starts; take the four Alma sorts by name.
  const names = (await rowsOf(p).allInnerTexts()).map((t) => t.split('\n')[0].trim()).slice(0, 4);
  show('C0 before', { names, chip: await chip(p), varieties: await closeDialog(p) });
  for (const name of names) {
    await rowsOf(p).filter({ hasText: name }).first().click();
    await p.waitForTimeout(400);
    const done = p.getByRole('button', { name: 'Yığım bitdi', exact: true });
    if (await done.count()) {
      await done.click();
      await p.waitForTimeout(600);
    }
    await p.getByRole('button', { name: /^Bağla$/ }).last().click();
    await p.waitForTimeout(300);
  }
  show('C1 all done', { chip: await chip(p), varieties: await closeDialog(p) });
  await rowsOf(p).filter({ hasText: names[0] }).first().click();
  await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Geri al', exact: true }).click();
  await p.waitForTimeout(600);
  await p.getByRole('button', { name: /^Bağla$/ }).last().click();
  await p.waitForTimeout(300);
  show(`C2 ${names[0]} undone`, { chip: await chip(p), varieties: await closeDialog(p) });
} finally {
  await browser.close();
}
