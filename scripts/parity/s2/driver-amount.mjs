// S2 Q27 b live check: the Operator sees the driver pay amount without the rate (detail Sİ-007, «Tamamla» Sİ-011 at
// 6,5 motor-hours); the Sahib still sees the rate. Usage: node scripts/parity/s2/driver-amount.mjs [width] [email]
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'operator@shoomla.az';
const browser = await chromium.launch();
try {
  const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
  await page.goto('http://localhost:5173/field-work');
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.getByRole('button', { name: 'Sİ-007 — ətraflı bax' }).first().click();
  const detail = page.getByRole('dialog', { name: /Sİ-007/ });
  await detail.waitFor();
  console.log('detail driver:', (await detail.getByText(/Elnur Məmmədov ·/).allInnerTexts()).join(' | '));
  await detail.getByRole('button', { name: 'Bağla' }).first().click();
  const line = page
    .locator('tr, li, article', { hasText: 'Sİ-011' })
    .filter({ has: page.getByRole('button', { name: 'Tamamla' }) })
    .last();
  await line.getByRole('button', { name: 'Tamamla' }).click();
  const dialog = page.getByRole('dialog', { name: /İşi tamamla/ });
  await dialog.getByLabel(/Belarus MTZ-82/).fill('6,5');
  await page.waitForTimeout(1500);
  console.log('complete box:', (await dialog.getByText(/^Sürücü haqqı|^Sürücü haqqı:/).allInnerTexts()).join(' | ') || 'none');
  const box = dialog.locator('p', { hasText: 'Sürücü haqqı' });
  console.log('box text:', (await box.count()) ? (await box.first().innerText()).replace(/\s+/g, ' ') : 'none');
} finally {
  await browser.close();
}
