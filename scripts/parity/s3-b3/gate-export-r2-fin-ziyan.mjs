// S3 B3 part 2 gate round 2 (app): header «İxrac» on Kassa opens on `fin`; switching the type to `ziyan` reads the
// count and downloads the file with the farm only. Usage: node scripts/parity/s3-b3/gate-export-r2-fin-ziyan.mjs
import { chromium } from 'playwright';
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
const p = await c.newPage();
await p.goto('http://localhost:5173/finance?tab=cash');
await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
await p.getByLabel('Parol').fill('demo1234');
await p.getByRole('button', { name: 'Daxil ol' }).click();
await p.waitForLoadState('networkidle'); await p.waitForTimeout(1200);
await p.getByRole('button', { name: /^İxrac$/ }).click();
const d = p.getByRole('dialog', { name: 'Hesabat ixracı' });
await d.getByRole('combobox').selectOption('ziyan');
await p.waitForTimeout(900);
console.log('hint', await d.locator('p').filter({ hasText: /sətir\./ }).innerText().catch(() => null));
const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }).catch(() => null), d.getByRole('button', { name: 'İxrac et' }).click()]);
console.log('file', dl?.suggestedFilename());
await b.close();
