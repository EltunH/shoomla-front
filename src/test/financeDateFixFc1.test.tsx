import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http } from 'msw';
import { createSessionBridge } from '@/features/auth';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { expenseEventQuery, financeApi } from '@/features/finance/api/financeApi';
import { db } from '@/mocks/db';
import { FARM_SETTINGS } from '@/mocks/fixtures';
import { apiError } from '@/mocks/respond';
import { configureApiAuth } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';
import { server } from './server';
import { explainRecords } from './mayaRecords';

/** A record list as the app reads it (BW8j3: pages of 100 of `GET /v1/finance/events`, the rows with the mock's extras). */
const expensesOf = (
  farmId: string,
  kind: 'EXPENSE' | 'CAPEX',
  group: 'PAYABLE' | 'REST' | 'ALL',
  filters: Parameters<typeof expenseEventQuery>[2],
  limit: number,
) => financeApi.events(farmId, expenseEventQuery(kind, group, filters), Math.ceil(limit / 100));

// S3 group FC, slice FC1 (docs/inventory/drafts/finance-date-fix-fc1.md): «TARİXİ DÜZƏLT» in the record detail works on
// the mock (AN-108): date input, «Tarixi saxla», the lock and payment lines from the detail's `dateFix` figures, the save
// and its toast (owner Q371 a), writers only and not under «Bütün bağlar» (Q372 a).
const t = i18n.t.bind(i18n);

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-10-30T09:00:00Z'), toFake: ['Date'] });
});
afterEach(() => {
  vi.useRealTimers();
});

const DETAIL = t('finance.expenseDetail.title', { docNo: 'MS-002', name: 'Qablaşdırma' });
const save = () => t('finance.expenseDetail.editSave');
const lockLine = (date: string) => t('finance.expenseDetail.editLocked', { date });
const payLine = (date: string) => t('finance.expenseDetail.editAfterPayment', { date });

async function openDetail(email = 'sahib@shoomla.az', docNo = 'MS-002') {
  signInAs(email);
  const view = renderApp(`${MODULE_PATHS.finance}?tab=opex`);
  await screen.findByRole('heading', { name: t('finance.expenses.allGroup') });
  // A reader's one list pages at 25 rows: search the record first.
  await view.user.type(
    screen.getByRole('textbox', { name: t('finance.expenses.searchLabel') }),
    docNo,
  );
  await view.user.click(
    (await screen.findAllByRole('button', { name: t('finance.expenses.viewOf', { docNo }) }))[0]!,
  );
  const dialog = within(await screen.findByRole('dialog', { name: new RegExp(`^${docNo} · `) }));
  await dialog.findByText(t('finance.expenseDetail.party'));
  return { ...view, dialog };
}
const dateInput = (dialog: Pick<typeof screen, 'getByLabelText'>) =>
  dialog.getByLabelText(t('finance.expenseDetail.editTitle'));
const typeDate = (input: HTMLElement, value: string) =>
  fireEvent.change(input, { target: { value } });

/** An outgoing payment that names MS-002 (the record's earliest targeted payment). */
async function payMs002(businessDate: string) {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  await financeApi.createPayment({
    farmId: 'f1',
    partyId: 'pty-s-03',
    direction: 'OUT',
    amount: 20_000,
    businessDate,
    targets: [{ eventId: 'ev-ms-002' }],
    assignedById: 'emp-f1-1',
    paidById: 'emp-f1-2',
    clientUuid: crypto.randomUUID(),
  });
  cleanup();
}

test('B-1, B-2, B-3, B-22: the input starts at the record date; no «Tarixi saxla» untouched, after Tab, same date, empty', async () => {
  const { dialog, user } = await openDetail();
  const input = dateInput(dialog);
  expect(input).toBeEnabled();
  expect(input).toHaveValue('2026-09-15');
  expect(dialog.queryByRole('button', { name: save() })).toBeNull();
  // The «Tezliklə» wrapper is gone.
  expect(dialog.queryByText(t('common.soon'))).toBeNull();
  input.focus();
  await user.tab();
  expect(dialog.queryByRole('button', { name: save() })).toBeNull();
  typeDate(input, '2026-09-15');
  expect(dialog.queryByRole('button', { name: save() })).toBeNull();
  typeDate(input, '');
  expect(dialog.queryByRole('button', { name: save() })).toBeNull();
  typeDate(input, '2026-09-20');
  expect(dialog.getByRole('button', { name: save() })).toBeEnabled();
});

test('B-4, B-5, B-6: the payment line from `dateFix.latestAllowed`; the payment day and an earlier day are ok', async () => {
  await payMs002('2026-10-20');
  const { dialog } = await openDetail();
  const input = dateInput(dialog);
  typeDate(input, '2026-10-20');
  expect(dialog.getByRole('button', { name: save() })).toBeEnabled();
  expect(dialog.queryByText(payLine('20.10.2026'))).toBeNull();
  typeDate(input, '2026-10-21');
  expect(dialog.getByText(payLine('20.10.2026'))).toBeVisible();
  // The grey button is a disabled one (app rule), not the prototype's pointer that does nothing.
  expect(dialog.getByRole('button', { name: save() })).toBeDisabled();
  typeDate(input, '2026-09-01');
  expect(dialog.queryByText(payLine('20.10.2026'))).toBeNull();
  expect(dialog.getByRole('button', { name: save() })).toBeEnabled();
});

test('B-7: no targeted payment and a far future day: no refusal (no future check)', async () => {
  const { dialog } = await openDetail();
  typeDate(dateInput(dialog), '2099-01-01');
  expect(dialog.getByRole('button', { name: save() })).toBeEnabled();
});

test('B-8, B-11: the stored date is locked: the lock line for any new day, before the payment line', async () => {
  await payMs002('2026-10-20');
  FARM_SETTINGS.f1 = { ...FARM_SETTINGS.f1!, lockDate: '2026-09-20' };
  const { dialog } = await openDetail();
  const input = dateInput(dialog);
  typeDate(input, '2026-09-25');
  expect(dialog.getByText(lockLine('20.09.2026'))).toBeVisible();
  expect(dialog.getByRole('button', { name: save() })).toBeDisabled();
  typeDate(input, '2026-10-25');
  expect(dialog.getByText(lockLine('20.09.2026'))).toBeVisible();
  expect(dialog.queryByText(payLine('20.10.2026'))).toBeNull();
});

test('B-8 after a lock set in the session: the reopened detail reads the new lock (live run 2026-11-19)', async () => {
  const { dialog, user } = await openDetail();
  await user.click(dialog.getAllByRole('button', { name: t('common.actions.close') }).at(-1)!);
  await waitFor(() => expect(screen.queryByRole('dialog', { name: DETAIL })).toBeNull());
  await user.click(screen.getByTitle(t('finance.lockTitle')));
  const lock = within(await screen.findByRole('dialog', { name: t('finance.lockDialog.title') }));
  fireEvent.change(await lock.findByLabelText(t('finance.lockDialog.date')), {
    target: { value: '2026-09-20' },
  });
  await user.click(lock.getByRole('button', { name: t('finance.lockDialog.save') }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog', { name: t('finance.lockDialog.title') })).toBeNull(),
  );
  await user.click(
    screen.getAllByRole('button', { name: t('finance.expenses.viewOf', { docNo: 'MS-002' }) })[0]!,
  );
  const again = within(await screen.findByRole('dialog', { name: DETAIL }));
  typeDate(await again.findByLabelText(t('finance.expenseDetail.editTitle')), '2026-10-01');
  expect(await again.findByText(lockLine('20.09.2026'))).toBeVisible();
});

test('B-9, B-10: the new date on the lock day is refused, the day after is ok', async () => {
  FARM_SETTINGS.f1 = { ...FARM_SETTINGS.f1!, lockDate: '2026-09-10' };
  const { dialog } = await openDetail();
  const input = dateInput(dialog);
  typeDate(input, '2026-09-10');
  expect(dialog.getByText(lockLine('10.09.2026'))).toBeVisible();
  expect(dialog.getByRole('button', { name: save() })).toBeDisabled();
  typeDate(input, '2026-09-11');
  expect(dialog.queryByText(lockLine('10.09.2026'))).toBeNull();
  expect(dialog.getByRole('button', { name: save() })).toBeEnabled();
});

test('B-12, B-13, B-16, D-17: one PATCH on a double click, one toast, the detail and the Məsrəf row show the new date', async () => {
  const patches = recordRequests('PATCH', /\/v1\/finance\/events\/ev-ms-002\/business-date$/);
  const { dialog, user } = await openDetail();
  typeDate(dateInput(dialog), '2026-10-01');
  await slowDoubleClick(dialog.getByRole('button', { name: save() }));
  expect(
    await screen.findByText(t('finance.expenseDetail.editDone', { date: '01.10.2026' })),
  ).toBeVisible();
  expect(patches).toHaveLength(1);
  // Owner Q371 a: no second «Yadda saxlanıldı».
  expect(screen.queryByText('Yadda saxlanıldı')).toBeNull();
  // The modal stays open, the date line and the input follow, the button is gone.
  await waitFor(() => expect(dialog.getByText(/^01\.10\.2026 · Elçin Şəfa$/)).toBeVisible());
  expect(dateInput(dialog)).toHaveValue('2026-10-01');
  expect(dialog.queryByRole('button', { name: save() })).toBeNull();
  // «Bağla» and reopen: the stored date.
  await user.click(dialog.getAllByRole('button', { name: t('common.actions.close') }).at(-1)!);
  await waitFor(() => expect(screen.queryByRole('dialog', { name: DETAIL })).toBeNull());
  const row = screen.getAllByText('Box Pak MMC · MS-002')[0]!.closest('tr')!;
  expect(within(row).getByText('01.10.2026')).toBeVisible();
  await user.click(
    within(row).getByRole('button', { name: t('finance.expenses.viewOf', { docNo: 'MS-002' }) }),
  );
  const again = within(await screen.findByRole('dialog', { name: DETAIL }));
  expect(await again.findByLabelText(t('finance.expenseDetail.editTitle'))).toHaveValue(
    '2026-10-01',
  );
});

// FINAL-2026-12 FF-g-6 (docs/inventory/drafts/ff-frontend-fixes.md FF-g6): a finance write names the record's farm.
test('FF-g-6: the date fix PATCH body carries the record farm', async () => {
  const bodies: Promise<unknown>[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === 'PATCH' && request.url.endsWith('/business-date'))
      bodies.push(request.clone().json());
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  const { dialog, user } = await openDetail();
  typeDate(dateInput(dialog), '2026-10-01');
  await user.click(dialog.getByRole('button', { name: save() }));
  await waitFor(() => expect(bodies).toHaveLength(1));
  expect(await bodies[0]).toEqual({ farmId: 'f1', businessDate: '2026-10-01' });
});

test('B-14: a refused save (423 R-52) shows the lock toast, keeps the draft and the button', async () => {
  server.use(
    http.patch(`${env.apiBaseUrl}/v1/finance/events/:id/business-date`, () =>
      apiError(423, 'LOCKED', 'Period is locked', {
        rule: 'R-52',
        details: {
          farmId: 'f1',
          lockDate: '2026-10-05',
          field: 'businessDate',
          date: '2026-10-01',
        },
      }),
    ),
  );
  const { dialog, user } = await openDetail();
  typeDate(dateInput(dialog), '2026-10-01');
  await user.click(dialog.getByRole('button', { name: save() }));
  expect(
    await screen.findByText(
      t('common.errors.periodLocked', { farm: 'Quba Bağı', date: '05.10.2026' }),
    ),
  ).toBeVisible();
  expect(dateInput(dialog)).toHaveValue('2026-10-01');
  expect(dialog.getByRole('button', { name: save() })).toBeEnabled();
});

test('B-14: a payment written meanwhile: the 422 names its date, the refetched detail shows the payment line', async () => {
  const { dialog, user } = await openDetail();
  configureApiAuth(createSessionBridge(() => undefined));
  await financeApi.createPayment({
    farmId: 'f1',
    partyId: 'pty-s-03',
    direction: 'OUT',
    amount: 20_000,
    businessDate: '2026-10-20',
    targets: [{ eventId: 'ev-ms-002' }],
    assignedById: 'emp-f1-1',
    paidById: 'emp-f1-2',
    clientUuid: crypto.randomUUID(),
  });
  typeDate(dateInput(dialog), '2026-10-25');
  await user.click(dialog.getByRole('button', { name: save() }));
  // The toast and the refetched line under the input.
  await waitFor(() => expect(screen.getAllByText(payLine('20.10.2026'))).toHaveLength(2));
  expect(dialog.getByRole('button', { name: save() })).toBeDisabled();
  expect(dateInput(dialog)).toHaveValue('2026-10-25');
});

test('B-17, B-18: a void record shows the no-edit text; a wage row has the box', async () => {
  const { dialog } = await openDetail('sahib@shoomla.az', 'MS-006');
  expect(dialog.getByText(t('finance.expenseDetail.noEdit'))).toBeVisible();
  expect(dialog.queryByLabelText(t('finance.expenseDetail.editTitle'))).toBeNull();
  cleanup();
  const labour = (await openDetail('sahib@shoomla.az', 'MS-021')).dialog;
  expect(dateInput(labour)).toBeEnabled();
});

test('B-19: Mühasib has the box', async () => {
  const { dialog } = await openDetail('muhasib@shoomla.az');
  expect(dateInput(dialog)).toBeEnabled();
});

// Closeout BG6 G-47: the prototype card always has the box or the no-edit note (P:16090-16091), so a role without
// the box gets the note.
test('B-20 (Q372 a; BG6 G-47): Baxış and Menecer have no box but the no-edit text', async () => {
  for (const email of ['baxis@shoomla.az', 'menecer@shoomla.az']) {
    const { dialog } = await openDetail(email);
    expect(dialog.queryByText(t('finance.expenseDetail.editTitle'))).toBeNull();
    expect(dialog.getByText(t('finance.expenseDetail.noEdit'))).toBeVisible();
    cleanup();
  }
});

test('B-21 (Q372 a, OQ-2 c; BG6 G-47): «Bütün bağlar» shows no box but the no-edit text', async () => {
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  const { dialog } = await openDetail();
  expect(dialog.queryByText(t('finance.expenseDetail.editTitle'))).toBeNull();
  expect(dialog.getByText(t('finance.expenseDetail.noEdit'))).toBeVisible();
});

// The mock's rules (AN-108 extension): the backend decides; these pin what the frontend relies on.
describe('mock PATCH /v1/finance/events/{id}/business-date', () => {
  const as = (email: string) => {
    signInAs(email);
    configureApiAuth(createSessionBridge(() => undefined));
  };

  test('dateFix figures: the farm lock and the earliest outgoing payment; null on a void record and a purchase', async () => {
    as('sahib@shoomla.az');
    FARM_SETTINGS.f1 = { ...FARM_SETTINGS.f1!, lockDate: '2026-08-31' };
    await financeApi.createPayment({
      farmId: 'f1',
      partyId: 'pty-s-03',
      direction: 'OUT',
      amount: 10_000,
      businessDate: '2026-10-22',
      targets: [{ eventId: 'ev-ms-002' }],
      assignedById: 'emp-f1-1',
      paidById: 'emp-f1-2',
      clientUuid: crypto.randomUUID(),
    });
    await financeApi.createPayment({
      farmId: 'f1',
      partyId: 'pty-s-03',
      direction: 'OUT',
      amount: 10_000,
      businessDate: '2026-10-20',
      targets: [{ eventId: 'ev-ms-002' }],
      assignedById: 'emp-f1-1',
      paidById: 'emp-f1-2',
      clientUuid: crypto.randomUUID(),
    });
    expect((await financeApi.expenseDetail('ev-ms-002', 'f1')).dateFix).toEqual({
      lockedThrough: '2026-08-31',
      latestAllowed: '2026-10-20',
    });
    expect((await financeApi.expenseDetail('ev-ms-006', 'f1')).dateFix).toBeNull();
    const empty = { q: '', from: '', to: '', parcelId: '', categoryId: '', state: '' } as never;
    const rows = await expensesOf('f1', 'EXPENSE', 'ALL', empty, 200);
    const purchase = rows.items.find((row) => row.source === 'PURCHASE')!;
    expect((await financeApi.expenseDetail(purchase.id, 'f1')).dateFix).toBeNull();
    // A sale takes the box; its incoming payments set no limit (`fdMinPay` reads outgoing ones, P:16095).
    const sale = db.financeEvents.find((item) => item.docNo === 'GS-001')!;
    expect((await financeApi.expenseDetail(sale.id, 'f1')).dateFix).toEqual({
      lockedThrough: '2026-08-31',
      latestAllowed: null,
    });
  });

  test('refusals: 403 for a reader, 423 R-52 on the old or the new date, 422 after the payment, 422 on a void record', async () => {
    as('baxis@shoomla.az');
    await expect(
      financeApi.setBusinessDate('ev-ms-002', { farmId: 'f1', businessDate: '2026-10-01' }),
    ).rejects.toMatchObject({
      status: 403,
    });
    as('sahib@shoomla.az');
    FARM_SETTINGS.f1 = { ...FARM_SETTINGS.f1!, lockDate: '2026-09-20' };
    await expect(
      financeApi.setBusinessDate('ev-ms-002', { farmId: 'f1', businessDate: '2026-10-01' }),
    ).rejects.toMatchObject({
      status: 423,
      code: 'LOCKED',
      rule: 'R-52',
      details: { lockDate: '2026-09-20', date: '2026-09-15' },
    });
    FARM_SETTINGS.f1 = { ...FARM_SETTINGS.f1, lockDate: '2026-09-10' };
    await expect(
      financeApi.setBusinessDate('ev-ms-002', { farmId: 'f1', businessDate: '2026-09-10' }),
    ).rejects.toMatchObject({
      status: 423,
      details: { date: '2026-09-10' },
    });
    FARM_SETTINGS.f1 = { ...FARM_SETTINGS.f1, lockDate: null };
    await financeApi.createPayment({
      farmId: 'f1',
      partyId: 'pty-s-03',
      direction: 'OUT',
      amount: 10_000,
      businessDate: '2026-10-20',
      targets: [{ eventId: 'ev-ms-002' }],
      assignedById: 'emp-f1-1',
      paidById: 'emp-f1-2',
      clientUuid: crypto.randomUUID(),
    });
    await expect(
      financeApi.setBusinessDate('ev-ms-002', { farmId: 'f1', businessDate: '2026-10-21' }),
    ).rejects.toMatchObject({
      status: 422,
      code: 'VALIDATION',
      rule: 'date-after-payment',
      details: { paymentDate: '2026-10-20' },
    });
    await expect(
      financeApi.setBusinessDate('ev-ms-006', { farmId: 'f1', businessDate: '2026-10-01' }),
    ).rejects.toMatchObject({
      status: 422,
      rule: 'no-date-fix',
    });
    await expect(
      financeApi.setBusinessDate('ev-ms-002', { farmId: 'f1', businessDate: '2026-13-45' }),
    ).rejects.toMatchObject({
      status: 422,
      code: 'VALIDATION',
    });
    expect(db.financeEvents.find((item) => item.id === 'ev-ms-002')?.businessDate).toBe(
      '2026-09-15',
    );
  });

  test('a wage record moves its own date: the Məsrəf row and Maya follow, the work line keeps its day', async () => {
    as('sahib@shoomla.az');
    const empty = { q: '', from: '', to: '', parcelId: '', categoryId: '', state: '' } as never;
    const before = await expensesOf('f1', 'EXPENSE', 'ALL', empty, 200);
    const wage = before.items.find((row) => row.docNo === 'MS-021')!;
    const entry = db.workEntries.find((item) => item.id === wage.id)!;
    const workDay = entry.businessDate;
    const answer = await financeApi.setBusinessDate(wage.id, {
      farmId: 'f1',
      businessDate: '2026-10-02',
    });
    expect(answer.businessDate).toBe('2026-10-02');
    const after = await expensesOf('f1', 'EXPENSE', 'ALL', empty, 200);
    expect(after.items.find((row) => row.id === wage.id)?.businessDate).toBe('2026-10-02');
    expect(entry.businessDate).toBe(workDay);
    // A driver-pay record (its own id) in the Maya explain list.
    const driver = after.items.find((row) => row.docNo === 'MS-060')!;
    await financeApi.setBusinessDate(driver.id, { farmId: 'f1', businessDate: '2026-10-03' });
    const none = { parcelId: '', varietyId: '', type: '', q: '', categoryId: '' } as const;
    const explain = await explainRecords('f1', none);
    expect(explain.records.find((record) => record.docNo === 'MS-060')?.businessDate).toBe(
      '2026-10-03',
    );
  });

  // FC pre-gate reader check (fcx-date wage, 2026-11-19): the fix is the record's own, its void twin keeps its day.
  test('a wage record date fix leaves its void twin MS-061 on the work day', async () => {
    as('sahib@shoomla.az');
    const empty = { q: '', from: '', to: '', parcelId: '', categoryId: '', state: '' } as never;
    const before = await expensesOf('f1', 'EXPENSE', 'ALL', empty, 200);
    const wage = before.items.find((row) => row.docNo === 'MS-037')!;
    await financeApi.setBusinessDate(wage.id, { farmId: 'f1', businessDate: '2026-10-01' });
    const after = await expensesOf('f1', 'EXPENSE', 'ALL', empty, 200);
    expect(after.items.find((row) => row.docNo === 'MS-037')?.businessDate).toBe('2026-10-01');
    expect(after.items.find((row) => row.docNo === 'MS-061')?.businessDate).toBe('2026-10-18');
  });

  // The wage's pay day follows the record date (`paySchedDueOf(r.date, …)`, P:9248), not the work line's day.
  test('a wage record date fix moves its due day: the crew balance is late from the new date', async () => {
    as('sahib@shoomla.az');
    const crew = async () =>
      (await financeApi.balances('f1', 'PAYABLE')).find((row) => row.partyId === 'wc-f1-qonaqkend');
    // «Qonaqkənddən» pays on Mondays and Fridays (its own schedule, AN-254; dated as BE `wage_due_on_category`, AM1):
    // MS-037 (Sİ-017, Sunday 18.10) and Sİ-018 (Monday 19.10) are due Monday 19.10, 11 days late on 30.10.
    expect((await crew())?.overdueDays).toBe(11);
    const empty = { q: '', from: '', to: '', parcelId: '', categoryId: '', state: '' } as never;
    const rows = await expensesOf('f1', 'EXPENSE', 'ALL', empty, 200);
    const wage = rows.items.find((row) => row.docNo === 'MS-037')!;
    await financeApi.setBusinessDate(wage.id, { farmId: 'f1', businessDate: '2026-10-01' });
    // Its own schedule: Thursday 01.10 is due Friday 02.10, 28 days late.
    expect((await crew())?.overdueDays).toBe(28);
  });
});
