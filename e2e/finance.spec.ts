import { expect, test } from '@playwright/test';

// Finance on the mock backend: Sahib pays part of a supplier debt from the Kassa tab; the balance and the kassa drop
// and the receipt is in the cashbook (ÖD-005: the browser mock seeds ÖD-001..004, src/mocks/browser.ts).
test('owner pays Box Pak MMC 500 ₼ and the payable drops to 700 ₼', async ({ page }) => {
  await page.goto('/finance?tab=cash');
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await expect(page.getByText('Kassa hərəkətləri')).toBeVisible();
  await page.getByRole('button', { name: /^Verəcək — kənar/ }).click();
  await page.getByRole('button', { name: 'Ödə — Box Pak MMC' }).click();

  const dialog = page.getByRole('dialog', { name: 'Ödə — Box Pak MMC' });
  await expect(dialog.getByText('MS-002')).toBeVisible();
  await dialog.getByRole('textbox', { name: /^Məbləğ/ }).fill('500');
  const pick = async (label: RegExp, query: string, option: string) => {
    await dialog.getByRole('combobox', { name: label }).fill(query);
    await dialog.getByRole('option', { name: option }).click();
  };
  await pick(/^Ödənişi tapşıran/, 'elşən', 'Elşən Quliyev');
  await pick(/^Ödəyən/, 'rauf', 'Rauf Hüseynov');
  await dialog.getByRole('button', { name: 'Ödənişi qeyd et' }).click();

  await expect(dialog).toBeHidden();
  await expect(page.getByText('ÖD-005 — ödəniş qeyd olundu')).toBeVisible();
  await expect(page.getByText('700 ₼', { exact: true })).toBeVisible();
  await expect(page.getByText(/^Borc ödənildi — Box Pak MMC · .*ÖD-005$/)).toBeVisible();
});

// Məsrəf drawer F2 (17h): Sahib splits a 500 ₼ expense over two apple kvartals, the first aimed at Gala rows 45-60;
// CƏMİ is the backend's sum and the saved record lists both lines.
test('owner records a split expense over two kvartals', async ({ page }) => {
  await page.goto('/finance?tab=opex');
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await expect(page.getByText('Bütün məsrəflər')).toBeVisible();
  await page.getByRole('button', { name: 'Yeni məsrəf' }).click();

  const drawer = page.getByRole('dialog', { name: 'Yeni məsrəf' });
  await drawer.getByRole('button', { name: 'Kvartal üzrə bölgü' }).click();
  const pick = async (label: string | RegExp, query: string, option: RegExp) => {
    await drawer.getByRole('combobox', { name: label }).fill(query);
    await drawer.getByRole('option', { name: option }).click();
  };
  await pick('Kvartal — sətir 1', '2-ci', /^Alma bağı · 2-ci/);
  await drawer.getByRole('textbox', { name: 'Məbləğ — sətir 1' }).fill('300');
  await pick('Sort — sətir 1', 'gala', /^Gala$/);
  await drawer.getByRole('textbox', { name: 'Cərgə — sətir 1' }).fill('45-60');
  await drawer.getByRole('button', { name: '+ Kvartal əlavə et' }).click();
  await pick('Kvartal — sətir 2', '3-cü', /^Alma bağı · 3-cü/);
  await drawer.getByRole('textbox', { name: 'Məbləğ — sətir 2' }).fill('200');
  await expect(drawer.getByText('500 ₼', { exact: true })).toBeVisible();

  await pick(/^Tapşırıq verən/, 'elşən', /^Elşən Quliyev$/);
  await pick(/^Ödəyən/, 'rauf', /^Rauf Hüseynov$/);
  await drawer.getByRole('button', { name: 'Məsrəfi qeyd et' }).click();

  await expect(drawer).toBeHidden();
  await expect(page.getByText(/^MS-\d+ — məsrəf qeyd olundu$/)).toBeVisible();
  await expect(
    page
      .getByText(
        'Alma bağı · 2-ci kvartal: 300 ₼ · hədəf: Gala · cərgə 45-60 · Alma bağı · 3-cü kvartal: 200 ₼',
        { exact: false },
      )
      .first(),
  ).toBeVisible();
});

// Sərmayə (17i): Sahib writes the initial figure and records a paid investment on one kvartal.
test('owner records an investment and the initial capital', async ({ page }) => {
  await page.goto('/finance?tab=capex');
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await expect(page.getByText('Sərmayə qalemləri')).toBeVisible();

  await page.getByRole('button', { name: 'Dəyiş', exact: true }).click();
  await page.getByRole('textbox', { name: 'İlkin sərmayə' }).fill('2000');
  await page.getByRole('button', { name: 'Saxla' }).click();
  await expect(page.getByText('İlkin sərmayə yadda saxlandı')).toBeVisible();

  await page.getByRole('button', { name: 'Sərmayə əlavə et' }).click();
  const drawer = page.getByRole('dialog', { name: 'Yeni sərmayə' });
  const pick = async (label: RegExp, query: string, option: RegExp) => {
    await drawer.getByRole('combobox', { name: label }).fill(query);
    await drawer.getByRole('option', { name: option }).click();
  };
  await pick(/^Kateqoriya/, 'tikili', /^Tikili \(anbar, hasar…\)$/);
  await pick(/^Obyekt/, '2-ci', /^Alma bağı · 2-ci/);
  await drawer.getByRole('textbox', { name: /^Məbləğ/ }).fill('750');
  await pick(/^Tapşırıq verən/, 'elşən', /^Elşən Quliyev$/);
  await pick(/^Ödəyən/, 'rauf', /^Rauf Hüseynov$/);
  await drawer.getByRole('button', { name: 'Sərmayəni qeyd et' }).click();

  await expect(drawer).toBeHidden();
  await expect(page.getByText(/^SR-\d+ — sərmayə qeyd olundu$/)).toBeVisible();
  await expect(page.getByText('Alma bağı · 2-ci kvartal · SR-', { exact: false })).toBeVisible();
});

// Gəlir drawer (17k): Sahib records a cash sale; it lands in the list and the summary.
test('owner records a cash sale', async ({ page }) => {
  await page.goto('/finance');
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await expect(page.getByText('Satış xülasəsi (təsdiqlənmiş)')).toBeVisible();
  await page.getByRole('button', { name: 'Yeni gəlir' }).click();

  const drawer = page.getByRole('dialog', { name: 'Yeni gəlir' });
  const pick = async (label: RegExp, query: string, option: RegExp) => {
    await drawer.getByRole('combobox', { name: label }).fill(query);
    await drawer.getByRole('option', { name: option }).click();
  };
  await pick(/^Məhsul & sort/, 'fuji', /^Fuji — Alma/);
  await drawer.getByRole('textbox', { name: /^Miqdar/ }).fill('100');
  await drawer.getByRole('textbox', { name: /^Qiymət/ }).fill('1,5');
  await expect(drawer.getByText('150 ₼', { exact: true })).toBeVisible();
  await pick(/^Müştəri/, 'bakı', /^Bakı Marketləri ASC$/);
  await pick(/^Qəbul edən/, 'elşən', /^Elşən Quliyev$/);
  await drawer.getByRole('button', { name: 'Gəliri qeyd et' }).click();

  await expect(drawer).toBeHidden();
  await expect(page.getByText(/^GS-\d+ — gəlir qeyd olundu$/)).toBeVisible();
  await expect(page.getByRole('cell', { name: /^100 kq$/ })).toBeVisible();
});

// F9 period lock (17n): the Sahib closes Quba Bağı up to the end of last month; voiding a September record is then
// refused with the prototype lock toast (one 423 R-52 mapper for every finance form).
test('owner locks last month and a void inside it gets the lock toast', async ({ page }) => {
  await page.goto('/finance?tab=opex');
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.getByRole('button', { name: 'Dövr kilidi' }).click();

  const dialog = page.getByRole('dialog', { name: 'Dövr kilidi' });
  await dialog.getByRole('button', { name: 'Keçən ayın sonu' }).click();
  await dialog.getByRole('button', { name: 'Saxla' }).click();
  await expect(dialog).toBeHidden();
  await expect(
    page.getByText(/^Dövr bağlandı \(Quba Bağı\): \d\d\.\d\d\.\d{4} və əvvəli$/),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: /^Kilid: \d\d\.\d\d\.\d{4}$/ })).toBeVisible();

  await page.getByRole('button', { name: 'MS-001 — ləğv et' }).click();
  const voidDialog = page.getByRole('dialog', { name: 'Maliyyə qeydini ləğv et?' });
  await voidDialog.getByRole('textbox', { name: 'Ləğv səbəbi' }).fill('səhv yazılıb');
  await voidDialog.getByRole('button', { name: 'Ləğv et' }).click();
  await expect(
    page.getByText(/^Dövr bağlıdır \(Quba Bağı\): \d\d\.\d\d\.\d{4} və əvvəli kilidlidir\./),
  ).toBeVisible();
});
