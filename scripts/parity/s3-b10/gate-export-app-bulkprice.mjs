// S3 B10a gate round 1, app: does the «Anbar balansı» CSV price follow a bulk price («Toplu qiymət ver»)? Counterpart of
// gate-export-proto-override.mjs (the prototype CSV ignores `priceOverrides`, P:14267 vs P:8174). Sahib, Quba Bağı.
// Usage: node scripts/parity/s3-b10/gate-export-app-bulkprice.mjs
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const show = (t, v) => console.log(`${t}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
const p = await context.newPage();
await p.goto('http://localhost:5173/materials');
await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
await p.getByLabel('Parol').fill('demo1234');
await p.getByRole('button', { name: 'Daxil ol' }).click();
await p.waitForLoadState('networkidle');
await p.waitForTimeout(1200);
const exportRows = async () => {
  await p.getByRole('button', { name: 'İxrac', exact: true }).click();
  const dialog = p.getByRole('dialog', { name: 'Hesabat ixracı' });
  await dialog.getByText(/ sətir\. /).waitFor();
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }), dialog.getByRole('button', { name: 'İxrac et' }).click()]);
  await p.waitForTimeout(500);
  return readFileSync(await dl.path()).toString('utf8').split('\r\n').filter((l) => /^"(Karbamid|Parsinka \(stolba\)";"Anbarda)/.test(l));
};
show('B1 before', await exportRows());
await p.getByRole('button', { name: 'Toplu qiymət ver' }).click();
const dlg = p.getByRole('dialog', { name: /Toplu qiymət/ });
await dlg.waitFor();
const inputs = dlg.getByRole('textbox');
show('B2 dialog fields', await dlg.locator('label').allInnerTexts());
const n = await inputs.count();
for (let i = 0; i < n; i += 1) await inputs.nth(i).fill('9');
await dlg.getByRole('button', { name: 'Qiymətləri yadda saxla' }).click();
await p.waitForTimeout(1200);
show('B3 toasts', await p.locator('[data-toast]').allInnerTexts().then((a) => a.map((t) => t.replace(/\s+/g, ' '))));
show('B4 after bulk price', await exportRows());
await browser.close();
