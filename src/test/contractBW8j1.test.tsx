// Group BW8j, sub-slice BW8j1 (docs/inventory/drafts/bw8j-finance-exports.md «BW8j1», rows J1-1 .. J1-20): the kassa on
// the backend contract (api/openapi.json at cdf4568). `GET /v1/accounts/cash` without a query (an array of boxes, names
// from the session farms), the «Bütün bağlar» total from `GET /v1/dashboard/summary?farmId=all` (Q550 a), the cashbook
// as `CashbookLineResponseDTO` pages with the kind chips live (pending `kind`, Q551 re-decided b, BR-63), cancels with
// `{farmId, reason}`, the count void kept (pending `POST /v1/cash-counts/{id}/void`, Q552 re-decided b, BR-68), the cash
// operation bodies with `partyId` (Q553 a), `paidById` / `receivedById` (system users from `/v1/users/cash-persons`)
// and `debt` kept on a transfer (Q554 re-decided b, BR-62a); previews and the inter-farm read stay pending (BR-08, BR-62).
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { contractDrift } from '@/mocks/contractDrift';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { ok } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import { cashUsersOf } from '@/mocks/users';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const money = (qepik: number) => formatMoney(qepik).replace(/\s/g, ' ');
const keysOf = (body: object) => Object.keys(body).toSorted();
/** A name that starts with this text (its regex characters escaped). */
const startsWith = (text: string) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
const OWNER = 'Elçin Şəfa';
const driftOf = (op: string, key?: string) =>
  contractDrift.find((entry) => entry.op === op && entry.key === key);
/** A drift entry kept as `pending` with its backend request named (owner Q494 a). */
function expectPending(request: RegExp, op: string, key?: string) {
  const entry = driftOf(op, key);
  expect(entry?.slice).toBe('pending');
  expect(entry?.note).toMatch(request);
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
const userId = (email: string) => USERS.find((item) => item.email === email)!.id;
/** The mock backend called straight, as the given user. */
async function post(email: string, path: string, body: unknown) {
  const response = await fetch(`${v1}${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${issueSession(userId(email)).accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const json = (await response.json()) as { data?: Record<string, unknown> };
  return { status: response.status, data: json.data };
}
const missing = (method: 'get' | 'post', path: string) =>
  server.use(
    http[method](`${v1}${path}`, () =>
      HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Cannot route', requestId: 'r' } },
        { status: 404 },
      ),
    ),
  );
const params = (url: string | undefined) => new URL(url ?? 'http://x/').searchParams;

type Line = {
  source: 'CASH_OPERATION' | 'FIN_EVENT' | 'PAYMENT' | 'CASH_COUNT';
  id: string;
  docNo: string;
  businessDate: string;
  what: string;
  direction: 'IN' | 'OUT';
  amount: number;
  description: string;
};
const line = (seed: Partial<Line> & Pick<Line, 'id' | 'docNo'>): Line => ({
  source: 'CASH_OPERATION',
  businessDate: '2026-10-01',
  what: 'CASH_IN',
  direction: 'IN',
  amount: 20_000,
  description: '',
  ...seed,
});
/** The cashbook answered with these backend rows. */
const book = (rows: Line[], total = rows.length) =>
  server.use(
    http.get(`${v1}/accounts/cashbook`, () =>
      HttpResponse.json({ data: rows, meta: { page: 1, limit: 25, total, totalCapped: false } }),
    ),
  );

async function openCash(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
  await screen.findByText(t('finance.cash.balanceOf', { farm: 'Quba Bağı' }));
  return view;
}
async function openDrawer(user: UserEvent, op?: string) {
  await user.click(await screen.findByRole('button', { name: t('finance.tabs.cash.action') }));
  const drawer = within(await screen.findByRole('dialog', { name: t('finance.cashOp.title') }));
  if (op)
    await user.selectOptions(drawer.getByRole('combobox', { name: t('finance.cashOp.kind') }), op);
  return drawer;
}
type Drawer = Awaited<ReturnType<typeof openDrawer>>;
async function pick(user: UserEvent, drawer: Drawer, label: RegExp, option: string) {
  const box = drawer.getByRole('combobox', { name: label });
  await user.click(box);
  await user.click(await within(box.parentElement!).findByRole('option', { name: option }));
}
async function optionsOf(user: UserEvent, drawer: Drawer, label: RegExp) {
  const box = drawer.getByRole('combobox', { name: label });
  await user.click(box);
  const names = (await within(box.parentElement!).findAllByRole('option')).map((item) =>
    item.textContent.trim(),
  );
  await user.keyboard('{Escape}');
  return names;
}
const amountBox = (drawer: Drawer) =>
  drawer.getByRole('textbox', { name: startsWith(t('finance.payment.amount')) });
const saveButton = (drawer: Drawer) =>
  drawer.getByRole('button', { name: t('finance.cashOp.save') });
const cardOf = (farm: string) =>
  screen.getByText(t('finance.cash.balanceOf', { farm })).parentElement as HTMLElement;

describe('BW8j1 kassa boxes', () => {
  test('J1-1', async () => {
    const reads = recordRequests('GET', /\/v1\/accounts\/cash$/);
    server.use(
      http.get(`${v1}/accounts/cash`, () =>
        ok([
          {
            farmId: 'f1',
            balance: 1_234_500,
            lastCount: { businessDate: '2026-10-20', difference: -1_500 },
          },
          { farmId: 'f2', balance: 900, lastCount: null },
        ]),
      ),
    );
    await openCash();
    const card = within(cardOf('Quba Bağı'));
    expect(card.getByText(money(1_234_500))).toBeVisible();
    expect(
      card.getByText(
        t('finance.cash.lastCount', { date: '20.10.2026', result: `−${money(1_500)}` }),
      ),
    ).toBeVisible();
    // One orchard picked: its box only.
    expect(screen.queryByText(t('finance.cash.balanceOf', { farm: 'Şamaxı Bağı' }))).toBeNull();
    expect(reads.length).toBeGreaterThan(0);
    for (const url of reads) expect(new URL(url).search).toBe('');
    expect(driftOf('GET /v1/accounts/cash', 'farmId')).toBeUndefined();
  });

  test('J1-2', async () => {
    const totals = recordRequests('GET', /\/v1\/dashboard\/summary$/);
    server.use(
      http.get(`${v1}/accounts/cash`, () =>
        ok([
          { farmId: 'f1', balance: 100, lastCount: null },
          { farmId: 'f2', balance: 200, lastCount: null },
        ]),
      ),
      http.get(`${v1}/dashboard/summary`, () =>
        ok({
          cash: 999_900,
          cashByFarm: [],
          receivable: { total: 0, parties: 0, ofWhichNisye: 0, employeeAdvances: 0 },
          payable: { total: 0, parties: 0, employees: 0, wages: 0 },
          expected: 999_900,
          year: 2026,
          income: 0,
          expense: 0,
          profit: 0,
          capexAllYears: 0,
        }),
      ),
    );
    useFarmScopeStore.setState({ selection: ALL_FARMS });
    await openCash();
    expect(await screen.findByText(t('finance.cash.total'))).toBeVisible();
    // Deliberately not the boxes' sum: the page shows the backend's figure.
    expect(screen.getByText(money(999_900))).toBeVisible();
    expect(within(cardOf('Quba Bağı')).getByText(money(100))).toBeVisible();
    expect(within(cardOf('Şamaxı Bağı')).getByText(money(200))).toBeVisible();
    expect(params(totals[0]).get('farmId')).toBe('all');
  });

  test('J1-3', async () => {
    server.use(http.get(`${v1}/accounts/cash`, () => ok([])));
    await openCash();
    const card = within(cardOf('Quba Bağı'));
    expect(card.getByText('—')).toBeVisible();
    expect(card.queryByText(money(0))).toBeNull();
  });
});

describe('BW8j1 cashbook', () => {
  test('J1-4', async () => {
    const reads = recordRequests('GET', /\/v1\/accounts\/cashbook$/);
    book(
      [
        line({ id: 'a1', docNo: 'KS-010', description: 'Araz', amount: 20_000 }),
        line({ id: 'a2', docNo: 'KS-011', what: 'CASH_OUT', direction: 'OUT', amount: 5_000 }),
      ],
      40,
    );
    await openCash();
    const income = (await screen.findByText(`+${money(20_000)}`)).closest('tr')!;
    expect(income).toHaveTextContent('Mədaxil — Araz · KS-010');
    const spend = screen.getByText(`−${money(5_000)}`).closest('tr')!;
    expect(spend).toHaveTextContent('Məxaric · KS-011');
    expect(screen.getByText(t('finance.cashbook.older', { count: 38 }))).toBeVisible();
    const query = params(reads.at(-1));
    expect(query.get('farmId')).toBe('f1');
    expect(query.get('page')).toBe('1');
    expect(query.get('limit')).toBe('25');
    expect(query.has('kind')).toBe(false);
  });

  test('J1-5', async () => {
    expectPending(/BR-63/, 'GET /v1/accounts/cashbook', 'kind');
    const reads = recordRequests('GET', /\/v1\/accounts\/cashbook$/);
    const { user } = await openCash();
    const chip = screen.getByRole('button', { name: t('finance.cashbook.kinds.PURCHASE') });
    expect(chip).toBeEnabled();
    await user.click(chip);
    await waitFor(() => expect(params(reads.at(-1)).get('kind')).toBe('PURCHASE'));
    await waitFor(() => expect(screen.queryByText(/^Köçürmə — Şamaxı Bağı · KS-004$/)).toBeNull());
    const cells = await screen.findAllByRole('button', { name: /^Anbar alışı — / });
    expect(cells.length).toBeGreaterThan(0);
  });

  test('J1-6', async () => {
    const reads = recordRequests('GET', /\/v1\/accounts\/cashbook$/);
    const { user } = await openCash();
    const box = screen.getByRole('textbox', { name: t('finance.cashbook.searchLabel') });
    await user.type(box, 'Araz');
    await waitFor(() => expect(params(reads.at(-1)).get('q')).toBe('Araz'));
    await user.clear(box);
    await user.type(box, 'A');
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(reads.some((url) => params(url).get('q') === 'A')).toBe(false);
  });

  test('J1-7', async () => {
    book([
      line({ id: 'r1', docNo: 'KS-001', what: 'OPENING' }),
      line({ id: 'r2', docNo: 'KS-010', description: 'Araz · Sahibkar qoyuluşu' }),
      line({
        id: 'r3',
        docNo: 'KS-011',
        source: 'CASH_COUNT',
        what: 'CASH_COUNT',
        direction: 'OUT',
        amount: 1_500,
        description: 'xərc',
      }),
      line({ id: 'r4', docNo: 'ÖD-003', source: 'PAYMENT', what: 'PARTY', description: 'Aaf' }),
      line({
        id: 'r5',
        docNo: 'MA-002',
        source: 'FIN_EVENT',
        what: 'PURCHASE',
        direction: 'OUT',
        description: 'Box Pak MMC · Topaz',
      }),
      line({ id: 'r6', docNo: 'GS-001', source: 'FIN_EVENT', what: 'INCOME', description: 'Alma' }),
      line({ id: 'r7', docNo: 'TA-035', what: 'TARA_DEPOSIT', description: 'Fermer' }),
    ]);
    await openCash();
    for (const text of [
      'Açılış qalığı · KS-001',
      'Mədaxil — Araz · Sahibkar qoyuluşu · KS-010',
      'Kassa sayımı — əskik çıxdı — xərc · KS-011',
      'Ödəniş alındı — Aaf · ÖD-003',
      'Anbar alışı — Box Pak MMC · Topaz · MA-002',
      'Satış — Alma · GS-001',
      'Tara depoziti — Fermer · TA-035',
    ])
      expect(await screen.findByRole('button', { name: text })).toBeVisible();
  });

  test('J1-8', async () => {
    expectPending(/BR-63/, 'GET /v1/accounts/cashbook/summary');
    const sums = recordRequests('GET', /\/v1\/accounts\/cashbook\/summary$/);
    missing('get', '/accounts/cashbook/summary');
    const { user } = await openCash();
    await user.click(screen.getByRole('button', { name: t('finance.cashbook.kinds.PAYMENT_IN') }));
    expect(await screen.findByText(t('finance.cashbook.sumInUnknown'))).toBeVisible();
    expect(screen.queryByRole('button', { name: t('common.actions.retry') })).toBeNull();
    expect(sums.length).toBeGreaterThan(0);
  });
});

describe('BW8j1 voids', () => {
  const receipt = {
    id: 'pay-j1',
    farmId: 'f1',
    docNo: 'ÖD-001',
    partyId: 'pty-c-02',
    partyKind: 'PARTY' as const,
    direction: 'IN' as const,
    amount: 2_000,
    businessDate: '2026-09-26',
    targets: [] as string[],
    assignedById: null,
    executedById: 'emp-f1-1',
    note: null,
    status: 'CONFIRMED' as const,
    voidReason: null,
    createdAt: '2026-09-26T10:00:00Z',
  };

  test('J1-9', async () => {
    db.payments.push({ ...receipt });
    const operations = bodiesOf('POST', /\/v1\/cash-operations\/[^/]+\/cancel$/);
    const payments = bodiesOf('POST', /\/v1\/payments\/[^/]+\/cancel$/);
    const { user } = await openCash();
    await user.click(
      await screen.findByRole('button', {
        name: t('finance.voidPayment.buttonOp', { docNo: 'KS-006' }),
      }),
    );
    let dialog = within(
      await screen.findByRole('dialog', { name: t('finance.voidPayment.title') }),
    );
    const reason = () =>
      dialog.getByRole('textbox', { name: t('finance.voidPayment.reasonLabel') });
    await user.click(reason());
    await user.paste('x'.repeat(201));
    await user.click(dialog.getByRole('button', { name: t('finance.voidPayment.confirm') }));
    expect(await dialog.findByText(t('validation.textTooLong'))).toBeVisible();
    expect(operations.count()).toBe(0);
    await user.clear(reason());
    await user.type(reason(), 'səhv');
    await user.click(dialog.getByRole('button', { name: t('finance.voidPayment.confirm') }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await operations.all()).toEqual([{ farmId: 'f1', reason: 'səhv' }]);

    await user.click(
      await screen.findByRole('button', {
        name: t('finance.voidPayment.button', { docNo: 'ÖD-001' }),
      }),
    );
    dialog = within(await screen.findByRole('dialog', { name: t('finance.voidPayment.title') }));
    await user.type(reason(), 'ikiqat');
    await user.click(dialog.getByRole('button', { name: t('finance.voidPayment.confirm') }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await payments.all()).toEqual([{ farmId: 'f1', reason: 'ikiqat' }]);
  });

  test('J1-9 409', async () => {
    server.use(
      http.post(`${v1}/cash-operations/:id/cancel`, () =>
        HttpResponse.json(
          { error: { code: 'STALE_UPDATE', message: 'void', requestId: 'r' } },
          { status: 409 },
        ),
      ),
    );
    const { user } = await openCash();
    const reads = recordRequests('GET', /\/v1\/accounts\/cashbook$/);
    await user.click(
      await screen.findByRole('button', {
        name: t('finance.voidPayment.buttonOp', { docNo: 'KS-006' }),
      }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.voidPayment.title') }),
    );
    await user.type(
      dialog.getByRole('textbox', { name: t('finance.voidPayment.reasonLabel') }),
      'səhv',
    );
    await user.click(dialog.getByRole('button', { name: t('finance.voidPayment.confirm') }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(reads.length).toBeGreaterThan(0));
  });

  test('J1-10', async () => {
    expectPending(/BR-68/, 'POST /v1/cash-counts/{id}/void');
    const counted = await post('sahib@shoomla.az', '/cash-counts', {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      countedAmount: 1_250_000,
    });
    expect(counted.status).toBe(201);
    const docNo = String(counted.data?.docNo);
    const voids = bodiesOf('POST', /\/v1\/cash-counts\/[^/]+\/void$/);
    const { user } = await openCash();
    expect(
      await screen.findByRole('button', {
        name: `${t('finance.cashbook.whats.CASH_COUNT_MATCH')} · ${docNo}`,
      }),
    ).toBeVisible();
    await user.click(
      screen.getByRole('button', { name: t('finance.voidPayment.buttonCount', { docNo }) }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.voidPayment.title') }),
    );
    await user.type(
      dialog.getByRole('textbox', { name: t('finance.voidPayment.reasonLabel') }),
      'səhv sayım',
    );
    await user.click(dialog.getByRole('button', { name: t('finance.voidPayment.confirm') }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await voids.all()).toEqual([{ farmId: 'f1', reason: 'səhv sayım' }]);
    expect(db.cashOperations.find((item) => item.docNo === docNo)?.status).toBe('VOID');
  });
});

describe('BW8j1 cash operations', () => {
  test('J1-11', async () => {
    expect(driftOf('POST /v1/cash-operations', 'executedById')).toBeUndefined();
    const writes = bodiesOf('POST', /\/v1\/cash-operations$/);
    const { user } = await openCash();
    const drawer = await openDrawer(user, 'CASH_IN');
    await user.type(amountBox(drawer), '200');
    await pick(user, drawer, /^Qəbul edən/, OWNER);
    await waitFor(() => expect(saveButton(drawer)).toBeEnabled());
    await user.click(saveButton(drawer));
    await waitFor(() => expect(writes.count()).toBe(1));
    const [body] = await writes.all();
    expect(keysOf(body!)).toEqual([
      'amount',
      'businessDate',
      'clientUuid',
      'farmId',
      'op',
      'receivedById',
    ]);
    expect(body).toMatchObject({ op: 'CASH_IN', amount: 20_000, receivedById: 'u-owner' });
  });

  test('J1-12', async () => {
    const writes = bodiesOf('POST', /\/v1\/cash-operations$/);
    const { user } = await openCash();
    const drawer = await openDrawer(user, 'CASH_IN');
    await pick(user, drawer, /^Tərəf/, 'Bakı Marketləri ASC');
    await user.type(amountBox(drawer), '15');
    await user.type(
      drawer.getByRole('textbox', { name: startsWith(t('finance.payment.note')) }),
      'Araz bəy',
    );
    await pick(user, drawer, /^Qəbul edən/, 'Elşən Quliyev');
    await waitFor(() => expect(saveButton(drawer)).toBeEnabled());
    await user.click(saveButton(drawer));
    await waitFor(() => expect(writes.count()).toBe(1));
    const [body] = await writes.all();
    expect(keysOf(body!)).toEqual([
      'amount',
      'businessDate',
      'clientUuid',
      'farmId',
      'note',
      'op',
      'partyId',
      'receivedById',
    ]);
    expect(body).toMatchObject({ partyId: 'pty-c-01', note: 'Araz bəy', receivedById: 'emp-f1-1' });
  });

  test('J1-13', async () => {
    const writes = bodiesOf('POST', /\/v1\/cash-operations$/);
    const { user } = await openCash();
    const drawer = await openDrawer(user, 'CASH_OUT');
    await user.type(amountBox(drawer), '50');
    await pick(user, drawer, startsWith(t('finance.cashOp.assignedBy')), 'Elşən Quliyev');
    await pick(user, drawer, /^Ödəyən/, 'Rauf Hüseynov');
    expect(drawer.getByText(t('finance.cashOp.noteNeeded'))).toBeVisible();
    expect(saveButton(drawer)).toBeDisabled();
    await user.type(
      drawer.getByRole('textbox', { name: startsWith(t('finance.payment.note')) }),
      'kredit faizi',
    );
    await waitFor(() => expect(saveButton(drawer)).toBeEnabled());
    await user.click(saveButton(drawer));
    await waitFor(() => expect(writes.count()).toBe(1));
    const [body] = await writes.all();
    expect(keysOf(body!)).toEqual([
      'amount',
      'assignedById',
      'businessDate',
      'clientUuid',
      'farmId',
      'note',
      'op',
      'paidById',
    ]);
    expect(body).toMatchObject({ assignedById: 'emp-f1-1', paidById: 'emp-f1-2' });
  });

  test('J1-14', async () => {
    expectPending(/BR-62a/, 'POST /v1/cash-operations', 'debt');
    const writes = bodiesOf('POST', /\/v1\/cash-operations$/);
    const { user } = await openCash();
    const drawer = await openDrawer(user, 'TRANSFER');
    await user.click(drawer.getByRole('button', { name: t('finance.cashOp.send') }));
    await user.selectOptions(
      drawer.getByRole('combobox', { name: startsWith(t('finance.cashOp.otherFarm')) }),
      'f2',
    );
    await user.type(amountBox(drawer), '100');
    await pick(user, drawer, startsWith(t('finance.cashOp.assignedBy')), 'Elşən Quliyev');
    // A transfer's sender is a system user, never an employee (BE cash-operation.service.ts assertNamed, P selKsO):
    // the users of the farm's cash list only, no employee with the grant (Rauf Hüseynov).
    const senders = await optionsOf(user, drawer, /^Ödəyən/);
    expect(senders).toEqual(cashUsersOf('u-owner', 'f1', 'OUT').map((person) => person.name));
    expect(senders).toContain(OWNER);
    expect(senders).not.toContain('Rauf Hüseynov');
    await pick(user, drawer, /^Ödəyən/, OWNER);
    await waitFor(() => expect(saveButton(drawer)).toBeEnabled());
    await user.click(saveButton(drawer));
    await waitFor(() => expect(writes.count()).toBe(1));
    const [body] = await writes.all();
    expect(keysOf(body!)).toEqual([
      'amount',
      'assignedById',
      'businessDate',
      'clientUuid',
      'counterFarmId',
      'debt',
      'farmId',
      'op',
      'paidById',
    ]);
    expect(body).toMatchObject({ counterFarmId: 'f2', debt: true, paidById: 'u-owner' });
  });

  // Q594 b (fix after BW8j1): `debt` goes only with «Borc münasibəti» on. With it off the key is left out, so the real
  // backend (no `debt` in `CreateCashOperationRequestDTO`, unknown keys 422) takes the transfer; the mock books no debt.
  test('J1-14b', async () => {
    const writes = bodiesOf('POST', /\/v1\/cash-operations$/);
    const { user } = await openCash();
    const drawer = await openDrawer(user, 'TRANSFER');
    await user.click(drawer.getByRole('button', { name: t('finance.cashOp.send') }));
    await user.selectOptions(
      drawer.getByRole('combobox', { name: startsWith(t('finance.cashOp.otherFarm')) }),
      'f2',
    );
    await user.type(amountBox(drawer), '100');
    const debtSwitch = drawer.getByRole('checkbox', { name: startsWith(t('finance.cashOp.debt')) });
    expect(debtSwitch).toBeChecked();
    await user.click(debtSwitch);
    expect(debtSwitch).not.toBeChecked();
    await pick(user, drawer, startsWith(t('finance.cashOp.assignedBy')), 'Elşən Quliyev');
    await pick(user, drawer, /^Ödəyən/, OWNER);
    await waitFor(() => expect(saveButton(drawer)).toBeEnabled());
    await user.click(saveButton(drawer));
    await waitFor(() => expect(writes.count()).toBe(1));
    const [body] = await writes.all();
    expect(keysOf(body!)).toEqual([
      'amount',
      'assignedById',
      'businessDate',
      'clientUuid',
      'counterFarmId',
      'farmId',
      'op',
      'paidById',
    ]);
    await waitFor(() => expect(db.createdByClient.has(body!.clientUuid as string)).toBe(true));
    const saved = db.cashOperations.find(
      (item) => item.id === db.createdByClient.get(body!.clientUuid as string),
    );
    expect(saved).toMatchObject({ op: 'TRANSFER', debt: false });
  });

  test('J1-15', async () => {
    const reads = recordRequests('GET', /\/v1\/cash-operations$/);
    let { user } = await openCash();
    let drawer = await openDrawer(user);
    await waitFor(() => expect(reads.length).toBeGreaterThan(0));
    const query = params(reads.at(-1));
    expect(Object.fromEntries(query)).toEqual({
      farmId: 'f1',
      op: 'OPENING',
      status: 'CONFIRMED',
      page: '1',
      limit: '1',
    });
    const kinds = () =>
      [
        ...drawer
          .getByRole('combobox', { name: t('finance.cashOp.kind') })
          .querySelectorAll('option'),
      ].map((option) => option.value);
    expect(kinds()).not.toContain('OPENING');
    cleanup();

    // A box without a live opening (a fresh screen: the list read again).
    for (const op of db.cashOperations)
      if (op.farmId === 'f1' && op.op === 'OPENING') op.status = 'VOID';
    ({ user } = await openCash());
    server.use(
      http.post(`${v1}/cash-operations`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'VALIDATION',
              message: 'opening',
              requestId: 'r',
              rule: '3.9.5-opening',
            },
          },
          { status: 422 },
        ),
      ),
    );
    drawer = await openDrawer(user);
    await waitFor(() => expect(kinds()).toContain('OPENING'));
    await user.selectOptions(
      drawer.getByRole('combobox', { name: t('finance.cashOp.kind') }),
      'OPENING',
    );
    await user.type(amountBox(drawer), '10');
    await waitFor(() => expect(saveButton(drawer)).toBeEnabled());
    await user.click(saveButton(drawer));
    expect(await screen.findByText(t('finance.cashOp.errors.openingExists'))).toBeVisible();
  });

  test('J1-16', async () => {
    expectPending(/BR-08/, 'POST /v1/cash-operations/preview');
    missing('post', '/cash-operations/preview');
    server.use(
      http.post(`${v1}/cash-operations`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'OVERDRAFT',
              message: 'retro',
              requestId: 'r',
              rule: 'R-01',
            },
          },
          { status: 409 },
        ),
      ),
    );
    const { user } = await openCash();
    const drawer = await openDrawer(user, 'CASH_OUT');
    await user.type(amountBox(drawer), '99999');
    await pick(user, drawer, startsWith(t('finance.cashOp.assignedBy')), 'Elşən Quliyev');
    await pick(user, drawer, /^Ödəyən/, 'Rauf Hüseynov');
    await user.type(
      drawer.getByRole('textbox', { name: startsWith(t('finance.payment.note')) }),
      'kredit',
    );
    // No preview: no figure, no error block, the save still goes (D-j1).
    await waitFor(() => expect(saveButton(drawer)).toBeEnabled());
    expect(drawer.queryByText(t('common.errors.notFound'))).toBeNull();
    await user.click(saveButton(drawer));
    expect(await drawer.findByText(t('finance.payment.errors.overdraftSaved'))).toBeVisible();
    // A back-dated day closing below zero (Z-06 b): its own text in the same place.
    server.use(
      http.post(`${v1}/cash-operations`, () =>
        HttpResponse.json(
          { error: { code: 'HARD_CAP_RETRO', message: 'retro', requestId: 'r', rule: 'R-01' } },
          { status: 409 },
        ),
      ),
    );
    await user.click(saveButton(drawer));
    expect(await drawer.findByText(t('finance.cashOp.hardCapRetro'))).toBeVisible();
    expect(drawer.queryByText(t('finance.payment.errors.overdraftSaved'))).toBeNull();
  });

  test('J1-18', async () => {
    const employees = recordRequests('GET', /\/v1\/employees$/);
    const users = recordRequests('GET', /\/v1\/users\/cash-persons$/);
    const writes = bodiesOf('POST', /\/v1\/cash-operations$/);
    const { user } = await openCash();
    const drawer = await openDrawer(user, 'OWNER_WITHDRAWAL');
    await waitFor(() =>
      expect(users.some((url) => params(url).get('direction') === 'OUT')).toBe(true),
    );
    expect(
      Object.fromEntries(params(users.find((url) => params(url).get('direction') === 'OUT'))),
    ).toMatchObject({
      farmId: 'f1',
      direction: 'OUT',
    });
    const cashEmployees = employees.filter((url) => params(url).has('cashDirection'));
    expect(cashEmployees.length).toBeGreaterThan(0);
    expect(Object.fromEntries(params(cashEmployees.at(-1)))).toMatchObject({
      farmId: 'f1',
      active: 'true',
      cashDirection: 'OUT',
    });
    const payers = await optionsOf(user, drawer, /^Ödəyən/);
    expect(payers).toEqual(expect.arrayContaining([OWNER, 'Elşən Quliyev', 'Rauf Hüseynov']));
    expect(payers).not.toContain('Elnur Məmmədov');
    await user.type(amountBox(drawer), '5');
    await pick(user, drawer, startsWith(t('finance.cashOp.assignedBy')), 'Elşən Quliyev');
    await pick(user, drawer, /^Ödəyən/, OWNER);
    await waitFor(() => expect(saveButton(drawer)).toBeEnabled());
    await user.click(saveButton(drawer));
    await waitFor(() => expect(writes.count()).toBe(1));
    expect((await writes.all())[0]).toMatchObject({ paidById: 'u-owner' });
  });
});

describe('BW8j1 count, inter-farm, rights', () => {
  test('J1-17', async () => {
    expectPending(/BR-08/, 'POST /v1/cash-counts/preview');
    missing('post', '/cash-counts/preview');
    const writes = bodiesOf('POST', /\/v1\/cash-counts$/);
    const { user } = await openCash();
    await user.click(screen.getByRole('button', { name: t('finance.cash.count') }));
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.count.title', { farm: 'Quba Bağı' }) }),
    );
    await user.type(dialog.getByRole('textbox', { name: /^Sayılan məbləğ/ }), '1 234,50');
    const system = dialog.getByText(t('finance.count.system')).nextElementSibling;
    await waitFor(() => expect(system).toHaveTextContent('—'));
    await user.type(dialog.getByRole('textbox', { name: /^Fərqin səbəbi/ }), 'sayım fərqi');
    const confirm = dialog.getByRole('button', { name: t('finance.count.confirm') });
    await waitFor(() => expect(confirm).toBeEnabled());
    await user.click(confirm);
    await waitFor(() => expect(writes.count()).toBe(1));
    const [body] = await writes.all();
    expect(keysOf(body!)).toEqual(['clientUuid', 'countedAmount', 'farmId', 'reason']);
    expect(body).toMatchObject({ farmId: 'f1', countedAmount: 123_450, reason: 'sayım fərqi' });
    expect(
      await screen.findByText(
        t('finance.count.done', {
          difference: `−${money(1_250_000 - 123_450)}`,
          amount: money(123_450),
        }),
      ),
    ).toBeVisible();
    await waitFor(() =>
      expect(within(cardOf('Quba Bağı')).getByText(money(123_450))).toBeVisible(),
    );
  });

  test('J1-19', async () => {
    expectPending(/BR-62/, 'GET /v1/inter-farm');
    missing('get', '/inter-farm');
    const { user } = await openCash();
    await user.click(
      screen.getByRole('button', {
        name: startsWith(t('finance.balances.receivableInterFarm')),
      }),
    );
    const section = (
      await screen.findByRole('heading', {
        name: startsWith(t('finance.interFarm.receivable.title')),
      })
    ).closest('section')!;
    expect(await within(section).findByText('—')).toBeVisible();
    expect(within(section).queryByRole('button', { name: t('common.actions.retry') })).toBeNull();
  });

  test.each(['baxis@shoomla.az', 'menecer@shoomla.az'])('J1-20 %s', async (email) => {
    await openCash(email);
    expect(await screen.findAllByRole('row')).not.toHaveLength(0);
    expect(screen.queryByRole('button', { name: t('finance.tabs.cash.action') })).toBeNull();
    expect(screen.queryByRole('button', { name: t('finance.cash.count') })).toBeNull();
    expect(
      screen.queryByRole('button', {
        name: t('finance.voidPayment.buttonOp', { docNo: 'KS-006' }),
      }),
    ).toBeNull();
  });

  test('J1-20 Bütün bağlar', async () => {
    useFarmScopeStore.setState({ selection: ALL_FARMS });
    await openCash();
    expect(await screen.findAllByRole('row')).not.toHaveLength(0);
    expect(screen.queryByRole('button', { name: t('finance.tabs.cash.action') })).toBeNull();
    expect(screen.queryByRole('button', { name: t('finance.cash.count') })).toBeNull();
    expect(screen.queryByRole('button', { name: /ləğv et$/ })).toBeNull();
  });
});
