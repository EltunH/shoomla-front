// Gate F1 app states seeded through the MSW db in the page (dynamic import of the exact /src/mocks/db.ts?t= URL the
// page loaded, so the handlers' own instance; this tab only):
//   today  GS-002 due today;  late  GS-002 due 2026-11-01;  rich  GS-002 export Rusiya · Moskva + note + a beh receipt
//   (targeted, note «Beh — GS-002») + a general payment 7 000 ₼ (FIFO: 6 700 opening, 300 to GS-002);
//   fail   GS-002 removed after the party detail loaded (the detail answers 404);  dbl  double clicks;
//   multi  a second open sale GS-099 (10.10.2026, 400 kq, due 30.10.2026) of the same customer (item order).
// Usage: node scripts/parity/fin-m/gate-f1/app-states.mjs <variant> [width] [email]
import { chromium, openApp } from '../../a3-sz/gate-s1/lib.mjs';
import { card, layers, show } from './lib.mjs';

const variant = process.argv[2] ?? 'today';
const width = Number(process.argv[3] ?? 1280);
const email = process.argv[4] ?? 'sahib@shoomla.az';
const browser = await chromium.launch();
const wait = (p, ms = 700) => p.waitForTimeout(ms);
const item = (p) => p.locator('[role="dialog"] button[title="Sətrə klik — satışın tam detalı"]').first();
const today = (() => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
})();

const seed = (p, v) =>
  p.evaluate(
    async ({ v, today }) => {
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/db.ts')) ?? '/src/mocks/db.ts';
      const { db } = await import(url);
      const ev = db.financeEvents.find((e) => e.docNo === 'GS-002');
      if (v === 'today') ev.dueDate = today;
      if (v === 'late') ev.dueDate = '2026-11-01';
      if (v === 'rich') {
        Object.assign(ev, { isExport: true, dest: { country: 'Rusiya', market: 'Moskva' }, note: 'Test satış qeydi' });
        const pay = (id, docNo, amount, targets, note, date) => ({
          id, farmId: 'f1', docNo, partyId: 'pty-c-02', partyKind: 'PARTY', direction: 'IN', amount,
          businessDate: date, targets, assignedById: null, executedById: 'emp-f1-1', note, status: 'CONFIRMED',
          voidReason: null, createdAt: `${date}T10:00:00Z`,
        });
        db.payments = [
          ...db.payments,
          pay('pay-gate-1', 'ÖD-901', 20_000, [ev.id], 'Beh — GS-002', '2026-09-25'),
          pay('pay-gate-2', 'ÖD-902', 700_000, [], null, '2026-10-20'),
        ];
      }
      if (v === 'multi') {
        // a second open sale of the same customer, newer and late, under 1 t
        db.financeEvents = [
          ...db.financeEvents,
          { ...ev, id: 'ev-gs-099', docNo: 'GS-099', amount: 50_000, product: 'Armud', quantityGram: 400_000,
            businessDate: '2026-10-10', dueDate: '2026-10-30' },
        ];
      }
      return { id: ev.id, due: ev.dueDate, payments: db.payments.length };
    },
    { v, today },
  );

try {
  const p = await openApp(browser, width, email, '/finance?tab=cash');
  await wait(p, 1200);
  if (variant !== 'fail' && variant !== 'dbl') show('seed', await seed(p, variant));
  await p.getByRole('button', { name: /^Alacaq — kənar/ }).first().click();
  await wait(p);
  await p.getByRole('button', { name: /Aaf Meyvə MMC/ }).first().click();
  await wait(p, 1000);
  show('S1 party', await card(p).then((c) => c && { amount: c.amount?.split(' | ')[0], lines: c.lines.slice(1).map((l) => `${l.k}=${l.v}`), items: c.items.map((i) => ({ t: i.text, chip: i.chip })) }));
  if (variant === 'fail') {
    show('seed', await p.evaluate(async () => {
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/db.ts')) ?? '/src/mocks/db.ts';
      const { db } = await import(url);
      db.financeEvents = db.financeEvents.filter((e) => e.docNo !== 'GS-002');
      return db.financeEvents.length;
    }));
  }
  if (variant === 'dbl') {
    await item(p).dblclick();
    await wait(p, 1000);
    show('D1 layers after row dblclick', await layers(p));
    await p.getByRole('button', { name: 'Ödəniş al', exact: true }).last().dblclick();
    await wait(p, 1200);
    show('D2 layers after Ödəniş al dblclick', await layers(p));
    show('D2 payment head', await card(p).then((c) => c && { title: c.title?.split(' | ')[0], intro: c.intro?.split(' | ')[0], amount: c.amountInput }));
  } else {
  await item(p).click();
  await wait(p, 1200);
  show('S2 layers', await layers(p));
  show('S2 nisyə', await card(p).then((c) => c && { title: c.title?.split(' | ')[0], amount: c.amount?.split(' | ')[0], lines: c.lines.slice(1).map((l) => `${l.k}=${l.v}`), rcpts: c.rcpts.map((r) => r.t), buttons: c.buttons.map((b) => b.split(' | ')[0]), text: variant === 'fail' ? c.text : undefined }));
  if (variant === 'fail') {
    const retry = p.getByRole('button', { name: /Yenidən|Təkrar/ });
    show('S3 retry buttons', await retry.allInnerTexts());
  }
  }
} finally {
  await browser.close();
}
