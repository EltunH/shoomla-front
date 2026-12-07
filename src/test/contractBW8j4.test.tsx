// Group BW8j, sub-slice BW8j4 (docs/inventory/drafts/bw8j-finance-exports.md «BW8j4», rows J4-1 .. J4-20): the record
// writes on the backend contract (api/openapi.json at cdf4568). `POST /v1/finance/events` and `/v1/finance/sales` send
// the openapi bodies (`CreateFinEventRequestDTO`, `CreateSaleRequestDTO`) and the mock answers `FinEventResponseDTO`;
// the voids send `{farmId, reason}` (`VoidFinanceRequestDTO`, `VoidPurchaseRequestDTO`, D-j2). Owner rule «frontend
// logic first»: a split expense's total is the backend's (Q561 re-decided b, BR-79: no typed «Cəmi», `amount` left out
// while the preview is missing); the Sərmayə object group and the expense links stay (Q562 b, BR-60); the beh and the
// shipment reminder go inside the sale (Q563 b, BR-67); the tara lines too (Q564 b, BR-53); the previews, the other
// income and the date fix stay on their pending routes (BR-08, BR-65, BR-58): a 404 shows «—» or names the write.
import {
  fireEvent,
  screen,
  waitFor,
  within,
  type BoundFunctions,
  type queries,
} from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { addDaysIso } from '@/features/field-work';
import { todayIso } from '@/features/plantings';
import { contractDrift } from '@/mocks/contractDrift';
import { db } from '@/mocks/db';
import { VARIETIES } from '@/mocks/plantings';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { holdRequests, recordRequests, slowDoubleClick } from './requests';
import { server } from './server';
import { BASE_TERMS } from './terms';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const plain = (text: string | null | undefined) => (text ?? '').replace(/[  ]/g, ' ');
const keysOf = (value: object) => Object.keys(value).toSorted();
const driftOf = (op: string, key?: string) =>
  contractDrift.find((entry) => entry.op === op && entry.key === key);
function expectPending(note: RegExp, op: string, key?: string) {
  const entry = driftOf(op, key);
  expect(entry?.slice).toBe('pending');
  expect(entry?.note).toMatch(note);
}

/** The JSON bodies of every request of this method and path, from now to the end of the test. */
function bodiesOf(method: string, path: RegExp) {
  const seen: Promise<Record<string, unknown>>[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === method && path.test(new URL(request.url).pathname))
      seen.push(request.clone().json() as Promise<Record<string, unknown>>);
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return { all: () => Promise.all(seen), count: () => seen.length };
}
/** The `data` of every mocked answer of this method and path. */
function answersOf(method: string, path: RegExp) {
  const seen: Record<string, unknown>[] = [];
  const on = ({ request, response }: { request: Request; response: Response }) => {
    if (request.method === method && path.test(new URL(request.url).pathname))
      void response
        .clone()
        .json()
        .then((json: { data?: Record<string, unknown> }) => json.data && seen.push(json.data));
  };
  server.events.on('response:mocked', on);
  onTestFinished(() => {
    server.events.removeListener('response:mocked', on);
  });
  return seen;
}
const refuse = (status: number, code: string, extra: Record<string, unknown> = {}) =>
  HttpResponse.json({ error: { code, message: code, requestId: 'r', ...extra } }, { status });
const missing = () => refuse(404, 'NOT_FOUND');

/** openapi `FinEventResponseDTO` (every key required). */
const EVENT_DTO = [
  'amount',
  'assignedById',
  'businessDate',
  'categoryId',
  'channelId',
  'createdAt',
  'destCountry',
  'destMarket',
  'docNo',
  'dueDate',
  'employeeId',
  'farmId',
  'id',
  'kind',
  'lines',
  'machineId',
  'note',
  'paidById',
  'paidByUser',
  'partyId',
  'payment',
  'phiFlag',
  'price',
  'productName',
  'quantityGram',
  'receivedById',
  'receivedByUser',
  'salaryMonth',
  'saleType',
  'seasonId',
  'sourceId',
  'sourceModule',
  'status',
  'updatedAt',
  'varietyId',
  'voidReason',
];
/** openapi `CreateSaleRequestDTO` keys. */
const SALE_KEYS = [
  'clientUuid',
  'farmId',
  'businessDate',
  'varietyId',
  'productName',
  'seasonId',
  'quantityGram',
  'price',
  'saleType',
  'destCountry',
  'destMarket',
  'payment',
  'partyId',
  'dueDate',
  'dueLateReason',
  'phiReason',
  'receivedById',
  'note',
  'lotTakes',
];
/** The sale keys the owner keeps beside the DTO (Q563 b BR-67, Q564 b BR-53). */
const SALE_PENDING = ['advance', 'shipReminderDays', 'taraLines'];

type View = ReturnType<typeof renderApp>;
type Scope = BoundFunctions<typeof queries>;
async function openTab(tab: string, ready: () => Promise<unknown>) {
  signInAs('sahib@shoomla.az');
  const view = renderApp(`${MODULE_PATHS.finance}?tab=${tab}`);
  await ready();
  return view;
}
async function openDrawer(view: View, action: string, title: string) {
  await view.user.click(screen.getByRole('button', { name: action }));
  return within(await screen.findByRole('dialog', { name: title }));
}
async function expenseDrawer() {
  const view = await openTab('opex', () =>
    screen.findByRole('heading', { name: t('finance.expenses.allGroup') }),
  );
  const drawer = await openDrawer(
    view,
    t('finance.tabs.opex.action'),
    t('finance.expenseForm.title'),
  );
  return { ...view, drawer };
}
async function incomeDrawer() {
  const view = await openTab('income', () => screen.findByText(t('finance.income.summaryTitle')));
  const drawer = await openDrawer(
    view,
    t('finance.tabs.income.action'),
    t('finance.incomeForm.title'),
  );
  return { ...view, drawer };
}
/** Open a person / party picker and pick the option. */
async function pick(view: View, combobox: HTMLElement, option: string | RegExp) {
  await view.user.click(combobox);
  await view.user.click(
    await within(combobox.parentElement!).findByRole('option', { name: option }),
  );
}
/** Pick by typing. */
async function typePick(view: View, scope: Scope, label: RegExp, query: string, option: RegExp) {
  await view.user.type(scope.getByRole('combobox', { name: label }), query);
  await view.user.click(await scope.findByRole('option', { name: option }));
}
const startsWith = (text: string) => (name: string) => name.startsWith(text);
const expenseSave = (drawer: Scope) =>
  drawer.getByRole('button', { name: t('finance.expenseForm.save') });
const saleSave = (drawer: Scope) =>
  drawer.getByRole('button', { name: t('finance.incomeForm.save') });
async function persons(view: View, drawer: Scope) {
  await pick(
    view,
    drawer.getByRole('combobox', { name: new RegExp(t('finance.cashOp.assignedBy')) }),
    'Elşən Quliyev',
  );
  await pick(
    view,
    drawer.getByRole('combobox', { name: new RegExp(t('finance.payment.paidBy')) }),
    'Rauf Hüseynov',
  );
}
const line = (key: 'lineParcel' | 'lineAmount' | 'lineRows', n: number) =>
  t(`finance.expenseForm.${key}`, { ...BASE_TERMS, n });
/** A split of two kvartals: 300 ₼ on 2-ci kvartal (rows typed), 200 ₼ on 3-cü kvartal. */
async function split(view: View, drawer: Scope, rows: string) {
  await view.user.click(
    drawer.getByRole('button', { name: t('finance.expenseForm.scopeSplit', BASE_TERMS) }),
  );
  await pick(
    view,
    drawer.getByRole('combobox', { name: line('lineParcel', 1) }),
    'Alma bağı · 2-ci kvartal',
  );
  await view.user.type(drawer.getByRole('textbox', { name: line('lineAmount', 1) }), '300');
  if (rows) await view.user.type(drawer.getByRole('textbox', { name: line('lineRows', 1) }), rows);
  await view.user.click(
    drawer.getByRole('button', { name: t('finance.expenseForm.addLine', BASE_TERMS) }),
  );
  await pick(
    view,
    drawer.getByRole('combobox', { name: line('lineParcel', 2) }),
    'Alma bağı · 3-cü kvartal',
  );
  await view.user.type(drawer.getByRole('textbox', { name: line('lineAmount', 2) }), '200');
}
/** A local cash sale: Fuji 10 kq × 2 ₼ to Bakı Marketləri, received by Elşən Quliyev. */
async function fillSale(view: View, drawer: Scope, variety = 'Fuji') {
  await typePick(view, drawer, /^Məhsul & sort/, variety, new RegExp(`^${variety} — Alma`));
  await view.user.type(drawer.getByRole('textbox', { name: /^Miqdar/ }), '10');
  await view.user.type(drawer.getByRole('textbox', { name: /^Qiymət/ }), '2');
  await typePick(view, drawer, /^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
}
const receiver = (view: View, drawer: Scope) =>
  typePick(view, drawer, /^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
/** The PHI box is the preview's answer (debounced): wait for it, a busy run answers late. */
const phiReason = async (view: View, drawer: Scope) => {
  await view.user.type(
    await drawer.findByRole('textbox', { name: t('finance.incomeForm.phiReason') }),
    'Yalnız şirəyə gedir',
  );
};

describe('BW8j4 Məsrəf and Sərmayə writes', () => {
  test('J4-1', async () => {
    const writes = bodiesOf('POST', /\/v1\/finance\/events$/);
    const answers = answersOf('POST', /\/v1\/finance\/events$/);
    const view = await expenseDrawer();
    const { drawer } = view;
    await view.user.type(
      drawer.getByRole('textbox', { name: startsWith(t('finance.expenseForm.amount')) }),
      '120',
    );
    await persons(view, drawer);
    await waitFor(() => expect(expenseSave(drawer)).toBeEnabled());
    await view.user.click(expenseSave(drawer));
    await waitFor(() => expect(answers).toHaveLength(1));
    const [body] = await writes.all();
    expect(keysOf(body!)).toEqual(
      [
        'clientUuid',
        'farmId',
        'kind',
        'businessDate',
        'categoryId',
        'amount',
        'payment',
        'assignedById',
        'paidById',
      ].toSorted(),
    );
    expect(body).toMatchObject({
      farmId: 'f1',
      kind: 'EXPENSE',
      amount: 12_000,
      payment: 'PAID',
      assignedById: 'emp-f1-1',
      paidById: 'emp-f1-2',
    });
    // The mock answers `FinEventResponseDTO` (the extras beside it are the pending BR-63 ones).
    expect(keysOf(answers[0]!)).toEqual(expect.arrayContaining(EVENT_DTO));
    expect(answers[0]).toMatchObject({ kind: 'EXPENSE', amount: 12_000, sourceModule: null });
    expect(
      await screen.findByText(
        t('finance.expenseForm.saved', { docNo: answers[0]!.docNo as string }),
      ),
    ).toBeVisible();
  });

  test('J4-2', async () => {
    const writes = bodiesOf('POST', /\/v1\/finance\/events$/);
    const view = await expenseDrawer();
    const { drawer } = view;
    await split(view, drawer, '15-1');
    const rows = drawer.getByRole('textbox', { name: line('lineRows', 1) });
    await persons(view, drawer);
    // «15-1» and «a» are no row ranges: the line says so and nothing is sent.
    expect(await drawer.findByText(t('finance.expenseForm.rowsInvalid', BASE_TERMS))).toBeVisible();
    await waitFor(() => expect(expenseSave(drawer)).toBeDisabled());
    await view.user.clear(rows);
    await view.user.type(rows, 'a');
    expect(await drawer.findByText(t('finance.expenseForm.rowsInvalid', BASE_TERMS))).toBeVisible();
    expect(expenseSave(drawer)).toBeDisabled();
    await view.user.clear(rows);
    await view.user.type(rows, '1-15, 20');
    await waitFor(() =>
      expect(drawer.queryByText(t('finance.expenseForm.rowsInvalid', BASE_TERMS))).toBeNull(),
    );
    await waitFor(() => expect(expenseSave(drawer)).toBeEnabled());
    await view.user.click(expenseSave(drawer));
    await waitFor(() => expect(writes.count()).toBe(1));
    const [body] = await writes.all();
    expect(body!.lines).toEqual([
      {
        parcelId: 'f1k2',
        amount: 30_000,
        rowRanges: [
          { fromRow: 1, toRow: 15 },
          { fromRow: 20, toRow: 20 },
        ],
      },
      { parcelId: 'f1k3', amount: 20_000 },
    ]);
  });

  test('J4-3', async () => {
    const writes = bodiesOf('POST', /\/v1\/finance\/events$/);
    const answers = answersOf('POST', /\/v1\/finance\/events$/);
    server.use(http.post(`${v1}/finance/events/preview`, missing));
    const view = await expenseDrawer();
    const { drawer } = view;
    await split(view, drawer, '');
    await persons(view, drawer);
    // The save opens once the preview's 404 is in (D-j1); then no typed «Cəmi» (owner Q561 re-decided b): the total is
    // the backend's, «—» without its preview.
    await waitFor(() => expect(expenseSave(drawer)).toBeEnabled());
    const total = drawer.getByText(t('finance.expenseForm.total')).parentElement!;
    expect(plain(total.textContent)).toBe(`${t('finance.expenseForm.total')}—`);
    expect(within(total).queryByRole('textbox')).toBeNull();
    await view.user.click(expenseSave(drawer));
    await waitFor(() => expect(answers).toHaveLength(1));
    const [body] = await writes.all();
    // BR-79: `amount` left out, the backend sums the lines (the mock does).
    expect(body).not.toHaveProperty('amount');
    expect(answers[0]).toMatchObject({ amount: 50_000 });
  });

  test('J4-4', async () => {
    const writes = bodiesOf('POST', /\/v1\/finance\/events$/);
    const view = await openTab('capex', () => screen.findByText(t('finance.capex.title')));
    const drawer = await openDrawer(
      view,
      t('finance.tabs.capex.action'),
      t('finance.capexForm.title'),
    );
    await view.user.type(
      drawer.getByRole('textbox', { name: startsWith(t('finance.expenseForm.amount')) }),
      '500',
    );
    await pick(
      view,
      drawer.getByRole('combobox', { name: startsWith(t('finance.capexForm.object')) }),
      /^Quba Bağı — Kvartal: hamısı/,
    );
    await persons(view, drawer);
    await typePick(view, drawer, /^Kateqoriya/, 'Quyu', /^Quyu/);
    const save = drawer.getByRole('button', { name: t('finance.capexForm.save') });
    await waitFor(() => expect(save).toBeEnabled());
    await view.user.click(save);
    await waitFor(() => expect(writes.count()).toBe(1));
    const [body] = await writes.all();
    // Owner Q562 b: the group stays and is sent (pending BR-60).
    expect(body).toMatchObject({ kind: 'CAPEX', objectGroup: 'ALL', amount: 50_000 });
    expectPending(/BR-60/, 'POST /v1/finance/events', 'objectGroup');
  });

  test('J4-5', () => {
    // Owner Q562 b: the load and lot links stay and are sent when filled (pending BR-60).
    expectPending(/BR-60/, 'POST /v1/finance/events', 'shipmentIds');
    expectPending(/BR-60/, 'POST /v1/finance/events', 'lotIds');
  });

  test('J4-6 the figures without the preview', async () => {
    const writes = bodiesOf('POST', /\/v1\/finance\/events$/);
    server.use(http.post(`${v1}/finance/events/preview`, missing));
    const view = await expenseDrawer();
    const { drawer } = view;
    // A 404 is no figure: the kassa «—», no error box, the save goes (D-j1).
    expect(
      await drawer.findByText(t('finance.cashOp.kassaOf', { farm: 'Quba Bağı', amount: '—' })),
    ).toBeVisible();
    expect(drawer.queryByText(t('common.errors.notFound'))).toBeNull();
    await view.user.type(
      drawer.getByRole('textbox', { name: startsWith(t('finance.expenseForm.amount')) }),
      '120',
    );
    await persons(view, drawer);
    await waitFor(() => expect(expenseSave(drawer)).toBeEnabled());
    // The backend's own checks on save: R-01 …
    server.use(
      http.post(
        `${v1}/finance/events`,
        () => refuse(409, 'OVERDRAFT', { rule: 'R-01', details: { balance: 0 } }),
        { once: true },
      ),
    );
    await view.user.click(expenseSave(drawer));
    expect(await drawer.findByText(t('finance.payment.errors.overdraftSaved'))).toBeVisible();
    // … and R-07f: a closed season asks the reason in «Qeyd», sent as `lateReason`.
    server.use(
      http.post(
        `${v1}/finance/events`,
        () =>
          refuse(422, 'VALIDATION', {
            rule: 'R-07f',
            details: [{ field: 'lateReason', constraints: ['lateReason should not be empty'] }],
          }),
        { once: true },
      ),
    );
    await view.user.click(expenseSave(drawer));
    expect(await drawer.findByText(t('finance.expenseForm.lateNeeded'))).toBeVisible();
    await view.user.type(
      drawer.getByRole('textbox', { name: startsWith(t('finance.expenseForm.note')) }),
      'dəftərdən köçürmə',
    );
    await waitFor(() => expect(expenseSave(drawer)).toBeEnabled());
    await view.user.click(expenseSave(drawer));
    await waitFor(() => expect(writes.count()).toBe(3));
    const all = await writes.all();
    expect(all[2]).toMatchObject({ note: 'dəftərdən köçürmə', lateReason: 'dəftərdən köçürmə' });
    expectPending(/BR-08/, 'POST /v1/finance/events/preview');
  });
});

describe('BW8j4 sales', () => {
  test('J4-7', async () => {
    const writes = bodiesOf('POST', /\/v1\/finance\/sales$/);
    const answers = answersOf('POST', /\/v1\/finance\/sales$/);
    const view = await incomeDrawer();
    const { drawer } = view;
    await fillSale(view, drawer);
    await receiver(view, drawer);
    await waitFor(() => expect(saleSave(drawer)).toBeEnabled());
    await view.user.click(saleSave(drawer));
    await waitFor(() => expect(answers).toHaveLength(1));
    const [body] = await writes.all();
    expect(keysOf(body!)).toEqual(
      [
        'clientUuid',
        'farmId',
        'businessDate',
        'varietyId',
        'quantityGram',
        'price',
        'saleType',
        'payment',
        'partyId',
        'receivedById',
        // Q614 default b (BG6 G-27): the reminder only when the user set it (J4-13), as Q594 b did for `debt`.
      ].toSorted(),
    );
    expect(body).toMatchObject({
      farmId: 'f1',
      varietyId: 'var-f1-fuji',
      quantityGram: 10_000,
      price: 200,
      saleType: 'LOCAL',
      payment: 'PAID',
      partyId: 'pty-c-01',
      receivedById: 'emp-f1-1',
    });
    expect(keysOf(answers[0]!)).toEqual(expect.arrayContaining(EVENT_DTO));
    expect(answers[0]).toMatchObject({ kind: 'INCOME', saleType: 'LOCAL', amount: 2_000 });
    expect(
      await screen.findByText(
        t('finance.incomeForm.saved', { docNo: answers[0]!.docNo as string }),
      ),
    ).toBeVisible();
  });

  test('J4-8', async () => {
    const writes = bodiesOf('POST', /\/v1\/finance\/sales$/);
    const view = await incomeDrawer();
    const { drawer } = view;
    await typePick(view, drawer, /^Məhsul & sort/, 'Digər', /^Digər məhsul/);
    await view.user.type(
      drawer.getByRole('textbox', { name: t('finance.incomeForm.productNamePlaceholder') }),
      'Odun',
    );
    await view.user.type(drawer.getByRole('textbox', { name: /^Miqdar/ }), '100');
    await view.user.type(drawer.getByRole('textbox', { name: /^Qiymət/ }), '1');
    await typePick(view, drawer, /^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
    await receiver(view, drawer);
    await waitFor(() => expect(saleSave(drawer)).toBeEnabled());
    await view.user.click(saleSave(drawer));
    await waitFor(() => expect(writes.count()).toBe(1));
    const [body] = await writes.all();
    expect(body).toMatchObject({ productName: 'Odun', saleType: 'LOCAL' });
    expect(body).not.toHaveProperty('varietyId');
  });

  test('J4-9', async () => {
    const writes = bodiesOf('POST', /\/v1\/finance\/sales$/);
    const view = await incomeDrawer();
    const { drawer } = view;
    await fillSale(view, drawer);
    await receiver(view, drawer);
    await view.user.click(drawer.getByRole('button', { name: t('finance.income.channel.EXPORT') }));
    // No country: R-44 says so and the save waits (owner Z-29 b).
    expect(await drawer.findByText(t('finance.incomeForm.destNeeded'))).toBeVisible();
    expect(saleSave(drawer)).toBeDisabled();
    await view.user.type(
      drawer.getByRole('textbox', { name: startsWith(t('finance.incomeForm.dest')) }),
      'Rusiya',
    );
    await view.user.type(
      drawer.getByRole('textbox', { name: startsWith(t('finance.incomeForm.market')) }),
      'Moskva',
    );
    await waitFor(() => expect(saleSave(drawer)).toBeEnabled());
    await view.user.click(saleSave(drawer));
    await waitFor(() => expect(writes.count()).toBe(1));
    const [body] = await writes.all();
    expect(body).toMatchObject({ saleType: 'EXPORT', destCountry: 'Rusiya', destMarket: 'Moskva' });
    expect(body).not.toHaveProperty('dest');
    expect(body).not.toHaveProperty('isExport');
  });

  test('J4-10', async () => {
    const writes = bodiesOf('POST', /\/v1\/finance\/sales$/);
    const view = await incomeDrawer();
    const { drawer } = view;
    const saleDay = addDaysIso(todayIso(), -10);
    const dueDay = addDaysIso(todayIso(), -3);
    fireEvent.change(drawer.getByLabelText(startsWith(t('finance.expenseForm.date'))), {
      target: { value: saleDay },
    });
    await fillSale(view, drawer);
    await view.user.click(drawer.getByRole('button', { name: t('finance.incomeForm.pay.OWED') }));
    fireEvent.change(drawer.getByLabelText(startsWith(t('finance.incomeForm.due'))), {
      target: { value: dueDay },
    });
    await view.user.type(
      await drawer.findByRole('textbox', { name: t('finance.incomeForm.dueReason') }),
      'dəftərdən köçürmə',
    );
    await waitFor(() => expect(saleSave(drawer)).toBeEnabled());
    await view.user.click(saleSave(drawer));
    await waitFor(() => expect(writes.count()).toBe(1));
    const [body] = await writes.all();
    expect(body).toMatchObject({
      businessDate: saleDay,
      payment: 'OWED',
      dueDate: dueDay,
      dueLateReason: 'dəftərdən köçürmə',
      saleType: 'LOCAL',
    });
    expect(body).not.toHaveProperty('receivedById');
    for (const key of keysOf(body!)) expect([...SALE_KEYS, ...SALE_PENDING]).toContain(key);
  });

  test('J4-11 «Lotdan»', async () => {
    const writes = bodiesOf('POST', /\/v1\/finance\/sales$/);
    const view = await incomeDrawer();
    const { drawer } = view;
    await typePick(view, drawer, /^Məhsul & sort/, 'Golden', /^Golden — Alma/);
    await view.user.type(drawer.getByRole('textbox', { name: /^Miqdar/ }), '200');
    await view.user.type(drawer.getByRole('textbox', { name: /^Qiymət/ }), '1');
    await typePick(view, drawer, /^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
    await receiver(view, drawer);
    await phiReason(view, drawer);
    await view.user.click(
      await drawer.findByRole('switch', { name: t('finance.incomeForm.lots.switch') }),
    );
    await waitFor(() => expect(saleSave(drawer)).toBeEnabled());
    await view.user.click(saleSave(drawer));
    await waitFor(() => expect(writes.count()).toBe(1));
    const [body] = await writes.all();
    expect(body!.lotTakes).toEqual([{ lotId: 'lot-002', quantityGram: 200_000 }]);
    // Golden has a PHI batch on Quba Bağı today: the reason goes as `phiReason` (J4-10, AN-98).
    expect(body).toMatchObject({ phiReason: 'Yalnız şirəyə gedir' });
    for (const key of ['lotTake', 'lotSource', 'lotVariety']) expect(body).not.toHaveProperty(key);
  });

  test('J4-11 «Öz yığımı»', async () => {
    const own = db.storageLots[0]!;
    db.storageLots.push({
      ...structuredClone(own),
      id: 'lot-buy',
      docNo: 'LT-009',
      businessDate: '2026-10-20',
      isPurchase: true,
      location: { kind: 'OWN' },
      lines: [{ varietyName: 'Golden', quantityGram: 400_000, unitPrice: 50 }],
    });
    const writes = bodiesOf('POST', /\/v1\/finance\/sales$/);
    const view = await incomeDrawer();
    const { drawer } = view;
    await fillSale(view, drawer, 'Golden');
    await receiver(view, drawer);
    await phiReason(view, drawer);
    await view.user.click(
      await drawer.findByRole('button', { name: t('finance.incomeForm.lots.sourceOwn') }),
    );
    await waitFor(() => expect(saleSave(drawer)).toBeEnabled());
    await view.user.click(saleSave(drawer));
    await waitFor(() => expect(writes.count()).toBe(1));
    const [body] = await writes.all();
    for (const key of ['lotTakes', 'lotTake', 'lotSource']) expect(body).not.toHaveProperty(key);
  });

  test('J4-11 a sort only in a purchase lot', async () => {
    const golden = VARIETIES.find((item) => item.id === 'var-f1-golden')!;
    // A purchase lot's sort is a sort of the farm's catalogue (`LotLineDTO.varietyId`), not planted here.
    VARIETIES.push({ ...golden, id: 'var-f1-aport', name: 'Aport', systemKey: null });
    const own = db.storageLots[0]!;
    db.storageLots.push({
      ...structuredClone(own),
      id: 'lot-buy',
      docNo: 'LT-009',
      businessDate: '2026-10-20',
      isPurchase: true,
      location: { kind: 'OWN' },
      lines: [{ varietyName: 'Aport', quantityGram: 50_000, unitPrice: 50 }],
    });
    const writes = bodiesOf('POST', /\/v1\/finance\/sales$/);
    const view = await incomeDrawer();
    const { drawer } = view;
    await typePick(
      view,
      drawer,
      /^Məhsul & sort/,
      'Aport',
      /^Aport — Alma · alış lotu \(bağda əkilmir\)$/,
    );
    await view.user.type(drawer.getByRole('textbox', { name: /^Miqdar/ }), '50');
    await view.user.type(drawer.getByRole('textbox', { name: /^Qiymət/ }), '1');
    await typePick(view, drawer, /^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
    await receiver(view, drawer);
    await waitFor(() => expect(saleSave(drawer)).toBeEnabled());
    await view.user.click(saleSave(drawer));
    await waitFor(() => expect(writes.count()).toBe(1));
    const [body] = await writes.all();
    expect(body).toMatchObject({
      varietyId: 'var-f1-aport',
      lotTakes: [{ lotId: 'lot-buy', quantityGram: 50_000 }],
    });
    expect(body).not.toHaveProperty('lotVariety');
  });

  test('J4-12', async () => {
    const writes = bodiesOf('POST', /\/v1\/finance\/sales$/);
    const payments = recordRequests('POST', /\/v1\/payments$/);
    const view = await incomeDrawer();
    const { drawer } = view;
    await fillSale(view, drawer);
    await view.user.click(drawer.getByRole('button', { name: t('finance.incomeForm.pay.OWED') }));
    fireEvent.change(drawer.getByLabelText(startsWith(t('finance.incomeForm.due'))), {
      target: { value: addDaysIso(todayIso(), 10) },
    });
    await view.user.type(
      drawer.getByRole('textbox', { name: startsWith(t('finance.incomeForm.advance')) }),
      '10',
    );
    await receiver(view, drawer);
    await waitFor(() => expect(saleSave(drawer)).toBeEnabled());
    await view.user.click(saleSave(drawer));
    await waitFor(() => expect(writes.count()).toBe(1));
    const [body] = await writes.all();
    // Owner Q563 b: the beh rides inside the sale (pending BR-67), no second write.
    expect(body).toMatchObject({
      payment: 'OWED',
      advance: { amount: 1_000, receivedById: 'emp-f1-1' },
    });
    expect(body).not.toHaveProperty('receivedById');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(payments).toHaveLength(0);
    expectPending(/BR-67/, 'POST /v1/finance/sales', 'advance');
  });

  test('J4-13', async () => {
    const writes = bodiesOf('POST', /\/v1\/finance\/sales$/);
    const reminders = recordRequests('PUT', /\/reminder$/);
    const view = await incomeDrawer();
    const { drawer } = view;
    await fillSale(view, drawer);
    await receiver(view, drawer);
    const days = drawer.getByRole('textbox', {
      name: startsWith(t('finance.incomeForm.shipDays')),
    });
    await view.user.clear(days);
    await view.user.type(days, '15');
    await waitFor(() => expect(saleSave(drawer)).toBeEnabled());
    await view.user.click(saleSave(drawer));
    await waitFor(() => expect(writes.count()).toBe(1));
    const [body] = await writes.all();
    expect(body).toMatchObject({ shipReminderDays: 15 });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(reminders).toHaveLength(0);
    expectPending(/BR-67/, 'POST /v1/finance/sales', 'shipReminderDays');
  });

  test('J4-14', async () => {
    const writes = bodiesOf('POST', /\/v1\/finance\/sales$/);
    const taraWrites = recordRequests('POST', /\/v1\/tara-moves/);
    const view = await incomeDrawer();
    const { drawer } = view;
    await fillSale(view, drawer);
    await receiver(view, drawer);
    await view.user.click(drawer.getByRole('switch', { name: t('finance.incomeForm.tara') }));
    const count = await drawer.findByRole('spinbutton', { name: t('finance.incomeForm.taraQty') });
    fireEvent.change(count, { target: { value: '2' } });
    await waitFor(() => expect(saleSave(drawer)).toBeEnabled());
    await view.user.click(saleSave(drawer));
    await waitFor(() => expect(writes.count()).toBe(1));
    const [body] = await writes.all();
    // Owner Q564 b: the tara lines ride inside the sale, one document (pending BR-53).
    expect(body!.taraLines).toEqual([{ typeId: 'tt-f1-box', quantityMilli: 2_000, returns: true }]);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(taraWrites).toHaveLength(0);
    // The tara journal holds the receipt the sale wrote.
    expect(db.taraMoves.some((move) => /Satış yükü ilə — GS-/.test(move.note))).toBe(true);
    expectPending(/BR-53/, 'POST /v1/finance/sales', 'taraLines');
  });

  test('J4-15', async () => {
    const answers = answersOf('POST', /\/v1\/finance\/sales$/);
    server.use(http.post(`${v1}/finance/sales/preview`, missing));
    const view = await incomeDrawer();
    const { drawer } = view;
    await fillSale(view, drawer);
    await receiver(view, drawer);
    // No preview: the kassa «—» once its 404 is in (debounced, late on a busy run), «Məbləğ —», the save goes (D-j1).
    expect(
      await drawer.findByText(t('finance.cashOp.kassaOf', { farm: 'Quba Bağı', amount: '—' })),
    ).toBeVisible();
    const amount = drawer.getByText(t('finance.incomeForm.amount')).parentElement!;
    expect(plain(amount.textContent)).toContain('—');
    await waitFor(() => expect(saleSave(drawer)).toBeEnabled());
    await view.user.click(saleSave(drawer));
    await waitFor(() => expect(answers).toHaveLength(1));
    // The amount is the backend's answer.
    expect(answers[0]).toMatchObject({ amount: 2_000 });
    expect(
      await screen.findByText(
        t('finance.incomeForm.saved', { docNo: answers[0]!.docNo as string }),
      ),
    ).toBeVisible();
    expectPending(/BR-08/, 'POST /v1/finance/sales/preview');
  });

  test('J4-16', async () => {
    const writes = recordRequests('POST', /\/v1\/finance\/other-income$/);
    const view = await incomeDrawer();
    const { drawer } = view;
    await view.user.click(drawer.getByRole('button', { name: t('finance.incomeForm.kindOther') }));
    await view.user.selectOptions(
      drawer.getByRole('combobox', { name: startsWith(t('finance.expenseForm.category')) }),
      'fc-f1-services',
    );
    await view.user.type(
      drawer.getByRole('textbox', { name: startsWith(t('finance.incomeForm.amount')) }),
      '80',
    );
    await typePick(view, drawer, /^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
    await receiver(view, drawer);
    server.use(http.post(`${v1}/finance/other-income`, missing, { once: true }));
    await waitFor(() => expect(saleSave(drawer)).toBeEnabled());
    await view.user.click(saleSave(drawer));
    // The real backend has no other income yet (BR-65): the toast names it, the drawer stays.
    expect(await screen.findByText(t('finance.incomeForm.otherIncomeMissing'))).toBeVisible();
    expect(writes).toHaveLength(1);
    await view.user.click(saleSave(drawer));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(writes).toHaveLength(2);
    expectPending(/BR-65/, 'POST /v1/finance/other-income');
  });
});

describe('Q600 a: a past due date without the preview', () => {
  /** A credit sale of Fuji dated `saleDay`, due `dueDay`, on the real backend's missing preview (404, BR-08). */
  async function owedSale(saleDay: string, dueDay: string) {
    server.use(http.post(`${v1}/finance/sales/preview`, missing));
    const view = await incomeDrawer();
    const { drawer } = view;
    fireEvent.change(drawer.getByLabelText(startsWith(t('finance.expenseForm.date'))), {
      target: { value: saleDay },
    });
    await fillSale(view, drawer);
    await view.user.click(drawer.getByRole('button', { name: t('finance.incomeForm.pay.OWED') }));
    fireEvent.change(drawer.getByLabelText(startsWith(t('finance.incomeForm.due'))), {
      target: { value: dueDay },
    });
    return view;
  }

  test('the reason field from the date comparison, «—» for the days', async () => {
    const writes = bodiesOf('POST', /\/v1\/finance\/sales$/);
    const dueDay = addDaysIso(todayIso(), -3);
    const view = await owedSale(addDaysIso(todayIso(), -10), dueDay);
    const { drawer } = view;
    const reason = await drawer.findByRole('textbox', { name: t('finance.incomeForm.dueReason') });
    expect(
      drawer.getByText(t('finance.incomeForm.dueLate', { date: formatDate(dueDay), days: '—' })),
    ).toBeVisible();
    // The preview's 404 is in (the kassa «—»), and the save still waits for the reason (5 letters or more).
    expect(
      await drawer.findByText(t('finance.cashOp.kassaOf', { farm: 'Quba Bağı', amount: '—' })),
    ).toBeVisible();
    await view.user.type(reason, 'gec');
    expect(saleSave(drawer)).toBeDisabled();
    await view.user.type(reason, ' yazıldı');
    await waitFor(() => expect(saleSave(drawer)).toBeEnabled());
    await view.user.click(saleSave(drawer));
    await waitFor(() => expect(writes.count()).toBe(1));
    const [body] = await writes.all();
    expect(body).toMatchObject({ dueDate: dueDay, dueLateReason: 'gec yazıldı' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  test('a due date ahead asks no reason and sends none', async () => {
    const writes = bodiesOf('POST', /\/v1\/finance\/sales$/);
    const view = await owedSale(todayIso(), todayIso());
    const { drawer } = view;
    await waitFor(() => expect(saleSave(drawer)).toBeEnabled());
    expect(drawer.queryByRole('textbox', { name: t('finance.incomeForm.dueReason') })).toBeNull();
    await view.user.click(saleSave(drawer));
    await waitFor(() => expect(writes.count()).toBe(1));
    const [body] = await writes.all();
    expect(body).not.toHaveProperty('dueLateReason');
  });

  test('the backend 422 on `dueLateReason` lands on the field', async () => {
    const writes = bodiesOf('POST', /\/v1\/finance\/sales$/);
    const view = await owedSale(todayIso(), todayIso());
    const { drawer } = view;
    await waitFor(() => expect(saleSave(drawer)).toBeEnabled());
    // The backend's day is already past the browser's (BE sale.service.ts:319-320).
    server.use(
      http.post(
        `${v1}/finance/sales`,
        () =>
          refuse(422, 'VALIDATION', {
            rule: '3.8.5-due',
            details: { field: 'dueLateReason', today: addDaysIso(todayIso(), 1) },
          }),
        { once: true },
      ),
    );
    await view.user.click(saleSave(drawer));
    expect(await drawer.findByText(t('finance.incomeForm.errors.dueReason'))).toBeVisible();
    await view.user.type(
      drawer.getByRole('textbox', { name: t('finance.incomeForm.dueReason') }),
      'dəftərdən köçürmə',
    );
    await waitFor(() => expect(saleSave(drawer)).toBeEnabled());
    await view.user.click(saleSave(drawer));
    await waitFor(() => expect(writes.count()).toBe(2));
    const all = await writes.all();
    expect(all[1]).toMatchObject({ dueLateReason: 'dəftərdən köçürmə' });
  });
});

describe('BW8j4 voids and the date fix', () => {
  async function voidRow(view: View, docNo: string, tab = 'opex') {
    const button =
      tab === 'opex'
        ? (
            await screen.findAllByRole('button', { name: t('finance.expenses.voidOf', { docNo }) })
          )[0]!
        : await screen.findByRole('button', { name: t('finance.expenses.voidOf', { docNo }) });
    await view.user.click(button);
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.voidPayment.title') }),
    );
    await view.user.type(
      dialog.getByRole('textbox', { name: t('finance.voidPayment.reasonLabel') }),
      'səhv yazılıb',
    );
    await view.user.click(dialog.getByRole('button', { name: t('finance.voidPayment.confirm') }));
    return dialog;
  }

  test('J4-17', async () => {
    const cancels = bodiesOf('POST', /\/v1\/finance\/events\/[^/]+\/cancel$/);
    const voids = bodiesOf('POST', /\/v1\/purchases\/[^/]+\/void$/);
    const view = await openTab('opex', () =>
      screen.findByRole('heading', { name: t('finance.expenses.allGroup') }),
    );
    await voidRow(view, 'MS-001');
    expect(
      await screen.findByText(t('finance.voidExpense.done', { docNo: 'MS-001' })),
    ).toBeVisible();
    await voidRow(view, 'MA-001');
    expect(
      await screen.findByText(t('finance.voidExpense.done', { docNo: 'MA-001' })),
    ).toBeVisible();
    expect(await cancels.all()).toEqual([{ farmId: 'f1', reason: 'səhv yazılıb' }]);
    expect(await voids.all()).toEqual([{ farmId: 'f1', reason: 'səhv yazılıb' }]);
  });

  test('J4-18', async () => {
    const patches = recordRequests('PATCH', /\/business-date$/);
    server.use(http.patch(`${v1}/finance/events/:id/business-date`, missing));
    const view = await openTab('opex', () =>
      screen.findByRole('heading', { name: t('finance.expenses.allGroup') }),
    );
    await view.user.click(
      (
        await screen.findAllByRole('button', {
          name: t('finance.expenses.viewOf', { docNo: 'MS-001' }),
        })
      )[0]!,
    );
    const dialog = within(await screen.findByRole('dialog', { name: /^MS-001 · / }));
    const input = await dialog.findByLabelText(t('finance.expenseDetail.editTitle'));
    fireEvent.change(input, { target: { value: addDaysIso(todayIso(), -1) } });
    await view.user.click(
      dialog.getByRole('button', { name: t('finance.expenseDetail.editSave') }),
    );
    // Still called (pending BR-58): the 404 is an error toast.
    expect(await screen.findByText(t('common.errors.notFound'))).toBeVisible();
    expect(patches).toHaveLength(1);
    expectPending(/BR-58/, 'PATCH /v1/finance/events/{id}/business-date');
  });

  test('J4-19', async () => {
    const view = await openTab('income', () => screen.findByText(t('finance.income.summaryTitle')));
    // A paid sale whose cash is spent: R-01 (409 OVERDRAFT) names the kassa.
    server.use(
      http.post(
        `${v1}/finance/events/:id/cancel`,
        () => refuse(409, 'OVERDRAFT', { rule: 'R-01', details: { balance: 5_000 } }),
        { once: true },
      ),
    );
    const dialog = await voidRow(view, 'GS-001', 'income');
    expect(
      await dialog.findByText(
        plain(
          t('finance.voidExpense.spent', {
            farm: 'Quba Bağı',
            balance: formatMoney(5_000),
            amount: formatMoney(96_000),
          }),
        ),
      ),
    ).toBeVisible();
    await view.user.click(dialog.getByRole('button', { name: t('finance.payment.dismiss') }));
    // A typed reason asks first (owner Q717 a, Q720 a, slice OB8).
    await view.user.click(await screen.findByRole('button', { name: 'Bəli, bağla' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    // A closed load: the backend's 409 `3.8.5-shipment` says the Sahib reopens it first.
    db.shipmentClosures.set('ev-gs-001', {
      closedAt: '2026-11-01T10:00:00.000Z',
      closedByName: 'Sahib',
      figures: {
        lines: [],
        fullCost: 0,
        fullPerKgE4: 0,
        revenuePerKgE4: 0,
        net: 0,
        netPerKgE4: 0,
        marginPercent: 0,
      },
    });
    await voidRow(view, 'GS-001', 'income');
    expect(await screen.findByText(t('finance.voidExpense.shipmentClosed'))).toBeVisible();
  });

  // FF gate G-3 (owner Q628 a / Q630 a): a sale whose tara moved since is refused (409 STOCK_INSUFFICIENT on
  // `taraLines`); the toast says to fix the tara return first, not to retry.
  test('FF G-3: a sale void refused for its tara says so', async () => {
    const view = await openTab('income', () => screen.findByText(t('finance.income.summaryTitle')));
    server.use(
      http.post(
        `${v1}/finance/events/:id/cancel`,
        () =>
          refuse(409, 'STOCK_INSUFFICIENT', { details: { field: 'taraLines', moveId: 'TA-001' } }),
        { once: true },
      ),
    );
    await voidRow(view, 'GS-001', 'income');
    expect(await screen.findByText(t('finance.voidExpense.taraMoved'))).toBeVisible();
    expect(screen.queryByText(t('common.errors.generic'))).toBeNull();
  });

  test('J4-20', async () => {
    const writes = bodiesOf('POST', /\/v1\/finance\/events$/);
    const view = await expenseDrawer();
    const { drawer } = view;
    await view.user.type(
      drawer.getByRole('textbox', { name: startsWith(t('finance.expenseForm.amount')) }),
      '120',
    );
    await persons(view, drawer);
    await waitFor(() => expect(expenseSave(drawer)).toBeEnabled());
    // A lost answer: the drawer stays, the retry carries the same `clientUuid`.
    server.use(http.post(`${v1}/finance/events`, () => HttpResponse.error(), { once: true }));
    await view.user.click(expenseSave(drawer));
    await waitFor(() => expect(writes.count()).toBe(1));
    await waitFor(() => expect(expenseSave(drawer)).toBeEnabled());
    const release = holdRequests('post', '/v1/finance/events');
    await slowDoubleClick(expenseSave(drawer));
    release();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const all = await writes.all();
    expect(all).toHaveLength(2);
    expect(all[1]!.clientUuid).toBe(all[0]!.clientUuid);
    // One record (the lost answer wrote nothing here; a repeat of a written one returns it, owner 2026-11-09).
    expect(
      db.financeEvents.filter((item) => item.amount === 12_000 && item.status === 'CONFIRMED'),
    ).toHaveLength(1);
  });
});

test('BW8j4 drift', () => {
  const j4 = contractDrift.filter(
    (entry) =>
      entry.slice === 'BW8j' &&
      /^(POST \/v1\/finance\/(events|sales|other-income)|PATCH \/v1\/finance\/events)/.test(
        entry.op,
      ),
  );
  expect(j4).toEqual([]);
  for (const key of ['dest', 'isExport', 'lotSource', 'lotTake', 'lotVariety'])
    expect(driftOf('POST /v1/finance/sales', key)).toBeUndefined();
});
