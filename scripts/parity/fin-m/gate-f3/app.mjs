// Gate F3 (finance-supplier-advance) on the app: the «Alacaq — kənar» party detail of a non-customer holding our
// advance. States are seeded in the page's own MSW db (dynamic import of the exact /src/mocks/db.ts?t= URL the page
// loaded, so the handlers' instance; this tab only), then an SPA navigation to Kassa › Alacaq — kənar. Variants:
//   base      Box Pak MMC (MS-002 1 200 ₼ owed): OUT 2 000 ₼ (01.10) + IN 100 ₼ (05.10)  → 700 ₼ advance;
//   norefund  Box Pak: OUT 2 000 ₼ only (the «Geri aldığımız» line drops);
//   opening   AgroKimya MMC (registry opening −6 140 ₼ + credit purchase MA-002 260 ₼): OUT 8 000 ₼ → «Açılış qalığı»,
//             a credit purchase among the records, its click → record detail;
//   positive  Yara Azerbaijan (MS-004 600 ₼ owed): + a party opening +1 000 ₼ (they owed us) → 400 ₼ advance with an
//             uncovered record (coverage «açıq» in the mock; the prototype allocator covers all, P:9100-9109);
//   partial   Yara: opening +1 000 ₼, + MS-995 800 ₼ owed (2026-10-20), OUT 1 000 ₼ (2026-10-25) → «qismən örtülüb»;
//   landowner Quba Bələdiyyəsi (pty-l-01): + an owed expense 200 ₼ and OUT 500 ₼;
//   worker    the f1 worker category with the most payable wages: OUT = wages + 500 ₼ (partyKind WAGE);
//   voided    base + a VOID OUT 1 000 ₼ (the prototype counts cancelled receipts, P:12806 finPaysAll);
//   all       base, «Bütün bağlar»;
//   customer  no seed, Aaf Meyvə MMC (the customer version, unchanged).
// Each run reads the card, clicks the first item (layers + title), reopens and tries Escape and an outside click.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/gate-f3/app.mjs <variant> [width] [email]
import { chromium, openApp } from '../../a3-sz/gate-s1/lib.mjs';
import { card, layers, show } from '../gate-f1/lib.mjs';

const variant = process.argv[2] ?? 'base';
const width = Number(process.argv[3] ?? 1280);
const email = process.argv[4] ?? 'sahib@shoomla.az';
const browser = await chromium.launch();
const wait = (p, ms = 700) => p.waitForTimeout(ms);

const seed = (p, v) =>
  p.evaluate(async (v) => {
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/db.ts'));
    const { db } = await import(url);
    const pay = (id, docNo, partyId, direction, amount, date, extra = {}) => ({
      id, farmId: 'f1', docNo, partyId, partyKind: 'PARTY', direction, amount, businessDate: date, targets: [],
      assignedById: null, executedById: 'emp-f1-1', note: null, status: 'CONFIRMED', voidReason: null,
      createdAt: `${date}T10:00:00Z`, ...extra,
    });
    const ev = (id, docNo, partyId, amount, date, categoryId) => ({
      ...db.financeEvents.find((e) => e.docNo === 'MS-002'), id, docNo, partyId, amount, businessDate: date,
      ...(categoryId ? { categoryId } : {}), dueDate: null,
    });
    const out = {};
    if (['base', 'norefund', 'voided', 'all'].includes(v)) {
      db.payments.push(pay('pay-g1', 'ÖD-901', 'pty-s-03', 'OUT', 200000, '2026-10-01'));
      if (v !== 'norefund') db.payments.push(pay('pay-g2', 'ÖD-902', 'pty-s-03', 'IN', 10000, '2026-10-05'));
      if (v === 'voided') db.payments.push(pay('pay-g3', 'ÖD-903', 'pty-s-03', 'OUT', 100000, '2026-10-03', { status: 'VOID', voidReason: 'gate' }));
    }
    if (v === 'opening') db.payments.push(pay('pay-g4', 'ÖD-904', 'pty-s-01', 'OUT', 800000, '2026-10-20'));
    if (v === 'positive' || v === 'partial') {
      db.partyOpenings.push({ partyId: 'pty-s-02', farmId: 'f1', amount: 100000, businessDate: '2026-01-01' });
      if (v === 'partial') {
        db.financeEvents.push(ev('ev-g5', 'MS-995', 'pty-s-02', 80000, '2026-10-20'));
        db.payments.push(pay('pay-g5', 'ÖD-905', 'pty-s-02', 'OUT', 100000, '2026-10-25'));
      }
    }
    if (v === 'landowner') {
      db.financeEvents.push(ev('ev-g6', 'MS-996', 'pty-l-01', 20000, '2026-10-01'));
      db.payments.push(pay('pay-g6', 'ÖD-906', 'pty-l-01', 'OUT', 50000, '2026-10-02'));
    }
    if (v === 'worker') {
      const sums = {};
      db.workEntries
        .filter((e) => e.farmId === 'f1' && e.status === 'COMPLETED' && e.wageStatus === 'PAYABLE' && (e.wageShare ?? 0) > 0)
        .forEach((e) => { const c = e.crew[0]?.categoryId; if (c) sums[c] = (sums[c] ?? 0) + e.wageShare; });
      const [cat, sum] = Object.entries(sums).sort((a, b) => b[1] - a[1])[0];
      db.payments.push(pay('pay-g7', 'ÖD-907', cat, 'OUT', sum + 50000, '2026-10-28', { partyKind: 'WAGE' }));
      Object.assign(out, { cat, sum });
    }
    return out;
  }, v);

const PARTY = {
  opening: 'AgroKimya MMC', positive: 'Yara Azerbaijan', partial: 'Yara Azerbaijan', landowner: 'Quba Bələdiyyəsi',
  customer: 'Aaf Meyvə MMC',
}[variant] ?? 'Box Pak MMC';

const detail = (c) =>
  c && {
    card: c.card,
    overlay: c.overlayBg,
    title: c.title,
    sub: c.sub,
    icon: c.icon,
    amount: c.amount,
    lines: c.lines.map((l) => `${l.k}=${l.v}`),
    lineCss: c.lines.find((l) => l.k === 'Tərəf' || l.k === 'Müştəri') ?? null,
    itemsHdr: c.itemsHdr,
    items: c.items.map((i) => `${i.text}${i.disabled ? ' [disabled]' : ''}`),
    itemCss: c.items[0] ?? null,
    info: c.info,
    infoBox: c.infoBox,
    buttons: c.buttons,
  };

try {
  const p = await openApp(browser, width, email, '/finance');
  await wait(p, 1000);
  show('seed', await seed(p, variant));
  await p.evaluate(() => {
    history.pushState({}, '', '/finance?tab=cash&section=receivable');
    dispatchEvent(new PopStateEvent('popstate'));
  });
  await wait(p, 1500);
  if (variant === 'all') {
    await p.getByRole('button', { name: /Quba Bağı|Bağ seç/ }).first().click().catch(() => {});
    await wait(p, 400);
    await p.getByText('Bütün bağlar', { exact: true }).last().click();
    await wait(p, 1200);
  }
  const main = p.locator('main');
  show('R0 rows', (await main.innerText()).split('\n').map((t) => t.trim()).filter(Boolean).filter((t, i, a) => /MMC|Bələdiyyə|Azerbaijan|briqada|Həmyəli|Qonaq|Göylər|Alətli|ASC|son hərəkət/.test(t)).slice(0, 20));
  const row = () => main.getByRole('button', { name: new RegExp(variant === 'worker' ? 'Həmyəlidən|Qonaqkənddən|Göylərdən|Alətli' : PARTY) }).first();
  if (!(await row().count())) throw new Error(`no row for ${PARTY}`);
  await row().click();
  await wait(p, 1000);
  show('R1 detail', detail(await card(p)));
  const item = p.locator('[role="dialog"] ul button');
  if (await item.count()) {
    await item.first().click();
    await wait(p, 1000);
    show('R2 layers after item click', await layers(p));
    await p.getByRole('button', { name: 'Bağla', exact: true }).last().click().catch(() => {});
    await wait(p, 400);
    show('R2 layers after Bağla', await layers(p));
  }
  await row().click();
  await wait(p, 800);
  await p.keyboard.press('Escape');
  await wait(p, 400);
  show('R3 layers after Escape', await layers(p));
  await row().click();
  await wait(p, 800);
  await p.mouse.click(5, 5);
  await wait(p, 400);
  show('R4 layers after outside click', await layers(p));
} finally {
  await browser.close();
}
