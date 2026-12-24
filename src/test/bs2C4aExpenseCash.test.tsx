// Backend sync, slice C4a (docs/backend/sync-2026-12/c4.md, rows 1-29): expenses, capital, the kassa, the date fix on the
// finished backend's answers. A «blind» reader is a role whose money switch is off: the backend leaves the money keys out.
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { createSessionBridge } from '@/features/auth';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { financeApi } from '@/features/finance/api/financeApi';
import { recordDetail } from '@/features/finance/recordRows';
import { db } from '@/mocks/db';
import { roleMatrixOf } from '@/mocks/roles';
import { configureApiAuth } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const MUHASIB = 'muhasib@shoomla.az';
/** The page's text as the queries read it: no hard spaces. */
const plain = (text: string) => text.replace(/\s/g, ' ');
const RETRY = () => screen.queryByRole('button', { name: t('common.actions.retry') });
const NAMES = {
  storedCategories: new Map<string, string>(),
  categories: new Map<string, string>(),
  parties: new Map(),
  persons: new Map<string, string>(),
  varieties: new Map<string, string>(),
};

/** The Mühasib of f1 without «Pul məbləğlərini görür»; their finance stays FULL. */
function blindAccountant() {
  const row = roleMatrixOf('f1').find((item) => item.role === 'ACCOUNTANT')!;
  row.modules.finance = 'FULL';
  row.toggles = row.toggles.map((item) =>
    item.key === 'SEE_MONEY' ? { ...item, on: false } : item,
  );
}
function sent(method: string, path: RegExp) {
  const calls: { url: URL; body: Promise<unknown> }[] = [];
  server.events.on('request:start', ({ request }) => {
    const url = new URL(request.url);
    if (request.method === method && path.test(url.pathname))
      calls.push({ url, body: method === 'GET' ? Promise.resolve(null) : request.clone().json() });
  });
  return calls;
}
const refuse = (path: string, status: number, error: object, method: 'post' | 'patch' = 'post') =>
  server.use(
    http[method](`${v1}${path}`, () =>
      HttpResponse.json({ error: { message: 'refused', requestId: 'r', ...error } }, { status }),
    ),
  );
afterEach(() => server.events.removeAllListeners('request:start'));

function open(tab: string, email = SAHIB) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  return renderApp(`${MODULE_PATHS.finance}?tab=${tab}`);
}
/** Direct calls to the mock as this user. */
function as(email: string) {
  signInAs(email);
  configureApiAuth(createSessionBridge(() => undefined));
}
async function openForm(tab: 'opex' | 'capex' | 'cash', title: string, email = SAHIB) {
  const { user } = open(tab, email);
  await user.click(await screen.findByRole('button', { name: t(`finance.tabs.${tab}.action`) }));
  const form = within(await screen.findByRole('dialog', { name: title }));
  const pick = async (label: RegExp, option: RegExp | string) => {
    const box = form.getByRole('combobox', { name: label });
    await user.click(box);
    await user.click(await within(box.parentElement!).findByRole('option', { name: option }));
  };
  const type = (label: RegExp, text: string) =>
    user.type(form.getByRole('textbox', { name: label }), text);
  return { user, form, pick, type };
}
const openExpense = async (email = SAHIB) => {
  const view = await openForm('opex', t('finance.expenseForm.title'), email);
  const save = () => view.form.getByRole('button', { name: t('finance.expenseForm.save') });
  return { ...view, save };
};
const openCash = async (email = SAHIB) => {
  const view = await openForm('cash', t('finance.cashOp.title'), email);
  const save = () => view.form.getByRole('button', { name: t('finance.cashOp.save') });
  return { ...view, save };
};
const ORDERED = new RegExp(`^${t('finance.cashOp.assignedBy')}`);
const PAID_BY = new RegExp(`^${t('finance.payment.paidBy')}`);
const RECEIVED = new RegExp(`^${t('finance.payment.receivedBy')}`);
const AMOUNT = /^Məbləğ/;

describe('1: a saved operation without its money is saved, not an error', () => {
  test('cash in by a writer without the money: one POST, the toast, the drawer closes', async () => {
    blindAccountant();
    const posts = sent('POST', /\/cash-operations$/);
    const cash = await openCash(MUHASIB);
    expect(
      within(cash.form.getByRole('combobox', { name: t('finance.cashOp.kind') }))
        .getAllByRole('option')
        .map((item) => item.getAttribute('value')),
    ).toEqual(['CASH_IN']);
    await cash.type(AMOUNT, '12');
    await cash.pick(RECEIVED, /^Elşən Quliyev/);
    await waitFor(() => expect(cash.save()).toBeEnabled());
    await cash.user.click(cash.save());
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: t('finance.cashOp.title') })).toBeNull(),
    );
    expect(posts).toHaveLength(1);
    expect(db.cashOperations.at(-1)).toMatchObject({ op: 'CASH_IN', amount: 1200 });
  });

  test('an opening balance: its write, its list and its void parse without the amount', async () => {
    blindAccountant();
    as(MUHASIB);
    const party = db.parties.find((item) => item.farmId === 'f1' && item.type === 'SUPPLIER')!;
    db.openingBalances = [];
    const row = await financeApi.createOpeningBalance({
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      partyId: party.id,
      direction: 'PAYABLE',
      amount: 5000,
      businessDate: '2026-10-01',
    });
    expect(row.amount).toBeNull();
    const voided = await financeApi.cancelOpeningBalance(row.id, { farmId: 'f1', reason: 'səhv' });
    expect(voided.status).toBe('VOID');
  });
});

describe('2: a fuel purchase is voided from its expense row', () => {
  function fuelPurchase() {
    const move = db.fuelMoves.find((item) => item.kind === 'PURCHASE' && item.farmId === 'f1')!;
    move.status = 'CONFIRMED';
    db.fuelTakes = db.fuelTakes.filter((take) => take.batchMoveId !== move.id);
    const base = db.financeEvents.find((item) => item.farmId === 'f1' && item.kind === 'EXPENSE')!;
    db.financeEvents = [
      {
        ...base,
        id: `ev-fuel-${move.id}`,
        docNo: 'YN-C4A',
        payment: 'PAID',
        status: 'CONFIRMED',
        voidReason: null,
        purchaseLotId: null,
        shipmentIds: null,
        lotIds: null,
      },
      ...db.financeEvents.filter((item) => item.id !== `ev-fuel-${move.id}`),
    ];
    return move;
  }
  const VOID = { name: t('finance.expenses.voidOf', { docNo: 'YN-C4A' }) };
  async function voidIt() {
    const { user } = open('opex');
    const [button] = await screen.findAllByRole('button', VOID);
    await user.click(button!);
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.voidPayment.title') }),
    );
    await user.type(dialog.getByRole('textbox'), 'səhv çən');
    await user.click(dialog.getByRole('button', { name: t('finance.voidPayment.confirm') }));
  }

  test('the Sahib: `/fuel-moves/{id}/void`, never `/purchases/{id}/void`', async () => {
    const move = fuelPurchase();
    const posts = sent('POST', /\/(cancel|void)$/);
    await voidIt();
    await waitFor(() => expect(move.status).toBe('VOID'));
    expect(posts.map((call) => call.url.pathname)).toEqual([
      `${new URL(v1).pathname}/fuel-moves/${move.id}/void`,
    ]);
    expect(await posts[0]!.body).toEqual({ farmId: 'f1', reason: 'səhv çən' });
  });

  // BE farm-cells.ts:197: the void of fuel follows «Texnika», not the Sahib alone (code review BS4, E7).
  test.each([
    ['FULL', 1],
    ['VIEW', 0],
  ] as const)('the Mühasib with «Texnika» at %s: %i void button', async (level, count) => {
    fuelPurchase();
    roleMatrixOf('f1').find((item) => item.role === 'ACCOUNTANT')!.modules.machinery = level;
    open('opex', MUHASIB);
    expect(await screen.findAllByText(/YN-C4A/)).not.toHaveLength(0);
    await waitFor(() => expect(screen.queryAllByRole('button', VOID)).toHaveLength(count));
  });

  test('fuel already used stays, and the dialog says why', async () => {
    const move = fuelPurchase();
    refuse(`/fuel-moves/${move.id}/void`, 423, { code: 'LOCKED', rule: 'R-13' });
    await voidIt();
    expect(await screen.findByText(t('finance.voidExpense.fuelBlock'))).toBeVisible();
  });

  test('the Mühasib has no × on it', async () => {
    fuelPurchase();
    open('opex', MUHASIB);
    await screen.findAllByRole('button', {
      name: t('finance.expenses.viewOf', { docNo: 'YN-C4A' }),
    });
    expect(screen.queryByRole('button', VOID)).toBeNull();
  });
});

describe('3: the record card reads the bare detail', () => {
  test('the state of a debt comes from what is paid and left', async () => {
    as(SAHIB);
    const debt = db.financeEvents.find(
      (item) =>
        item.farmId === 'f1' &&
        item.kind === 'EXPENSE' &&
        item.payment === 'OWED' &&
        item.status === 'CONFIRMED',
    )!;
    const raw = await financeApi.expenseDetail(debt.id, 'f1');
    expect(raw).not.toHaveProperty('state');
    const state = (paid: number, remaining: number) =>
      recordDetail({ ...raw, paid, remaining }, NAMES, 'Quba Bağı').state;
    expect([state(0, 900), state(300, 600), state(900, 0)]).toEqual(['OWED', 'PARTIAL', 'SETTLED']);
  });

  test('the source comes from `sourceModule`: fuel, tara and a lot are purchases', async () => {
    as(SAHIB);
    const event = db.financeEvents.find((item) => item.farmId === 'f1' && item.kind === 'EXPENSE')!;
    const raw = await financeApi.expenseDetail(event.id, 'f1');
    const of = (sourceModule: string | null) =>
      recordDetail({ ...raw, sourceModule, salaryMonth: null }, NAMES, 'Quba Bağı');
    expect(['fuel', 'tara', 'lot', 'field-work'].map((item) => of(item).source)).toEqual([
      'PURCHASE',
      'PURCHASE',
      'PURCHASE',
      'FIELD_WORK',
    ]);
    expect([of('fuel').fuelStock, of('lot').fuelStock]).toEqual([true, false]);
  });
});

describe('4: hidden money, refusals and the late date', () => {
  test('the kassa, expense and capital cards of a blind reader are «—» with no error', async () => {
    blindAccountant();
    const summary = sent('GET', /\/finance\/summary$/);
    open('cash', MUHASIB);
    expect(
      await screen.findByText(t('finance.cash.balanceOf', { farm: 'Quba Bağı' })),
    ).toBeVisible();
    expect(screen.queryByRole('button', { name: t('finance.cash.count') })).toBeNull();
    expect(RETRY()).toBeNull();
    cleanup();
    open('opex', MUHASIB);
    expect(await screen.findByRole('heading', { name: t('finance.expenses.total') })).toBeVisible();
    await screen.findByRole('heading', { name: t('finance.expenses.allGroup') });
    expect(summary).toHaveLength(0);
    expect(RETRY()).toBeNull();
    cleanup();
    open('capex', MUHASIB);
    expect(await screen.findByRole('heading', { name: t('finance.capex.recorded') })).toBeVisible();
    expect(screen.queryByText(t('finance.capex.initialEmpty'))).toBeNull();
    expect(RETRY()).toBeNull();
  });

  test('an expense of a blind writer: a debt or an old record, saved with its total hidden', async () => {
    blindAccountant();
    const posts = sent('POST', /\/finance\/events$/);
    const expense = await openExpense(MUHASIB);
    expect(
      expense.form.queryByRole('button', { name: t('finance.expenseForm.pay.PAID') }),
    ).toBeNull();
    await expense.user.click(
      expense.form.getByRole('button', { name: t('finance.expenseForm.pay.RETRO') }),
    );
    await expense.type(AMOUNT, '30');
    await waitFor(() => expect(expense.save()).toBeEnabled());
    await expense.user.click(expense.save());
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(await posts[0]!.body).toMatchObject({ payment: 'RETRO', amount: 3000 });
  });

  test('a refused preview shuts the save and says why; a server error leaves it open', async () => {
    const expense = await openExpense();
    await expense.type(AMOUNT, '30');
    await expense.pick(ORDERED, /^Elşən Quliyev/);
    await expense.pick(PAID_BY, /^Elşən Quliyev/);
    await waitFor(() => expect(expense.save()).toBeEnabled());
    refuse('/finance/events/preview', 422, {
      code: 'VALIDATION',
      rule: '3.0.9-3',
      details: { today: '2026-10-30' },
    });
    await expense.type(AMOUNT, '1');
    expect(await expense.form.findByText(t('finance.payment.errors.futureDate'))).toBeVisible();
    expect(expense.save()).toBeDisabled();
    refuse('/finance/events/preview', 500, { code: 'INTERNAL' });
    await expense.type(AMOUNT, '1');
    await waitFor(() => expect(expense.save()).toBeEnabled());
  });

  test('a past day short of cash: the preview says which balance, the save says which day', async () => {
    const expense = await openExpense();
    await expense.pick(ORDERED, /^Elşən Quliyev/);
    await expense.pick(PAID_BY, /^Elşən Quliyev/);
    await expense.type(AMOUNT, '30');
    await waitFor(() => expect(expense.save()).toBeEnabled());
    refuse('/finance/events', 409, {
      code: 'HARD_CAP_RETRO',
      rule: 'R-01',
      details: { farmId: 'f1', day: '2026-10-05', closing: -700, balance: 900, amount: 3000 },
    });
    await expense.user.click(expense.save());
    expect(
      await expense.form.findByText(
        t('finance.payment.errors.retroDay', {
          day: formatDate('2026-10-05'),
          closing: plain(formatMoney(-700)),
        }),
      ),
    ).toBeVisible();
    server.use(
      http.post(`${v1}/finance/events/preview`, () =>
        HttpResponse.json({
          data: {
            total: 30_100,
            cashBalance: 900_000,
            overdraft: { kind: 'PAST_DATE', balance: 2300, shortfall: 27_800 },
            lateSeasons: [],
            lineErrors: [],
            shipments: [],
            lots: [],
          },
        }),
      ),
    );
    await expense.type(AMOUNT, '1');
    expect(
      await expense.form.findByText(
        t('finance.expenseForm.overdraftPast', { amount: plain(formatMoney(2300)) }),
      ),
    ).toBeVisible();
    expect(expense.save()).toBeDisabled();
  });

  test('a date moved into a closed season asks why and sends the reason', async () => {
    const event = db.financeEvents.find(
      (item) =>
        item.farmId === 'f1' &&
        item.kind === 'EXPENSE' &&
        item.payment === 'RETRO' &&
        item.status === 'CONFIRMED',
    )!;
    const patches = sent('PATCH', /\/business-date$/);
    refuse(
      `/finance/events/${event.id}/business-date`,
      422,
      { code: 'VALIDATION', rule: 'R-07f', details: { field: 'lateReason' } },
      'patch',
    );
    const { user } = open('opex');
    await user.type(
      await screen.findByRole('textbox', { name: t('finance.expenses.searchLabel') }),
      event.docNo,
    );
    const [view] = await screen.findAllByRole('button', {
      name: t('finance.expenses.viewOf', { docNo: event.docNo }),
    });
    await user.click(view!);
    const dialog = within(await screen.findByRole('dialog'));
    const date = await waitFor(() => {
      const input = document.querySelector<HTMLInputElement>('[role=dialog] input[type=date]');
      if (!input) throw new Error('no date field yet');
      return input;
    });
    await user.clear(date);
    await user.type(date, '2026-09-02');
    const save = dialog.getByRole('button', { name: t('finance.expenseDetail.editSave') });
    await user.click(save);
    const reason = await dialog.findByRole('textbox', {
      name: new RegExp(t('finance.expenseDetail.editLate').slice(0, 20)),
    });
    expect(save).toBeDisabled();
    await user.type(reason, 'qaimə gec gəldi');
    await user.click(save);
    await waitFor(() => expect(patches).toHaveLength(2));
    expect(await patches[1]!.body).toEqual({
      farmId: 'f1',
      businessDate: '2026-09-02',
      lateReason: 'qaimə gec gəldi',
    });
  });
});

describe('5: limits, the cash list and the links', () => {
  test.each([
    ['opex', 'expenseForm', AMOUNT],
    ['capex', 'capexForm', AMOUNT],
  ] as const)('%s: a system user of the cash list pays (R-53)', async (tab, texts, amount) => {
    as(SAHIB);
    const people = await financeApi.cashPersons('f1', 'OUT');
    const payer = people.users.find(
      (user) => !people.employees.some((employee) => employee.name === user.name),
    )!;
    const posts = sent('POST', /\/finance\/events$/);
    const view = await openForm(tab, t(`finance.${texts}.title`));
    if (tab === 'capex') {
      const box = view.form.getByRole('combobox', {
        name: new RegExp(`^${t('finance.expenseForm.category')}`),
      });
      await view.user.click(box);
      const [first] = await within(box.parentElement!).findAllByRole('option');
      await view.user.click(first!);
    }
    await view.type(amount, '3');
    await view.pick(ORDERED, /^Elşən Quliyev/);
    await view.pick(PAID_BY, new RegExp(`^${payer.name}`));
    const save = view.form.getByRole('button', { name: t(`finance.${texts}.save`) });
    await waitFor(() => expect(save).toBeEnabled());
    await view.user.click(save);
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(await posts[0]!.body).toMatchObject({ paidById: payer.id, payment: 'PAID' });
    await waitFor(() => expect(db.financeEvents[0]?.paidById).toBe(payer.id));
  });
  test('an amount over the limit shuts the save', async () => {
    as(SAHIB);
    const expense = await openExpense();
    await expense.type(AMOUNT, '1000000001');
    expect(await expense.form.findByText(t('validation.overLimit'))).toBeVisible();
    expect(expense.save()).toBeDisabled();
  });

  test('a load cost sends `shipmentIds`, a lot cost `lotIds`, never both', async () => {
    as(SAHIB);
    const bodies = sent('POST', /\/finance\/events$/);
    const spent = db.financeEvents.find((item) => item.farmId === 'f1' && item.kind === 'EXPENSE')!;
    const load = db.financeEvents.find(
      (item) =>
        item.farmId === 'f1' &&
        item.kind === 'INCOME' &&
        item.status === 'CONFIRMED' &&
        (item.quantityGram ?? 0) > 0 &&
        !db.shipmentClosures.has(item.id),
    )!;
    const lot = db.storageLots.find((item) => item.farmId === 'f1' && item.status === 'OPEN')!;
    const body = {
      kind: 'EXPENSE' as const,
      farmId: 'f1',
      businessDate: '2026-10-28',
      categoryId: spent.categoryId,
      amount: 1000,
      payment: 'RETRO' as const,
    };
    await financeApi.createExpense({
      ...body,
      clientUuid: crypto.randomUUID(),
      shipmentIds: [load.id],
    });
    await financeApi.createExpense({ ...body, clientUuid: crypto.randomUUID(), lotIds: [lot.id] });
    expect(await Promise.all(bodies.map((call) => call.body))).toMatchObject([
      { shipmentIds: [load.id] },
      { lotIds: [lot.id] },
    ]);
    expect(db.financeEvents.slice(0, 2).map((item) => [item.shipmentIds, item.lotIds])).toEqual([
      [null, [lot.id]],
      [[load.id], null],
    ]);
  });
});
