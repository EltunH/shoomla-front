import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// The journal reads the last month by default (`journalView.ts` `monthAgoIso`); the seed's lines are dated October
// 2026, so a completed one leaves the default view once that month is over. The tests that complete a seed line
// open the journal from 1 October first (a fixed date, so the test does not depend on today).
async function journalFromOctober(page: Page) {
  await page.getByLabel('Başlanğıc tarixi').fill('2026-10-01');
}

// Field work on the mock backend: plan a day for one parcel, then complete it with a measured fact.
test('owner plans a mowing line and completes it', async ({ page }) => {
  await page.goto('/field-work');
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();

  await expect(page.getByRole('heading', { name: 'Sahə işləri jurnalı' })).toBeVisible();
  await page.getByRole('button', { name: 'Yeni iş qeydi' }).click();

  const drawer = page.getByRole('dialog', { name: 'Yeni əməliyyat' });
  // The day wage comes from the backend preview (4 × 25 ₼).
  await expect(drawer.getByText('100 ₼')).toHaveCount(2);
  // Search pickers (prototype `mkSel`): focus opens the list, a click on the option picks.
  await drawer.getByRole('combobox', { name: 'iş növü seçin' }).click();
  await drawer.getByRole('option', { name: 'Ot biçini' }).click();
  await drawer.getByRole('button', { name: 'Yadda saxla' }).click();
  await expect(drawer).toBeHidden();

  const row = page.locator('tr', { hasText: 'Ot biçini' }).first();
  await row.getByRole('button', { name: 'Tamamla' }).click();
  const dialog = page.getByRole('dialog', { name: 'İşi tamamla — axşam faktı' });
  await dialog.getByLabel('Axşam: faktiki kəmiyyət').fill('12');
  await dialog.getByRole('button', { name: 'Veriləcək — işçi borcu' }).click();
  await dialog.getByLabel('Tapşırıq verən', { exact: false }).click();
  await dialog.getByRole('option', { name: 'Elşən Quliyev' }).click();
  await dialog.getByRole('button', { name: 'İşi tamamla' }).click();

  await expect(row.getByText('tamamlandı')).toBeVisible();
  await expect(row.getByText('12 cərgə')).toBeVisible();
});

// A spray spends from a stock batch; the dose check and its deviation reason come from the backend preview (R-36).
test('owner completes a spray with a batch line and a dose reason', async ({ page }) => {
  await page.goto('/field-work');
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await journalFromOctober(page);

  const row = page.locator('tr', { hasText: 'Sİ-014' });
  await row.getByRole('button', { name: 'Tamamla' }).click();
  const dialog = page.getByRole('dialog', { name: 'İşi tamamla — axşam faktı' });
  await dialog.getByLabel('Axşam: faktiki kəmiyyət').fill('44');
  await dialog.getByRole('combobox', { name: 'material seçin' }).click();
  // Topaz, 2,5 L at 48 ₼/L (the label has a no-break space before ₼).
  await dialog.getByRole('option', { name: /^Topaz 100 EC — 2,50 L/ }).click();
  await dialog.getByLabel('Sərf miqdarı').fill('0,5');
  await dialog.getByLabel('İşçi məhlul — su, cəm L', { exact: false }).fill('1000');
  await expect(dialog.getByText(/fakt 50 vs norma 40 ml\/100L \(\+25%\)/)).toBeVisible();
  await dialog.getByLabel('Səbəb * — məs. güclü sirayət, aqronom göstərişi').fill('Güclü sirayət');
  // No recommendation is linked to Sİ-014: its reason is asked too (owner Q713 a, AV1).
  await dialog.getByLabel('Tövsiyədən fərq səbəbi').fill('Təcili sirayət');
  await dialog.getByRole('button', { name: 'Veriləcək — işçi borcu' }).click();
  await dialog.getByLabel('Tapşırıq verən', { exact: false }).click();
  await dialog.getByRole('option', { name: 'Elşən Quliyev' }).click();
  await dialog.getByRole('button', { name: 'İşi tamamla' }).click();

  await expect(row.getByText('tamamlandı')).toBeVisible();
  await expect(row.getByText('doza kənarı')).toBeVisible();
});

// «İşə görə»: a tree-paid pruning line pays trees × rate, all figures from the backend preview (AN-53).
test('owner completes a piece-paid pruning line', async ({ page }) => {
  await page.goto('/field-work');
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await journalFromOctober(page);

  const row = page.locator('tr', { hasText: 'Sİ-015' });
  await expect(row.getByText('İşə görə')).toBeVisible();
  await row.getByRole('button', { name: 'Tamamla' }).click();
  const dialog = page.getByRole('dialog', { name: 'İşi tamamla — axşam faktı' });
  await dialog.getByLabel('Axşam: faktiki kəmiyyət').fill('30');
  await expect(dialog.getByText(/30 cərgə × orta 70 ağac ≈ 2100 ağac/)).toBeVisible();
  await expect(dialog.getByText(/× 0,20 ₼ = 420\s₼ · 3 nəfər → adambaşı 140\s₼/)).toBeVisible();
  await dialog.getByRole('button', { name: 'Veriləcək — işçi borcu' }).click();
  await dialog.getByLabel('Tapşırıq verən', { exact: false }).click();
  await dialog.getByRole('option', { name: 'Elşən Quliyev' }).click();
  await dialog.getByRole('button', { name: 'İşi tamamla' }).click();

  await expect(row.getByText('tamamlandı')).toBeVisible();
  await expect(row.getByText(/420/)).toBeVisible();
});

// 15e-1 / 15e-2: a line on the MTZ-82 completes with motor-hours, driver pay and fuel; the tank balance check and the
// driver pay are the backend's (AN-66, AN-64).
test('owner completes a tractor line with motor-hours and fuel', async ({ page }) => {
  await page.goto('/field-work');
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await journalFromOctober(page);

  const row = page.locator('tr', { hasText: 'Sİ-011' });
  await row.getByRole('button', { name: 'Tamamla' }).click();
  const dialog = page.getByRole('dialog', { name: 'İşi tamamla — axşam faktı' });
  await dialog.getByLabel('Axşam: faktiki kəmiyyət').fill('10');
  await dialog.getByLabel('Motor-saat — Belarus MTZ-82').fill('6,5');
  // 15e-2: the card's hourly driver is paid 6,5 × 8 ₼ - the backend preview's figure (AN-64).
  await expect(dialog.getByText(/^Sürücü haqqı: 52\s₼$/)).toBeVisible();
  const litres = dialog.getByLabel('Yanacaq — bu işdə neçə litr işlənib');
  await litres.fill('600');
  await expect(dialog.getByText(/^Çəndə bu qədər yanacaq yoxdur/)).toBeVisible();
  await litres.fill('20');
  await expect(dialog.getByText(/^Çəndə bu qədər yanacaq yoxdur/)).toBeHidden();
  await expect(
    dialog.getByText(/^Əsas çən · qalıq 500 L — Verilmə iş qeydinə \(Sİ-011\)/),
  ).toBeVisible();
  await dialog.getByRole('button', { name: 'Veriləcək — işçi borcu' }).click();
  await dialog.getByLabel('Tapşırıq verən', { exact: false }).click();
  await dialog.getByRole('option', { name: 'Elşən Quliyev' }).click();
  await dialog.getByRole('button', { name: 'İşi tamamla' }).click();
  await expect(row.getByText('tamamlandı')).toBeVisible();

  await row.getByRole('button', { name: 'Sİ-011 — ətraflı bax' }).click();
  const detail = page.getByRole('dialog', { name: /Sİ-011/ });
  await expect(detail.getByText('Belarus MTZ-82 — bu işdə 6,50 m/saat')).toBeVisible();
  await expect(detail.getByText(/^20 L · YN-014 · FIFO 22\s₼$/)).toBeVisible();
  await expect(
    detail.getByText(/^Elnur Məmmədov · 6,50 m-saat × 8\s₼ = 52\s₼ \(işçi borcu\)$/),
  ).toBeVisible();
});

// 15e-3: an irrigation line completes with its water fact; the hours are required, the lake defaults to the one
// irrigating the parcel (AN-68, AN-69).
test('owner completes an irrigation line with its water fact', async ({ page }) => {
  await page.goto('/field-work');
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await journalFromOctober(page);

  const row = page.locator('tr', { hasText: 'Sİ-016' });
  await row.getByRole('button', { name: 'Tamamla' }).click();
  const dialog = page.getByRole('dialog', { name: 'İşi tamamla — axşam faktı' });
  await expect(dialog.getByText('Su — bu suvarmada nə qədər verildi')).toBeVisible();
  await expect(dialog.getByLabel('Göl', { exact: true })).toHaveValue('lake-f1-1');
  await dialog.getByLabel('Axşam: faktiki kəmiyyət').fill('10');
  await dialog.getByRole('button', { name: 'Veriləcək — işçi borcu' }).click();
  await dialog.getByLabel('Tapşırıq verən', { exact: false }).click();
  await dialog.getByRole('option', { name: 'Elşən Quliyev' }).click();
  await dialog.getByRole('button', { name: 'İşi tamamla' }).click();
  await expect(dialog.getByText('Neçə saat suvarıldığını yazın — məcburidir.')).toBeVisible();
  await dialog.getByLabel('Neçə saat', { exact: false }).fill('4');
  await dialog.getByRole('button', { name: 'İşi tamamla' }).click();

  await expect(row.getByText('tamamlandı')).toBeVisible();
  await expect(row.getByText('Su: Göl №1 · 4 saat')).toBeVisible();
});

// 15f-2: a PHI harvest asks a reason at completion; the Sahib resolves the stored lot from the detail (AN-72, AN-73).
test('owner completes a PHI harvest and resolves the stored lot', async ({ page }) => {
  await page.goto('/field-work');
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await journalFromOctober(page);

  const harvest = page.locator('tr', { hasText: 'Sİ-026' });
  await harvest.getByRole('button', { name: 'Tamamla' }).click();
  const dialog = page.getByRole('dialog', { name: 'İşi tamamla — axşam faktı' });
  await expect(dialog.getByText(/^PHI XƏBƏRDARLIĞI: «Topaz 100 EC» 21\.10\.2026-də/)).toBeVisible();
  await dialog.getByPlaceholder('kq *').fill('700');
  await dialog.getByLabel('PHI keçmədən yığım səbəbi').fill('Yalnız şirəyə gedir');
  // The seed marks Golden «yığım bitdi» (shared season marks since A3-SZ S3, P:15002), so a reason is asked too.
  await dialog.getByLabel('«Yığım bitdi» səbəbi').fill('Gec yetişən meyvə toplandı');
  await dialog.getByRole('button', { name: 'Veriləcək — işçi borcu' }).click();
  await dialog.getByLabel('Tapşırıq verən', { exact: false }).click();
  await dialog.getByRole('option', { name: 'Elşən Quliyev' }).click();
  await dialog.getByRole('button', { name: 'İşi tamamla' }).click();
  await expect(harvest.getByText('tamamlandı')).toBeVisible();
  await expect(harvest.getByRole('button', { name: 'PHI', exact: true })).toBeVisible();

  const stored = page.locator('tr', { hasText: 'Sİ-027' });
  await stored.getByRole('button', { name: 'PHI', exact: true }).click();
  const detail = page.getByRole('dialog', { name: /Sİ-027/ });
  await detail.getByRole('button', { name: 'Partiya həll edildi' }).click();
  await detail.getByLabel('Həll səbəbi').fill('Partiya ayrıca satıldı');
  await detail.getByRole('button', { name: 'Təsdiq et' }).click();
  await expect(detail.getByText(/HƏLL EDİLDİ: Partiya ayrıca satıldı/)).toBeVisible();
  await detail.getByRole('button', { name: 'Bağla' }).first().click();
  await expect(stored.getByRole('button', { name: 'PHI · həll edildi' })).toBeVisible();
});
