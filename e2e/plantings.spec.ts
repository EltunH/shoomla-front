import { expect, test } from '@playwright/test';

// Plantings on the mock backend: parcel list with varieties, then a parcel's plantings and a recorded loss.
test('owner opens a parcel and records a tree loss', async ({ page }) => {
  await page.goto('/plantings');
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();

  await expect(page.getByRole('heading', { name: 'Əkmələr & Mövsümlər' })).toBeVisible();
  await expect(page.getByText('Golden · Fuji · Rozblov')).toBeVisible();
  await page.getByRole('button', { name: '1-ci kvartal' }).first().click();

  const panel = page.getByRole('region', { name: 'Alma · 1-ci kvartal' });
  await panel.getByRole('button', { name: /Fuji/ }).click();
  await panel.getByRole('button', { name: 'İtki / köçür' }).click();

  const dialog = page.getByRole('dialog', { name: 'Ağac itkisi / köçürmə' });
  await dialog.getByLabel('İtən ağac sayı').fill('5');
  await dialog.getByRole('button', { name: 'İtkini qeyd et' }).click();
  await expect(panel.getByText('− 155 itki')).toBeVisible();
});
