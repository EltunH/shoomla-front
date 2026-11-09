// S2 Q54 a live check: the Gəlir «Canlı maya» note per fruit. Seed (one fruit with harvest: Alma) and, with «peach»,
// a Redhaven harvest on f1k4 and a sale injected into the page's own MSW db before the sign-in.
// Usage: node scripts/parity/s2/income-maya-fruit.mjs [width] [seed|peach]
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const withPeach = process.argv[3] === 'peach';
const browser = await chromium.launch();
try {
  const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
  await page.goto('http://localhost:5173/finance?tab=income');
  await page.getByLabel('E-poçt').waitFor();
  if (withPeach) {
    const added = await page.evaluate(async () => {
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/db.ts'));
      const { db } = await import(url);
      const apple = db.workEntries.find((e) => e.docNo === 'Sİ-007');
      db.workEntries.push({
        ...apple, id: 'we-peach', planId: 'wp-peach', docNo: 'Sİ-990', parcelId: 'f1k4',
        harvest: [{ varietyId: 'var-f1-redhaven', quantityGram: 2_000_000 }],
        machineId: null, machineHoursMilli: null, driverPay: null, wageStatus: null, wageShare: null, wageTotal: null, wageDocNo: null,
      });
      db.financeEvents.push({
        ...db.financeEvents.find((e) => e.docNo === 'GS-002'),
        id: 'ev-gs-990', docNo: 'GS-990', product: 'Şaftalı — Redhaven', quantityGram: 1_000_000, amount: 120_000,
      });
      return db.workEntries.length;
    });
    console.log('injected, entries:', added);
  }
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  const note = page.getByText(/^Canlı maya/).first();
  await note.waitFor();
  console.log('note:', (await note.innerText()).replace(/\s+/g, ' '));
  const box = await note.boundingBox();
  console.log('note box width:', Math.round(box?.width ?? 0), 'page scroll width:', await page.evaluate(() => document.documentElement.scrollWidth));
} finally {
  await browser.close();
}
