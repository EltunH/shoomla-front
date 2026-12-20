import { expect, test, type Locator, type Page } from '@playwright/test';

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

async function signIn(page: Page, email: string) {
  await page.goto('/orchards');
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await expect(page.getByRole('heading', { name: 'Bağlar & Torpaq' })).toBeVisible();
}

// A mouse click at the cell's centre, whatever element the browser hits there (locator.click refuses a covered cell).
async function clickCentre(page: Page, target: Locator) {
  const box = await target.boundingBox();
  if (!box) throw new Error('cell not laid out');
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

// The whole ledger row opens the parcel (P:795-811 `onClick`, cursor pointer, Land Orchards Logic.md:131), not only
// its name: a click lands on a cell that is not the name link (owner bug 2026-12-20). Real hit testing, so e2e.
test('a click anywhere on a ledger row opens the parcel', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the phone card list is a link as a whole (ParcelCardList)');
  await signIn(page, 'sahib@shoomla.az');
  const table = page.getByRole('table');
  const row = () =>
    table.getByRole('row').filter({ has: page.getByRole('link', { name: '2-ci kvartal' }) });
  // No underline on the name, also while the row is hovered (P:799 has none; gate G-6).
  const trees = await row().getByRole('cell').nth(5).boundingBox();
  if (!trees) throw new Error('cell not laid out');
  await page.mouse.move(trees.x + trees.width / 2, trees.y + trees.height / 2);
  await expect(row().getByRole('link', { name: '2-ci kvartal' })).toHaveCSS(
    'text-decoration-line',
    'none',
  );
  // Cells 3 (tenure), 6 (trees) and 8 (chevron): none of them holds the name link.
  for (const index of [2, 5, 7]) {
    const cell = row().getByRole('cell').nth(index);
    await expect(cell).toHaveCSS('cursor', 'pointer');
    await clickCentre(page, cell);
    await expect(page.getByRole('heading', { name: /2-ci kvartal · Alma/ })).toBeVisible();
    await page.goBack();
  }
  // Keyboard: the name link takes focus and Enter opens the parcel.
  await row().getByRole('link', { name: '2-ci kvartal' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: /2-ci kvartal · Alma/ })).toBeVisible();
});

test('under «Bütün bağlar» a click on a ledger row opens the parcel (view only)', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'the phone card list is a link as a whole (ParcelCardList)');
  await signIn(page, 'teskilat@shoomla.az');
  await page.getByRole('button', { name: /^Bağ seçimi:/ }).click();
  await page.getByRole('menuitemradio', { name: /Bütün bağlar/ }).click();
  const row = page
    .getByRole('table')
    .getByRole('row')
    .filter({ has: page.getByRole('link') })
    .first();
  const name = (await row.getByRole('link').textContent()) ?? '';
  await clickCentre(page, row.getByRole('cell').nth(4));
  await expect(page).toHaveURL(/\/orchards\/[^/]+$/);
  await expect(page.getByRole('heading', { name: new RegExp(`^${name}`) })).toBeVisible();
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

  await expect(drawer.getByRole('button', { name: 'Kvartal yarat' })).toBeVisible();
  // The bad submit landed a moment after the step change; wait past it before asserting nothing was created.
  await page.waitForTimeout(1000);
  await expect(page.getByRole('heading', { name: /4-cü kvartal · Alma/ })).toHaveCount(0);
  await drawer.getByRole('button', { name: 'Kvartal yarat' }).click();
  await expect(page.getByRole('heading', { name: /4-cü kvartal · Alma/ })).toBeVisible();
});

// LND-02 double click: the second click lands on «Kvartal yarat» inside the 400 ms lock and is ignored.
test('a double click on «Növbəti» at step 3 does not create the parcel', async ({ page }) => {
  const { drawer, next } = await openWizard(page);
  await next.dblclick();

  await expect(drawer.getByRole('button', { name: 'Kvartal yarat' })).toBeVisible();
  await page.waitForTimeout(1000);
  await expect(page.getByRole('heading', { name: /4-cü kvartal · Alma/ })).toHaveCount(0);
  await expect(drawer).toBeVisible();
});
