// S3 RP2 (audit AR-10, inventory docs/inventory/drafts/registry-delete-rp2.md): the «Silinsin?» dialog of a party shows
// blocked / warn / free from the backend's delete impact (AN-4, P:9680-9689, P:17107-17111, P:4115-4136); the mock reads
// the party's live ledger (AN-2), also for the list balance and the delete refusal. Owner Q144 a.
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { delay, http, HttpResponse } from 'msw';
import { db } from '@/mocks/db';
import { event, type Payment } from '@/mocks/finance';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

const t = i18n.t.bind(i18n);
/** The blocked text without its markup, as the paragraph's text content. */
const blockedText = (amount: string) =>
  t('registry.delete.blocked', { amount }).replace(/<\/?strong>/g, '');

const receipt = (seed: Pick<Payment, 'partyId' | 'direction' | 'amount'> & Partial<Payment>) =>
  ({
    id: `pay-d-${String(db.payments.length + 1)}`,
    farmId: 'f1',
    docNo: `ÖD-D${String(db.payments.length + 1)}`,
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

/** The bold amount in the dialog, compared on the raw text (the amount carries no-break spaces). */
const findStrong = (dialog: HTMLElement, text: string) =>
  within(dialog).findByText((_, node) => node?.tagName === 'STRONG' && node.textContent === text);

async function openDelete(tab: 'customers' | 'suppliers' | 'landowners', name: string) {
  const rendered = renderApp(ROUTES.registryTab(tab));
  await rendered.user.click(within(await screen.findByRole('table')).getByRole('button', { name }));
  const detail = await screen.findByRole('dialog', { name });
  await rendered.user.click(
    within(detail).getByRole('button', { name: t('common.actions.delete') }),
  );
  const dialog = await screen.findByRole('dialog', { name: t('registry.delete.title') });
  const confirm = within(dialog).getByRole('button', { name: t('common.actions.delete') });
  return { ...rendered, dialog, confirm };
}

test('I-2, I-3, I-7: an open balance blocks with its amount, no warning, «Sil» disabled', async () => {
  signInAs('sahib@shoomla.az');
  const { dialog, confirm } = await openDelete('customers', 'Bakı Marketləri ASC');
  expect(
    await within(dialog).findByText(
      (_, node) =>
        node?.tagName === 'P' && node.textContent === blockedText(formatMoney(1_240_000)),
    ),
  ).toBeInTheDocument();
  expect(within(dialog).queryByText(/kağız-dəftər|paper ledger/)).toBeNull();
  expect(confirm).toBeDisabled();
});

test('I-2: a negative balance shows the minus amount', async () => {
  signInAs('sahib@shoomla.az');
  const { dialog } = await openDelete('suppliers', 'AgroKimya MMC');
  expect(await findStrong(dialog, formatMoney(-640_000))).toBeInTheDocument();
});

test('I-4, I-5, I-12: a customer with records and balance 0 gets the warning with the count', async () => {
  db.financeEvents.push(
    event({
      farmId: 'f1',
      docNo: 'GS-D1',
      kind: 'INCOME',
      categoryId: 'x',
      amount: 5_000,
      payment: 'PAID',
      partyId: 'pty-c-05',
    }),
  );
  db.payments.push(receipt({ partyId: 'pty-c-05', direction: 'IN', amount: 0, status: 'VOID' }));
  signInAs('sahib@shoomla.az');
  const { dialog, confirm } = await openDelete('customers', 'Fermer Kooperativi');
  expect(
    await within(dialog).findByText(
      t('registry.delete.warn', { n: 1, what: t('registry.delete.what.CUSTOMER') }),
    ),
  ).toBeInTheDocument();
  expect(confirm).toBeEnabled();
});

test('I-5, I-12: a supplier paid off in Maliyyə is no longer blocked; purchases, expenses and payments count', async () => {
  db.payments.push(
    receipt({ partyId: 'pty-s-02', direction: 'OUT', amount: 60_000, targets: ['ev-ms-004'] }),
  );
  signInAs('sahib@shoomla.az');
  const { dialog, confirm } = await openDelete('suppliers', 'Yara Azerbaijan');
  expect(
    await within(dialog).findByText(
      t('registry.delete.warn', { n: 2, what: t('registry.delete.what.SUPPLIER') }),
    ),
  ).toBeInTheDocument();
  expect(confirm).toBeEnabled();
});

test('I-6, I-9, I-15: a landowner without records is free, the lead names «Torpaq sahibləri» (Q144 a), delete works', async () => {
  signInAs('sahib@shoomla.az');
  const { user, dialog, confirm } = await openDelete('landowners', 'Quba Bələdiyyəsi');
  expect(await within(dialog).findByText(t('registry.delete.free'))).toBeInTheDocument();
  expect(dialog).toHaveTextContent(t('registry.tabs.LANDOWNER'));
  await user.click(confirm);
  expect(
    await screen.findByText(t('registry.toast.deleted', { name: 'Quba Bələdiyyəsi' })),
  ).toBeInTheDocument();
});

test('I-10: while the impact loads «Sil» is disabled', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/parties/:id/delete-impact`, async () => {
      await delay('infinite');
      return HttpResponse.json({});
    }),
  );
  signInAs('sahib@shoomla.az');
  const { confirm } = await openDelete('customers', 'Araz Market ASC');
  expect(confirm).toBeDisabled();
});

test('I-10: a failed impact read shows retry and keeps «Sil» disabled', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/parties/:id/delete-impact`, () =>
      HttpResponse.json(
        { error: { code: 'INTERNAL', message: 'boom', requestId: 'x' } },
        { status: 500 },
      ),
    ),
  );
  signInAs('sahib@shoomla.az');
  const { dialog, confirm } = await openDelete('customers', 'Araz Market ASC');
  expect(
    await within(dialog).findByRole('button', { name: t('common.actions.retry') }),
  ).toBeInTheDocument();
  expect(confirm).toBeDisabled();
});

test('I-11: a 422 balance refusal on confirm shows the blocked box with the amount from the error', async () => {
  server.use(
    http.delete(`${env.apiBaseUrl}/v1/parties/:id`, () =>
      HttpResponse.json(
        {
          error: {
            code: 'VALIDATION',
            message: 'Open balance',
            requestId: 'x',
            rule: '3.10.5-balance',
            details: { balance: 5_000 },
          },
        },
        { status: 422 },
      ),
    ),
  );
  signInAs('sahib@shoomla.az');
  const { user, dialog, confirm } = await openDelete('customers', 'Araz Market ASC');
  await waitFor(() => expect(confirm).toBeEnabled());
  await user.click(confirm);
  expect(await findStrong(dialog, formatMoney(5_000))).toBeInTheDocument();
  expect(confirm).toBeDisabled();
});

test('I-13: a payment moves the list balance', async () => {
  db.payments.push(receipt({ partyId: 'pty-c-01', direction: 'IN', amount: 240_000 }));
  signInAs('sahib@shoomla.az');
  renderApp(ROUTES.registryTab('customers'));
  const table = await screen.findByRole('table');
  expect(
    await within(table).findByText(
      (_, node) => node?.tagName === 'BUTTON' && node.textContent === formatMoney(1_000_000),
    ),
  ).toBeInTheDocument();
});

test('I-14: the mock delete refuses on the ledger balance, not the fixture', async () => {
  // The fixture says 0 for Fermer Kooperativi; an owed sale on the ledger blocks its delete.
  db.financeEvents.push(
    event({
      farmId: 'f1',
      docNo: 'GS-D2',
      kind: 'INCOME',
      categoryId: 'x',
      amount: 7_000,
      payment: 'OWED',
      partyId: 'pty-c-05',
    }),
  );
  // An impact read from before the sale: the dialog still lets the click through, the backend refuses.
  server.use(
    http.get(`${env.apiBaseUrl}/v1/parties/:id/delete-impact`, () =>
      HttpResponse.json({ data: { balance: 0, linkedCount: 0 } }),
    ),
  );
  signInAs('sahib@shoomla.az');
  const deletes = recordRequests('DELETE', '/v1/parties/');
  const { user, dialog, confirm } = await openDelete('customers', 'Fermer Kooperativi');
  await waitFor(() => expect(confirm).toBeEnabled());
  await user.click(confirm);
  expect(await findStrong(dialog, formatMoney(7_000))).toBeInTheDocument();
  expect(deletes).toHaveLength(1);
});
