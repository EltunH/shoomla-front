import { expect, test, type Page } from '@playwright/test';

// Materials & Stock on the mock backend: a cash purchase through the drawer lands in «Anbarda», a stocktake shortage
// lowers it; a transfer moves stock to the other farm; Operator reads only.
async function signIn(page: Page, email: string) {
  await page.goto('/materials');
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await expect(page.getByRole('heading', { name: 'Materiallar & Anbar' })).toBeVisible();
}

test('owner buys 10 L Topaz and sees it in Anbarda', async ({ page }) => {
  await signIn(page, 'sahib@shoomla.az');
  const topazRow = page.getByRole('button', { name: /^Topaz 100 EC/ }).first();
  await expect(topazRow).toHaveAccessibleName(/7,50 L/);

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
  await expect(topazRow).toHaveAccessibleName(/17,50 L/);
});

test('owner counts Topaz short and the stock goes down', async ({ page }) => {
  await signIn(page, 'sahib@shoomla.az');
  const row = page
    .getByRole('button', { name: /^Topaz 100 EC/ })
    .first()
    .locator('..');
  await row.getByRole('button', { name: 'Sayım' }).click();
  const modal = page.getByRole('dialog', { name: 'Topaz 100 EC — sayım' });
  await expect(modal.getByText('7,5 L')).toBeVisible();
  await modal.getByLabel(/^Fiziki sayım/).fill('7');
  await expect(modal.getByText('Əskik 0,5 L — anbardan silinəcək')).toBeVisible();
  await modal.getByLabel(/^Fərqin səbəbi/).fill('nəm çəkib korlanıb');
  await modal.getByRole('button', { name: 'Yadda saxla' }).click();
  await expect(modal).toBeHidden();
  await expect(page.getByText('Əskik yazıldı — anbar azaldı, Ziyan jurnalına düşdü')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Topaz 100 EC/ }).first()).toHaveAccessibleName(
    /7 L/,
  );
});

test('operator reads the warehouse without «Alış»', async ({ page }) => {
  await signIn(page, 'operator@shoomla.az');
  await expect(page.getByText('Anbar dəyəri:')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Alış' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Sayım' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Topaz 100 EC/ }).first()).toBeVisible();
});

test('owner transfers 3 L Topaz to Şamaxı with the debt from the preview', async ({ page }) => {
  await signIn(page, 'sahib@shoomla.az');
  await page
    .getByRole('button', { name: /^Topaz 100 EC/ })
    .first()
    .locator('..')
    .getByRole('button', { name: 'Transfer' })
    .click();
  const dialog = page.getByRole('dialog', { name: 'Anbarlararası transfer — Topaz 100 EC' });
  await dialog.getByLabel(/^Miqdar/).fill('3');
  await expect(dialog.getByText(/Şamaxı Bağı, Quba Bağı-a 146\s₼ borclu yazılacaq/)).toBeVisible();
  const pick = async (label: RegExp, query: string, option: string) => {
    await dialog.getByRole('combobox', { name: label }).fill(query);
    await dialog.getByRole('option', { name: option }).click();
  };
  await pick(/^İstəyən/, 'vasif', 'Vasif Məmmədov');
  await pick(/^Təhvil verən/, 'elşən', 'Elşən Quliyev');
  await dialog.getByRole('button', { name: 'Transfer et' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText(/Transfer edildi — 146\s₼ borc yazıldı/)).toBeVisible();
  const topazRow = page.getByRole('button', { name: 'Topaz 100 EC', exact: true }).locator('..');
  await expect(topazRow).toContainText('4,50 L');
});
