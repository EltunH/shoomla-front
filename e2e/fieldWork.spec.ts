import { expect, test } from '@playwright/test';

// Field work on the mock backend: plan a day for one parcel, then complete it with a measured fact.
test('owner plans a mowing line and completes it', async ({ page }) => {
  await page.goto('/field-work');
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();

  await expect(page.getByRole('heading', { name: 'Sahə işləri jurnalı' })).toBeVisible();
  await page.getByRole('button', { name: 'Yeni iş qeydi' }).click();

  const drawer = page.getByRole('dialog', { name: 'Yeni əməliyyat' });
  // The day wage comes from the backend preview (4 × 25 ₼).
  await expect(drawer.getByText('100 ₼')).toHaveCount(2);
  await drawer
    .getByRole('combobox', { name: 'iş növü seçin' })
    .selectOption({ label: 'Ot biçini' });
  await drawer.getByRole('button', { name: 'Yadda saxla' }).click();
  await expect(drawer).toBeHidden();

  const row = page.locator('tr', { hasText: 'Ot biçini' }).first();
  await row.getByRole('button', { name: 'Tamamla' }).click();
  const dialog = page.getByRole('dialog', { name: 'İşi tamamla — axşam faktı' });
  await dialog.getByLabel('Axşam: faktiki kəmiyyət').fill('12');
  await dialog.getByRole('button', { name: 'Veriləcək — işçi borcu' }).click();
  await dialog
    .getByLabel('Tapşırıq verən', { exact: false })
    .selectOption({ label: 'Elşən Quliyev' });
  await dialog.getByRole('button', { name: 'İşi tamamla' }).click();

  await expect(row.getByText('tamamlandı')).toBeVisible();
  await expect(row.getByText('12 cərgə')).toBeVisible();
});
