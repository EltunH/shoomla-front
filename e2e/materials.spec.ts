import { expect, test, type Page } from '@playwright/test';

// Materials & Stock on the mock backend: a cash purchase through the drawer lands in «Anbarda»; Operator reads only.
async function signIn(page: Page, email: string) {
  await page.goto('/materials');
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await expect(page.getByRole('heading', { name: 'Materiallar & Anbar' })).toBeVisible();
}

test('owner buys 10 L Topaz and sees it in Anbarda', async ({ page }) => {
  await signIn(page, 'sahib@shoomla.az');
  const topazRow = page.getByRole('button', { name: /Topaz 100 EC/ }).first();
  await expect(topazRow).toContainText('7,50 L');

  await page.getByRole('button', { name: 'Alış' }).click();
  const drawer = page.getByRole('dialog', { name: 'Yeni anbar elementi' });
  // Search pickers (prototype mkSel): type, then pick the option.
  const pick = async (label: RegExp, query: string, option: string) => {
    await drawer.getByRole('combobox', { name: label }).fill(query);
    await drawer.getByRole('option', { name: option }).click();
  };
  await pick(/^Material/, 'topaz', 'Topaz 100 EC');
  await drawer.getByLabel(/^Miqdar/).fill('10');
  await drawer.getByLabel(/^Alış qiyməti/).fill('48');
  await pick(/^Tapşırıq verən/, 'elşən', 'Elşən Quliyev');
  await pick(/^Ödəyən/, 'rauf', 'Rauf Hüseynov');
  await expect(drawer.getByText('480 ₼')).toBeVisible();

  await drawer.getByRole('button', { name: 'Yadda saxla' }).click();
  await expect(drawer).toBeHidden();
  await expect(page.getByText(/Alış yazıldı — MA-\d+/)).toBeVisible();
  await expect(topazRow).toContainText('17,50 L');
});

test('operator reads the warehouse without «Alış»', async ({ page }) => {
  await signIn(page, 'operator@shoomla.az');
  await expect(page.getByText('Anbar dəyəri:')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Alış' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Topaz 100 EC/ }).first()).toBeVisible();
});
