import { expect, test, type Page } from '@playwright/test';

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
  // One line per row since S3 B16a (rows card «Cərgələr → sort», AN-19).
  await expect(page.getByTestId('row-line').first()).toContainText('Cərgə 1');
  await expect(page.getByTestId('row-line')).toHaveCount(60);
});

async function openWizard(page: Page) {
  await page.goto('/orchards');
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();

  await page.getByRole('button', { name: /Kvartal əlavə et/ }).click();
  const drawer = page.getByRole('dialog');
  await drawer.getByLabel(/Meyvə/).click();
  await drawer.getByRole('option', { name: 'Alma' }).click();
  const next = drawer.getByRole('button', { name: 'Növbəti' });
  // Playwright waits for the button to be enabled (grey until the backend preview answers, P:16662).
  await next.click();
  await drawer.getByLabel(/Cərgə sayı/).fill('20');
  await drawer.getByLabel(/Uzunluq/).fill('150');
  // Past the 400 ms click lock of the previous step (P:14786).
  await page.waitForTimeout(500);
  await next.click();
  await page.waitForTimeout(500);
  return { drawer, next };
}

// LND-02: a real browser submitted the form when «Növbəti» on step 3 turned into the submit button (jsdom did not).
test('wizard reaches step 4 before it creates the parcel', async ({ page }) => {
  const { drawer, next } = await openWizard(page);
  await next.click();

  await expect(drawer.getByRole('button', { name: 'Kvartalı yarat' })).toBeVisible();
  // The bad submit landed a moment after the step change; wait past it before asserting nothing was created.
  await page.waitForTimeout(1000);
  await expect(page.getByRole('heading', { name: /4-cü kvartal · Alma/ })).toHaveCount(0);
  await drawer.getByRole('button', { name: 'Kvartalı yarat' }).click();
  await expect(page.getByRole('heading', { name: /4-cü kvartal · Alma/ })).toBeVisible();
});

// LND-02 double click: the second click lands on «Kvartalı yarat» inside the 400 ms lock and is ignored.
test('a double click on «Növbəti» at step 3 does not create the parcel', async ({ page }) => {
  const { drawer, next } = await openWizard(page);
  await next.dblclick();

  await expect(drawer.getByRole('button', { name: 'Kvartalı yarat' })).toBeVisible();
  await page.waitForTimeout(1000);
  await expect(page.getByRole('heading', { name: /4-cü kvartal · Alma/ })).toHaveCount(0);
  await expect(drawer).toBeVisible();
});
