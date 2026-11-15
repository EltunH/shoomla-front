// S3 RP1 (audit AR-09, inventory docs/inventory/drafts/registry-detail-rp1.md): the party detail «Mənbə» row and the
// «Əlaqəli qeydlər — canlı» block (P:9840-9854, P:4202-4212); figures from the backend summary (AN-3), owner Q141 b,
// Q142 a, Q143 a.
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { db } from '@/mocks/db';
import type { Payment } from '@/mocks/finance';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

const t = i18n.t.bind(i18n);

/** The value cell next to a label inside the dialog. */
const valueOf = (dialog: HTMLElement, label: string) =>
  within(dialog).getByText(label, { selector: 'dt' }).nextElementSibling?.textContent;

async function openDetail(tab: 'customers' | 'suppliers' | 'landowners', name: string) {
  const rendered = renderApp(ROUTES.registryTab(tab));
  const table = await screen.findByRole('table');
  await rendered.user.click(within(table).getByRole('button', { name }));
  const dialog = await screen.findByRole('dialog', { name });
  return { ...rendered, dialog };
}

const receipt = (seed: Pick<Payment, 'partyId' | 'direction' | 'amount'> & Partial<Payment>) =>
  ({
    id: `pay-t-${String(db.payments.length + 1)}`,
    farmId: 'f1',
    docNo: `ÖD-T${String(db.payments.length + 1)}`,
    partyKind: 'PARTY',
    businessDate: '2026-10-02',
    targets: [],
    assignedById: null,
    executedById: null,
    note: null,
    status: 'CONFIRMED',
    voidReason: null,
    createdAt: '2026-10-02T10:00:00Z',
    ...seed,
  }) satisfies Payment;

const sumOf = (...qepik: number[]) => qepik.reduce((a, b) => a + b, 0);

test('I-2, I-3, I-5 .. I-7: a customer shows «Mənbə» and its sales, open credit and payments; a void is not counted', async () => {
  signInAs('sahib@shoomla.az');
  const { dialog } = await openDetail('customers', 'Bakı Marketləri ASC');
  expect(valueOf(dialog, t('registry.detail.source'))).toBe(t('registry.detail.sourceKind.USER'));
  expect(await within(dialog).findByText(t('registry.related.title'))).toBeInTheDocument();
  // Two live sales (18 000 + 96 000 qepik), the voided owed one is not counted (P:9831 `finAct`).
  await waitFor(() =>
    expect(valueOf(dialog, t('registry.related.sales'))).toBe(
      t('registry.related.count', { n: 2, amount: formatMoney(sumOf(18_000, 96_000)) }),
    ),
  );
  expect(valueOf(dialog, t('registry.related.openCredit'))).toBe(t('registry.related.noneShort'));
  expect(valueOf(dialog, t('registry.related.paymentsIn'))).toBe(t('registry.related.none'));
});

test('I-6, I-7: an owed sale is open credit until a payment closes part of it', async () => {
  db.payments.push(
    receipt({ partyId: 'pty-c-02', direction: 'IN', amount: 20_000, targets: ['ev-gs-002'] }),
  );
  signInAs('sahib@shoomla.az');
  const { dialog } = await openDetail('customers', 'Aaf Meyvə MMC');
  await waitFor(() =>
    expect(valueOf(dialog, t('registry.related.openCredit'))).toBe(formatMoney(130_000)),
  );
  expect(valueOf(dialog, t('registry.related.sales'))).toBe(
    t('registry.related.count', { n: 1, amount: formatMoney(150_000) }),
  );
  expect(valueOf(dialog, t('registry.related.paymentsIn'))).toBe(
    t('registry.related.count', { n: 1, amount: formatMoney(20_000) }),
  );
});

test('I-8 .. I-10: a supplier shows purchases, expenses and payments out; a void payment is not counted', async () => {
  db.payments.push(
    receipt({ partyId: 'pty-s-03', direction: 'OUT', amount: 10_000 }),
    receipt({ partyId: 'pty-s-03', direction: 'OUT', amount: 500, status: 'VOID' }),
  );
  signInAs('sahib@shoomla.az');
  const { dialog } = await openDetail('suppliers', 'Box Pak MMC');
  await waitFor(() =>
    expect(valueOf(dialog, t('registry.related.expenses'))).toBe(
      t('registry.related.count', { n: 1, amount: formatMoney(120_000) }),
    ),
  );
  expect(valueOf(dialog, t('registry.related.purchases'))).toBe(t('registry.related.none'));
  expect(valueOf(dialog, t('registry.related.paymentsOut'))).toBe(
    t('registry.related.count', { n: 1, amount: formatMoney(10_000) }),
  );
});

test('I-8: a credit purchase counts with its amount', async () => {
  const bought = db.purchases.filter(
    (item) => item.partyId === 'pty-s-01' && item.status !== 'VOID',
  );
  expect(bought.length).toBeGreaterThan(0);
  signInAs('sahib@shoomla.az');
  const { dialog } = await openDetail('suppliers', 'AgroKimya MMC');
  await waitFor(() =>
    expect(valueOf(dialog, t('registry.related.purchases'))).toBe(
      t('registry.related.count', {
        n: bought.length,
        amount: formatMoney(sumOf(...bought.map((item) => item.amount ?? 0))),
      }),
    ),
  );
});

test('I-1 (Q141 b): a landowner has no «Kateqoriya» row and gets the supplier lines, all empty', async () => {
  signInAs('sahib@shoomla.az');
  const { dialog } = await openDetail('landowners', 'Quba Bələdiyyəsi');
  expect(within(dialog).queryByText(t('registry.form.category'), { selector: 'dt' })).toBeNull();
  await waitFor(() =>
    expect(valueOf(dialog, t('registry.related.purchases'))).toBe(t('registry.related.none')),
  );
  expect(valueOf(dialog, t('registry.related.expenses'))).toBe(t('registry.related.none'));
  expect(valueOf(dialog, t('registry.related.paymentsOut'))).toBe(t('registry.related.none'));
});

test('I-15: a failed summary shows the inline error with retry; the fields above stay', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/parties/:id/summary`, () =>
      HttpResponse.json(
        { error: { code: 'INTERNAL', message: 'boom', requestId: 'x' } },
        { status: 500 },
      ),
    ),
  );
  signInAs('sahib@shoomla.az');
  const { dialog } = await openDetail('customers', 'Bakı Marketləri ASC');
  expect(
    await within(dialog).findByRole('button', { name: t('common.actions.retry') }),
  ).toBeInTheDocument();
  expect(valueOf(dialog, t('registry.form.phone'))).toBeTruthy();
});

test('I-16: the detail reads the summary again each time it opens', async () => {
  signInAs('sahib@shoomla.az');
  const { user, dialog } = await openDetail('customers', 'Bakı Marketləri ASC');
  await waitFor(() =>
    expect(valueOf(dialog, t('registry.related.paymentsIn'))).toBe(t('registry.related.none')),
  );
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  db.payments.push(receipt({ partyId: 'pty-c-01', direction: 'IN', amount: 30_000 }));
  await user.click(
    within(await screen.findByRole('table')).getByRole('button', { name: 'Bakı Marketləri ASC' }),
  );
  const again = await screen.findByRole('dialog', { name: 'Bakı Marketləri ASC' });
  await waitFor(() =>
    expect(valueOf(again, t('registry.related.paymentsIn'))).toBe(
      t('registry.related.count', { n: 1, amount: formatMoney(30_000) }),
    ),
  );
});

test('I-17: a Viewer sees the block and no buttons', async () => {
  signInAs('baxis@shoomla.az');
  const { dialog } = await openDetail('customers', 'Bakı Marketləri ASC');
  expect(await within(dialog).findByText(t('registry.related.title'))).toBeInTheDocument();
  expect(within(dialog).queryByRole('button', { name: t('common.actions.edit') })).toBeNull();
});

test('I-21: the detail «Sil» is #dc2626 text on white, as the prototype (P:4214), not the darker shared outline', async () => {
  signInAs('sahib@shoomla.az');
  const { dialog } = await openDetail('customers', 'Fermer Kooperativi');
  const remove = within(dialog).getByRole('button', { name: t('common.actions.delete') });
  expect(remove).toHaveClass('text-danger');
  expect(remove).not.toHaveClass('text-danger-strong');
});
