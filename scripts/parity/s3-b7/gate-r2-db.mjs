// S3 B7 gate round 2, app side, states the seed cannot reach: the mock DB is changed in the page (Vite serves
// `/src/mocks/db.ts?t=...`; the exact URL the app loaded is imported so it is the instance MSW reads) before the Maya is first loaded, then the app is moved by
// client navigation (a page load resets the DB).
// Parts: base (no change), arch (G-5 / I-29: kvartal f1k1 and f1k3 ARCHIVED), sale (G-4 / I-18: a 2025 sale of 10 t and
// a 2025 harvest of 2 t of Golden), saleonly (the 2025 sale without harvest).
// Each part: Maya kvartal rows, attention, explain head, fruits; then «Mayaya bax» (Alma 2025) and the same again.
// Usage: node scripts/parity/s3-b7/gate-r2-db.mjs [width] [base|arch|sale|saleonly]
import { chromium, login, show } from '../s3-b4/gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'base';
const browser = await chromium.launch();

const kvTable = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('button[aria-expanded][aria-label]')]
      .filter((b) => b.offsetParent && /Kvartal \d/.test(b.getAttribute('aria-label')))
      .map((b) => b.parentElement.innerText.replace(/\s+/g, ' ')),
  );
const attention = async (p) => {
  const h = p.getByRole('button', { name: /Maya hesabında diqqət tələb edən/ });
  if (!(await h.count())) return null;
  if ((await h.first().getAttribute('aria-expanded')) === 'false') { await h.first().click(); await p.waitForTimeout(300); }
  return h.first().evaluate((b) => b.parentElement.innerText.split('\n').map((t) => t.trim()).filter(Boolean));
};
const explain = (p) =>
  p.evaluate(() => [...document.querySelectorAll('div, span, p')].filter((e) => e.offsetParent && /qeyd · \d+ bölgü sətri/.test(e.innerText) && e.children.length === 0).map((e) => e.innerText).at(-1) ?? null);
const fruits = (p) =>
  p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && /sort/.test(b.innerText) && /kq/.test(b.innerText) && /₼/.test(b.innerText)).map((b) => b.innerText.replace(/\s+/g, ' ')));
const go = async (p, path) => {
  await p.evaluate((path) => { history.pushState({}, '', path); dispatchEvent(new PopStateEvent('popstate')); }, path);
  await p.waitForTimeout(1500);
};
const snap = async (p, tag) => {
  show(`${tag} kvartal rows`, await kvTable(p));
  show(`${tag} attention`, await attention(p));
  show(`${tag} explain`, await explain(p));
  show(`${tag} fruits`, await fruits(p));
};

try {
  const p = await login(browser, { width, path: '/plantings' });
  const changed = await p.evaluate(async (part) => {
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/src\/mocks\/db\.ts/.test(n));
    const { db } = await import(url);
    const out = { url, parcels: db.parcels.length, workEntries: db.workEntries.length };
    if (part === 'arch') {
      for (const id of ['f1k1', 'f1k3']) db.parcels.find((x) => x.id === id).status = 'ARCHIVED';
      out.archived = db.parcels.filter((x) => x.status === 'ARCHIVED').map((x) => x.id);
    }
    if (part === 'sale' || part === 'saleonly') {
      const sale = db.financeEvents.find((x) => x.docNo === 'GS-002');
      db.financeEvents.push({ ...structuredClone(sale), id: 'ev-gs-2025', docNo: 'GS-990', businessDate: '2025-10-01', quantityGram: 10_000_000 });
      out.sale = `${sale.product} ${sale.farmId}`;
      if (part === 'sale') {
        const seed = db.workEntries.find((x) => x.id === 'we-2');
        db.workEntries.push({ ...structuredClone(seed), id: 'we-2025', docNo: 'Sİ-990', businessDate: '2025-09-20', harvest: [{ varietyId: 'var-f1-golden', quantityGram: 2_000_000 }], crew: [], wageTotal: null, wageShare: null, wageStatus: null, driverPay: null });
      }
    }
    return out;
  }, part);
  show('D0 db change', changed);
  await go(p, '/finance?tab=cost-price');
  await p.getByRole('heading', { name: /Maya dəyəri/ }).waitFor();
  await p.waitForTimeout(800);
  await snap(p, 'D1 current');
  await p.getByRole('link', { name: 'Sezonları idarə et' }).click();
  await p.waitForTimeout(900);
  const idare = p.getByRole('button', { name: 'İdarə et ›' });
  if (await idare.count()) { await idare.first().click(); await p.waitForTimeout(700); }
  await p.getByRole('button', { name: /Arxiv: \d+ bağlı sezon/ }).first().click();
  await p.waitForTimeout(300);
  await p.getByRole('link', { name: 'Mayaya bax' }).first().click();
  await p.getByRole('heading', { name: /Maya dəyəri/ }).waitFor();
  await p.waitForTimeout(1200);
  await snap(p, 'D2 Alma 2025 view');
  await p.context().close();
} finally {
  await browser.close();
}
