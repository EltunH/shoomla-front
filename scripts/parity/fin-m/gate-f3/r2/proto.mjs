// Gate F3 round 2 (finance-supplier-advance) on the prototype: a crew's wage lines in the supplier-advance detail and
// in the other controls that read them, with the owner's data changed in memory for this run only. Variants:
//   adv    crew «Həmyəlidən gələnlər 4 nəfər» (Quba Bağı) + a Sərmayə wage line SR-990 300 ₼ (as P:15189 books a
//          set-up crew wage) + an outgoing payment covering every open line + 500 ₼: Alacaq row, party detail, the
//          record detail of the newest MS row and of SR-990, Verəcək crew rows, «Bu gün» crew rows;
//   owed   same SR-990, no payment: Verəcək crew rows, the crew «Ödə» breakdown, «Bu gün» crew rows.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fin-m/gate-f3/r2/proto.mjs <variant> [width] [email]
import { chromium, openFin, modal, LOGINS } from '../../../fin-a/lib.mjs';
import { card, layers, show } from '../../gate-f1/lib.mjs';

const variant = process.argv[2] ?? 'adv';
const width = Number(process.argv[3] ?? 1280);
const email = process.argv[4] ?? LOGINS.sahib;
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const CREW = 'Həmyəlidən gələnlər 4 nəfər';

const mutate = (u) => {
  const base = u.userFin.find((r) => r.docNo === 'MS-041');
  u.userFin.unshift({
    ...base, id: 'fw$gate$sr990', kind: 'sermaye', docNo: 'SR-990', cat: 'Bağ salınma işçiliyi — podratçı', amount: 300,
    date: '2026-10-26', lines: null, kvId: 'f1k1', paid: false,
  });
  if (variant === 'adv') {
    const pay = u.userPays.find((p) => p.docNo === 'ÖD-013');
    u.userPays.unshift({ ...pay, id: 'pygate-r2', docNo: 'ÖD-993', amount: 5000, date: '2026-10-28', recId: undefined });
  }
};

const lines = (t) => t.split('\n').map((x) => x.trim()).filter(Boolean);
const crewLines = (t) => lines(t).filter((x, i, a) => /Həmyəlidən/.test(x) || /Həmyəlidən/.test(a[i - 1] ?? '') || /Həmyəlidən/.test(a[i - 2] ?? '')).slice(0, 12);

try {
  const p = await openFin(browser, width, { tab: 'Kassa', farm: 'Quba Bağı', mutate, email });
  const main = p.locator('main');
  if (variant === 'adv') {
    await main.getByText('Alacaq — kənar', { exact: true }).first().click();
    await wait(p);
    const row = () => p.locator('main .agri-row[title^="Sətrə klik — tərəfin"]', { hasText: CREW }).first();
    show('A0 Alacaq crew row', await row().innerText().then(lines).catch(() => null));
    await row().click();
    await wait(p);
    const c = await card(p);
    show('A1 detail', c && { amount: c.amount.split(' | ')[0], lines: c.lines.map((l) => `${l.k}=${l.v}`), items: c.items.map((i) => i.text) });
    for (const doc of ['MS-041', 'SR-990']) {
      const item = p.locator('.agri-row[title="Sətrə klik — satışın tam detalı"]', { hasText: doc }).first();
      if (!(await item.count())) { show(`A2 ${doc}`, 'no row'); continue; }
      await item.click();
      await wait(p);
      show(`A2 ${doc} layers`, await layers(p));
      show(`A2 ${doc} record detail`, (await modal(p))?.text ?? null);
      await p.getByRole('button', { name: 'Bağla', exact: true }).last().click().catch(() => {});
      await wait(p, 300);
      await row().click();
      await wait(p);
    }
    await p.getByRole('button', { name: 'Bağla', exact: true }).last().click().catch(() => {});
    await wait(p, 300);
  }
  await main.getByText('Verəcək — kənar', { exact: true }).first().click();
  await wait(p);
  show('V0 Verəcək crew rows', crewLines(await main.innerText()));
  if (variant === 'owed') {
    const pay = p.locator('main div', { hasText: CREW }).filter({ has: p.getByRole('button', { name: 'Ödə', exact: true }) }).last();
    await pay.getByRole('button', { name: 'Ödə', exact: true }).first().click();
    await wait(p, 700);
    show('V1 Ödə modal', (await modal(p))?.text ?? null);
    await p.keyboard.press('Escape');
    await wait(p, 300);
    await p.locator('button', { hasText: /^(İmtina|×)$/ }).last().click().catch(() => {});
    await wait(p, 300);
  }
  await main.getByText('Bu gün', { exact: true }).first().click();
  await wait(p);
  show('T0 Bu gün crew rows', crewLines(await main.innerText()));
} finally {
  await browser.close();
}
