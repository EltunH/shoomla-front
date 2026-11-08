// Gate F1 prototype states (owner data changed in memory for this run only):
//   today  GS-034 due today;  late  GS-034 due 2026-11-01;  rich  a beh receipt (note «Beh», targeted) 500 ₼, a general
//   payment 1 000 ₼ (FIFO share) and a lotTake on GS-034;  role  as is, logged in as argv[4] (view role click test).
// Usage: node scripts/parity/fin-m/gate-f1/proto-states.mjs <variant> [width] [email]
import { chromium, openFin, toasts } from '../../fin-a/lib.mjs';
import { card, layers, show } from './lib.mjs';

const variant = process.argv[2] ?? 'today';
const width = Number(process.argv[3] ?? 1280);
const email = process.argv[4];
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const today = (() => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
})();

const mutate = (u) => {
  const gs = u.userFin.find((r) => r.docNo === 'GS-034');
  if (variant === 'today') gs.dueDate = today;
  if (variant === 'late') gs.dueDate = '2026-11-01';
  if (variant === 'rich') {
    gs.lotTake = [{ lotId: 'LT-001', sort: 'Regina', qty: 1500 }];
    const base = u.userPays.find((p) => p.docNo === 'ÖD-072');
    u.userPays.push({ ...base, id: 'pygate1', docNo: 'ÖD-901', amount: 500, note: 'Beh — GS-034', date: '2026-09-12' });
    u.userPays.push({ ...base, id: 'pygate2', docNo: 'ÖD-902', amount: 1000, recId: null, recNo: null, note: '', date: '2026-10-20' });
  }
};

try {
  const p = await openFin(browser, width, { tab: 'Kassa', farm: 'QA-SEZON', mutate, ...(email ? { email } : {}) });
  await p.locator('main').getByText('Alacaq — kənar', { exact: true }).first().click();
  await wait(p);
  const row = p.locator('main .agri-row[title^="Sətrə klik — tərəfin"]', { hasText: 'Rusiya Export' }).first();
  await row.click();
  await wait(p);
  show('S1 party', await card(p).then((c) => c && { amount: c.amount?.split(' | ')[0], lines: c.lines.map((l) => `${l.k}=${l.v}`), items: c.items.map((i) => ({ t: i.text, chip: i.chip })) }));
  await p.locator('.agri-row[title="Sətrə klik — satışın tam detalı"]').first().click();
  await wait(p);
  show('S2 layers', await layers(p));
  show('S2 nisyə', await card(p).then((c) => c && { title: c.title?.split(' | ')[0], amount: c.amount?.split(' | ')[0], lines: c.lines.map((l) => `${l.k}=${l.v}`), rcpts: c.rcpts.map((r) => r.t), buttons: c.buttons.map((b) => b.split(' | ')[0]) }));
  if (variant === 'role') {
    const pay = p.getByRole('button', { name: 'Ödəniş al', exact: true }).last();
    if (await pay.count()) {
      await pay.click();
      await wait(p, 300);
      show('S3 toasts', await toasts(p));
      show('S3 layers', await layers(p));
    }
  }
} finally {
  await browser.close();
}
