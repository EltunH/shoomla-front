// Gate S2 round 1, Q38 b edges on Sİ-031 (spray linked to AQ-001): (1) the diff reason typed first, then «Materialsız
// tamamla» ticked: what is stored; (2) ticked with an empty / 2-letter no-material reason: which errors; (3) the
// Operator path (no wage step). Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs
//   scripts/parity/gate-s2/no-material-edges.mjs [width] [email]
import { open, signIn, hScroll, show } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const { browser, page, errors } = await open(width);
try {
  await signIn(page, email);
  await page.getByText('Sİ-031', { exact: true }).first().waitFor();
  const line = page
    .locator('tr, li, article, [role="listitem"]', { hasText: 'Sİ-031' })
    .filter({ has: page.getByRole('button', { name: 'Tamamla' }) })
    .last();
  await line.getByRole('button', { name: 'Tamamla' }).click();
  const dialog = page.getByRole('dialog', { name: /İşi tamamla/ });
  await dialog.waitFor();
  await dialog.getByLabel('Axşam: faktiki kəmiyyət').fill('44');
  await page.waitForTimeout(900);
  const textboxes = async () =>
    (await dialog.getByRole('textbox').evaluateAll((els) => els.map((e) => e.getAttribute('placeholder') || e.id)))
      .filter((p) => /Səbəb|reason/i.test(p ?? ''));
  show('reason boxes before tick', await textboxes());
  // (1) the diff reason first.
  const diffReason = dialog.getByPlaceholder('Səbəb * (ən azı 3 hərf)');
  if (await diffReason.count()) await diffReason.first().fill('Köhnə fərq səbəbi');
  await dialog.getByLabel('Materialsız tamamla').check();
  await page.waitForTimeout(500);
  show('reason boxes after tick', await textboxes());
  // (2) empty, then 2 letters.
  const isOwner = email !== 'operator@shoomla.az';
  if (isOwner) {
    await dialog.getByRole('button', { name: 'Veriləcək — işçi borcu' }).click();
    await dialog.getByLabel('Tapşırıq verən', { exact: false }).click();
    await page.getByRole('option', { name: 'Elşən Quliyev' }).click();
  }
  await dialog.getByRole('button', { name: 'İşi tamamla' }).click();
  await page.waitForTimeout(700);
  show('empty reason: alerts', await dialog.getByRole('alert').allInnerTexts());
  await dialog.getByPlaceholder(/Səbəb — məs\. dərman/).fill('ab');
  await dialog.getByRole('button', { name: 'İşi tamamla' }).click();
  await page.waitForTimeout(700);
  show('2 letters: alerts', await dialog.getByRole('alert').allInnerTexts());
  await dialog.getByPlaceholder(/Səbəb — məs\. dərman/).fill('Dərman birbaşa sahəyə gəlib');
  await dialog.getByRole('button', { name: 'İşi tamamla' }).click();
  await page.waitForTimeout(1500);
  show('dialog open after save', await dialog.count());
  await page.getByRole('button', { name: 'Sİ-031 — ətraflı bax' }).first().click();
  const detail = page.getByRole('dialog', { name: /Sİ-031/ });
  await detail.waitFor();
  show('detail AQ-001 lines', await detail.getByText(/AQ-001/).allInnerTexts());
  show('detail no-material lines', await detail.getByText(/Materialsız|materialsız|Dərman birbaşa/).allInnerTexts());
  show('h-scroll', await hScroll(page));
  show('console errors', errors);
} finally {
  await browser.close();
}
