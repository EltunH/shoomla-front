import { expect, test } from '@playwright/test';

// Key flow on the mock backend: sign in, open the registry, add a customer, find it in the list.
// Copy is matched in Azerbaijani, the default language.
test('owner signs in and creates a customer', async ({ page, isMobile }) => {
  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });

  await page.goto('/registry/customers');
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();

  await expect(page).toHaveURL(/\/registry\/customers$/);
  await expect(page.getByRole('heading', { name: 'Müştərilər' })).toBeVisible();

  const name = `E2E Müştəri ${Date.now()}`;
  await page.getByRole('button', { name: 'Yeni müştəri' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Ad').fill(name);
  await dialog.getByRole('button', { name: 'Əlavə et' }).click();
  await expect(dialog).toBeHidden();

  // Phones get cards, desktops the table; either way the new party is listed once.
  const list = isMobile ? page.getByRole('list') : page.getByRole('table');
  await expect(list.getByText(name, { exact: true })).toBeVisible();
  expect(consoleErrors).toEqual([]);
});
