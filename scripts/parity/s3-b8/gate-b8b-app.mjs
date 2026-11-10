// S3 B8b gate round 1, app side: load cards of lot sales in their edge states, pushed into the page's own mock DB (the
// exact `/src/mocks/db.ts?t=…` module the app loaded). Sales (Quba Bağı, Golden, 1 ₼/kq): GS-901 50 kq, 20 from LT-002
// (mixed); GS-902 30 kq all from LT-001 (whole); GS-903 10 kq of a sort LT-002 lacks (lot sort without maya); GS-904
// 10 kq from a lot that is gone; GS-905 50 kq, 20 from LT-002, product without a sort maya (rest without maya); GS-906
// 10 kq, 9,996 kq from LT-002 (rest 4 g); GS-907 10 kq from LT-099 dated 2024-09-01 (season of a lot outside every
// season). Modes: rows (default), close (close GS-901, then change LT-002 and read the frozen card), roles.
// Usage: node scripts/parity/s3-b8/gate-b8b-app.mjs [mode] [width] [email]
import { chromium, login, show } from '../s3-b4/gate-lib.mjs';

const mode = process.argv[2] ?? 'rows';
const width = Number(process.argv[3] ?? 1280);
const email = process.argv[4] ?? 'sahib@shoomla.az';

async function seed(p) {
  await p.evaluate(async () => {
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/src\/mocks\/db\.ts/.test(n));
    const { db } = await import(url);
    const base = db.financeEvents.find((x) => x.docNo === 'GS-002');
    const sale = (docNo, quantityGram, lotTake, extra = {}) => ({
      ...structuredClone(base), id: `ev-${docNo.toLowerCase()}`, docNo, quantityGram, amount: quantityGram / 10,
      unitPrice: 100, shipmentIds: null, lotTake, ...extra,
    });
    const lot2 = db.storageLots.find((l) => l.id === 'lot-002');
    db.storageLots.push({ ...structuredClone(lot2), id: 'lot-099', docNo: 'LT-099', businessDate: '2024-09-01' });
    db.financeEvents.unshift(
      sale('GS-901', 50_000, [{ lotId: 'lot-002', varietyName: 'Golden', quantityGram: 20_000 }]),
      sale('GS-902', 30_000, [{ lotId: 'lot-001', varietyName: 'Golden', quantityGram: 30_000 }]),
      sale('GS-903', 10_000, [{ lotId: 'lot-002', varietyName: 'Zzz', quantityGram: 10_000 }]),
      sale('GS-904', 10_000, [{ lotId: 'lot-998', varietyName: 'Golden', quantityGram: 10_000 }]),
      sale('GS-905', 50_000, [{ lotId: 'lot-002', varietyName: 'Golden', quantityGram: 20_000 }], { product: 'Alma — Zzz' }),
      sale('GS-906', 10_000, [{ lotId: 'lot-002', varietyName: 'Golden', quantityGram: 9_996 }]),
      sale('GS-907', 10_000, [{ lotId: 'lot-099', varietyName: 'Golden', quantityGram: 10_000 }]),
    );
  });
  await p.evaluate(() => { history.pushState({}, '', '/finance?tab=shipments'); dispatchEvent(new PopStateEvent('popstate')); });
  await p.waitForTimeout(1500);
  const all = p.getByRole('button', { name: /^Hamısı/ }).first();
  if (await all.count()) { await all.click(); await p.waitForTimeout(800); }
}

/** The card table: every row's cells, and the computed style of each cell of the first item row. */
const cardRows = (p) =>
  p.getByRole('dialog').first().evaluate((d) => {
    const head = [...d.querySelectorAll('span')].find((s) => s.innerText.trim() === 'MADDƏ');
    if (!head) return null;
    const table = head.parentElement.parentElement;
    const rows = [...table.querySelectorAll('div.flex')].filter((r) => r.children.length === 5);
    const out = rows.map((r) => [...r.children].map((c) => c.innerText.replace(/[  ]/g, ' ').trim()).join(' | '));
    const first = rows[1];
    const styles = first ? [...first.children].map((c) => { const s = getComputedStyle(c); const b = c.getBoundingClientRect(); return `${s.fontSize}/${s.fontWeight} ${s.color} w${Math.round(b.width)}`; }) : null;
    const wrap = table.parentElement.getBoundingClientRect();
    return { out, styles, tableW: Math.round(table.getBoundingClientRect().width), wrapW: Math.round(wrap.width), docScroll: document.documentElement.scrollWidth, innerWidth };
  });

const browser = await chromium.launch();
try {
  const p = await login(browser, { width, email, path: '/plantings' });
  await seed(p);
  const sel = p.getByRole('combobox').first();
  show('season options', await sel.evaluate((s) => [...s.options].map((o) => o.text)).catch(() => null));
  const docs = mode === 'rows' ? ['GS-901', 'GS-902', 'GS-903', 'GS-904', 'GS-905', 'GS-906', 'GS-907'] : ['GS-901'];
  for (const doc of docs) {
    const row = p.locator('tr', { hasText: doc }).first();
    show(`L ${doc} row`, (await row.innerText().catch(() => '')).replace(/\s+/g, ' ').replace(/[  ]/g, ' '));
    show(`L ${doc} title`, await row.getAttribute('title').catch(() => null));
    await row.click();
    await p.getByRole('dialog').first().waitFor();
    await p.waitForTimeout(700);
    show(`C ${doc}`, await cardRows(p));
    show(`C ${doc} buttons`, await p.getByRole('dialog').first().evaluate((d) => [...d.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => b.innerText.trim() || b.getAttribute('aria-label'))));
    if (mode === 'close') {
      await p.getByRole('button', { name: 'Göndərməni sonlandır' }).click();
      await p.waitForTimeout(400);
      await p.getByRole('button', { name: 'Təsdiqlə' }).click();
      await p.waitForTimeout(1200);
      // Change the lot after the closing: the frozen card must not follow.
      await p.evaluate(async () => {
        const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/src\/mocks\/db\.ts/.test(n));
        const { db } = await import(url);
        db.storageLots = db.storageLots.filter((l) => l.id !== 'lot-002');
      });
      await p.keyboard.press('Escape');
      await p.waitForTimeout(500);
      await p.locator('tr', { hasText: doc }).first().click();
      await p.getByRole('dialog').first().waitFor();
      await p.waitForTimeout(800);
      show(`C ${doc} frozen`, await cardRows(p));
      show(`C ${doc} title`, await p.getByRole('dialog').first().evaluate((d) => [...d.querySelectorAll('span')].map((s) => s.innerText).find((x) => /PARTİYA KARTI/.test(x))));
      await p.keyboard.press('Escape');
      await p.waitForTimeout(400);
      show(`L ${doc} row after close`, (await p.locator('tr', { hasText: doc }).first().innerText()).replace(/\s+/g, ' '));
    } else {
      await p.keyboard.press('Escape');
      await p.waitForTimeout(400);
    }
  }
  if (mode === 'rows') {
    for (const y of ['2024', '2025', '2026']) {
      const label = `Sezon ${y}`;
      const ok = await sel.selectOption({ label }).then(() => true).catch(() => false);
      await p.waitForTimeout(700);
      const rows = ok ? await p.locator('tr').allInnerTexts() : [];
      show(`${label}`, ok ? rows.map((r) => r.split(/\s·\s/)[0].trim()).filter((r) => /^GS-90/.test(r)) : 'no option');
    }
  }
} finally {
  await browser.close();
}
