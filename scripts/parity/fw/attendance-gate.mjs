// A3-rest FW-12 on the app: the plan drawer's day-over box and the N2 save texts. Seeds in the page's own MSW db (the
// `/src/mocks/db.ts?t=…` URL from the performance entries): a pending entry today with 18 «Həmyəlidən gələnlər» against
// the seeded 20, so the default plan of 4 is a day-over; then a record of 2 for the «more than came» text.
// Prototype side: map wiki/prototype/Field Work Drawer Logic.md §6, §8 (gate 8).
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fw/attendance-gate.mjs [width]
import { chromium, openApp, show } from '../a3-sz/gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const seed = (p, fn) =>
  p.evaluate(async (body) => {
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/db.ts'));
    const { db } = await import(url);
    new Function('db', body)(db);
  }, fn);
const box = (p) =>
  p.evaluate(() => {
    const title = [...document.querySelectorAll('p')].find((e) => e.innerText.startsWith('Günün adam-günü'));
    if (!title) return null;
    const b = title.parentElement;
    const s = getComputedStyle(b);
    const ta = b.querySelector('textarea');
    const ts = ta ? getComputedStyle(ta) : null;
    return {
      box: `${s.backgroundColor} ${s.borderColor} r${s.borderRadius} ${s.padding} gap ${s.rowGap}`,
      title: `${title.innerText} ${getComputedStyle(title).fontSize}/${getComputedStyle(title).fontWeight} ${getComputedStyle(title).color}`,
      text: b.children[1]?.innerText,
      textarea: ts ? `${ta.placeholder} rows ${ta.rows} ${ts.borderColor} r${ts.borderRadius} ${ts.padding} ${ts.fontSize} h${Math.round(ta.getBoundingClientRect().height)}` : null,
    };
  });

try {
  const p = await openApp(browser, width, 'sahib@shoomla.az', '/field-work');
  await p.waitForTimeout(1200);
  await seed(
    p,
    `const today = new Date().toLocaleDateString('sv-SE');
     const base = db.workEntries.find((e) => e.farmId === 'f1' && e.crew.length > 0);
     db.workEntries.push({ ...base, id: 'we-x', planId: 'wp-x', docNo: 'Sİ-990', businessDate: today, status: 'PENDING',
       crew: [{ categoryId: 'wc-f1-hemyeli', headcount: 18, gender: 'MALE', rate: 2500, total: 45000 }], staffIds: [] });`,
  );
  await p.getByRole('button', { name: /Yeni iş qeydi/ }).first().click();
  await p.waitForTimeout(1500);
  show('G1 day-over box', await box(p));
  await p.getByRole('button', { name: 'Yadda saxla' }).last().click().catch(() => {});
  await p.waitForTimeout(1000);
  show('G2 save texts', await p.evaluate(() => [...document.querySelectorAll('[role="dialog"] *')].filter((e) => e.children.length === 0 && /adam-gün olur|davamiyyətində|davamiyyət yazılmayıb/.test(e.innerText ?? '')).map((e) => e.innerText)));
} finally {
  await browser.close();
}
