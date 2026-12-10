import { expect, test } from '@playwright/test';

// End-to-end Super Admin flow on desktop + phone: login, reload persistence, Overview, Customers create,
// Customer profile -> start audited support session -> enter tenant app -> extend + end back to /platform.
test('super admin manages customers and runs a support session into the customer panel', async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    const url = message.location().url;
    const isSignedOutRefresh =
      url.includes('/v1/auth/refresh') || url.includes('/v1/platform/auth/refresh');
    if (message.type() === 'error' && !isSignedOutRefresh) consoleErrors.push(message.text());
  });

  await page.goto('/platform');
  await expect(page).toHaveURL(/\/platform\/login$/);
  await page.getByLabel('E-poçt').fill('admin@shoomla.az');
  await page.getByLabel('Şifrə').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();

  await expect(page).toHaveURL(/\/platform$/);
  await expect(page.getByRole('heading', { name: 'İcmal' })).toBeVisible();
  await expect(page.getByText(/Diqqət tələb edir/i)).toBeVisible();

  // Platform refresh cookie keeps admin signed in across a reload (BR-178).
  await page.reload();
  await expect(page.getByRole('heading', { name: 'İcmal' })).toBeVisible();

  // Customers list + create modal with one-time invite link.
  await page.getByRole('link', { name: 'Müştərilər' }).click();
  await expect(page).toHaveURL(/\/platform\/customers$/);
  await expect(page.getByText('Şəfa Bağları MMC')).toBeVisible();

  await page.getByRole('button', { name: 'Yeni müştəri' }).click();
  const createDialog = page.getByRole('dialog');
  await createDialog.getByLabel(/Təsərrüfat adı/i).fill('E2E Qəbələ Bağları');
  await createDialog.getByLabel(/Sahibin adı/i).fill('Orxan Qəhrəmanov');
  await createDialog.getByLabel(/Sahibin e-poçtu/i).fill('orxan@qebele.az');
  await createDialog.getByRole('button', { name: 'Yarat' }).click();
  await expect(createDialog.getByText(/Birdəfəlik dəvət linki/i)).toBeVisible();
  await createDialog.getByText('Bağla', { exact: true }).click();
  // The one-time link is shown only once: closing asks first (SA-20).
  await page
    .getByRole('dialog', { name: 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?' })
    .getByRole('button', { name: 'Bəli, bağla' })
    .click();
  await expect(page.getByRole('dialog')).toBeHidden();

  // Open customer profile and start Mode A support session.
  await page.getByRole('button', { name: /Şəfa Bağları MMC/i }).click();
  await expect(page).toHaveURL(/\/platform\/customers\/org-1$/);
  await page.getByRole('button', { name: 'Profilə daxil ol' }).click();
  const enterDialog = page.getByRole('dialog');
  await enterDialog.getByLabel(/^Səbəb/i).fill('E2E dəstək sessiyası yoxlaması');
  await enterDialog.getByRole('button', { name: 'Sessiyanı başlat' }).click();
  await expect(enterDialog).toBeHidden();

  // Live session banner appears -> enter customer panel -> extend -> end back to /platform.
  await expect(page.getByText(/Aktiv sessiya: Şəfa Bağları MMC/i)).toBeVisible();
  await page.getByRole('button', { name: 'Müştəri panelinə keç' }).click();
  await expect(page.getByText(/Shoomla dəstək · Elçin Rəhimov/i)).toBeVisible();

  await page.getByRole('button', { name: '+15 dəq' }).click();
  await expect(page.getByText(/Sessiya \+15 dəq uzadıldı/i)).toBeVisible();

  await page.getByRole('button', { name: 'Sessiyanı bitir' }).click();
  await page
    .getByRole('dialog', { name: 'Sessiya bitirilsin?' })
    .getByRole('button', { name: 'Sessiyanı bitir' })
    .click();
  await expect(page).toHaveURL(/\/platform$/);
  await expect(page.getByRole('heading', { name: 'İcmal' })).toBeVisible();

  // No horizontal page overflow on desktop or phone.
  const overflow = await page.evaluate<boolean>(
    'document.documentElement.scrollWidth > document.documentElement.clientWidth',
  );
  expect(overflow).toBe(false);
  expect(consoleErrors).toEqual([]);
});
