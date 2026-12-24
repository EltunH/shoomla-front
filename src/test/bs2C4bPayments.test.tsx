// Backend sync, slice C4b (docs/backend/sync-2026-12/c4.md, rows 30-53): debts, payments, crew wages, salaries and opening
// balances on the finished backend's answers. A «blind» reader is a role whose money switch is off.
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { createSessionBridge } from '@/features/auth';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { financeApi } from '@/features/finance/api/financeApi';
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
const plain = (text: string) => text.replace(/\s/g, ' ');

/** The Mühasib of f1 without «Pul məbləğlərini görür»; their finance stays FULL. */
function blindAccountant() {
  const row = roleMatrixOf('f1').find((item) => item.role === 'ACCOUNTANT')!;
  row.modules.finance = 'FULL';
  row.toggles = row.toggles.map((item) =>
    item.key === 'SEE_MONEY' ? { ...item, on: false } : item,
  );
}
type Sent = { url: URL; body: Promise<Record<string, unknown>> };
function sent(method: string, path: RegExp) {
  const calls: Sent[] = [];
  server.events.on('request:start', ({ request }) => {
    const url = new URL(request.url);
    if (request.method !== method || !path.test(url.pathname)) return;
    const body = method === 'GET' ? Promise.resolve({}) : request.clone().json();
    calls.push({ url, body: body as Sent['body'] });
  });
  return calls;
}
const refuse = (path: string, status: number, error: object, once = false) =>
  server.use(
    http.post(
      `${v1}${path}`,
      () =>
        HttpResponse.json({ error: { message: 'refused', requestId: 'r', ...error } }, { status }),
      { once },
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
type User = ReturnType<typeof open>['user'];
type Scope = Pick<typeof screen, 'getByRole'>;
async function pick(user: User, form: Scope, label: RegExp) {
  const box = form.getByRole('combobox', { name: label });
  await user.click(box);
  const [first] = await within(box.parentElement!).findAllByRole('option');
  await user.click(first!);
}

const PAY_TITLE = new RegExp(`^${t('finance.payment.titleOut', { party: '' }).trim()} `);
const REFUSED = t('common.errors.generic');
/** «Ödə» of the first supplier of «Verəcək — kənar», with the persons picked. */
async function openPayment(email = SAHIB) {
  const { user } = open('cash&section=payable', email);
  const [button] = await screen.findAllByRole('button', { name: PAY_TITLE });
  await user.click(button!);
  const form = within(await screen.findByRole('dialog', { name: PAY_TITLE }));
  await pick(user, form, new RegExp(`^${t('finance.payment.assignedBy')}`));
  const payer = form.getByRole('combobox', {
    name: new RegExp(`^${t('finance.payment.paidBy')}`),
  });
  if ((payer as HTMLInputElement).value === '')
    await pick(user, form, new RegExp(`^${t('finance.payment.paidBy')}`));
  const save = () => form.getByRole('button', { name: t('finance.payment.save') });
  const amount = () => form.getByRole('textbox', { name: /^Məbləğ/ });
  const note = () => form.getByRole('textbox', { name: t('finance.payment.note') });
  return { user, form, save, amount, note };
}
/** «Maaş hesabla» of the month under way with its reason and the persons. */
async function openSalary(email = SAHIB) {
  const { user } = open('opex', email);
  await user.click(
    await screen.findByRole('button', { name: t('finance.expenses.calculateSalary') }),
  );
  const form = within(await screen.findByRole('dialog', { name: /maaşları$/ }));
  await form.findAllByRole('checkbox');
  await user.type(
    form.getByRole('textbox', { name: t('finance.salary.earlyReason') }),
    'işçi tezdən gedir',
  );
  await pick(user, form, new RegExp(`^${t('finance.salary.assignedBy')}`));
  const save = () => form.getByRole('button', { name: t('finance.salary.confirm') });
  const payer = () => pick(user, form, new RegExp(`^${t('finance.salary.executedBy')}`));
  return { user, form, save, payer };
}

describe('1: a writer without the money books the card salary', () => {
  test('the list parses, no amount and no payment go, the saved booking closes the dialog', async () => {
    blindAccountant();
    const previews = sent('POST', /\/salaries\/preview$/);
    const posts = sent('POST', /\/salaries\/calculate$/);
    const { user, form, save } = await openSalary(MUHASIB);
    expect(form.queryByRole('button', { name: t('finance.salary.paid') })).toBeNull();
    expect(form.queryByRole('combobox', { name: /^Ödəyən/ })).toBeNull();
    expect(form.queryByText(/0,00/)).toBeNull();
    await waitFor(() => expect(save()).toBeEnabled());
    await user.click(save());
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /maaşları$/ })).toBeNull());
    expect(posts).toHaveLength(1);
    const { rows, paidById } = (await posts[0]!.body) as {
      rows: object[];
      paidById?: string;
    };
    expect(paidById).toBeUndefined();
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) expect(Object.keys(row)).toEqual(['employeeId']);
    expect(previews).toHaveLength(0);
  });

  test('a typed amount says why before it goes', async () => {
    blindAccountant();
    const posts = sent('POST', /\/salaries\/calculate$/);
    const { user, form, save } = await openSalary(MUHASIB);
    await user.type(form.getAllByRole('textbox', { name: /: məbləğ$/ })[0]!, '500');
    await waitFor(() => expect(save()).toBeDisabled());
    await user.type(form.getByRole('textbox', { name: t('finance.salary.reason') }), 'yarım ay');
    await waitFor(() => expect(save()).toBeEnabled());
    await user.click(save());
    await waitFor(() => expect(posts).toHaveLength(1));
    const { rows } = (await posts[0]!.body) as { rows: object[] };
    expect(rows).toContainEqual(expect.objectContaining({ amount: 50_000, note: 'yarım ay' }));
  });

  test('the counts of the month come from `meta.sum`', async () => {
    as(SAHIB);
    server.use(
      http.get(`${v1}/finance/salaries`, () =>
        HttpResponse.json({
          data: [],
          meta: {
            page: 1,
            limit: 100,
            total: 0,
            totalCapped: false,
            sum: { calculatedCount: 3, pendingCount: 2 },
          },
        }),
      ),
    );
    expect(await financeApi.salaries('f1', '2026-10')).toMatchObject({
      calculatedCount: 3,
      pendingCount: 2,
    });
  });
});

describe('2: a repeated request keeps its key, a changed one takes a new one', () => {
  test('a payment', async () => {
    const posts = sent('POST', /\/payments$/);
    refuse('/payments', 500, { code: 'INTERNAL' });
    const { user, save, note } = await openPayment();
    await waitFor(() => expect(save()).toBeEnabled());
    for (const count of [1, 2]) {
      await user.click(save());
      await waitFor(() => expect(posts).toHaveLength(count));
      await waitFor(() => expect(save()).toBeEnabled());
    }
    await user.type(note(), 'düzəliş');
    await user.click(save());
    await waitFor(() => expect(posts).toHaveLength(3));
    const keys = await Promise.all(posts.map(async (item) => (await item.body).clientUuid));
    expect(keys[1]).toBe(keys[0]);
    expect(keys[2]).not.toBe(keys[0]);
  });

  test('a salary booking', async () => {
    const posts = sent('POST', /\/salaries\/calculate$/);
    refuse('/finance/salaries/calculate', 500, { code: 'INTERNAL' });
    const { user, form, save, payer } = await openSalary();
    await payer();
    for (const count of [1, 2]) {
      await waitFor(() => expect(save()).toBeEnabled());
      await user.click(save());
      await waitFor(() => expect(posts).toHaveLength(count));
    }
    await waitFor(() => expect(save()).toBeEnabled());
    await user.click(form.getAllByRole('checkbox')[0]!);
    await waitFor(() => expect(save()).toBeEnabled());
    await user.click(save());
    await waitFor(() => expect(posts).toHaveLength(3));
    const keys = await Promise.all(posts.map(async (item) => (await item.body).clientUuid));
    expect(keys[1]).toBe(keys[0]);
    expect(keys[2]).not.toBe(keys[0]);
  });
});

describe('3: the figures of a salary', () => {
  test('a refused preview shuts the booking and says why', async () => {
    refuse('/finance/salaries/preview', 422, { code: 'VALIDATION', rule: '3.8.5-payroll' });
    const { form, save } = await openSalary();
    expect(await form.findByText(REFUSED)).toBeVisible();
    expect(save()).toBeDisabled();
  });

  test('a server error: no full payment by a guess, a debt or a typed part goes', async () => {
    refuse('/finance/salaries/preview', 500, { code: 'INTERNAL' });
    const posts = sent('POST', /\/salaries\/calculate$/);
    const { user, form, save, payer } = await openSalary();
    await payer();
    expect(await form.findByText(t('finance.salary.noFigures'))).toBeVisible();
    expect(save()).toBeDisabled();
    for (const button of form.getAllByRole('button', { name: t('finance.salary.owed') }))
      await user.click(button);
    await waitFor(() => expect(save()).toBeEnabled());
    await user.click(save());
    await waitFor(() => expect(posts).toHaveLength(1));
    const { rows } = (await posts[0]!.body) as { rows: { paidNow?: number }[] };
    expect(rows.every((row) => row.paidNow === undefined)).toBe(true);
  });

  test('both cash refusals of the booking have their own text', async () => {
    refuse('/finance/salaries/calculate', 409, {
      code: 'HARD_CAP_RETRO',
      details: { farmId: 'f1', day: '2026-11-03', closing: -500, balance: 0 },
    });
    const { user, save, payer } = await openSalary();
    await payer();
    await waitFor(() => expect(save()).toBeEnabled());
    await user.click(save());
    const day = plain(
      t('finance.payment.errors.retroDay', {
        day: formatDate('2026-11-03'),
        closing: formatMoney(-500),
      }),
    );
    expect(await screen.findByText(day)).toBeVisible();
    refuse('/finance/salaries/calculate', 409, { code: 'OVERDRAFT', details: { balance: 0 } });
    await waitFor(() => expect(save()).toBeEnabled());
    await user.click(save());
    expect(await screen.findByText(t('finance.payment.errors.overdraftSaved'))).toBeVisible();
  });
});

describe('4: the refusals of a payment', () => {
  test('a refused preview shuts the save; a server error leaves it open', async () => {
    refuse('/payments/preview', 422, { code: 'VALIDATION', rule: '3.9.5-target' });
    const { form, save, amount, user } = await openPayment();
    expect(await form.findByText(t('finance.payment.errors.target'))).toBeVisible();
    expect(save()).toBeDisabled();
    refuse('/payments/preview', 500, { code: 'INTERNAL' });
    await user.clear(amount());
    await user.type(amount(), '7');
    await waitFor(() => expect(save()).toBeEnabled());
  });

  const day = formatDate('2026-11-03');
  test.each([
    [
      'a past day short of cash',
      409,
      {
        code: 'HARD_CAP_RETRO',
        details: { farmId: 'f1', day: '2026-11-03', closing: -500, balance: 0 },
      },
      () => t('finance.payment.errors.retroDay', { day, closing: formatMoney(-500) }),
    ],
    [
      'before the oldest open debt',
      422,
      {
        code: 'VALIDATION',
        rule: 'B10',
        details: { field: 'businessDate', minDate: '2026-11-03' },
      },
      () => t('finance.payment.errors.dateEarly', { date: day }),
    ],
    [
      'before a named debt',
      422,
      {
        code: 'VALIDATION',
        rule: '3.9.5-target',
        details: { field: 'targets[0]', debtDate: '2026-11-03' },
      },
      () => t('finance.payment.errors.dateEarly', { date: day }),
    ],
    [
      'a day to come names no field',
      422,
      { code: 'VALIDATION', rule: '3.0.9-3', details: { today: '2026-11-03' } },
      () => t('finance.payment.errors.futureDate'),
    ],
  ])('%s: under the date', async (_name, status, error, text) => {
    refuse('/payments', status, error);
    const { user, form, save } = await openPayment();
    await waitFor(() => expect(save()).toBeEnabled());
    await user.click(save());
    const date = form.getByLabelText(new RegExp(`^${t('finance.payment.date')}`));
    await waitFor(() => expect(date).toHaveAccessibleDescription(text()));
  });

  test('a 403 without `owed` is no right, with it «more than owed»', async () => {
    as(SAHIB);
    const crews = await financeApi.balances('f1', 'PAYABLE');
    const person = crews.find((row) => row.partyType === 'EMPLOYEE' || row.partyType === 'WORKER')!;
    const path = person.partyType === 'WORKER' ? '/payments/wages' : '/payments/employees';
    const over = person.partyType === 'WORKER' ? 'overWage' : 'overEmployee';
    const { user } = open('cash&section=payable');
    await user.click(
      await screen.findByRole('button', {
        name: t('finance.payment.titleOut', { party: person.partyName }),
      }),
    );
    const form = within(await screen.findByRole('dialog', { name: PAY_TITLE }));
    await pick(user, form, new RegExp(`^${t('finance.payment.assignedBy')}`));
    const save = () => form.getByRole('button', { name: t('finance.payment.save') });
    refuse(path, 403, { code: 'FORBIDDEN_SCOPE' });
    await waitFor(() => expect(save()).toBeEnabled());
    await user.click(save());
    expect(await screen.findByText(t('common.errors.forbidden'))).toBeVisible();
    refuse(path, 403, { code: 'FORBIDDEN_SCOPE', details: { owed: 100 } });
    await waitFor(() => expect(save()).toBeEnabled());
    await user.click(save());
    expect(await screen.findByText(t(`finance.payment.errors.${over}`))).toBeVisible();
  });
});

describe('5: the balance sections', () => {
  test('a crew’s wages are asked by its category, a shared wage among them', async () => {
    as(SAHIB);
    const asked: (string | null)[] = [];
    server.use(
      http.get(`${v1}/balances/wages`, ({ request }) => {
        asked.push(new URL(request.url).searchParams.get('categoryId'));
        return HttpResponse.json({
          data: [
            {
              eventId: 'e1',
              docNo: 'Sİ-9',
              businessDate: '2026-11-03',
              amount: 900,
              open: 400,
              dueOn: '2026-11-07',
              overdueDays: null,
              description: 'budama',
            },
          ],
          meta: { page: 1, limit: 100, total: 1, totalCapped: false },
        });
      }),
    );
    const items = await financeApi.payeeItems('f1', 'WORKER', 'wc-f1-hemyeli');
    expect(asked).toEqual(['wc-f1-hemyeli']);
    expect(items).toMatchObject([{ id: 'e1', remaining: 400 }]);
  });

  test('a reader without the money: «—», the reason, and no refused read', async () => {
    blindAccountant();
    const reads = sent(
      'GET',
      /\/balances(\/(summary|today|nisye|employees|wages.*))?$|\/payroll-today$/,
    );
    const { user } = open('cash', MUHASIB);
    const HIDDEN = t('finance.balances.hidden');
    expect((await screen.findAllByText(HIDDEN)).length).toBeGreaterThan(0);
    for (const card of ['receivableExternal', 'payableExternal'] as const) {
      const button = screen.getByRole('button', {
        name: new RegExp(t(`finance.balances.${card}`)),
      });
      expect(button).toHaveTextContent('—');
      await user.click(button);
      expect(await screen.findByText(HIDDEN)).toBeVisible();
    }
    expect(screen.queryByRole('button', { name: t('common.actions.retry') })).toBeNull();
    expect(reads.map((item) => item.url.pathname)).toEqual([]);
  });

  test('the party-less line of one orchard has its last date', async () => {
    as(SAHIB);
    const real = await financeApi.balanceSummary('f1');
    server.use(
      http.get(`${v1}/balances/summary`, () =>
        HttpResponse.json({
          data: { ...real, payableNoParty: 700, payableNoPartyLastDate: '2026-11-03' },
        }),
      ),
    );
    open('cash&section=payable');
    const name = await screen.findByText(t('finance.balances.noParty'));
    expect(name.closest('[data-row]')).toHaveTextContent(
      t('finance.balances.lastMovement', { date: formatDate('2026-11-03') }),
    );
  });

  test('a cut «Bu gün» list says so', async () => {
    server.use(
      http.get(`${v1}/balances/today`, () =>
        HttpResponse.json({ data: { payables: [], more: true } }),
      ),
    );
    open('cash');
    expect(await screen.findByText(t('finance.balances.more'))).toBeVisible();
  });
});

describe('6: an opening balance', () => {
  test('the same record again after its cancel is a new one', async () => {
    // The list without the cancelled record, as after a cancel in this very card.
    server.use(
      http.get(`${v1}/finance/opening-balances`, () =>
        HttpResponse.json({
          data: [],
          meta: { page: 1, limit: 100, total: 0, totalCapped: false },
        }),
      ),
    );
    const posts = sent('POST', /\/opening-balances$/);
    const { user } = open('cash&section=payable');
    await user.click(await screen.findByRole('button', { name: t('finance.opening.button') }));
    const form = within(await screen.findByRole('dialog'));
    const fill = async () => {
      const box = form.getByRole('combobox');
      await waitFor(() => expect(within(box).getAllByRole('option').length).toBeGreaterThan(1));
      await user.selectOptions(box, within(box).getAllByRole('option')[1]!);
      await user.type(form.getByRole('textbox', { name: /^Məbləğ/ }), '15');
      await user.click(form.getByRole('button', { name: t('finance.opening.save') }));
    };
    for (const count of [1, 2]) {
      await fill();
      await waitFor(() => expect(posts).toHaveLength(count));
      await waitFor(() => expect(form.getByRole('textbox', { name: /^Məbləğ/ })).toHaveValue(''));
      db.openingBalances = [];
    }
    const [first, second] = await Promise.all(posts.map((item) => item.body));
    expect({ ...second, clientUuid: null }).toEqual({ ...first, clientUuid: null });
    expect(second!.clientUuid).not.toBe(first!.clientUuid);
  });
});
