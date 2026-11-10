// S3 B8b (audit F2-01) app side: load cards of lot sales, as `proto-card.mjs` of this folder. Two sales are pushed into
// the page's own mock DB (the exact `/src/mocks/db.ts?t=…` URL the app loaded): GS-901 Golden 50 kq with 20 kq from
// LT-002 (mixed), GS-902 Golden 30 kq all from LT-001. Usage: node scripts/parity/s3-b8/app-card.mjs [width]
import { chromium, login, show } from '../s3-b4/gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  const p = await login(browser, { width, path: '/plantings' });
  await p.evaluate(async () => {
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/src\/mocks\/db\.ts/.test(n));
    const { db } = await import(url);
    const base = db.financeEvents.find((x) => x.docNo === 'GS-002');
    const sale = (docNo, quantityGram, lotTake) => ({ ...structuredClone(base), id: `ev-${docNo.toLowerCase()}`, docNo, quantityGram, amount: quantityGram / 10, shipmentIds: null, lotTake });
    db.financeEvents.unshift(
      sale('GS-901', 50_000, [{ lotId: 'lot-002', varietyName: 'Golden', quantityGram: 20_000 }]),
      sale('GS-902', 30_000, [{ lotId: 'lot-001', varietyName: 'Golden', quantityGram: 30_000 }]),
    );
  });
  await p.evaluate(() => { history.pushState({}, '', '/finance?tab=shipments'); dispatchEvent(new PopStateEvent('popstate')); });
  await p.waitForTimeout(1500);
  for (const doc of ['GS-901', 'GS-902']) {
    show(`L ${doc} list row`, await p.locator('tr', { hasText: doc }).first().innerText().then((x) => x.replace(/\s+/g, ' ')).catch(() => null));
    await p.getByRole('button', { name: `${doc} — partiya kartını aç` }).first().click().catch(async () => {
      await p.locator('tr', { hasText: doc }).first().click();
    });
    const d = p.getByRole('dialog').first();
    await d.waitFor();
    await p.waitForTimeout(600);
    show(`C ${doc} card`, await d.evaluate((e) => e.innerText.split('\n').map((x) => x.trim()).filter((x) => /Lotdan|İstehsal|CƏM MAYA|SATIŞ|NET|kq ×|natamam|silinmiş/.test(x))));
    await p.keyboard.press('Escape');
    await p.waitForTimeout(400);
  }
} finally {
  await browser.close();
}
