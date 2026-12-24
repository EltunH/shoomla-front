import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { addDaysIso, todayIso } from '@/features/field-work/format';
import { wizardErrorOf } from '@/features/land/wizardErrors';
import { purchaseFormSchema, stocktakeFormSchema } from '@/features/materials/schemas';
import { PlantingChecks } from '@/features/plantings/components/PlantingChecks';
import { db } from '@/mocks/db';
import { EMPLOYEES } from '@/mocks/fieldWork';
import { recountAfter } from '@/mocks/handlers/tara';
import { ApiError } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';
import { BASE_TERMS } from './terms';

// Backend main 509b7def (delta from e6c1b287): what the screens must do with the changed answers.

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const refuse = (status: number, code: string, extra: Record<string, unknown>) =>
  HttpResponse.json({ error: { code, message: code, requestId: 'r', ...extra } }, { status });

describe('item 1: the approval names the version it was read from', () => {
  const day = addDaysIso(todayIso(), -1);
  const readAt = `${day}T08:00:00.000Z`;
  const rewrittenAt = `${day}T09:00:00.000Z`;
  const staff = EMPLOYEES.filter((item) => item.farmId === 'f1' && item.active).map(
    (item) => item.id,
  );

  async function openPendingDay() {
    db.attendanceDays = [
      {
        id: 'att-f1-bs7',
        farmId: 'f1',
        day,
        staffIds: staff.slice(0, 1),
        crews: [],
        names: {},
        note: null,
        status: 'PENDING',
        updatedByName: 'Rəşad Hüseynov',
        updatedAt: readAt,
        approvedByName: null,
        approvedAt: null,
      },
    ];
    const bodies: unknown[] = [];
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'POST' && request.url.endsWith('/approve')) {
        void request
          .clone()
          .json()
          .then((body: unknown) => bodies.push(body));
      }
    });
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(MODULE_PATHS.fieldWork);
    await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
    await user.click(screen.getByRole('button', { name: t('fieldWork.tabs.attendance') }));
    await user.click(await screen.findByRole('button', { name: t('fieldWork.attendance.write') }));
    const dialog = await screen.findByRole('dialog', {
      name: t('fieldWork.attendance.dialogTitle'),
    });
    fireEvent.change(within(dialog).getByLabelText(t('fieldWork.attendance.day')), {
      target: { value: day },
    });
    const approve = () =>
      within(dialog).findByRole('button', { name: t('fieldWork.attendance.approve') });
    return { user, dialog, approve, bodies };
  }

  afterEach(() => server.events.removeAllListeners());

  test('«Təsdiqlə» sends the `updatedAt` of the day shown', async () => {
    const { user, approve, bodies } = await openPendingDay();
    await user.click(await approve());
    expect(await screen.findByText(t('fieldWork.attendance.approved'))).toBeInTheDocument();
    await waitFor(() => expect(bodies).toEqual([{ farmId: 'f1', updatedAt: readAt }]));
  });

  test('a day rewritten meanwhile: 409, the fresh day is shown, then it can be approved', async () => {
    const { user, dialog, approve, bodies } = await openPendingDay();
    const summary = (count: number) => t('fieldWork.attendance.summary', { count, heads: '0' });
    expect(await within(dialog).findByText(summary(1))).toBeInTheDocument();
    db.attendanceDays = db.attendanceDays.map((item) => ({
      ...item,
      staffIds: staff.slice(0, 2),
      updatedAt: rewrittenAt,
    }));
    await user.click(await approve());
    expect(await screen.findByText(t('fieldWork.attendance.approveStale'))).toBeInTheDocument();
    expect(db.attendanceDays[0]?.status).toBe('PENDING');
    expect(await within(dialog).findByText(summary(2))).toBeInTheDocument();
    await user.click(await approve());
    await waitFor(() => expect(db.attendanceDays[0]?.status).toBe('CONFIRMED'));
    expect(bodies).toEqual([
      { farmId: 'f1', updatedAt: readAt },
      { farmId: 'f1', updatedAt: rewrittenAt },
    ]);
  });
});

describe('item 3: `carveRefused` of the planting preview', () => {
  test('the refused rows are named and no longer promised as a split', () => {
    const checks = {
      needCount: [],
      same: [],
      sameZeroLive: false,
      rangeBad: false,
      mix: [],
      add: [],
      overCap: [],
      carve: [1, 2, 3],
      carveRefused: [2, 3],
      clip: [],
      capped: false,
    };
    render(
      <PlantingChecks
        checks={checks}
        rowCount={10}
        sortName="Qala"
        inSection
        hasSections
        terms={{ term: 'kvartal', Term: 'Kvartal', term3: 'seksiya', Term3: 'Seksiya' } as never}
      />,
    );
    expect(
      screen.getByText(
        t('plantings.drawer.checks.carveRefused', { rows: '2–3', term3: 'seksiya' }),
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('note')).toHaveLength(1);
  });
});

describe('item 2: a place to be counted again', () => {
  /** A sale's boxes went to the customer, the store was counted after it, then the sale was voided. */
  function voidAfterCount() {
    const move = {
      id: 'TA-901',
      kind: 'gonder' as const,
      typeId: 'tt-f1-box',
      qtyMilli: 5000,
      date: todayIso(),
      from: 'f:f1' as const,
      to: 'p:Bakı Marketləri ASC' as const,
      depozit: null,
      note: '',
      who: '',
      createdAt: new Date().toISOString(),
      saleId: 'ev-gs-001',
    };
    const count = {
      ...move,
      id: 'TA-902',
      kind: 'sayim' as const,
      qtyMilli: -1000,
      to: null,
      saleId: undefined,
    };
    const { saleId: _sale, ...counted } = count;
    const all = [...db.taraMoves, move, counted];
    recountAfter(all, [move]);
    db.taraMoves = [...db.taraMoves, counted];
  }

  test('the place says it, and a count without a difference is written without a reason', async () => {
    voidAfterCount();
    const bodies: Record<string, unknown>[] = [];
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'POST' && request.url.endsWith('/tara-moves/counts'))
        void request
          .clone()
          .json()
          .then((body) => bodies.push(body as Record<string, unknown>));
    });
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(MODULE_PATHS.materials);
    await screen.findByText(t('materials.stock.footNote', BASE_TERMS));
    await user.click(screen.getByRole('button', { name: 'Tara' }));
    // Only the store was counted after the sale, not the customer.
    expect(await screen.findAllByText(t('materials.tara.balance.recount'))).toHaveLength(1);

    await user.click(await screen.findByRole('button', { name: t('materials.tara.count.button') }));
    const form = within(
      await screen.findByRole('dialog', { name: t('materials.tara.count.title') }),
    );
    await user.selectOptions(
      await form.findByRole('combobox', { name: t('materials.tara.count.type') }),
      'tt-f1-box',
    );
    expect(await form.findByText(t('materials.tara.count.recount'))).toBeVisible();
    // 43 in the seed, one missing at the count.
    await user.type(form.getByRole('spinbutton'), '42');
    expect(await form.findByText(t('materials.tara.count.diffZero'))).toBeVisible();
    const save = form.getByRole('button', { name: t('materials.tara.count.save') });
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0]).toMatchObject({ typeId: 'tt-f1-box', countedMilli: 42_000 });
    expect(bodies[0]).not.toHaveProperty('reason');
    await waitFor(() => expect(screen.queryByText(t('materials.tara.balance.recount'))).toBeNull());
    server.events.removeAllListeners();
  });
});

describe('item 5: the limits are said before the request', () => {
  test('a cash operation: the amount and the note', async () => {
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
    await user.click(await screen.findByRole('button', { name: t('finance.tabs.cash.action') }));
    const drawer = within(await screen.findByRole('dialog', { name: t('finance.cashOp.title') }));
    const amount = drawer.getByRole('textbox', {
      name: new RegExp(`^${t('finance.payment.amount').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`),
    });
    await user.type(amount, '1000000000,01');
    expect(await drawer.findByText(t('validation.overLimit'))).toBeVisible();
    await user.clear(amount);
    await user.type(amount, '5');
    expect(drawer.queryByText(t('validation.overLimit'))).toBeNull();
    fireEvent.change(drawer.getByPlaceholderText(t('finance.cashOp.notePlaceholder')), {
      target: { value: 'a'.repeat(201) },
    });
    expect(await drawer.findByText(t('validation.textTooLong'))).toBeVisible();
    expect(drawer.getByRole('button', { name: t('finance.cashOp.save') })).toBeDisabled();
  });

  test('a stocktake and a purchase: at most 1 000 000 000 units', () => {
    const count = (counted: string) =>
      stocktakeFormSchema(0).safeParse({ counted, reason: 'sayıldı' }).success;
    expect(count('1000000000')).toBe(true);
    expect(count('1000000000,001')).toBe(false);
    const purchase = purchaseFormSchema.safeParse({
      materialId: 'm',
      quantity: '1000000000,001',
      price: '',
      kind: 'EXPENSE',
      pay: 'RETRO',
      assignedById: '',
      paidById: '',
      partyId: '',
      dueDate: '',
      advance: '',
      date: todayIso(),
    });
    expect(purchase.error?.issues.map((issue) => issue.message)).toEqual(['validation.overLimit']);
  });
});

describe('items 6 and 7: the sale and its void', () => {
  async function voidSale() {
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(MODULE_PATHS.finance);
    await user.click(
      await screen.findByRole('button', {
        name: t('finance.expenses.voidOf', { docNo: 'GS-001' }),
      }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.voidPayment.title') }),
    );
    await user.type(
      dialog.getByRole('textbox', { name: t('finance.voidPayment.reasonLabel') }),
      'səhv yazılıb',
    );
    const confirm = dialog.getByRole('button', { name: t('finance.voidPayment.confirm') });
    await waitFor(() => expect(confirm).toBeEnabled());
    await user.click(confirm);
  }

  test('a sale from a closed lot names the lot to reopen', async () => {
    const lot = db.storageLots[0]!;
    lot.status = 'CLOSED';
    db.financeEvents.find((item) => item.docNo === 'GS-001')!.lotTake = [
      { lotId: lot.id, varietyName: 'Gala', quantityGram: 1000 },
    ];
    await voidSale();
    expect(
      await screen.findByText(t('finance.voidExpense.lotClosedNamed', { docNo: lot.docNo })),
    ).toBeVisible();
  });

  test('a sale whose tara came back says how many to send again', async () => {
    server.use(
      http.post(`${v1}/finance/events/:id/cancel`, () =>
        refuse(409, 'STOCK_INSUFFICIENT', {
          rule: '3.7.5-tara-stock',
          details: { field: 'taraLines', typeId: 'tt-f1-box', partyId: 'p', shortMilli: 3000 },
        }),
      ),
    );
    await voidSale();
    expect(
      await screen.findByText(t('finance.voidExpense.taraShort', { count: '3' as never })),
    ).toBeVisible();
  });

  test('own lots of two seasons: the preview’s refusal is told in words', async () => {
    server.use(
      http.post(`${v1}/finance/sales/preview`, () =>
        refuse(422, 'VALIDATION', { rule: '3.8.5-season', details: { field: 'lotTakes' } }),
      ),
    );
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(MODULE_PATHS.finance);
    await screen.findByText(t('finance.income.summaryTitle'));
    await user.click(screen.getByRole('button', { name: t('finance.tabs.income.action') }));
    const drawer = within(
      await screen.findByRole('dialog', { name: t('finance.incomeForm.title') }),
    );
    expect(await drawer.findByText(t('finance.incomeForm.errors.lotSeason'))).toBeVisible();
  });
});

test('item 7: a smaller kvartal that would drop a planting its works name says so on the rows step', () => {
  const error = new ApiError({
    status: 422,
    code: 'VALIDATION',
    message: 'x',
    rule: '3.5.5-work',
    details: { workEntryCount: 2 },
  });
  expect(wizardErrorOf(error)).toEqual({
    kind: 'step',
    step: 1,
    messageKey: 'land.errors.rowsWork',
  });
});
