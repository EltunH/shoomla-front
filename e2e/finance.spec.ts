import { expect, test } from '@playwright/test';

// Finance on the mock backend: Sahib pays part of a supplier debt from the Kassa tab; the balance and the kassa drop
// and the receipt is in the cashbook.
test('owner pays Box Pak MMC 500 ₼ and the payable drops to 700 ₼', async ({ page }) => {
  await page.goto('/finance?tab=cash');
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await expect(page.getByText('Kassa hərəkətləri')).toBeVisible();
  await page.getByRole('button', { name: /^Verəcək — kənar/ }).click();
  await page.getByRole('button', { name: 'Ödə — Box Pak MMC' }).click();

  const dialog = page.getByRole('dialog', { name: 'Ödə — Box Pak MMC' });
  await expect(dialog.getByText('MS-002')).toBeVisible();
  await dialog.getByRole('textbox', { name: /^Məbləğ/ }).fill('500');
  const pick = async (label: RegExp, query: string, option: string) => {
    await dialog.getByRole('combobox', { name: label }).fill(query);
    await dialog.getByRole('option', { name: option }).click();
  };
  await pick(/^Ödənişi tapşıran/, 'elşən', 'Elşən Quliyev');
  await pick(/^Ödəyən/, 'rauf', 'Rauf Hüseynov');
  await dialog.getByRole('button', { name: 'Ödənişi qeyd et' }).click();

  await expect(dialog).toBeHidden();
  await expect(page.getByText('ÖD-001 — ödəniş qeyd olundu')).toBeVisible();
  await expect(page.getByText('700 ₼', { exact: true })).toBeVisible();
  await expect(page.getByText(/^Borc ödənildi — Box Pak MMC · ÖD-001/)).toBeVisible();
});
