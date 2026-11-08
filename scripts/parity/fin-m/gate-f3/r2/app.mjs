// Gate F3 round 2 (finance-supplier-advance) on the app: the G-1 / G-2 fixes and every control that reads a crew's
// wage lines. States are seeded in the page's own MSW db as in round 1 (dynamic import of the page's /src/mocks/db.ts).
// Variants:
//   adv    the f1 worker category with the most payable wages, overpaid by 500 ₼ (round 1 `worker`), and its two newest
//          wage lines given a finance doc like a line completed in the app (MS-950, and SR-951 booked as Sərmayə):
//          Alacaq list row, party detail, record detail of both rows, Verəcək list, «Bu gün»;
//   owed   same doc seed, no payment: Verəcək list crew rows, «Bu gün» wage rows, the crew «Ödə» PaymentDialog
//          breakdown, Məsrəf list rows of the two lines and their record detail.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/gate-f3/r2/app.mjs <variant> [width] [email]
import { chromium, openApp } from '../../../a3-sz/gate-s1/lib.mjs';
import { card, layers, show } from '../../gate-f1/lib.mjs';

const variant = process.argv[2] ?? 'adv';
const width = Number(process.argv[3] ?? 1280);
const email = process.argv[4] ?? 'sahib@shoomla.az';
const browser = await chromium.launch();
const wait = (p, ms = 700) => p.waitForTimeout(ms);

const seed = (p, v) =>
  p.evaluate(async (v) => {
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/db.ts'));
    const { db } = await import(url);
    const payable = db.workEntries.filter(
      (e) => e.farmId === 'f1' && e.status === 'COMPLETED' && e.wageStatus === 'PAYABLE' && (e.wageShare ?? 0) > 0,
    );
    const sums = {};
    payable.forEach((e) => { const c = e.crew[0]?.categoryId; if (c) sums[c] = (sums[c] ?? 0) + e.wageShare; });
    const [cat, sum] = Object.entries(sums).sort((a, b) => b[1] - a[1])[0];
    const mine = payable.filter((e) => e.crew[0]?.categoryId === cat).sort((a, b) => b.businessDate.localeCompare(a.businessDate));
    const [a, b] = mine;
    db.workEntries = db.workEntries.map((e) =>
      e.id === a.id ? { ...e, wageDocNo: 'MS-950' } : e.id === b.id ? { ...e, wageDocNo: 'SR-951', isCapex: true } : e,
    );
    if (v === 'adv') {
      db.payments.push({
        id: 'pay-r2', farmId: 'f1', docNo: 'ÖD-907', partyId: cat, partyKind: 'WAGE', direction: 'OUT', amount: sum + 50000,
        businessDate: '2026-10-28', targets: [], assignedById: null, executedById: 'emp-f1-1', note: null,
        status: 'CONFIRMED', voidReason: null, createdAt: '2026-10-28T10:00:00Z',
      });
    }
    return { cat, sum, lines: mine.map((e) => `${e.docNo} ${e.businessDate} ${e.wageShare}`), ms: a.docNo, sr: b.docNo };
  }, v);

const go = (p, path) =>
  p.evaluate((path) => {
    history.pushState({}, '', path);
    dispatchEvent(new PopStateEvent('popstate'));
  }, path);
const lines = (t) => t.split('\n').map((x) => x.trim()).filter(Boolean);
const top = (p) => p.locator('[role="dialog"]').last().innerText().then(lines);
const CREW = /Həmyəlidən|Qonaqkənddən|Göylərdən|Alətli/;

try {
  const p = await openApp(browser, width, email, '/finance');
  await wait(p, 1000);
  const s = await seed(p, variant);
  show('seed', s);
  await go(p, '/finance?tab=cash&section=receivable');
  await wait(p, 1500);
  const main = p.locator('main');
  const crewRow = () => main.getByRole('button', { name: CREW }).first();
  if (variant === 'adv') {
    show('A0 Alacaq crew row', await crewRow().innerText().then(lines).catch(() => null));
    await crewRow().click();
    await wait(p, 1000);
    const c = await card(p);
    show('A1 detail', { amount: c.amount.split(' | ')[0], lines: c.lines.map((l) => `${l.k}=${l.v}`), items: c.items.map((i) => i.text) });
    for (const doc of ['MS-950', 'SR-951']) {
      await p.locator('[role="dialog"] ul button', { hasText: doc }).first().click();
      await wait(p, 1200);
      show(`A2 ${doc} layers`, await layers(p));
      show(`A2 ${doc} record detail`, await top(p));
      await p.getByRole('button', { name: 'Bağla', exact: true }).last().click();
      await wait(p, 400);
      await crewRow().click();
      await wait(p, 900);
    }
    await p.keyboard.press('Escape');
    await wait(p, 300);
  }
  // Verəcək — kənar: crew rows.
  await main.getByRole('button', { name: /Verəcək — kənar/ }).first().click();
  await wait(p, 900);
  show('V0 Verəcək crew rows', lines(await main.innerText()).filter((x, i, a) => CREW.test(x) || CREW.test(a[i - 1] ?? '')).slice(0, 12));
  if (variant === 'owed') {
    const row = main.locator('div.flex.items-center', { hasText: CREW }).filter({ has: p.getByRole('button', { name: 'Ödə' }) }).first();
    await row.getByRole('button', { name: 'Ödə' }).click();
    await wait(p, 1500);
    show('V1 PaymentDialog', await top(p));
    await p.keyboard.press('Escape');
    await wait(p, 400);
  }
  // «Bu gün».
  await main.getByRole('button', { name: /^Bu gün/ }).first().click();
  await wait(p, 900);
  show('T0 Bu gün crew rows', lines(await main.innerText()).filter((x, i, a) => CREW.test(x) || CREW.test(a[i - 1] ?? '') || CREW.test(a[i - 2] ?? '')).slice(0, 12));
  if (variant === 'owed') {
    // Məsrəf / Sərmayə lists: the two lines and their record detail.
    for (const [tab, doc] of [['opex', 'MS-950'], ['capex', 'SR-951']]) {
      await go(p, `/finance?tab=${tab}`);
      await wait(p, 1500);
      const hit = main.getByText(doc, { exact: true }).first();
      show(`E0 ${tab} ${doc} found`, await hit.count());
      if (await hit.count()) {
        const row = main.locator('tr, li, [role="row"], div.rounded-card', { hasText: doc }).first();
        show(`E0 ${tab} ${doc} row`, await row.innerText().then(lines).catch(() => null));
        await row.click();
        await wait(p, 1200);
        show(`E1 ${tab} ${doc} record detail`, await top(p).catch(() => null));
        await p.keyboard.press('Escape');
        await wait(p, 300);
      }
    }
  }
} finally {
  await browser.close();
}
