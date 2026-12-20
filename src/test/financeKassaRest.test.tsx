import { screen, waitFor, within } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import i18n from 'i18next';
import { todayIso } from '@/features/plantings';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { EMPLOYEES } from '@/mocks/fieldWork';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

// S3 B2 (audit F-2, F-5, M-5): the Kassa tab rest (inventory docs/inventory/drafts/finance-kassa-rest.md).
const t = i18n.t.bind(i18n);
const money = (qepik: number) => formatMoney(qepik).replace(/\u00a0/g, ' ');

async function openCash(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
  await screen.findByText(t('finance.cash.balanceOf', { farm: 'Quba Bağı' }));
  return view;
}

// The mock's salary start month for Quba Bağı is 2026-10 and the pay day the 1st of the month after (AN-109).
const monthsPending = () => {
  const out: string[] = [];
  const last = todayIso().slice(0, 7);
  for (let month = '2026-10'; month < last;) {
    out.push(month);
    const [y, m] = month.split('-').map(Number) as [number, number];
    month = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
  }
  return out;
};
const monthly = EMPLOYEES.filter(
  (person) => person.active && person.farmId === 'f1' && person.payMode === 'MONTHLY',
);
const daysSince = (iso: string) =>
  Math.round((Date.parse(todayIso()) - Date.parse(iso)) / 86_400_000);

// ---- F-2 ----

test('S-1, S-2, S-5: a pending salary month sits first in «Verəcəyik — bu gün», amber, outside the total', async () => {
  await openCash();
  const card = (await screen.findByRole('heading', { name: 'Verəcəyik — bu gün' })).closest(
    'section',
  )!;
  const scope = within(card);
  const row = (await scope.findByText(`Oktyabr 2026 maaşları · ${monthly.length} işçi`)).closest(
    'div[data-salary-group]',
  ) as HTMLElement;
  expect(row).not.toBeNull();
  const inRow = within(row);
  expect(inRow.getByText('Maaş · təsdiq gözləyir')).toBeVisible();
  const late = daysSince('2026-11-01');
  expect(inRow.getByText(late > 0 ? `gecikib ${late} gün` : 'bu gün')).toBeVisible();
  expect(inRow.getByText('hesaba düşməyib — əvvəl təsdiq')).toBeVisible();
  expect(inRow.getByText(money(monthly.length * 80_000))).toBeVisible();
  expect(inRow.getByRole('button', { name: 'Təsdiqlə' })).toBeVisible();
  // Before the debt rows (P:2074 before P:2082); the crews come per pay schedule (`/finance/payroll-today`, BW8j2).
  const debt = scope.getByText('Ümumi ödəniş qrafiki');
  expect(row.compareDocumentPosition(debt) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  // One row per pending month.
  expect(card.querySelectorAll('[data-salary-group]')).toHaveLength(monthsPending().length);
});

test('S-4: «Təsdiqlə» opens the salary modal on that farm and month', async () => {
  const { user } = await openCash();
  const card = (await screen.findByRole('heading', { name: 'Verəcəyik — bu gün' })).closest(
    'section',
  )!;
  const first = (await within(card).findAllByRole('button', { name: 'Təsdiqlə' }))[0]!;
  await user.click(first);
  const dialog = await screen.findByRole('dialog', { name: 'Oktyabr 2026 maaşları' });
  expect(dialog).toBeVisible();
  // Untouched it closes on Escape (owner Q717 a, slice OB7; was P:4050 «no Escape»), and on ×.
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await user.click((await within(card).findAllByRole('button', { name: 'Təsdiqlə' }))[0]!);
  const again = await screen.findByRole('dialog', { name: 'Oktyabr 2026 maaşları' });
  await user.click(within(again).getAllByRole('button', { name: t('common.actions.close') })[0]!);
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});

test('S-7: under «Bütün bağlar» the sub starts with the farm name', async () => {
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  renderApp(`${MODULE_PATHS.finance}?tab=cash`);
  expect(
    (await screen.findAllByText('Quba Bağı · hesaba düşməyib — əvvəl təsdiq')).length,
  ).toBeGreaterThan(0);
});

// BW8j7 (changed by the contract): `/finance/salaries/pending` is SALARIES READ, the Sahib's and the Mühasib's (BE
// rbac-matrix; the Menecer 403): the Menecer is not asked and sees no salary group, no «Təsdiqlə» (Q603).
test('S-1, S-3 (gate G-1): the Menecer sees no salary group and no «Təsdiqlə» (the salary rows are SALARIES READ, AN-126)', async () => {
  await openCash('menecer@shoomla.az');
  const pay = await screen.findByRole('heading', { name: t('finance.balances.payToday') });
  expect(
    within(pay.parentElement!).getByRole('button', { name: t('common.explain') }),
  ).toBeVisible();
  expect(screen.queryByText(/^Oktyabr 2026 maaşları · /)).toBeNull();
  expect(screen.queryByRole('button', { name: 'Təsdiqlə' })).toBeNull();
});

// ---- F-5 ----

const receipt = (seed: Partial<(typeof db.payments)[number]>) => ({
  id: `pay-${seed.docNo ?? ''}`,
  farmId: 'f1',
  docNo: 'ÖD-001',
  partyId: 'pty-c-02',
  partyKind: 'PARTY' as const,
  direction: 'IN' as const,
  amount: 0,
  businessDate: '2026-09-26',
  targets: [] as string[],
  assignedById: null,
  executedById: 'emp-f1-1',
  note: null,
  status: 'CONFIRMED' as const,
  voidReason: null,
  createdAt: '2026-09-26T10:00:00Z',
  ...seed,
});

test('C-1 (gate G-3, G-4): the strip never shows the last chip sum under the new label; a failed sum offers a retry', async () => {
  db.payments.push(
    receipt({ docNo: 'ÖD-001', amount: 20_000 }),
    receipt({ docNo: 'ÖD-004', amount: 3_000, direction: 'OUT', partyId: 'pty-s-01' }),
  );
  const { user } = await openCash();
  await user.click(screen.getByRole('button', { name: 'ÖD — alınan' }));
  expect(await screen.findByText(`Cəmi alınan: +${money(20_000)} · 1 qəbz`)).toBeVisible();
  server.use(
    http.get('*/v1/accounts/cashbook/summary', async () => {
      await delay(400);
      return HttpResponse.json({ error: { code: 'INTERNAL', message: 'x' } }, { status: 500 });
    }),
  );
  await user.click(screen.getByRole('button', { name: 'ÖD — verilən' }));
  expect(screen.queryByText(/^Cəmi verilən: /)).toBeNull();
  expect(await screen.findByRole('button', { name: t('common.actions.retry') })).toBeVisible();
});

test('C-1 .. C-4: the ÖD chips show the backend sum of the shown receipts, voided ones out', async () => {
  db.payments.push(
    receipt({ docNo: 'ÖD-001', amount: 20_000 }),
    receipt({ docNo: 'ÖD-002', amount: 5_050 }),
    receipt({ docNo: 'ÖD-003', amount: 9_900, status: 'VOID', voidReason: 'Səhv' }),
    receipt({ docNo: 'ÖD-004', amount: 3_000, direction: 'OUT', partyId: 'pty-s-01' }),
  );
  const sums = recordRequests('GET', /\/accounts\/cashbook\/summary/);
  const { user } = await openCash();
  expect(screen.queryByText(/^Cəmi (alınan|verilən):/)).toBeNull();
  await user.click(screen.getByRole('button', { name: 'ÖD — alınan' }));
  expect(await screen.findByText(`Cəmi alınan: +${money(25_050)} · 2 qəbz`)).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'ÖD — verilən' }));
  expect(await screen.findByText(`Cəmi verilən: −${money(3_000)} · 1 qəbz`)).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Satış' }));
  await waitFor(() => expect(screen.queryByText(/^Cəmi (alınan|verilən):/)).toBeNull());
  // The search narrows the sum like the rows (P:9360 sums the filtered rows).
  await user.click(screen.getByRole('button', { name: 'ÖD — alınan' }));
  await user.type(
    screen.getByRole('textbox', { name: t('finance.cashbook.searchLabel') }),
    'ÖD-002',
  );
  expect(await screen.findByText(`Cəmi alınan: +${money(5_050)} · 1 qəbz`)).toBeVisible();
  await waitFor(() => expect(sums.at(-1)).toContain('q=%C3%96D-002'));
});

// ---- M-5 ----

const line = (dialog: HTMLElement, label: string) =>
  within(dialog)
    .getByText(label, { selector: 'dt' })
    .nextElementSibling?.textContent.replace(/\u00a0/g, ' ');
const labels = (dialog: HTMLElement) =>
  [...dialog.querySelectorAll('dt')].map((item) => item.textContent);

test('D-1 .. D-6: a targeted beh receipt shows its record, content, total, current remainder and «Növ: Beh»', async () => {
  db.payments.push(
    receipt({ docNo: 'ÖD-001', amount: 20_000, targets: ['ev-gs-002'], note: 'Beh — GS-002' }),
  );
  const { user } = await openCash();
  await user.click((await screen.findAllByRole('button', { name: /ÖD-001/ }))[0]!);
  const dialog = await screen.findByRole('dialog', { name: 'Borc ödənişi (ÖD)' });
  expect(line(dialog, 'Bağlı qeyd')).toBe('GS-002 — hədəfli ödəniş');
  expect(line(dialog, 'Qeydin məzmunu')).toBe('Nisyə satış · Alma — Golden — 2 t × 0,75 ₼/kq');
  expect(line(dialog, 'Qeydin cəmi')).toBe(`${money(150_000)} · 25.09.2026`);
  expect(line(dialog, 'Qeydin CARİ qalığı')).toBe(money(130_000));
  expect(line(dialog, 'Növ')).toBe('Beh');
  expect(labels(dialog)).toEqual([
    'Tarix',
    'Kassa',
    'Tərəf',
    'Sənəd №',
    'Bağlı qeyd',
    'Qeydin məzmunu',
    'Qeydin cəmi',
    'Qeydin CARİ qalığı',
    'Növ',
    'İcra / qəbul edən',
    'Qeyd',
  ]);
});

test('D-2, D-4, D-7: a purchase target has no remainder line; an untargeted receipt no link lines', async () => {
  const purchase = db.purchases.find((item) => item.docNo === 'MA-002')!;
  db.payments.push(
    receipt({
      docNo: 'ÖD-005',
      amount: 1_000,
      direction: 'OUT',
      partyId: 'pty-s-01',
      targets: [purchase.id],
      status: 'VOID',
      voidReason: 'Səhv',
    }),
    receipt({ docNo: 'ÖD-006', amount: 700 }),
  );
  const { user } = await openCash();
  await user.click((await screen.findAllByRole('button', { name: /ÖD-005/ }))[0]!);
  let dialog = await screen.findByRole('dialog', { name: 'Borc ödənişi (ÖD)' });
  expect(line(dialog, 'Bağlı qeyd')).toBe('MA-002 — hədəfli ödəniş');
  expect(line(dialog, 'Qeydin məzmunu')).toBe('Anbar alışı (nisyə) · Topaz 100 EC — 5 L × 52 ₼');
  expect(labels(dialog)).not.toContain('Qeydin CARİ qalığı');
  expect(labels(dialog)).not.toContain('Növ');
  // Gate G-6: a voided receipt shows its amount without a sign (P:9338 `fmt(a)`).
  expect(within(dialog).queryByText(/^[+−]/)).toBeNull();
  await user.click(
    within(dialog)
      .getAllByRole('button', { name: t('common.actions.close') })
      .at(-1)!,
  );
  await user.click((await screen.findAllByRole('button', { name: /ÖD-006/ }))[0]!);
  dialog = await screen.findByRole('dialog', { name: 'Borc ödənişi (ÖD)' });
  expect(labels(dialog)).not.toContain('Bağlı qeyd');
  expect(labels(dialog)).not.toContain('Qeydin məzmunu');
});
