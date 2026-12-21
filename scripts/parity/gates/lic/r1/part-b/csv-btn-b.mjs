// LIC2 gate r1 part B: «CSV ixrac» button and «Sıralama» select size on «Müştərilər» (prototype P:164 min-height 44).
// Usage: node scripts/parity/gates/lic/r1/part-b/csv-btn-b.mjs
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const APP = 'http://localhost:5173';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const r = {};
const browser = await chromium.launch();
try {
  for (const [w, h] of [[1280, 900], [390, 844]]) {
    const page = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage();
    page.setDefaultTimeout(8000);
    await page.goto(APP + '/platform/login');
    await page.getByLabel('E-poçt').fill('admin@shoomla.az');
    await page.getByLabel('Şifrə').fill('demo1234');
    await page.getByRole('button', { name: /Daxil ol/ }).click();
    await wait(2000);
    await page.goto(APP + '/platform/customers');
    await wait(2500);
    const box = async (loc) => {
      const b = await loc.boundingBox();
      return b && `${Math.round(b.width)}x${Math.round(b.height)}`;
    };
    r[w] = { csv: await box(page.getByRole('button', { name: /CSV/ })), sort: await box(page.getByLabel('Sıralama')) };
    await page.context().close();
  }
} catch (e) {
  r.error = String(e).slice(0, 400);
} finally {
  await browser.close();
  writeFileSync(new URL('./out/csv-btn-b.json', import.meta.url), JSON.stringify(r, null, 2));
}
console.log(JSON.stringify(r));
