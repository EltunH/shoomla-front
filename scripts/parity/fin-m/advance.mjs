// A3-rest F3 (audit M-4) on the app: the «Alacaq» party detail of a supplier holding our advance. Box Pak MMC
// (MS-002 owed 1 200 ₼) gets a 2 000 ₼ payment and a 100 ₼ refund in the page's own MSW db (imported through the URL
// the page loaded), then a client-side navigation to Kassa › Alacaq — kənar. Prototype side:
// scripts/parity/fin-a/kassa.mjs 1280 sections (K3 Quba Bağı: AgroKimya MMC). Map: wiki/prototype/Finance Kassa Logic.md §6.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/advance.mjs [width]
import { chromium, openApp, show } from '../a3-sz/gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const dialog = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role="dialog"]')].at(-1);
    if (!d) return null;
    const amount = [...d.querySelectorAll('div')].find((e) => /avans qalığı$|cari borc$/.test(e.innerText.trim()) && e.children.length === 0);
    const row = d.querySelector('ul button');
    const rs = row ? getComputedStyle(row) : null;
    return {
      title: d.querySelector('h2')?.innerText,
      amount: amount ? `${amount.innerText} ${getComputedStyle(amount).fontSize}/${getComputedStyle(amount).fontWeight} ${getComputedStyle(amount).color}` : null,
      text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      row: rs ? `${row.title} | ${rs.borderColor} r${rs.borderRadius} ${rs.padding}` : null,
    };
  });

try {
  const p = await openApp(browser, width, 'sahib@shoomla.az', '/finance');
  await p.waitForTimeout(1000);
  await p.evaluate(async () => {
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/db.ts'));
    const { db } = await import(url);
    const base = { farmId: 'f1', partyId: 'pty-s-03', partyKind: 'PARTY', targets: [], assignedById: null, executedById: 'emp-f1-1', note: null, status: 'CONFIRMED', voidReason: null };
    db.payments.push(
      { ...base, id: 'pay-x1', docNo: 'ÖD-901', direction: 'OUT', amount: 200000, businessDate: '2026-10-01', createdAt: '2026-10-01T10:00:00Z' },
      { ...base, id: 'pay-x2', docNo: 'ÖD-902', direction: 'IN', amount: 10000, businessDate: '2026-10-05', createdAt: '2026-10-05T10:00:00Z' },
    );
    history.pushState({}, '', '/finance?tab=cash&section=receivable');
    dispatchEvent(new PopStateEvent('popstate'));
  });
  await p.waitForTimeout(1500);
  await p.getByRole('button', { name: /Box Pak MMC/ }).first().click();
  await p.waitForTimeout(1000);
  show('A1 advance detail', await dialog(p));
  await p.locator('[role="dialog"] ul button').first().click();
  await p.waitForTimeout(1000);
  show('A2 after item click', { dialogs: await p.locator('[role="dialog"]').count(), title: (await dialog(p))?.title });
} finally {
  await browser.close();
}
