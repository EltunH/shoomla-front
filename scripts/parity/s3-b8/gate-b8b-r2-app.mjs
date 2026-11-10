// S3 B8b gate round 2, app side. Re-checks the round 1 fixes on top of gate-b8b-app.mjs.
// Modes:
//   maya   (G-5) a 10,01 ₼ lot cost on LT-002 makes its Golden maya a fraction; GS-911 sells 499 kq of it. Prints the
//          card's lot row, the lot card's Golden row (amount, kg) and the exact / 4-decimal products, the list row.
//   season (G-2) moves the f1 apple seasons across the year line (closed 2024-07-01..2025-06-30, open from
//          2025-07-01); GS-921 sells from LT-002 (dated in the open season), GS-922 from LT-099 (2024-09-01, closed
//          season), GS-923 from a lot that is gone, GS-924 without lots. Prints the options and each season's rows.
// Usage: node scripts/parity/s3-b8/gate-b8b-r2-app.mjs [maya|season] [width] [email]
import { chromium, login, show } from '../s3-b4/gate-lib.mjs';

const mode = process.argv[2] ?? 'maya';
const width = Number(process.argv[3] ?? 1280);
const email = process.argv[4] ?? 'sahib@shoomla.az';

async function seed(p) {
  await p.evaluate(async (mode) => {
    const names = performance.getEntriesByType('resource').map((e) => e.name);
    const { db } = await import(names.find((n) => /\/src\/mocks\/db\.ts/.test(n)));
    const base = db.financeEvents.find((x) => x.docNo === 'GS-002');
    const sale = (docNo, quantityGram, lotTake, extra = {}) => ({
      ...structuredClone(base), id: `ev-${docNo.toLowerCase()}`, docNo, quantityGram, amount: quantityGram / 10,
      unitPrice: 100, shipmentIds: null, lotTake, ...extra,
    });
    const lot2 = db.storageLots.find((l) => l.id === 'lot-002');
    if (mode === 'maya') {
      const cat = db.financeEvents.find((x) => x.kind === 'EXPENSE' && x.farmId === 'f1');
      db.financeEvents.push({
        ...structuredClone(cat), id: 'ev-ms-t90', docNo: 'MS-T90', categoryId: 'fc-f1-logistics', amount: 1_001,
        payment: 'RETRO', lotIds: ['lot-002'], lines: null, machineId: null, shipmentIds: null, status: 'CONFIRMED',
        businessDate: '2026-09-15',
      });
      db.financeEvents.unshift(sale('GS-911', 499_000, [{ lotId: 'lot-002', varietyName: 'Golden', quantityGram: 499_000 }]));
    } else {
      const s25 = db.seasons.find((s) => s.id === 'sz-f1-alma-2025');
      const s26 = db.seasons.find((s) => s.id === 'sz-f1-alma');
      Object.assign(s25, { startOn: '2024-07-01', endOn: '2025-06-30' });
      Object.assign(s26, { startOn: '2025-07-01' });
      db.storageLots.push({ ...structuredClone(lot2), id: 'lot-099', docNo: 'LT-099', businessDate: '2024-09-01' });
      db.financeEvents.unshift(
        sale('GS-921', 20_000, [{ lotId: 'lot-002', varietyName: 'Golden', quantityGram: 20_000 }]),
        sale('GS-922', 10_000, [{ lotId: 'lot-099', varietyName: 'Golden', quantityGram: 10_000 }]),
        sale('GS-923', 10_000, [{ lotId: 'lot-998', varietyName: 'Golden', quantityGram: 10_000 }]),
        sale('GS-924', 10_000, undefined),
      );
      window.__lot2 = lot2.businessDate;
    }
  }, mode);
  await p.evaluate(() => { history.pushState({}, '', '/finance?tab=shipments'); dispatchEvent(new PopStateEvent('popstate')); });
  await p.waitForTimeout(1500);
  const all = p.getByRole('button', { name: /^Hamısı/ }).first();
  if (await all.count()) { await all.click(); await p.waitForTimeout(800); }
}

const cardRows = (p) =>
  p.getByRole('dialog').first().evaluate((d) => {
    const head = [...d.querySelectorAll('span')].find((s) => s.innerText.trim() === 'MADDƏ');
    if (!head) return null;
    const table = head.parentElement.parentElement;
    return [...table.querySelectorAll('div.flex')].filter((r) => r.children.length === 5)
      .map((r) => [...r.children].map((c) => c.innerText.replace(/[  ]/g, ' ').trim()).join(' | '));
  });
const clean = (s) => s.replace(/\s+/g, ' ').replace(/[  ]/g, ' ');
const stats = (p) => p.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => e.children.length === 0 && /göndərmə ·|Net mənfəət|tam-mayalı/.test(e.innerText)).map((e) => e.innerText.replace(/\s+/g, ' ')).slice(0, 6));

const browser = await chromium.launch();
try {
  const p = await login(browser, { width, email, path: '/plantings' });
  await seed(p);
  const sel = p.getByRole('combobox').first();
  show('season options', await sel.evaluate((s) => [...s.options].map((o) => o.text)).catch(() => null));
  if (mode === 'maya') {
    const lot = await p.evaluate(async () => {
      const names = performance.getEntriesByType('resource').map((e) => e.name);
      const { financeApi } = await import(names.find((n) => /\/src\/features\/finance\/api\/financeApi\.ts/.test(n)));
      const l = await financeApi.storageLot('lot-002');
      const g = l.varietyRows.find((r) => r.varietyName === 'Golden');
      const card = await financeApi.shipmentCard('ev-gs-911');
      return { golden: { amount: g.amount, quantityGram: g.quantityGram, costPerKgE4: g.costPerKgE4 },
        exact: Math.round((499_000 * g.amount) / g.quantityGram), at4dec: Math.round((499_000 * g.costPerKgE4) / 100_000),
        cardLine0: card.lines[0], production: card.fullCost, net: card.net };
    }).catch((e) => String(e));
    show('lot-002 Golden + GS-911 api', lot);
    const row = p.locator('tr', { hasText: 'GS-911' }).first();
    show('L GS-911 row', clean(await row.innerText()));
    await row.click();
    await p.getByRole('dialog').first().waitFor();
    await p.waitForTimeout(700);
    show('C GS-911', await cardRows(p));
    await p.keyboard.press('Escape');
    show('stats', await stats(p));
  } else {
    show('lot-002 date', await p.evaluate(() => window.__lot2));
    for (const y of ['2024', '2025', '2026']) {
      const ok = await sel.selectOption({ label: `Sezon ${y}` }).then(() => true).catch(() => false);
      await p.waitForTimeout(700);
      const rows = ok ? await p.locator('tr').allInnerTexts() : [];
      show(`Sezon ${y}`, ok ? rows.map((r) => r.split(/\s·\s/)[0].trim()).filter((r) => /^GS-/.test(r)) : 'no option');
      if (ok) show(`Sezon ${y} stats`, await stats(p));
    }
  }
} finally {
  await browser.close();
}
