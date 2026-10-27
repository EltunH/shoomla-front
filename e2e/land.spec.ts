import { expect, test } from '@playwright/test';

// Orchards & Land on the mock backend: list with backend figures, then a parcel's card and row groups.
test('owner opens a parcel from the land list', async ({ page, isMobile }) => {
  await page.goto('/orchards');
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();

  await expect(page.getByRole('heading', { name: 'Bağlar & Torpaq' })).toBeVisible();
  // Decimal comma regardless of the browser's locale data.
  await expect(page.getByText('11,1 ha', { exact: true })).toBeVisible();

  const list = isMobile ? page.getByRole('list').first() : page.getByRole('table');
  await list.getByRole('link', { name: /2-ci kvartal/ }).click();

  await expect(page.getByRole('heading', { name: /2-ci kvartal · Alma/ })).toBeVisible();
  await expect(page.getByText('Cərgə 1–60')).toBeVisible();
});
