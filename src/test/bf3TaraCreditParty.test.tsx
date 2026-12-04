// Group BF, slice BF3 (owner Q631 a, Q639 a; inventory docs/inventory/drafts/bf3-q631-tara-credit.md, maps
// wiki/prototype/Materials Tara Modals Logic.md, Finance Investment Logic.md, Finance Record Detail Logic.md): a credit
// tara purchase written without a supplier keeps its debt on its Sərmayə record («veriləcək», no «Ödə»); the record's
// detail takes the supplier once (Sahib, Mühasib; not in «Bütün bağlar»), then it is a normal supplier debt paid by
// «Ödə». The mock (MSW) is the backend (BR-98 `PATCH /v1/finance/events/{id}/party`): the state, the balance and the
// payability are its answer.
import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
  type BoundFunctions,
  type queries,
} from '@testing-library/react';
import i18n from 'i18next';
import { http } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { event } from '@/mocks/finance';
import { FARM_SETTINGS, FARMS } from '@/mocks/fixtures';
import { apiError } from '@/mocks/respond';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { slowDoubleClick } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const DOC = 'TA-099';
const URL_PARTY = `${env.apiBaseUrl}/v1/finance/events/ev-ta-099/party`;

/** A credit tara purchase written without a supplier (the tara form's «Nisyə» with no «Təchizatçı», Q593 a). */
function seedNoParty() {
  db.financeEvents = [
    event({
      farmId: 'f1',
      docNo: DOC,
      kind: 'CAPEX',
      categoryId: 'fc-f1-well-water',
      amount: 4_500,
      payment: 'OWED',
      partyId: null,
      note: 'Tara alışı — 15 ədəd (TA-099)',
      assignedById: 'emp-f1-1',
    }),
    ...db.financeEvents,
  ];
}

async function openCapex(email = 'sahib@shoomla.az') {
  seedNoParty();
  signInAs(email);
  const view = renderApp(`${MODULE_PATHS.finance}?tab=capex`);
  const eye = (
    await screen.findAllByRole('button', { name: t('finance.expenses.viewOf', { docNo: DOC }) })
  )[0]!;
  return { ...view, eye };
}
async function openDetail(email?: string) {
  const view = await openCapex(email);
  await view.user.click(view.eye);
  const dialog = await screen.findByRole('dialog', { name: new RegExp(`^${DOC} · `) });
  await within(dialog).findByText(t('finance.expenseDetail.party'));
  return { ...view, dialog: within(dialog) };
}
type Scope = BoundFunctions<typeof queries>;
const picker = (dialog: Scope) =>
  dialog.queryByRole('combobox', { name: t('finance.expenseDetail.partyFix.label') });
const saveButton = (dialog: Scope) =>
  dialog.getByRole('button', { name: t('finance.expenseDetail.partyFix.save') });
async function pick(view: Awaited<ReturnType<typeof openDetail>>, name: string) {
  const box = picker(view.dialog)!;
  await view.user.click(box);
  await view.user.click(await within(box.parentElement!).findByRole('option', { name }));
}

test('T-3 .. T-5, T-14, B-1, B-16: the row: party «—», «veriləcək», no «Ödə», the void offered', async () => {
  const { eye } = await openCapex();
  const row = within(eye.closest('tr')!);
  expect(row.getByText(t('finance.expenses.states.OWED'))).toBeVisible();
  expect(row.queryByRole('button', { name: /^Ödə/ })).toBeNull();
  expect(
    row.getByRole('button', { name: t('finance.expenses.voidOf', { docNo: DOC }) }),
  ).toBeVisible();
});

test('T-6, T-7, B-2, B-3: the detail: «Tərəf —», «veriləcək», the remaining, the supplier picker, save off until a pick', async () => {
  const { dialog } = await openDetail();
  expect(dialog.getByText(t('finance.expenseDetail.partyFix.title'))).toBeVisible();
  expect(dialog.getByText(t('finance.expenseDetail.partyFix.hint'))).toBeVisible();
  expect(dialog.getByText(t('finance.expenseDetail.stateOwed'))).toBeVisible();
  expect(picker(dialog)).toBeVisible();
  expect(saveButton(dialog)).toBeDisabled();
  // Q639 a names the button «Yadda saxla» (gate BF G-7, NT-2).
  expect(saveButton(dialog)).toHaveAccessibleName('Yadda saxla');
});

test('T-8, B-13: the picker lists the farm’s active customers and suppliers by name, and the add row', async () => {
  const view = await openDetail();
  const box = picker(view.dialog)!;
  await view.user.click(box);
  const list = within(box.parentElement!);
  const names = db.parties
    .filter(
      (p) => p.farmId === 'f1' && p.active && (p.type === 'SUPPLIER' || p.type === 'CUSTOMER'),
    )
    .map((p) => p.name);
  expect(list.getAllByRole('option').map((o) => o.textContent)).toEqual(
    [...new Set(names)].toSorted((a, b) => a.localeCompare(b, 'az')),
  );
  expect(list.getByRole('button', { name: t('materials.tara.money.addSupplier') })).toBeVisible();
});

test('T-10, T-11, B-4, B-6, B-14: a double click writes once; the detail names the supplier, no picker; the row gets «Ödə»', async () => {
  const bodies: Promise<unknown>[] = [];
  const onRequest = ({ request }: { request: Request }) => {
    if (request.method === 'PATCH' && request.url === URL_PARTY)
      bodies.push(request.clone().json());
  };
  server.events.on('request:start', onRequest);
  try {
    const view = await openDetail();
    await pick(view, 'Box Pak MMC');
    await waitFor(() => expect(saveButton(view.dialog)).toBeEnabled());
    await slowDoubleClick(saveButton(view.dialog));
    expect(
      await screen.findByText(t('finance.expenseDetail.partyFix.done', { name: 'Box Pak MMC' })),
    ).toBeInTheDocument();
    await waitFor(() => expect(picker(view.dialog)).toBeNull());
    expect(view.dialog.getByText('Box Pak MMC')).toBeVisible();
    expect(await Promise.all(bodies)).toEqual([
      { farmId: 'f1', updatedAt: expect.any(String) as string, partyId: 'pty-s-03' },
    ]);
    expect(db.financeEvents.find((item) => item.id === 'ev-ta-099')?.partyId).toBe('pty-s-03');
    await view.user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const row = within(view.eye.closest('tr')!);
    expect(await row.findByRole('button', { name: /^Ödə/ })).toBeVisible();
  } finally {
    server.events.removeListener('request:start', onRequest);
  }
});

test('gate BF G-4: with the supplier block open the date note and the no-edit note do not say the party never changes', async () => {
  const { dialog } = await openDetail();
  expect(dialog.queryByText(t('finance.expenseDetail.editHint'))).toBeNull();
  expect(dialog.getByText(t('finance.expenseDetail.editHintPartyFix'))).toBeVisible();
});

test('gate BF G-4: on an archived farm the no-edit note names the supplier write', async () => {
  // An archived farm (decision 6a): no date fix, so the no-edit note; it names the one write the block allows.
  const farm = FARMS.find((item) => item.id === 'f1')!;
  farm.status = 'ARCHIVED';
  onTestFinished(() => {
    farm.status = 'ACTIVE';
  });
  useFarmScopeStore.setState({ selection: 'f1' });
  const archived = await openDetail();
  expect(picker(archived.dialog)).toBeVisible();
  expect(archived.dialog.queryByText(t('finance.expenseDetail.noEdit'))).toBeNull();
  expect(archived.dialog.getByText(t('finance.expenseDetail.noEditPartyFix'))).toBeVisible();
});

test('T-9, B-11, B-12 (Q639 a): Mühasib writes it; no picker for the Viewer or in «Bütün bağlar»', async () => {
  const { dialog } = await openDetail('muhasib@shoomla.az');
  expect(picker(dialog)).toBeVisible();
  cleanup();
  const viewer = await openDetail('baxis@shoomla.az');
  expect(picker(viewer.dialog)).toBeNull();
  cleanup();
  useFarmScopeStore.setState({ selection: 'all' });
  const all = await openDetail();
  expect(picker(all.dialog)).toBeNull();
});

test('B-8: a 409 STALE_UPDATE toasts and the detail reads again', async () => {
  const view = await openDetail();
  await pick(view, 'Box Pak MMC');
  // Someone changed the record after the detail was read.
  db.financeEvents = db.financeEvents.map((item) =>
    item.id === 'ev-ta-099' ? { ...item, updatedAt: '2026-12-01T10:00:00.000Z' } : item,
  );
  fireEvent.click(saveButton(view.dialog));
  expect(await screen.findByText(t('common.errors.stale'))).toBeInTheDocument();
  expect(db.financeEvents.find((item) => item.id === 'ev-ta-099')?.partyId).toBeNull();
  // The re-read has the new stamp: the same pick now writes.
  await waitFor(() => expect(saveButton(view.dialog)).toBeEnabled());
  fireEvent.click(saveButton(view.dialog));
  expect(
    await screen.findByText(t('finance.expenseDetail.partyFix.done', { name: 'Box Pak MMC' })),
  ).toBeInTheDocument();
});

test('B-9: a party the backend refuses (no longer live) shows the error under the picker', async () => {
  server.use(
    http.patch(URL_PARTY, () =>
      apiError(422, 'VALIDATION', 'Not a live party of the farm', {
        rule: '3.10.5-fk',
        details: { field: 'partyId' },
      }),
    ),
  );
  const view = await openDetail();
  await pick(view, 'Box Pak MMC');
  fireEvent.click(saveButton(view.dialog));
  expect(await view.dialog.findByText(t('finance.expenseDetail.partyFix.notLive'))).toBeVisible();
});

test('B-10: the record’s date in a locked period: the lock toast', async () => {
  FARM_SETTINGS.f1 = { ...FARM_SETTINGS.f1!, lockDate: '2026-09-30' };
  const view = await openDetail();
  await pick(view, 'Box Pak MMC');
  fireEvent.click(saveButton(view.dialog));
  expect(
    await screen.findByText(
      t('common.errors.periodLocked', { farm: 'Quba Bağı', date: '30.09.2026' }),
    ),
  ).toBeInTheDocument();
  expect(db.financeEvents.find((item) => item.id === 'ev-ta-099')?.partyId).toBeNull();
});

test('BR-98: the mock refuses a record that already names a party, and a non-writer', async () => {
  const { financeApi } = await import('@/features/finance/api/financeApi');
  const view = await openDetail();
  await pick(view, 'Box Pak MMC');
  fireEvent.click(saveButton(view.dialog));
  await screen.findByText(t('finance.expenseDetail.partyFix.done', { name: 'Box Pak MMC' }));
  const stamp = db.financeEvents.find((item) => item.id === 'ev-ta-099')?.updatedAt ?? '';
  await expect(
    financeApi.setParty('ev-ta-099', { farmId: 'f1', updatedAt: stamp, partyId: 'pty-s-01' }),
  ).rejects.toMatchObject({ status: 422, rule: 'party-fix' });
  cleanup();
  signInAs('baxis@shoomla.az');
  renderApp(`${MODULE_PATHS.finance}?tab=capex`);
  await screen.findAllByRole('button', { name: t('finance.expenses.viewOf', { docNo: DOC }) });
  await expect(
    financeApi.setParty('ev-ta-099', { farmId: 'f1', updatedAt: stamp, partyId: 'pty-s-01' }),
  ).rejects.toMatchObject({ status: 403 });
});
