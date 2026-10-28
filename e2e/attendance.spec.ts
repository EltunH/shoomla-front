import { expect, test } from '@playwright/test';

// Attendance on the mock backend: the Sahib records today's staff and sees it on the today card.
test('owner records today’s attendance', async ({ page }) => {
  await page.goto('/field-work');
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();

  await page.getByRole('button', { name: 'Davamiyyət tabeli' }).click();
  await expect(page.getByRole('heading', { name: 'Günlük tabel' })).toBeVisible();
  await page.getByRole('button', { name: 'Davamiyyət yaz' }).click();

  const dialog = page.getByRole('dialog', { name: 'Günlük davamiyyət' });
  await dialog.getByRole('button', { name: 'Hamısını seç' }).click();
  await dialog.getByRole('button', { name: 'Saxla' }).click();
  await expect(dialog).toBeHidden();
  // f1 staff: two monthly workers and two drivers (15e-2).
  await expect(page.getByText('Bu gün: 4 daimi', { exact: false })).toBeVisible();
});
