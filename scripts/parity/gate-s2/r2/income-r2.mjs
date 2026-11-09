// Gate S2 round 2 (finance-income-maya-per-fruit): re-check of G-1 (Q70 a) and G-2 (Q71 a) and of every control on
// Gəlir that reads `income-summary`. Modes inject into the page's own MSW db before the sign-in:
//   seed  - as seeded
//   gala  - an f1 sale «Alma — Gala» 0,5 t (Gala is an f1 apple sort without a harvest fact; the sale form offers it)
//   two   - a Golden harvest of 1 t on f2k3 and an f2 sale «Alma — Golden» 0,4 t: two orchards both with an apple maya
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/gate-s2/r2/income-r2.mjs
//   <width> <seed|gala|two> <own|all> [email]
import { open, signIn, withDb, hScroll, show } from '../lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const mode = process.argv[3] ?? 'seed';
const scope = process.argv[4] ?? 'own';
const email = process.argv[5] ?? 'sahib@shoomla.az';
const { browser, page, errors } = await open(width, '/finance?tab=income');
let summary = null;
let summaryStatus = null;
page.on('response', async (r) => {
  if (r.url().includes('/finance/income-summary')) {
    summaryStatus = r.status();
    try {
      summary = (await r.json()).data ?? null;
    } catch {
      summary = 'unreadable';
    }
  }
});
try {
  await page.getByLabel('E-poçt').waitFor();
  if (scope === 'all') {
    await page.evaluate(() =>
      localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: 'all' }, version: 1 })),
    );
    await page.reload();
    await page.getByLabel('E-poçt').waitFor();
  }
  if (mode === 'gala') {
    show(
      'inject',
      await withDb(
        page,
        `const base = m.db.financeEvents.find((e) => e.docNo === 'GS-002');
         m.db.financeEvents.push({ ...base, id: 'ev-gs-991', docNo: 'GS-991', product: 'Alma — Gala', quantityGram: 500_000, amount: 40_000 });
         return 'gala sale';`,
      ),
    );
  }
  if (mode === 'two') {
    show(
      'inject',
      await withDb(
        page,
        `const parcel = m.db.parcels.find((p) => p.id === 'f2k3');
         const apple = m.db.workEntries.find((e) => e.docNo === 'Sİ-007');
         m.db.workEntries.push({ ...apple, id: 'we-f2-golden', planId: 'wp-f2-golden', docNo: 'Sİ-991', parcelId: 'f2k3', farmId: 'f2',
           harvest: [{ varietyId: 'var-f2-golden', quantityGram: 1_000_000 }],
           machineId: null, machineHoursMilli: null, driverPay: null, wageStatus: null, wageShare: null, wageTotal: null, wageDocNo: null });
         const base = m.db.financeEvents.find((e) => e.docNo === 'GS-003');
         m.db.financeEvents.push({ ...base, id: 'ev-gs-992', docNo: 'GS-992', product: 'Alma — Golden', quantityGram: 400_000, amount: 36_000, isExport: false });
         return { f2k3: parcel && [parcel.farmId, parcel.status, parcel.productId] };`,
      ),
    );
  }
  await signIn(page, email);
  await page.waitForTimeout(2500);
  show('url', page.url().replace(/^.*5173/, ''));
  show('summary status', summaryStatus);
  show('summary', summary && {
    salesTotal: summary.salesTotal,
    quantityGram: summary.quantityGram,
    cost: summary.cost,
    margin: summary.margin,
    costPerKgE4: summary.costPerKgE4,
    costPerKgByFruit: summary.costPerKgByFruit,
    uncosted: summary.uncosted,
    channels: summary.channels,
    writeOffs: summary.writeOffs,
    denominator: summary.denominator,
  });
  const section = (title) => page.locator('section', { hasText: title }).first();
  const text = async (title) =>
    (await section(title).count()) ? (await section(title).innerText()).replace(/\n+/g, ' | ') : 'absent';
  show('card Satış xülasəsi', await text('Satış xülasəsi'));
  show('card channels', await text('İxrac'));
  const sum = section('Satış xülasəsi');
  if (await sum.count()) {
    const box = await sum.boundingBox();
    const over = await sum.evaluate((el) =>
      [...el.querySelectorAll('*')]
        .filter((n) => n.getBoundingClientRect().right > el.getBoundingClientRect().right + 0.5)
        .map((n) => n.tagName + ':' + n.textContent.slice(0, 30)),
    );
    show('summary box', { x: Math.round(box.x), w: Math.round(box.width), overflowing: over });
    const notes = await sum.locator('p').evaluateAll((ps) =>
      ps.map((p) => ({ text: p.textContent.slice(0, 60), color: getComputedStyle(p).color, w: Math.round(p.getBoundingClientRect().width) })),
    );
    show('summary notes', notes);
  }
  const rows = page.locator('tbody tr');
  show('sales list rows', await rows.count());
  show('h-scroll', await hScroll(page));
  if (process.env.MAYA_TAB) {
    // The Maya tab's orchard × fruit rows, for the figure the clause should repeat (P:12531 rule, Q54 a).
    await page.goto('http://localhost:5173/finance?tab=cost-price');
    await page.waitForTimeout(3000);
    const body = (await page.locator('main').innerText()).replace(/\n+/g, ' | ');
    show('maya tab (fruit lines)', body.match(/[^|]*(Alma|Armud)[^|]*\|[^|]*\|[^|]*/g)?.slice(0, 12));
  }
  show('console errors', errors);
} finally {
  await browser.close();
}
