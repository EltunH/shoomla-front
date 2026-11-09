// Gate S2 round 1, Q30 b / Q37 b: per role, the detail of Sİ-018 (irrigation, no water fact), an irrigation line with a
// water fact («Düzəlt»), and the PHI harvest Sİ-027 (resolve / undo). With «act» the role also writes / resolves /
// undoes. Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/gate-s2/water-phi.mjs
//   [width] [email] [act]
import { open, signIn, withDb, hScroll, show } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'operator@shoomla.az';
const act = process.argv[4] === 'act';
const { browser, page, errors } = await open(width);
try {
  await signIn(page, email);
  await page.getByText('Sİ-018', { exact: true }).first().waitFor();
  const withWater = await withDb(
    page,
    `return m.db.workEntries.filter((e) => e.water && e.farmId === 'f1').map((e) => e.docNo)`,
  );
  show('entries with water', withWater);
  const detailOf = async (docNo) => {
    await page.getByRole('button', { name: `${docNo} — ətraflı bax` }).first().click();
    const d = page.getByRole('dialog', { name: new RegExp(docNo) });
    await d.waitFor();
    return d;
  };
  const buttons = async (d) =>
    (await d.getByRole('button').allInnerTexts()).map((s) => s.trim()).filter(Boolean);
  // Sİ-018: no water fact.
  let d = await detailOf('Sİ-018');
  show('Sİ-018 water text', (await d.getByText(/Su yazılmayıb|m³|saat/).allInnerTexts()).slice(0, 2));
  show('Sİ-018 buttons', await buttons(d));
  if (act && (await d.getByRole('button', { name: 'Su faktını yaz' }).count())) {
    await d.getByRole('button', { name: 'Su faktını yaz' }).click();
    await d.getByLabel(/saat/i).first().fill('2');
    await d.getByRole('button', { name: 'Yadda saxla' }).click();
    await page.waitForTimeout(800);
    show('Sİ-018 after write', (await d.innerText()).match(/Su[^\n]*\n?[^\n]*/g)?.slice(0, 3));
  }
  await page.keyboard.press('Escape');
  // A line with a stored water fact: the correct button.
  if (withWater[0]) {
    d = await detailOf(withWater[0]);
    show(`${withWater[0]} buttons`, await buttons(d));
    await page.keyboard.press('Escape');
  }
  // Sİ-027 PHI.
  d = await detailOf('Sİ-027');
  show('Sİ-027 buttons', await buttons(d));
  if (act && (await d.getByRole('button', { name: 'Partiya həll edildi' }).count())) {
    await d.getByRole('button', { name: 'Partiya həll edildi' }).click();
    // Edge: 4 characters first (≥ 5 needed).
    await d.getByLabel('Həll səbəbi').fill('abcd');
    await d.getByRole('button', { name: 'Təsdiq et' }).click();
    await page.waitForTimeout(500);
    show('reason 4 chars, alerts', await page.getByRole('alert').allInnerTexts());
    await d.getByLabel('Həll səbəbi').fill('Partiya ayrıca satıldı');
    await d.getByRole('button', { name: 'Təsdiq et' }).click();
    await page.waitForTimeout(800);
    show('after resolve, buttons', await buttons(d));
    show('after resolve, PHI text', (await d.getByText(/HƏLL|həll edil/i).allInnerTexts()).slice(0, 2));
    await d.getByRole('button', { name: 'Geri al' }).click();
    const confirm = page.getByRole('dialog', { name: /Sİ-027/ }).last();
    await page.waitForTimeout(300);
    await confirm.getByRole('button', { name: 'Geri al' }).click();
    await page.waitForTimeout(800);
    show('after undo, buttons', await buttons(page.getByRole('dialog', { name: /Sİ-027/ }).first()));
  }
  show('h-scroll', await hScroll(page));
  show('console errors', errors);
} finally {
  await browser.close();
}
