// Gate FW-04 round 2: the finance line's doc number against the Məsrəf list in the same session (mock db kept).
// Completes Sİ-015 in crew mode (as app.mjs), reads the detail finance line, then opens /finance through the side
// navigation (no reload) and prints the Məsrəf rows that carry that number or «Sİ-015».
// Usage: node scripts/parity/a3-fw/gate-piece/fin.mjs
import { chromium } from '@playwright/test';
import { readBlock, show } from './measure.mjs';

const APP = 'http://localhost:5173';
const browser = await chromium.launch();
try {
  const p = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  await p.goto(`${APP}/field-work`);
  await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1200);
  const clear = p.getByRole('button', { name: 'Təmizlə', exact: true });
  if (await clear.count()) await clear.first().click();
  await p.waitForTimeout(500);
  await p.locator('tr', { hasText: 'Sİ-015' }).first().getByRole('button', { name: 'Tamamla' }).click();
  await p.waitForTimeout(900);
  const d = p.getByRole('dialog').last();
  await d.getByPlaceholder('məs. 250').fill('3');
  await d.locator('#work-complete-piece-rows').fill('1-3');
  await p.waitForTimeout(400);
  const why = d.getByPlaceholder(/^Səbəb \* — məs\. yağış/);
  if (await why.count()) await why.fill('Gate yoxlaması');
  const persons = d.getByPlaceholder('işçi axtar…');
  for (let i = 0; i < (await persons.count()); i++) {
    await persons.nth(i).click();
    await p.waitForTimeout(300);
    await p.getByRole('option').first().click();
    await p.waitForTimeout(300);
  }
  await d.getByRole('button', { name: 'İşi tamamla' }).click();
  await p.waitForTimeout(1500);
  await p.getByText('Sİ-015', { exact: true }).first().click();
  await p.waitForTimeout(700);
  const fin = (await readBlock(p))?.fin?.t ?? null;
  show('detail finance line', fin);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(400);
  await p.locator('a[href="/finance"]').first().click();
  await p.waitForTimeout(1500);
  // The Məsrəf tab (`?tab=opex`, finance tabs.ts), still without a reload.
  await p.getByRole('tab', { name: /^Məsrəf/ }).or(p.getByRole('link', { name: /^Məsrəf/ })).or(p.getByRole('button', { name: /^Məsrəf/ })).first().click();
  await p.waitForTimeout(1500);
  const doc = fin?.split(' · ')[0];
  const lines = (await p.locator('main').innerText()).split('\n').map((x) => x.trim()).filter(Boolean);
  show('url', p.url());
  show(`Məsrəf lines with ${doc} or Sİ-015`, lines.filter((x) => x.includes(doc ?? '§') || x.includes('Sİ-015')));
  const rows = await p.locator('tr', { hasText: doc ?? '§' }).allInnerTexts();
  show(`rows ${doc}`, rows.map((r) => r.replace(/\s+/g, ' ').slice(0, 160)));
  const own = await p.locator('tr', { hasText: 'Sİ-015' }).allInnerTexts();
  show('rows Sİ-015', own.map((r) => r.replace(/\s+/g, ' ').slice(0, 160)));
} finally {
  await browser.close();
}
