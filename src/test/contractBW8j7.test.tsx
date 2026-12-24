// Group BW8j, sub-slice BW8j7 (docs/inventory/drafts/bw8j-finance-exports.md «BW8j7», rows J7-1 .. J7-16): the monthly
// salaries on the backend contract (api/openapi.json at cdf4568). The month's payroll is the page
// `GET /v1/finance/salaries?farmId&month` (`SalaryListItemResponseDTO`, every page); a booking is
// `POST /v1/finance/salaries/calculate {clientUuid, farmId, month, assignedById, paidById?, earlyReason?, lateReason?,
// rows[{employeeId, amount?, note?, paidNow?}]}` answering `SalaryBookingResponseDTO`. The dialog's figures stay on the
// preview (BR-08, AN-126): a 404 shows «—» and the booking still goes (D-j1); «Ödənildi» pays the row's amount
// then (owner Q568 a). Owner rule «frontend logic first»: the banner's booked / left counts, a booked month's state and
// remainder and the earlier open months stay and read the pending keys when sent (BR-69b, AN-126).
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
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { createSessionBridge } from '@/features/auth';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { financeApi } from '@/features/finance/api/financeApi';
import { db } from '@/mocks/db';
import { configureApiAuth } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { slowDoubleClick } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const plain = (text: string | null | undefined) => (text ?? '').replace(/[  ]/g, ' ');
const money = (qepik: number) => plain(formatMoney(qepik));
const keysOf = (value: unknown) => Object.keys(value as object).toSorted();
const refuse = (status: number, code: string, extra: Record<string, unknown> = {}) =>
  HttpResponse.json({ error: { code, message: code, requestId: 'r', ...extra } }, { status });
const pageOf = (rows: unknown[], meta: Record<string, unknown> = {}) =>
  HttpResponse.json({
    data: rows,
    meta: {
      ...{ page: 1, limit: 100, total: rows.length, totalCapped: false },
      sum: { calculatedCount: 0, pendingCount: rows.length },
      ...meta,
    },
  });

// A day in November: October is over (booked on its last day), November runs (an early booking needs a reason).
const TODAY = '2026-11-10';
const OCTOBER = '2026-10';
beforeEach(() => {
  vi.useFakeTimers({ now: new Date(`${TODAY}T09:00:00Z`), toFake: ['Date'] });
});
afterEach(() => {
  vi.useRealTimers();
});

type Call = { url: URL; body: Promise<unknown> };
/** Every request of this method and path from now to the end of the test (url and JSON body). */
function sent(method: string, path: RegExp) {
  const seen: Call[] = [];
  const on = ({ request }: { request: Request }) => {
    const url = new URL(request.url);
    if (request.method !== method || !path.test(url.pathname)) return;
    seen.push({ url, body: method === 'GET' ? Promise.resolve(null) : request.clone().json() });
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}
const queryOf = (url: URL) => Object.fromEntries(url.searchParams);
type Body = Record<string, unknown> & { rows: Record<string, unknown>[] };
const bodyOf = async (call: Call | undefined) => (await call?.body) as Body;

type Scope = BoundFunctions<typeof queries>;
type View = ReturnType<typeof renderApp>;
async function pick(view: View, scope: Scope, label: RegExp | string, option: RegExp | string) {
  const box = scope.getByRole('combobox', { name: label });
  await view.user.click(box);
  await view.user.click(await within(box.parentElement!).findByRole('option', { name: option }));
}

/** «Maaş hesabla» of Quba Bağı from Məsrəf, switched to `month` (October by default). */
async function openSalary(month = OCTOBER, email = 'sahib@shoomla.az') {
  signInAs(email);
  useFarmScopeStore.setState({ selection: 'f1' });
  const view = renderApp(`${MODULE_PATHS.finance}?tab=opex`);
  await view.user.click(
    await screen.findByRole('button', { name: t('finance.expenses.calculateSalary') }),
  );
  const box = await screen.findByRole('dialog');
  const dialog = within(box);
  if (month !== TODAY.slice(0, 7)) {
    fireEvent.change(dialog.getByLabelText(t('finance.salary.month')), {
      target: { value: month },
    });
  }
  await dialog.findByText('Elşən Quliyev');
  return { ...view, box, dialog };
}
const confirmOf = (dialog: Scope) =>
  dialog.getByRole('button', { name: t('finance.salary.confirm') });
const assign = (view: View, dialog: Scope) =>
  pick(view, dialog, new RegExp(t('finance.salary.assignedBy')), 'Rauf Hüseynov');
/** Both rows «Veriləcək»: nothing leaves the kassa. */
async function owedAll(view: View, dialog: Scope) {
  for (const button of dialog.getAllByRole('button', { name: t('finance.salary.owed') })) {
    await view.user.click(button);
  }
}

/** openapi `SalaryListItemResponseDTO` of Elşən Quliyev, nothing pending (the real backend's answer). */
const ROW_DTO = {
  employeeId: 'emp-f1-1',
  farmId: 'f1',
  name: 'Elşən',
  surname: 'Quliyev',
  position: 'Briqadir',
  salary: 80_000,
  active: true,
  leftOn: null,
  attendanceDays: 21,
  workDays: 18,
  balance: 80_000,
  booked: null,
  previous: [],
};

describe('BW8j7 the month list', () => {
  test('J7-1', async () => {
    const reads = sent('GET', /\/v1\/finance\/salaries$/);
    const { dialog } = await openSalary();
    expect(dialog.getByText('Rauf Hüseynov')).toBeVisible();
    const october = reads.filter((call) => call.url.searchParams.get('month') === OCTOBER);
    expect(october.length).toBeGreaterThan(0);
    for (const call of october) {
      expect(queryOf(call.url)).toEqual({ farmId: 'f1', month: OCTOBER, page: '1', limit: '100' });
    }
  });

  test('J7-2', async () => {
    signInAs('sahib@shoomla.az');
    useFarmScopeStore.setState({ selection: 'f1' });
    renderApp(`${MODULE_PATHS.finance}?tab=opex`);
    // The staff count is `meta.total`, the others `meta.sum` (BR-69b, sync C4b).
    expect(
      await screen.findByText(
        t('finance.expenses.salaryLine', { count: 2, month: '2026-11', done: 0, left: 2 }),
      ),
    ).toBeVisible();
    server.use(
      http.get(`${v1}/finance/salaries`, () =>
        pageOf([ROW_DTO], { total: 5, sum: { calculatedCount: 3, pendingCount: 2 } }),
      ),
    );
    cleanupAndRender();
    expect(
      await screen.findByText(
        t('finance.expenses.salaryLine', { count: 5, month: '2026-11', done: 3, left: 2 }),
      ),
    ).toBeVisible();
  });

  test('J7-3 / J7-4: a booked month shows its doc, amount and state', async () => {
    server.use(
      http.get(`${v1}/finance/salaries`, () =>
        pageOf([
          {
            ...ROW_DTO,
            booked: {
              eventId: 'ev-mw-009',
              docNo: 'MW-009',
              amount: 70_000,
              retro: false,
              businessDate: '2026-10-31',
              state: 'SETTLED',
              remaining: 0,
              note: null,
            },
          },
          {
            ...ROW_DTO,
            employeeId: 'emp-f1-2',
            name: 'Rauf',
            surname: 'Hüseynov',
            booked: {
              eventId: 'ev-mw-010',
              docNo: 'MW-010',
              amount: 80_000,
              retro: true,
              businessDate: '2026-10-31',
              state: 'RETRO',
              remaining: 0,
              note: null,
            },
          },
        ]),
      ),
    );
    const { dialog } = await openSalary();
    expect(
      dialog.getByText(
        t('finance.salary.done', {
          docNo: 'MW-009',
          state: t('finance.salary.stateSettled'),
          date: '31.10.2026',
        }),
      ),
    ).toBeVisible();
    expect(
      dialog.getByText(
        t('finance.salary.done', {
          docNo: 'MW-010',
          state: t('finance.salary.stateRetro'),
          date: '31.10.2026',
        }),
      ),
    ).toBeVisible();
    // The card and the month differ: shown, the record has no note.
    expect(
      dialog.getByText(
        plain(
          t('finance.salary.cardToMonth', {
            card: money(80_000),
            amount: money(70_000),
            reason: '',
          }),
        ),
        { normalizer: plain },
      ),
    ).toBeVisible();
    // Nothing left to pay and no earlier month open (AN-126).
    expect(dialog.queryByRole('button', { name: (name) => name.startsWith('Ödə') })).toBeNull();
    expect(dialog.queryAllByRole('checkbox')).toHaveLength(0);
  });

  test('J7-5: the pay day comes from the employee list', async () => {
    const { dialog } = await openSalary();
    expect(
      dialog.getAllByText(t('finance.salary.sub', { position: 'Briqadir', payday: '1-5' })),
    ).toHaveLength(1);
    expect(
      dialog.getByText(t('finance.salary.sub', { position: 'Bağban', payday: '1-5' })),
    ).toBeVisible();
  });

  test('J7-6: «Bütün bağlar» asks `farmId=all` (Q446 a, BR-05) and writes nothing', async () => {
    const reads = sent('GET', /\/v1\/finance\/salaries$/);
    signInAs('sahib@shoomla.az');
    useFarmScopeStore.setState({ selection: ALL_FARMS });
    renderApp(`${MODULE_PATHS.finance}?tab=opex`);
    const button = await screen.findByRole('button', {
      name: t('finance.expenses.calculateSalary'),
    });
    expect(button).toBeDisabled();
    expect(reads.map((call) => call.url.searchParams.get('farmId'))).toContain('all');
  });
});

describe('BW8j7 the booking', () => {
  test('J7-7: two employees owed: rows by id only, no paidNow, no payer, no query', async () => {
    const posts = sent('POST', /\/v1\/finance\/salaries\/calculate$/);
    const view = await openSalary();
    const { dialog } = view;
    await owedAll(view, dialog);
    await assign(view, dialog);
    await waitFor(() => expect(confirmOf(dialog)).toBeEnabled());
    // «Ödəyən» only when money leaves.
    expect(
      dialog.queryByRole('combobox', { name: new RegExp(t('finance.salary.executedBy')) }),
    ).toBeNull();
    await view.user.click(confirmOf(dialog));
    expect(
      await screen.findByText(t('finance.salary.saved', { count: 2, month: OCTOBER })),
    ).toBeVisible();
    expect(posts).toHaveLength(1);
    expect(posts[0]!.url.search).toBe('');
    const body = await bodyOf(posts[0]);
    expect(keysOf(body)).toEqual(['assignedById', 'clientUuid', 'farmId', 'month', 'rows']);
    expect(body).toMatchObject({ farmId: 'f1', month: OCTOBER, assignedById: 'emp-f1-2' });
    expect(body.rows).toEqual([{ employeeId: 'emp-f1-1' }, { employeeId: 'emp-f1-2' }]);
  });

  test('J7-8: a changed amount goes with its note, the other row by id only', async () => {
    const posts = sent('POST', /\/v1\/finance\/salaries\/calculate$/);
    const view = await openSalary();
    const { dialog } = view;
    await owedAll(view, dialog);
    const amount = dialog.getByRole('textbox', { name: 'Elşən Quliyev: məbləğ' });
    await view.user.clear(amount);
    await view.user.type(amount, '700');
    await view.user.type(
      dialog.getByRole('textbox', { name: t('finance.salary.reason') }),
      'az işləyib',
    );
    await assign(view, dialog);
    await waitFor(() => expect(confirmOf(dialog)).toBeEnabled());
    await view.user.click(confirmOf(dialog));
    await screen.findByText(t('finance.salary.saved', { count: 2, month: OCTOBER }));
    expect((await bodyOf(posts[0])).rows).toEqual([
      { employeeId: 'emp-f1-1', amount: 70_000, note: 'az işləyib' },
      { employeeId: 'emp-f1-2' },
    ]);
  });

  test('J7-9 / J7-10: a server error of the preview: «—», no full payment, a typed part goes with a cash payer', async () => {
    const previews = sent('POST', /\/v1\/finance\/salaries\/preview$/);
    const posts = sent('POST', /\/v1\/finance\/salaries\/calculate$/);
    server.use(http.post(`${v1}/finance/salaries/preview`, () => refuse(500, 'INTERNAL')));
    const view = await openSalary();
    const { dialog } = view;
    // The second row owed: one row leaves the kassa.
    await view.user.click(dialog.getAllByRole('button', { name: t('finance.salary.owed') })[1]!);
    await assign(view, dialog);
    // The payer list is the farm's cash list: the owner (a system user) is in it (J1-18, Q512 a).
    await pick(view, dialog, new RegExp(t('finance.salary.executedBy')), 'Elçin Şəfa (siz)');
    await waitFor(() => expect(previews.length).toBeGreaterThan(0));
    expect(dialog.getByText(t('finance.salary.total', { count: 2, summary: '—' }))).toBeVisible();
    // What an advance covers is not known: the full amount is not sent (sync C4b-3).
    expect(await dialog.findByText(t('finance.salary.noFigures'), { exact: false })).toBeVisible();
    expect(confirmOf(dialog)).toBeDisabled();
    await view.user.click(
      dialog.getAllByRole('button', { name: t('finance.salary.partOpen') })[0]!,
    );
    const part = dialog.getByRole('textbox', { name: t('finance.salary.paidNow') });
    await view.user.clear(part);
    await view.user.type(part, '300');
    await waitFor(() => expect(confirmOf(dialog)).toBeEnabled());
    await view.user.click(confirmOf(dialog));
    expect(await screen.findByText(/ÖD-\d+/)).toBeVisible();
    const body = await bodyOf(posts[0]);
    expect(body.paidById).toBe('u-owner');
    expect(body.rows).toEqual([
      { employeeId: 'emp-f1-1', paidNow: 30_000 },
      { employeeId: 'emp-f1-2' },
    ]);
  });

  // FINAL-2026-12 FF-g-2 (docs/inventory/drafts/ff-frontend-fixes.md FF-g2): the preview names the dialog's farm.
  test('FF-g-2: the salaries preview body carries the dialog farm', async () => {
    const previews = sent('POST', /\/v1\/finance\/salaries\/preview$/);
    await openSalary();
    await waitFor(() => expect(previews.length).toBeGreaterThan(0));
    for (const call of previews) expect(await bodyOf(call)).toMatchObject({ farmId: 'f1' });
  });

  test('J7-9: with the preview the paid part is the backend figure; a typed part is sent as typed', async () => {
    signInAs('sahib@shoomla.az');
    configureApiAuth(createSessionBridge(() => undefined));
    // Elşən holds a 200 ₼ advance: the preview pays 600 ₼ out of the kassa (the finance.test F10 setup).
    db.parties = [
      ...db.parties,
      { ...(db.parties[0] as (typeof db.parties)[number]), id: 'emp-f1-1', name: 'Elşən Quliyev' },
    ];
    await financeApi.createPayment({
      farmId: 'f1',
      employeeId: 'emp-f1-1',
      amount: 20_000,
      businessDate: TODAY,
      assignedById: 'emp-f1-2',
      paidById: 'emp-f1-2',
      clientUuid: crypto.randomUUID(),
    });
    const posts = sent('POST', /\/v1\/finance\/salaries\/calculate$/);
    const view = await openSalary();
    const { dialog } = view;
    // Rauf: «qismən ödə» 300 ₼.
    await view.user.click(
      dialog.getAllByRole('button', { name: t('finance.salary.partOpen') })[1]!,
    );
    const part = dialog.getByRole('textbox', { name: t('finance.salary.paidNow') });
    await view.user.clear(part);
    await view.user.type(part, '300');
    await assign(view, dialog);
    await pick(view, dialog, new RegExp(t('finance.salary.executedBy')), 'Elşən Quliyev');
    await dialog.findByText(
      plain(t('finance.salary.advance', { amount: money(20_000), kassa: money(60_000) })),
      { normalizer: plain },
    );
    await waitFor(() => expect(confirmOf(dialog)).toBeEnabled());
    await view.user.click(confirmOf(dialog));
    await screen.findByText(/ÖD-\d+/);
    expect((await bodyOf(posts[0])).rows).toEqual([
      { employeeId: 'emp-f1-1', paidNow: 60_000 },
      { employeeId: 'emp-f1-2', paidNow: 30_000 },
    ]);
  });

  test('J7-11: the running month needs a reason of 5 letters; a closed season asks the late reason', async () => {
    const posts = sent('POST', /\/v1\/finance\/salaries\/calculate$/);
    server.use(
      http.post(
        `${v1}/finance/salaries/calculate`,
        () =>
          refuse(422, 'VALIDATION', {
            rule: 'R-07f',
            details: { field: 'lateReason', seasonIds: ['sz-f1-alma'] },
          }),
        { once: true },
      ),
    );
    const view = await openSalary(TODAY.slice(0, 7));
    const { dialog } = view;
    await owedAll(view, dialog);
    await assign(view, dialog);
    const early = dialog.getByRole('textbox', { name: t('finance.salary.earlyReason') });
    await view.user.type(early, 'tez');
    expect(confirmOf(dialog)).toBeDisabled();
    await view.user.type(early, ' yazılır');
    await waitFor(() => expect(confirmOf(dialog)).toBeEnabled());
    await view.user.click(confirmOf(dialog));
    const late = await dialog.findByRole('textbox', { name: t('finance.salary.lateReason') });
    expect(confirmOf(dialog)).toBeDisabled();
    await view.user.type(late, 'gec yazılır');
    await waitFor(() => expect(confirmOf(dialog)).toBeEnabled());
    await view.user.click(confirmOf(dialog));
    await screen.findByText(t('finance.salary.saved', { count: 2, month: TODAY.slice(0, 7) }));
    const [first, second] = [await bodyOf(posts[0]), await bodyOf(posts[1])];
    expect(first.earlyReason).toBe('tez yazılır');
    expect(first.lateReason).toBeUndefined();
    expect(second).toMatchObject({ earlyReason: 'tez yazılır', lateReason: 'gec yazılır' });
    // The reason changed the body: a new key, else the backend answers the first record (sync C4b).
    expect(second.clientUuid).not.toBe(first.clientUuid);
  });

  test('J7-12: 409 DUPLICATE marks the named rows and reloads the month', async () => {
    server.use(
      http.post(
        `${v1}/finance/salaries/calculate`,
        () =>
          refuse(409, 'DUPLICATE', {
            details: { month: OCTOBER, employeeIds: ['emp-f1-2'], docNos: ['MW-004'] },
          }),
        { once: true },
      ),
    );
    const view = await openSalary();
    const { dialog } = view;
    const reads = sent('GET', /\/v1\/finance\/salaries$/);
    await owedAll(view, dialog);
    await assign(view, dialog);
    await waitFor(() => expect(confirmOf(dialog)).toBeEnabled());
    await view.user.click(confirmOf(dialog));
    expect(await dialog.findByText(t('finance.salary.duplicate'))).toBeVisible();
    await waitFor(() => expect(reads.length).toBeGreaterThan(0));
  });

  test('J7-9: a row the backend refuses is named under the row (Q568 a)', async () => {
    server.use(
      http.post(
        `${v1}/finance/salaries/calculate`,
        () =>
          refuse(422, 'VALIDATION', {
            rule: '3.8.5-salary',
            details: { field: 'rows[0].paidNow', payable: 50_000 },
          }),
        { once: true },
      ),
    );
    const view = await openSalary();
    const { dialog } = view;
    await view.user.click(dialog.getAllByRole('button', { name: t('finance.salary.owed') })[1]!);
    await assign(view, dialog);
    await pick(view, dialog, new RegExp(t('finance.salary.executedBy')), 'Elçin Şəfa (siz)');
    await waitFor(() => expect(confirmOf(dialog)).toBeEnabled());
    await view.user.click(confirmOf(dialog));
    expect(
      await dialog.findByText(plain(t('finance.salary.paidOver', { amount: money(50_000) })), {
        normalizer: plain,
      }),
    ).toBeVisible();
  });

  test('J7-16: a double click sends one POST; a retry after a refusal keeps the key', async () => {
    const posts = sent('POST', /\/v1\/finance\/salaries\/calculate$/);
    server.use(
      http.post(
        `${v1}/finance/salaries/calculate`,
        () => refuse(409, 'OVERDRAFT', { rule: 'R-01', details: { balance: 100 } }),
        { once: true },
      ),
    );
    const view = await openSalary();
    const { dialog } = view;
    await owedAll(view, dialog);
    await assign(view, dialog);
    await waitFor(() => expect(confirmOf(dialog)).toBeEnabled());
    await slowDoubleClick(confirmOf(dialog));
    await waitFor(() => expect(posts).toHaveLength(1));
    await waitFor(() => expect(confirmOf(dialog)).toBeEnabled());
    await view.user.click(confirmOf(dialog));
    await screen.findByText(t('finance.salary.saved', { count: 2, month: OCTOBER }));
    expect(posts).toHaveLength(2);
    expect((await bodyOf(posts[1])).clientUuid).toBe((await bodyOf(posts[0])).clientUuid);
  });
});

type BookBody = Parameters<typeof financeApi.calculateSalaries>[0];
describe('BW8j7 the mock answers the backend', () => {
  const book = (rows: BookBody['rows'], extra: Partial<BookBody> = {}) =>
    financeApi.calculateSalaries({
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      month: OCTOBER,
      assignedById: 'emp-f1-2',
      rows,
      ...extra,
    });
  beforeEach(() => {
    signInAs('sahib@shoomla.az');
    configureApiAuth(createSessionBridge(() => undefined));
  });

  test('J7-13: `SalaryBookingResponseDTO`; a paid row names its payment', async () => {
    const answer = await book(
      [{ employeeId: 'emp-f1-1', paidNow: 80_000 }, { employeeId: 'emp-f1-2' }],
      {
        paidById: 'emp-f1-1',
      },
    );
    expect(keysOf(answer)).toEqual(['businessDate', 'month', 'rows']);
    expect(answer).toMatchObject({ month: OCTOBER, businessDate: '2026-10-31' });
    // What the screen reads: the money keys are left out for a writer without it (sync C4b).
    expect(keysOf(answer.rows[0])).toEqual(['docNo', 'employeeId', 'eventId', 'paymentDocNo']);
    expect(answer.rows[0]!.paymentDocNo).toMatch(/^ÖD-/);
    expect(answer.rows[1]).toMatchObject({ paymentDocNo: null });
    // The month's list reads it back by the DTO.
    const month = await financeApi.salaries('f1', OCTOBER);
    expect(month.rows.find((row) => row.employeeId === 'emp-f1-2')?.booked).toMatchObject({
      docNo: answer.rows[1]!.docNo,
      amount: 80_000,
      retro: false,
      businessDate: '2026-10-31',
    });
  });

  test('the backend rules: paidNow ≥ 1, the payer only with money, a changed amount needs a note, the payable cap, the key, the stamp', async () => {
    await expect(book([{ employeeId: 'emp-f1-1', paidNow: 0 }])).rejects.toMatchObject({
      status: 422,
    });
    await expect(
      book([{ employeeId: 'emp-f1-1' }], { paidById: 'emp-f1-1' }),
    ).rejects.toMatchObject({ status: 422, rule: 'R-26' });
    await expect(book([{ employeeId: 'emp-f1-1', paidNow: 1_000 }])).rejects.toMatchObject({
      status: 422,
      rule: 'R-26',
    });
    await expect(book([{ employeeId: 'emp-f1-1', amount: 70_000 }])).rejects.toMatchObject({
      status: 422,
      field: 'rows[0].note',
    });
    await expect(
      book([{ employeeId: 'emp-f1-1', paidNow: 90_000 }], { paidById: 'emp-f1-1' }),
    ).rejects.toMatchObject({ status: 422, field: 'rows[0].paidNow' });
    const body = {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      month: OCTOBER,
      assignedById: 'emp-f1-2',
      rows: [{ employeeId: 'emp-f1-1' }],
    };
    const first = await financeApi.calculateSalaries(body);
    await expect(financeApi.calculateSalaries(body)).resolves.toEqual(first);
    await expect(
      financeApi.calculateSalaries({ ...body, clientUuid: crypto.randomUUID() }),
    ).rejects.toMatchObject({
      code: 'DUPLICATE',
      details: { month: OCTOBER, employeeIds: ['emp-f1-1'] },
    });
    // The running month without its reason (Z-03 b).
    await expect(
      book([{ employeeId: 'emp-f1-2' }], { month: TODAY.slice(0, 7) }),
    ).rejects.toMatchObject({ status: 422, rule: '3.8.5-salary', field: 'earlyReason' });
  });

  test('J7-14: the Menecer: no «Maaş hesabla», no salary read; the mock refuses both', async () => {
    const reads = sent('GET', /\/v1\/finance\/salaries$/);
    signInAs('menecer@shoomla.az');
    useFarmScopeStore.setState({ selection: 'f1' });
    renderApp(`${MODULE_PATHS.finance}?tab=opex`);
    expect(
      await screen.findByText(
        t('finance.expenses.salaryLine', { count: '—', month: '2026-11', done: '—', left: '—' }),
      ),
    ).toBeVisible();
    expect(screen.queryByText(t('finance.expenses.salaryError'))).toBeNull();
    expect(
      screen.queryByRole('button', { name: t('finance.expenses.calculateSalary') }),
    ).toBeNull();
    expect(reads).toHaveLength(0);
    await expect(financeApi.salaries('f1', OCTOBER)).rejects.toMatchObject({
      status: 403,
      code: 'FORBIDDEN_SCOPE',
    });
    await expect(
      financeApi.calculateSalaries({
        clientUuid: crypto.randomUUID(),
        farmId: 'f1',
        month: OCTOBER,
        assignedById: 'emp-f1-2',
        rows: [{ employeeId: 'emp-f1-1' }],
      }),
    ).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN_SCOPE' });
  });
});

describe('BW8j7 the other readers', () => {
  test('J7-15: «Bu gün» reads the pending months for a salary reader only', async () => {
    const pending = sent('GET', /\/v1\/finance\/salaries\/pending$/);
    signInAs('sahib@shoomla.az');
    useFarmScopeStore.setState({ selection: 'f1' });
    renderApp(`${MODULE_PATHS.finance}?tab=cash`);
    expect(
      await screen.findByText(
        t('finance.balances.salaryGroup', {
          month: t('finance.salary.months.m10'),
          year: '2026',
          count: 2,
        }),
      ),
    ).toBeVisible();
    expect(queryOf(pending[0]!.url)).toEqual({
      farmId: 'f1',
      dueOnly: 'true',
      page: '1',
      limit: '100',
    });
    const asked = pending.length;
    cleanupAndRender('menecer@shoomla.az', `${MODULE_PATHS.finance}?tab=cash`);
    const pay = await screen.findByRole('heading', { name: t('finance.balances.payToday') });
    // The section loaded (its «i» follows the data), with no pending read for a role without the salary read.
    expect(
      within(pay.parentElement!).getByRole('button', { name: t('common.explain') }),
    ).toBeVisible();
    expect(pending).toHaveLength(asked);
  });

  test('override 3: the lot form «Ödəyən» is the farm cash list', async () => {
    signInAs('sahib@shoomla.az');
    useFarmScopeStore.setState({ selection: 'f1' });
    const view = renderApp(`${MODULE_PATHS.finance}?tab=storage-lots`);
    await view.user.click(
      await screen.findByRole('button', { name: t('finance.tabs.storage-lots.action') }),
    );
    const form = within(await screen.findByRole('dialog', { name: t('finance.lotForm.title') }));
    await view.user.click(form.getByRole('button', { name: t('finance.lotForm.sourcePurchase') }));
    const payer = await form.findByRole('combobox', {
      name: new RegExp(`^${t('finance.lotForm.paidBy')}`),
    });
    await view.user.click(payer);
    expect(
      await within(payer.parentElement!).findByRole('option', { name: 'Elçin Şəfa (siz)' }),
    ).toBeVisible();
  });
});

/** A second render in the same test (the first one unmounted). */
function cleanupAndRender(email = 'sahib@shoomla.az', path = `${MODULE_PATHS.finance}?tab=opex`) {
  cleanup();
  signInAs(email);
  return renderApp(path);
}
