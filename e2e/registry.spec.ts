import { expect, test } from '@playwright/test';

// Key flow on the mock backend: sign in, open the registry, add a customer, find it in the list, reload.
// Copy is matched in Azerbaijani, the default language.
test('owner signs in and creates a customer', async ({ page, isMobile }) => {
  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    // The silent refresh on first load answers 401 when there is no cookie yet; that is the expected signed-out path.
    const isSignedOutRefresh = message.location().url.includes('/v1/auth/refresh');
    if (message.type() === 'error' && !isSignedOutRefresh) consoleErrors.push(message.text());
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

  // The refresh cookie keeps the user signed in across a reload (ADR 0004).
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Müştərilər' })).toBeVisible();
  expect(consoleErrors).toEqual([]);
});
