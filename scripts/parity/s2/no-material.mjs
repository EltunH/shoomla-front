// S2 Q38 b live check on Sİ-031 (spray linked to AQ-001): «Materialsız tamamla» hides the recommendation-diff box and
// its reason; unticking brings it back; the save works with one reason and the detail shows the diff with it.
// Usage: node scripts/parity/s2/no-material.mjs [width]
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
  await page.goto('http://localhost:5173/field-work');
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.getByText('Sİ-031', { exact: true }).first().waitFor();
  // The journal is a table at 1280 and cards at 390: the closest block that holds the doc number and a «Tamamla».
  const line = page
    .locator('tr, li, article, [role="listitem"]', { hasText: 'Sİ-031' })
    .filter({ has: page.getByRole('button', { name: 'Tamamla' }) })
    .last();
  await line.getByRole('button', { name: 'Tamamla' }).click();
  const dialog = page.getByRole('dialog', { name: /İşi tamamla/ });
  await dialog.waitFor();
  await dialog.getByLabel('Axşam: faktiki kəmiyyət').fill('44');
  const diffBox = () => dialog.getByText(/tövsiyə|Tövsiyə AQ-001/).count();
  await page.waitForTimeout(800);
  console.log('before tick, diff texts:', await diffBox());
  await dialog.getByLabel('Materialsız tamamla').check();
  await page.waitForTimeout(800);
  console.log('ticked, diff texts:', await diffBox(), 'reason inputs:', await dialog.getByPlaceholder('Səbəb * (ən azı 3 hərf)').count(), (await dialog.getByText(/tövsiyə|Tövsiyə AQ-001/).allInnerTexts()).map((x) => x.slice(0, 80)));
  await dialog.getByLabel('Materialsız tamamla').uncheck();
  await page.waitForTimeout(800);
  console.log('unticked, diff texts:', await diffBox());
  await dialog.getByLabel('Materialsız tamamla').check();
  await dialog.getByPlaceholder(/Səbəb — məs\. dərman/).fill('Hava imkan vermədi');
  await dialog.getByRole('button', { name: 'Veriləcək — işçi borcu' }).click();
  await dialog.getByLabel('Tapşırıq verən', { exact: false }).click();
  await page.getByRole('option', { name: 'Elşən Quliyev' }).click();
  await dialog.getByRole('button', { name: 'İşi tamamla' }).click();
  await page.waitForTimeout(1500);
  console.log('dialog open after save:', await dialog.count());
  await page.getByRole('button', { name: 'Sİ-031 — ətraflı bax' }).first().click();
  const detail = page.getByRole('dialog', { name: /Sİ-031/ });
  await detail.waitFor();
  console.log('detail diff line:', (await detail.getByText(/AQ-001/).allInnerTexts()).join(' | '));
} finally {
  await browser.close();
}
