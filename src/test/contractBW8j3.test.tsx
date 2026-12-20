// Group BW8j, sub-slice BW8j3 (docs/inventory/drafts/bw8j-finance-exports.md «BW8j3», rows J3-1 .. J3-20): the record
// lists and the record detail on the backend contract (api/openapi.json at cdf4568). The lists read pages of 100 of
// `GET /v1/finance/events` (`farmId, kind, payment, status, categoryId, from, to, page, limit`) and show the backend's
// `FinEventResponseDTO`; names are joined by id from the catalogues (D-j3, Q514 a: an unknown id is «—»). Owner rule
// «frontend logic first»: the groups and the state chips (Q558 b), the search, the sales channel and the column sort
// (Q559 b) stay and send their keys as pending (BR-63); the other income has its own pending read (Q560 a, BR-65); the
// summary cards stay on their pending routes (BR-62), a 404 is «—». The category pickers read `GET /v1/fin-categories`.
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { varietyChipName } from '@/features/registry';
import { contractDrift } from '@/mocks/contractDrift';
import { VARIETIES } from '@/mocks/plantings';
import { issueSession } from '@/mocks/session';
import { USERS } from '@/mocks/fixtures';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { delayOtherReads, recordRequests } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const plain = (text: string | null | undefined) => (text ?? '').replace(/\s/g, ' ');
const driftOf = (op: string, key?: string) =>
  contractDrift.find((entry) => entry.op === op && entry.key === key);
function expectPending(note: RegExp, op: string, key?: string) {
  const entry = driftOf(op, key);
  expect(entry?.slice).toBe('pending');
  expect(entry?.note).toMatch(note);
}
const params = (url: string | undefined) => new URL(url ?? 'http://x/').searchParams;
const queryOf = (url: string | undefined) => Object.fromEntries(params(url));
/** The openapi query keys of `GET /v1/finance/events`. */
const DECLARED = [
  'farmId',
  'kind',
  'payment',
  'status',
  'categoryId',
  'from',
  'to',
  'page',
  'limit',
];
const userId = (email: string) => USERS.find((user) => user.email === email)?.id ?? '';
async function call(email: string, path: string) {
  const response = await fetch(`${v1}${path}`, {
    headers: { Authorization: `Bearer ${issueSession(userId(email)).accessToken}` },
  });
  return response.status;
}

const pageOf = (rows: unknown[], meta: Record<string, unknown> = {}) =>
  HttpResponse.json({
    data: rows,
    meta: { requestId: 'r', page: 1, limit: 100, total: rows.length, totalCapped: false, ...meta },
  });
const missing = () =>
  HttpResponse.json(
    { error: { code: 'NOT_FOUND', message: 'Cannot GET', requestId: 'r' } },
    { status: 404 },
  );
const refused = () =>
  HttpResponse.json(
    { error: { code: 'VALIDATION', message: 'property group should not exist', requestId: 'r' } },
    { status: 422 },
  );

/** A `FinEventResponseDTO` (no frontend extras). */
const dto = (seed: Record<string, unknown>) => ({
  id: 'ev-1',
  createdAt: '2026-11-20T08:00:00.000Z',
  updatedAt: '2026-11-20T08:00:00.000Z',
  farmId: 'f1',
  docNo: 'MS-901',
  kind: 'EXPENSE',
  businessDate: '2026-11-20',
  categoryId: 'fc-f1-labour',
  partyId: null,
  amount: 12_000,
  payment: 'PAID',
  sourceModule: null,
  sourceId: null,
  assignedById: null,
  paidById: null,
  paidByUser: false,
  receivedById: null,
  receivedByUser: false,
  varietyId: null,
  seasonId: null,
  employeeId: null,
  salaryMonth: null,
  productName: null,
  quantityGram: null,
  price: null,
  channelId: null,
  saleType: null,
  destCountry: null,
  destMarket: null,
  dueDate: null,
  phiFlag: null,
  note: null,
  status: 'CONFIRMED',
  voidReason: null,
  machineId: null,
  lines: [],
  ...seed,
});
/** `GET /v1/finance/events` answered with these rows for the kind. */
const events = (rows: Record<string, unknown>[], meta: Record<string, unknown> = {}) =>
  server.use(
    http.get(`${v1}/finance/events`, ({ request }) => {
      const kind = params(request.url).get('kind');
      return pageOf(
        rows.filter((row) => row.kind === kind),
        meta,
      );
    }),
  );

function openTab(tab: 'opex' | 'capex' | 'income', email = 'sahib@shoomla.az') {
  signInAs(email);
  return renderApp(`${MODULE_PATHS.finance}?tab=${tab}`);
}
/** The × of a row (`finance.expenses.voidOf`, «{docNo} — ləğv et»). */
const VOID_BUTTON = /— ləğv et$/;
const allGroup = () => screen.findByRole('heading', { name: t('finance.expenses.allGroup') });
const groupOf = async (heading: Promise<HTMLElement>) =>
  within((await heading).closest('section')!);

describe('BW8j3 Məsrəf list', () => {
  test('J3-1', async () => {
    const reads = recordRequests('GET', /\/v1\/finance\/events$/);
    openTab('opex');
    const group = await groupOf(allGroup());
    await group.findAllByRole('row');
    const expense = reads.filter((url) => params(url).get('kind') === 'EXPENSE');
    expect(expense.length).toBeGreaterThan(0);
    for (const url of expense) {
      const query = queryOf(url);
      expect(query).toMatchObject({ farmId: 'f1', kind: 'EXPENSE', page: '1', limit: '100' });
      // The groups ride on the pending `group` (owner Q558 b, BR-63); nothing else undeclared.
      for (const key of Object.keys(query)) expect([...DECLARED, 'group']).toContain(key);
    }
    expect(expense.map((url) => params(url).get('group')).toSorted()).toEqual(
      expect.arrayContaining(['PAYABLE', 'REST']),
    );
  });

  test('J3-2', async () => {
    events([
      dto({
        id: 'ev-1',
        docNo: 'MS-901',
        categoryId: 'fc-f1-labour',
        partyId: 'pty-c-05',
        assignedById: 'u-owner',
        paidById: 'u-owner',
        paidByUser: true,
      }),
      dto({
        id: 'ev-2',
        docNo: 'MS-902',
        categoryId: '00000000-0000-4000-8000-000000000001',
        partyId: '00000000-0000-4000-8000-000000000002',
        assignedById: '00000000-0000-4000-8000-000000000003',
      }),
    ]);
    openTab('opex', 'baxis@shoomla.az');
    const group = await groupOf(allGroup());
    const known = (await group.findByText('Fermer Kooperativi · MS-901')).closest('tr')!;
    // The system category by its label, not the backend's English name (owner Q449 a).
    expect(within(known).getByText(t('registry.system.fincat.LABOUR'))).toBeVisible();
    expect(
      within(known).getByText(
        new RegExp(t('finance.expenses.personsSame', { name: 'Elçin Şəfa' })),
      ),
    ).toBeVisible();
    const unknown = group.getByText('MS-902').closest('tr')!;
    // No list holds the ids: the category «—», no party name, no persons.
    expect(within(unknown).getAllByText('—').length).toBeGreaterThan(0);
    expect(within(unknown).queryByText(/Elçin Şəfa/)).toBeNull();
  });

  test('J3-3', async () => {
    events([
      dto({ id: 'ev-ma', docNo: 'MA-901', sourceModule: 'materials', sourceId: 'pur-1' }),
      dto({ id: 'ev-si', docNo: 'MS-950', sourceModule: 'field-work', sourceId: 'we-1' }),
      dto({
        id: 'ev-mw',
        docNo: 'MW-901',
        categoryId: 'fc-f1-monthly-salary',
        employeeId: 'emp-f1-1',
        salaryMonth: '2026-10',
      }),
    ]);
    openTab('opex');
    const group = await groupOf(allGroup());
    await group.findByText('MA-901');
    const voidOf = (docNo: string) =>
      group.queryByRole('button', { name: t('finance.expenses.voidOf', { docNo }) });
    // A purchase is voided at its purchase, a salary at its event; a work row at its work line (no ×).
    expect(voidOf('MA-901')).not.toBeNull();
    expect(voidOf('MW-901')).not.toBeNull();
    expect(voidOf('MS-950')).toBeNull();
  });

  test('J3-4', async () => {
    const reads = recordRequests('GET', /\/v1\/finance\/events$/);
    // The real backend refuses the pending `group`: «Ödəniləsilər» is left out, the rest is the one list.
    server.use(
      http.get(`${v1}/finance/events`, ({ request }) =>
        params(request.url).has('group')
          ? refused()
          : pageOf([dto({ docNo: 'MS-960', payment: 'OWED', partyId: 'pty-s-01' })]),
      ),
    );
    openTab('opex');
    const group = await groupOf(allGroup());
    expect(await group.findByText(/MS-960/)).toBeVisible();
    expect(
      screen.queryByRole('heading', {
        name: new RegExp(`^${t('finance.expenses.payableGroup', { count: 0 }).slice(0, 10)}`),
      }),
    ).toBeNull();
    expect(reads.some((url) => params(url).get('group') === 'PAYABLE')).toBe(true);
    expect(reads.some((url) => params(url).get('group') === 'REST')).toBe(true);
    expect(
      reads.some((url) => params(url).get('kind') === 'EXPENSE' && !params(url).has('group')),
    ).toBe(true);
  });

  test('J3-5', async () => {
    const reads = recordRequests('GET', /\/v1\/finance\/events$/);
    const { user } = openTab('opex', 'baxis@shoomla.az');
    await groupOf(allGroup());
    const box = screen.getByRole('combobox', { name: t('finance.expenses.stateLabel') });
    const last = () => queryOf(reads.at(-1));
    await user.selectOptions(box, 'VOID');
    await waitFor(() => expect(last()).toMatchObject({ status: 'VOID' }));
    expect(last()).not.toHaveProperty('state');
    await user.selectOptions(box, 'RETRO');
    await waitFor(() => expect(last()).toMatchObject({ payment: 'RETRO', status: 'CONFIRMED' }));
    expect(last()).not.toHaveProperty('state');
    // «Nisyə», «qismən», «ödənilib» need what is still open: the pending `state` (owner Q558 b, BR-63).
    for (const state of ['OWED', 'PARTIAL', 'PAID']) {
      await user.selectOptions(box, state);
      await waitFor(() => expect(last()).toMatchObject({ state }));
      expect(last()).not.toHaveProperty('payment');
      expect(last()).not.toHaveProperty('status');
    }
  });

  test('J3-6', async () => {
    const reads = recordRequests('GET', /\/v1\/finance\/events$/);
    const { user } = openTab('opex', 'baxis@shoomla.az');
    await groupOf(allGroup());
    await user.type(
      screen.getByRole('textbox', { name: t('finance.expenses.searchLabel') }),
      'gübrə',
    );
    await waitFor(() => expect(queryOf(reads.at(-1))).toMatchObject({ q: 'gübrə' }));
  });

  test('J3-7', async () => {
    const reads = recordRequests('GET', /\/v1\/finance\/events$/);
    const { user } = openTab('opex', 'baxis@shoomla.az');
    await groupOf(allGroup());
    const box = screen.getByRole('combobox', { name: t('finance.expenses.categoryLabel') });
    await waitFor(() =>
      expect(
        within(box).getByRole('option', { name: t('registry.system.fincat.LABOUR') }),
      ).toBeTruthy(),
    );
    await user.selectOptions(box, t('registry.system.fincat.LABOUR'));
    await waitFor(() =>
      expect(queryOf(reads.at(-1))).toMatchObject({ categoryId: 'fc-f1-labour' }),
    );
  });

  test('J3-8', async () => {
    const reads = recordRequests('GET', /\/v1\/finance\/events$/);
    const { user } = openTab('opex', 'baxis@shoomla.az');
    await groupOf(allGroup());
    await user.type(screen.getByLabelText(t('finance.expenses.from')), '2026-01-01');
    await user.type(screen.getByLabelText(t('finance.expenses.to')), '2026-06-30');
    await waitFor(() =>
      expect(queryOf(reads.at(-1))).toMatchObject({ from: '2026-01-01', to: '2026-06-30' }),
    );
  });

  test('J3-9', async () => {
    const reads = recordRequests('GET', /\/v1\/finance\/events$/);
    const row = (n: number) =>
      dto({ id: `ev-${String(n)}`, docNo: `MS-${String(1000 + n)}`, payment: 'PAID' });
    server.use(
      http.get(`${v1}/finance/events`, ({ request }) => {
        const page = Number(params(request.url).get('page'));
        const rows = Array.from({ length: page === 1 ? 100 : 30 }, (_, i) =>
          row((page - 1) * 100 + i),
        );
        return pageOf(rows, { page, total: 130 });
      }),
    );
    const { user } = openTab('opex', 'baxis@shoomla.az');
    const group = await groupOf(allGroup());
    await group.findByText(/MS-1000/);
    for (let click = 0; click < 4; click += 1)
      await user.click(group.getByRole('button', { name: /^Daha / }));
    await group.findByText(/MS-1105/);
    expect(reads.some((url) => params(url).get('page') === '2')).toBe(true);
    for (const url of reads) expect(Number(params(url).get('limit'))).toBeLessThanOrEqual(100);
  });

  test('J3-10', async () => {
    const reads = recordRequests('GET', /\/v1\/finance\/summary$/);
    server.use(http.get(`${v1}/finance/summary`, missing));
    openTab('opex', 'baxis@shoomla.az');
    // LT3-48: the heading shares a row with its «i»; the card is the section.
    const card = (
      await screen.findByRole('heading', { name: t('finance.expenses.total') })
    ).closest('section')!;
    await waitFor(() => expect(reads.length).toBeGreaterThan(0));
    expect(await within(card).findByText('—')).toBeVisible();
    expect(within(card).queryByRole('button', { name: t('common.actions.retry') })).toBeNull();
    expectPending(/BR-62/, 'GET /v1/finance/summary');
  });

  test('J3-20 Viewer', async () => {
    openTab('opex', 'baxis@shoomla.az');
    const group = await groupOf(allGroup());
    await group.findAllByRole('row');
    expect(screen.queryByRole('button', { name: t('finance.tabs.opex.action') })).toBeNull();
    expect(group.queryAllByRole('button', { name: VOID_BUTTON })).toEqual([]);
  });
});

describe('BW8j3 Sərmayə, Gəlir', () => {
  test('J3-11', async () => {
    const reads = recordRequests('GET', /\/v1\/finance\/events$/);
    server.use(http.get(`${v1}/finance/capex-summary`, missing));
    openTab('capex', 'baxis@shoomla.az');
    await screen.findByRole('heading', { name: t('finance.capex.title') });
    const capex = reads.filter((url) => params(url).get('kind') === 'CAPEX');
    expect(capex.length).toBeGreaterThan(0);
    for (const url of capex)
      expect(queryOf(url)).toEqual({ farmId: 'f1', kind: 'CAPEX', page: '1', limit: '100' });
    expect(screen.queryByRole('button', { name: t('common.actions.retry') })).toBeNull();
    expectPending(/BR-62/, 'GET /v1/finance/capex-summary');
  });

  test('J3-12', async () => {
    const reads = recordRequests('GET', /\/v1\/finance\/events$/);
    const { user } = openTab('income', 'baxis@shoomla.az');
    const label = await screen.findByRole('combobox', { name: t('finance.income.channelLabel') });
    await waitFor(() =>
      expect(reads.some((url) => params(url).get('kind') === 'INCOME')).toBe(true),
    );
    const first = queryOf(reads.find((url) => params(url).get('kind') === 'INCOME'));
    expect(first).toEqual({ farmId: 'f1', kind: 'INCOME', page: '1', limit: '100' });
    await user.selectOptions(label, 'EXPORT');
    await waitFor(() => expect(queryOf(reads.at(-1))).toMatchObject({ channel: 'EXPORT' }));
    await user.click(screen.getByRole('button', { name: t('finance.expenses.colAmount') }));
    await waitFor(() =>
      expect(queryOf(reads.at(-1))).toMatchObject({ sort: 'amount', order: 'asc' }),
    );
    for (const url of reads) expect(params(url).has('group')).toBe(false);
  });

  test('J3-13', async () => {
    const variety = VARIETIES.find((item) => item.farmId === 'f1' && item.systemKey !== null)!;
    events([
      dto({
        id: 'ev-sale',
        docNo: 'GS-901',
        kind: 'INCOME',
        categoryId: 'fc-f1-crop-sales',
        partyId: 'pty-c-01',
        amount: 150_000,
        varietyId: variety.id,
        quantityGram: 1_000_000,
        price: 150,
        saleType: 'EXPORT',
        destCountry: 'Rusiya',
      }),
      dto({
        id: 'ev-sale-2',
        docNo: 'GS-902',
        kind: 'INCOME',
        categoryId: 'fc-f1-crop-sales',
        amount: 20_000,
        productName: 'Qoz',
        saleType: 'LOCAL',
      }),
    ]);
    openTab('income', 'baxis@shoomla.az');
    const row = (await screen.findByText('GS-901', { selector: 'span' })).closest('tr')!;
    expect(within(row).getByText(varietyChipName(variety, t))).toBeVisible();
    expect(within(row).getByText(t('finance.income.channel.EXPORT'))).toBeVisible();
    // `price` is qəpik per kq: 1,50 ₼/kq.
    expect(plain(row.textContent)).toContain(
      plain(t('finance.income.perKg', { price: formatMoney(150) })),
    );
    expect(within(row).getByText('Bakı Marketləri ASC')).toBeVisible();
    const other = screen.getByText('GS-902', { selector: 'span' }).closest('tr')!;
    expect(within(other).getByText('Qoz')).toBeVisible();
    expect(within(other).getByText(t('finance.income.channel.LOCAL'))).toBeVisible();
  });

  test('J3-14', async () => {
    const reads = recordRequests('GET', /\/v1\/finance\/(other-income|events)$/);
    server.use(
      http.get(`${v1}/finance/other-income`, () =>
        pageOf(
          [
            dto({
              id: 'ev-oi',
              docNo: 'GS-950',
              kind: 'INCOME',
              categoryId: 'fc-f1-services',
              amount: 30_000,
            }),
          ],
          { groupTotal: 30_000 },
        ),
      ),
    );
    openTab('income', 'baxis@shoomla.az');
    const title = await screen.findByRole('heading', { name: t('finance.income.otherTitle') });
    const card = within(title.closest('section')!);
    expect(card.getByText(t('registry.system.fincat.SERVICES'))).toBeVisible();
    expect(
      reads.filter((url) => url.includes('/other-income')).map((url) => queryOf(url)),
    ).toContainEqual({ farmId: 'f1' });
    expect(reads.some((url) => params(url).get('group') === 'OTHER')).toBe(false);
    expectPending(/BR-65/, 'GET /v1/finance/other-income');
  });

  // Closeout BG6 G-49: a 200-letter note without spaces wraps inside the card (overflow-wrap: anywhere), so the 390
  // page does not scroll sideways (gate r2 measured 935 px).
  test('J3-14 G-49: a long unbroken note wraps inside the card', async () => {
    const note = 'x'.repeat(200);
    server.use(
      http.get(`${v1}/finance/other-income`, () =>
        pageOf(
          [
            dto({
              id: 'ev-oi',
              docNo: 'GS-950',
              kind: 'INCOME',
              categoryId: 'fc-f1-services',
              amount: 30_000,
              note,
            }),
          ],
          { groupTotal: 30_000 },
        ),
      ),
    );
    openTab('income', 'baxis@shoomla.az');
    const title = await screen.findByRole('heading', { name: t('finance.income.otherTitle') });
    expect(within(title.closest('section')!).getByText(note)).toHaveClass('wrap-anywhere');
  });

  // MX-4 (docs/inventory/drafts/mx-mutate-remount.md): voiding the card's last row empties the other-income read, which
  // lands before the other finance refetches the void awaits; the card and its dialog go, the toast still comes.
  test('MX-4: the void toast comes when the other-income card empties before the other refetches', async () => {
    let isVoided = false;
    const start = delayOtherReads(/\/v1\/finance\/other-income$/);
    server.use(
      http.get(`${v1}/finance/other-income`, () =>
        isVoided
          ? pageOf([], { groupTotal: 0 })
          : pageOf(
              [
                dto({
                  id: 'ev-oi',
                  docNo: 'GS-950',
                  kind: 'INCOME',
                  categoryId: 'fc-f1-services',
                  amount: 30_000,
                }),
              ],
              { groupTotal: 30_000 },
            ),
      ),
      http.post(`${v1}/finance/events/ev-oi/cancel`, () => {
        isVoided = true;
        return HttpResponse.json({ data: { id: 'ev-oi', docNo: 'GS-950', status: 'VOID' } });
      }),
    );
    useFarmScopeStore.setState({ selection: 'f1' });
    const { user } = openTab('income');
    const title = await screen.findByRole('heading', { name: t('finance.income.otherTitle') });
    await user.click(
      within(title.closest('section')!).getByRole('button', {
        name: t('finance.expenses.voidOf', { docNo: 'GS-950' }),
      }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.voidPayment.title') }),
    );
    await user.type(
      dialog.getByRole('textbox', { name: t('finance.voidPayment.reasonLabel') }),
      'səhv',
    );
    start();
    await user.click(dialog.getByRole('button', { name: t('finance.voidPayment.confirm') }));
    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: t('finance.income.otherTitle') })).toBeNull(),
    );
    expect(
      await screen.findByText(
        t('finance.voidExpense.done', { docNo: 'GS-950' }),
        {},
        { timeout: 5_000 },
      ),
    ).toBeVisible();
  });

  test('J3-14 missing', async () => {
    server.use(http.get(`${v1}/finance/other-income`, missing));
    openTab('income', 'baxis@shoomla.az');
    await screen.findByRole('combobox', { name: t('finance.income.channelLabel') });
    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: t('finance.income.otherTitle') })).toBeNull(),
    );
    expect(screen.queryByRole('button', { name: t('common.actions.retry') })).toBeNull();
  });
});

describe('BW8j3 pickers and detail', () => {
  test('J3-15', async () => {
    const reads = recordRequests('GET', /\/v1\/fin-categories$/);
    const { user } = openTab('opex');
    await groupOf(allGroup());
    await user.click(screen.getByRole('button', { name: t('finance.tabs.opex.action') }));
    const drawer = within(
      await screen.findByRole('dialog', { name: t('finance.expenseForm.title') }),
    );
    await waitFor(() =>
      expect(
        reads.some(
          (url) => params(url).get('type') === 'EXPENSE' && params(url).get('active') === 'true',
        ),
      ).toBe(true),
    );
    const picker = reads.find((url) => params(url).get('active') === 'true');
    expect(queryOf(picker)).toEqual({
      farmId: 'f1',
      type: 'EXPENSE',
      active: 'true',
      page: '1',
      limit: '100',
    });
    expect(drawer.queryByText('Labour')).toBeNull();
    for (const url of reads) expect(params(url).get('type')).not.toBe('CHANNEL');
  });

  test('J3-16', async () => {
    const reads = recordRequests('GET', /\/v1\/finance\/events\/ev-1$/);
    events([dto({ id: 'ev-1', docNo: 'MS-901', payment: 'OWED', partyId: 'pty-s-01' })]);
    server.use(
      http.get(`${v1}/finance/events/ev-1`, () =>
        HttpResponse.json({
          data: dto({ id: 'ev-1', docNo: 'MS-901', payment: 'OWED', partyId: 'pty-s-01' }),
        }),
      ),
    );
    const { user } = openTab('opex', 'baxis@shoomla.az');
    const group = await groupOf(allGroup());
    await user.click(
      await group.findByRole('button', { name: t('finance.expenses.viewOf', { docNo: 'MS-901' }) }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    const line = async (label: string) =>
      plain((await dialog.findByText(label, { selector: 'dt' })).nextElementSibling?.textContent);
    // What payments closed and what is left are not in the DTO (AN-95): «—».
    expect(await line(t('finance.expenseDetail.remaining'))).toBe('—');
    expect(await line(t('finance.expenseDetail.paid'))).toBe('—');
    expect(await line(t('finance.expenseDetail.party'))).toBe('AgroKimya MMC');
    expect(queryOf(reads.at(-1))).toEqual({ farmId: 'f1' });
  });

  test('J3-17', async () => {
    const reads = recordRequests('GET', /\/v1\/finance\/events\/ev-gs-002$/);
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
    await user.click(
      await screen.findByRole('button', {
        name: new RegExp(`^${t('finance.balances.receivableExternal')}`),
      }),
    );
    await user.click(
      await screen.findByRole('button', {
        name: t('finance.balances.details', { party: 'Aaf Meyvə MMC' }),
      }),
    );
    const party = within(await screen.findByRole('dialog', { name: 'Aaf Meyvə MMC' }));
    await user.click(await party.findByRole('button', { name: /GS-002 · 25\.09\.2026/ }));
    const sale = await screen.findByRole('dialog', { name: 'GS-002 · açıq nisyə' });
    await within(sale).findByText(t('finance.nisye.lines.customer'));
    expect(queryOf(reads.at(-1))).toEqual({ farmId: 'f1' });
  });

  test('J3-18', async () => {
    const reads = recordRequests('GET', /\/v1\/finance\/events$/);
    useFarmScopeStore.setState({ selection: ALL_FARMS });
    openTab('opex');
    const group = await groupOf(allGroup());
    await group.findAllByRole('row');
    expect(reads.length).toBeGreaterThan(0);
    for (const url of reads) expect(params(url).get('farmId')).toBe('all');
  });

  test('J3-19', async () => {
    expect(await call('sahib@shoomla.az', '/finance/events?farmId=f1&page=1&limit=101')).toBe(422);
    expect(await call('sahib@shoomla.az', '/finance/events?farmId=f1&page=1&limit=100')).toBe(200);
  });

  test('J3-2 «Ödə» (BW8j2 J2-17)', async () => {
    // A DTO-only owed record: what is left is not known (BR-63), «Ödə» stays; the party type is the party's own; the
    // payment opens with the record's «tapşıran» (owner Q63 b).
    events([
      dto({
        id: 'ev-owed',
        docNo: 'MS-970',
        payment: 'OWED',
        partyId: 'pty-s-01',
        assignedById: 'emp-f1-1',
      }),
    ]);
    const { user } = openTab('opex');
    const group = await groupOf(allGroup());
    const pay = await group.findByRole('button', {
      name: t('finance.payment.titleOut', { party: 'AgroKimya MMC' }),
    });
    await user.click(pay);
    const dialog = within(await screen.findByRole('dialog'));
    expect(
      dialog.getByRole('combobox', { name: new RegExp(`^${t('finance.payment.assignedBy')}`) }),
    ).toHaveValue('Elşən Quliyev');
  });

  test('J3-20 Manager', async () => {
    openTab('opex', 'menecer@shoomla.az');
    const group = await groupOf(allGroup());
    await group.findAllByRole('row');
    expect(group.queryAllByRole('button', { name: VOID_BUTTON })).toEqual([]);
  });

  test('drift', () => {
    expect(driftOf('GET /v1/finance/categories')).toBeUndefined();
    expect(driftOf('GET /v1/finance/events', 'limit')).toBeUndefined();
    expect(driftOf('GET /v1/finance/events/{id}', 'farmId')).toBeUndefined();
    for (const key of ['channel', 'group', 'order', 'q', 'sort', 'state'])
      expectPending(/BR-63/, 'GET /v1/finance/events', key);
    expectPending(/BR-62/, 'GET /v1/finance/summary');
    expectPending(/BR-62/, 'GET /v1/finance/capex-summary');
    expectPending(/BR-65/, 'GET /v1/finance/other-income');
  });
});
