// Group BW8j, sub-slice BW8j2 (docs/inventory/drafts/bw8j-finance-exports.md «BW8j2», rows J2-1 .. J2-19): Alacaq /
// Verəcək, «Bu gün», the party detail and the payments on the backend contract (api/openapi.json at cdf4568). The
// balance lists read `GET /v1/balances` pages with `farmId, side, page, limit` only (type / age chips and the sort run
// over the read rows, section totals «—»: Q555 a), the employees from `GET /v1/balances/employees`, the crews by
// category from the pending `GET /v1/balances/wages/categories` (Q556 re-decided b, BR-78); «Bu gün» from
// `GET /v1/finance/payroll-today`, `GET /v1/balances/nisye` and `GET /v1/finance/salaries/pending` (Q557 a); the party
// detail from `PartyBalanceDetailResponseDTO`; payments on `/payments`, `/payments/wages` (pending `categoryId`, BR-78)
// and `/payments/employees` with `paidById` / `receivedById` and `targets[{eventId} | {openingId}]`; the preview stays
// pending (BR-08) and its failure is «—», not a block (D-j1); `/balances/summary` 404 / 422 is «—» (D-j6).
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { todayIso } from '@/features/plantings';
import { contractDrift } from '@/mocks/contractDrift';
import { db } from '@/mocks/db';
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
function expectPending(request: RegExp, op: string, key?: string) {
  const entry = driftOf(op, key);
  expect(entry?.slice).toBe('pending');
  expect(entry?.note).toMatch(request);
}
const params = (url: string | undefined) => new URL(url ?? 'http://x/').searchParams;
const queryOf = (url: string | undefined) => Object.fromEntries(params(url));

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

const pageOf = (rows: unknown[]) =>
  HttpResponse.json({
    data: rows,
    meta: { requestId: 'r', page: 1, limit: 100, total: rows.length, totalCapped: false },
  });
const refuse = (status: number, code: string, extra: Record<string, unknown> = {}) =>
  HttpResponse.json({ error: { code, message: code, requestId: 'r', ...extra } }, { status });
type Aging = { age0To30: number; age31To60: number; age61To90: number; ageOver90: number };
const aging = (seed: Partial<Aging>): Aging => ({
  age0To30: 0,
  age31To60: 0,
  age61To90: 0,
  ageOver90: 0,
  ...seed,
});
/** A `PartyBalanceListItemResponseDTO` row (no frontend extras). */
const partyRow = (seed: Record<string, unknown>) => ({
  partyId: 'pty-s-01',
  name: 'AgroKimya MMC',
  type: 'SUPPLIER',
  balance: 50_000,
  aging: null,
  overdueDays: null,
  dueToday: false,
  ...seed,
});
/** `/v1/balances` answered with these rows per side. */
const balances = (receivable: unknown[], payable: unknown[]) =>
  server.use(
    http.get(`${v1}/balances`, ({ request }) =>
      pageOf(params(request.url).get('side') === 'PAYABLE' ? payable : receivable),
    ),
  );
const employees = (rows: unknown[]) =>
  server.use(http.get(`${v1}/balances/employees`, () => pageOf(rows)));
const crews = (rows: unknown[]) =>
  server.use(http.get(`${v1}/balances/wages/categories`, () => HttpResponse.json({ data: rows })));

async function openCash(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
  await screen.findByText(t('finance.cash.balanceOf', { farm: 'Quba Bağı' }));
  return view;
}
const hostOf = (element: HTMLElement) => within(element);
type Host = ReturnType<typeof hostOf>;
const sectionCard = (label: string) => screen.getByRole('button', { name: startsWith(label) });
async function openSection(
  key: 'receivableExternal' | 'payableExternal',
  email = 'sahib@shoomla.az',
) {
  const view = await openCash(email);
  await view.user.click(
    await screen.findByRole('button', { name: startsWith(t(`finance.balances.${key}`)) }),
  );
  const title = key === 'receivableExternal' ? 'receivableTitle' : 'payableTitle';
  const heading = await screen.findByRole('heading', {
    name: startsWith(t(`finance.balances.${title}`)),
  });
  return {
    ...view,
    section: within(heading.closest('section')!),
    header: heading.closest('header')!,
  };
}
async function pick(user: UserEvent, host: Host, label: RegExp, option: string) {
  const box = host.getByRole('combobox', { name: label });
  await user.click(box);
  await user.click(await within(box.parentElement!).findByRole('option', { name: option }));
}
const payDialog = async (title: string) =>
  within(await screen.findByRole('dialog', { name: title }));
const saveOf = (dialog: Host) => dialog.getByRole('button', { name: t('finance.payment.save') });
const amountOf = (dialog: Host) =>
  dialog.getByRole('textbox', { name: startsWith(t('finance.payment.amount')) });

describe('BW8j2 balance lists', () => {
  test('J2-1', async () => {
    const reads = recordRequests('GET', /\/v1\/balances$/);
    balances(
      [
        partyRow({
          partyId: 'pty-c-02',
          name: 'Aaf Meyvə MMC',
          type: 'CUSTOMER',
          balance: -820_000,
          aging: aging({ age61To90: 120_000, ageOver90: 700_000 }),
          overdueDays: 12,
        }),
      ],
      [],
    );
    employees([]);
    const { section } = await openSection('receivableExternal');
    expect(await section.findByText('Aaf Meyvə MMC')).toBeVisible();
    expect(section.getByText(money(820_000))).toBeVisible();
    expect(section.getByText(t('finance.balances.nisyeLate', { count: 12 }))).toBeVisible();
    // No last movement in the DTO: «—»; the row's age is its oldest open part (aging over 90).
    expect(
      section.getByText(
        t('finance.balances.lastMove', { date: '—', age: t('finance.balances.ages.AGE_OVER_90') }),
      ),
    ).toBeVisible();
    const receivable = reads.filter((url) => params(url).get('side') === 'RECEIVABLE');
    expect(receivable.length).toBeGreaterThan(0);
    for (const url of receivable)
      expect(queryOf(url)).toEqual({ farmId: 'f1', side: 'RECEIVABLE', page: '1', limit: '100' });
  });

  test('J2-2', async () => {
    const reads = recordRequests('GET', /\/v1\/balances$/);
    balances(
      [
        partyRow({
          partyId: 'pty-c-02',
          name: 'Aaf Meyvə MMC',
          type: 'CUSTOMER',
          balance: -820_000,
          aging: aging({ ageOver90: 820_000 }),
        }),
        partyRow({
          partyId: 'pty-c-01',
          name: 'Bakı Marketləri ASC',
          type: 'CUSTOMER',
          balance: -1_240_000,
          aging: aging({ age0To30: 1_240_000 }),
        }),
      ],
      [],
    );
    employees([]);
    const { user, section, header } = await openSection('receivableExternal');
    expect(await section.findByText('Bakı Marketləri ASC')).toBeVisible();
    // The section total is not in `/v1/balances` (BR-62): «—», never a sum of the rows (the chips are the summary's).
    expect(within(header).getByText('—', { selector: 'span.tnum' })).toBeVisible();
    const before = reads.length;
    await user.click(
      screen.getByRole('button', {
        name: (name) => name.startsWith(t('finance.balances.ages.AGE_OVER_90')),
      }),
    );
    await waitFor(() => expect(section.queryByText('Bakı Marketləri ASC')).toBeNull());
    expect(section.getByText('Aaf Meyvə MMC')).toBeVisible();
    // Filtered over the read rows: no new read, no `bucket` key anywhere.
    expect(reads.length).toBe(before);
    for (const url of reads) expect(params(url).has('bucket')).toBe(false);
  });

  test('J2-3', async () => {
    const reads = recordRequests('GET', /\/v1\/balances(\/employees|\/wages\/categories)?$/);
    balances(
      [],
      [
        partyRow({}),
        partyRow({
          partyId: 'pty-l-01',
          name: 'Quba Bələdiyyəsi',
          type: 'LANDOWNER',
          balance: 90_000,
        }),
      ],
    );
    employees([
      { employeeId: 'emp-f1-3', name: 'Elnur', surname: 'Məmmədov', active: true, balance: 40_000 },
      { employeeId: 'emp-f1-4', name: 'Kamran', surname: 'Əliyev', active: true, balance: -10_000 },
    ]);
    crews([
      {
        categoryId: 'wc-f1-hemyeli',
        name: 'Həmyəlidən gələnlər',
        balance: 30_000,
        overdueDays: 3,
        lastMovementDate: null,
        schedule: null,
        openCount: 2,
      },
    ]);
    const { user, section, header } = await openSection('payableExternal');
    expect(await section.findByText('Elnur Məmmədov')).toBeVisible();
    expect(section.getByText('AgroKimya MMC')).toBeVisible();
    expect(section.getByText('Quba Bələdiyyəsi')).toBeVisible();
    expect(section.getByText('Həmyəlidən gələnlər')).toBeVisible();
    // An employee holding an advance is a receivable, not a payable.
    expect(section.queryByText('Kamran Əliyev')).toBeNull();
    expect(header).toHaveTextContent('—');
    await user.click(section.getByRole('button', { name: t('finance.balances.types.SUPPLIER') }));
    await waitFor(() => expect(section.queryByText('Quba Bələdiyyəsi')).toBeNull());
    expect(section.queryByText('Elnur Məmmədov')).toBeNull();
    expect(section.getByText('AgroKimya MMC')).toBeVisible();
    await user.click(section.getByRole('button', { name: t('finance.balances.sort.date') }));
    // The date range: its sum is not in the backend (BR-62), «—».
    await user.type(screen.getByLabelText(t('finance.balances.from')), '2026-09-01');
    expect(await screen.findByText(t('finance.balances.rangeUnknown'))).toBeVisible();
    for (const url of reads) {
      const keys = [...params(url).keys()].toSorted();
      expect(keys.filter((key) => !['farmId', 'side', 'page', 'limit'].includes(key))).toEqual([]);
    }
    expect(reads.some((url) => url.includes('/balances/employees?'))).toBe(true);
    expect(reads.some((url) => url.includes('/balances/wages/categories?'))).toBe(true);
  });

  test('J2-4', async () => {
    const wageReads = recordRequests('GET', /\/v1\/balances\/wages$/);
    balances([], []);
    employees([]);
    crews([
      {
        categoryId: 'wc-f1-hemyeli',
        name: 'Həmyəlidən gələnlər',
        balance: 30_000,
        overdueDays: null,
        lastMovementDate: null,
        schedule: null,
        openCount: 1,
      },
    ]);
    // `WageDebtResponseDTO` rows + the pending `categoryId` / `description` (BR-78).
    const wage = (seed: Record<string, unknown>) => ({
      eventId: 'we-1',
      docNo: 'MS-117',
      businessDate: '2026-10-01',
      amount: 20_000,
      open: 20_000,
      dueOn: '2026-10-06',
      overdueDays: 5,
      categoryId: 'wc-f1-hemyeli',
      description: 'Əmək · Avto — Sİ-3',
      ...seed,
    });
    server.use(
      http.get(`${v1}/balances/wages`, () =>
        pageOf([wage({}), wage({ eventId: 'we-2', docNo: 'MS-118', categoryId: 'wc-f1-goyler' })]),
      ),
    );
    const { user, section } = await openSection('payableExternal');
    await user.click(
      await section.findByRole('button', {
        name: t('finance.payment.titleOut', { party: 'Həmyəlidən gələnlər' }),
      }),
    );
    const dialog = await payDialog(t('finance.payment.titleOut', { party: 'Həmyəlidən gələnlər' }));
    expect(await dialog.findByText('MS-117')).toBeVisible();
    expect(dialog.getByText('Əmək · Avto — Sİ-3')).toBeVisible();
    expect(dialog.queryByText('MS-118')).toBeNull();
    expect(queryOf(wageReads.at(-1))).toEqual({ farmId: 'f1', page: '1', limit: '100' });
  });

  test('J2-5', async () => {
    const reads = recordRequests('GET', /\/v1\/balances\/employees$/);
    balances([], []);
    employees([
      { employeeId: 'emp-f1-4', name: 'Kamran', surname: 'Əliyev', active: true, balance: -10_000 },
      { employeeId: 'emp-f1-3', name: 'Elnur', surname: null, active: false, balance: 40_000 },
    ]);
    const { section } = await openSection('receivableExternal');
    // The advance an employee holds: a receivable row of its own kind.
    expect(await section.findByText('Kamran Əliyev')).toBeVisible();
    expect(section.getByText(money(10_000))).toBeVisible();
    expect(section.queryByText('Elnur')).toBeNull();
    expect(queryOf(reads.at(-1))).toEqual({ farmId: 'f1', page: '1', limit: '100' });
  });
});

describe('BW8j2 Bu gün and the cards', () => {
  test('J2-6', async () => {
    const today = todayIso();
    const legacy = recordRequests('GET', /\/v1\/balances\/today$/);
    const payroll = recordRequests('GET', /\/v1\/finance\/payroll-today$/);
    const pending = recordRequests('GET', /\/v1\/finance\/salaries\/pending$/);
    const nisyeReads = recordRequests('GET', /\/v1\/balances\/nisye$/);
    server.use(
      http.get(`${v1}/finance/payroll-today`, () =>
        HttpResponse.json({
          data: {
            wages: [
              {
                farmId: 'f1',
                scheduleCategoryId: 'wc-f1-qonaqkend',
                schedule: { weekdays: [1, 5] },
                count: 2,
                open: 45_000,
                oldestDueOn: today,
                overdueDays: 2,
                today: false,
              },
            ],
            wagesMore: false,
            employees: [
              {
                farmId: 'f1',
                employeeId: 'emp-f1-3',
                name: 'Elnur',
                surname: 'Məmmədov',
                open: 80_000,
                oldestDueOn: today,
                overdueDays: 0,
              },
            ],
            employeesMore: false,
            totals: { wages: 45_000, wageCount: 2, employees: 80_000, employeeCount: 1 },
          },
        }),
      ),
      http.get(`${v1}/balances/nisye`, () =>
        pageOf(
          [
            { docNo: 'GS-002', dueToday: true, overdueDays: null, open: 150_000, id: 'ev-gs-002' },
            { docNo: 'GS-009', dueToday: false, overdueDays: null, open: 99_000, id: 'ev-gs-009' },
          ].map((seed) => ({
            kind: 'EVENT',
            businessDate: '2026-09-25',
            amount: seed.open,
            covered: 0,
            ageDays: 40,
            bucket: 'AGE_31_60',
            dueDate: today,
            partyId: 'pty-c-02',
            partyName: 'Aaf Meyvə MMC',
            ...seed,
          })),
        ),
      ),
      http.get(`${v1}/finance/salaries/pending`, () =>
        pageOf([
          {
            farmId: 'f1',
            month: '2026-10',
            employeeCount: 3,
            amount: 300_000,
            dueOn: '2026-11-01',
          },
        ]),
      ),
    );
    await openCash();
    const pay = within(
      (await screen.findByRole('heading', { name: t('finance.balances.payToday') })).closest(
        'section',
      )!,
    );
    expect(await pay.findByText('Qonaqkənddən')).toBeVisible();
    expect(pay.getByText(money(45_000))).toBeVisible();
    expect(pay.getByText('Elnur Məmmədov')).toBeVisible();
    expect(pay.getByText(money(80_000))).toBeVisible();
    expect(pay.getByText(money(300_000))).toBeVisible();
    const collect = within(
      screen.getByRole('heading', { name: t('finance.balances.collectToday') }).closest('section')!,
    );
    const credit = (await collect.findByText('Aaf Meyvə MMC')).parentElement!.parentElement!;
    expect(credit).toHaveTextContent(money(150_000));
    expect(credit).toHaveTextContent('GS-002');
    expect(collect.queryByText(money(99_000))).toBeNull();
    // Owner Q596 b: the pending party-dues read is called again (BR-62).
    expect(queryOf(legacy.at(-1))).toEqual({ farmId: 'f1' });
    expect(queryOf(payroll.at(-1))).toEqual({ farmId: 'f1' });
    expect(queryOf(pending.at(-1))).toMatchObject({ farmId: 'f1', dueOnly: 'true' });
    expect(queryOf(nisyeReads.at(-1))).toEqual({ farmId: 'f1', page: '1', limit: '100' });
  });

  test('J2-7', async () => {
    // The pending summary read: the real backend matches it as `/balances/{partyId}` and answers 422 (D-j6).
    server.use(http.get(`${v1}/balances/summary`, () => refuse(422, 'VALIDATION')));
    await openCash();
    await waitFor(() =>
      expect(sectionCard(t('finance.balances.receivableExternal'))).toHaveTextContent('—'),
    );
    expect(sectionCard(t('finance.balances.payableExternal'))).toHaveTextContent('—');
    expect(screen.queryByRole('button', { name: t('common.actions.retry') })).toBeNull();
    cleanup();
    server.use(http.get(`${v1}/balances/summary`, () => refuse(404, 'NOT_FOUND')));
    await openCash();
    await waitFor(() => expect(sectionCard(t('finance.balances.today'))).toHaveTextContent('—'));
  });

  // Owner Q596 b (frontend logic first): the parties' dues stay in «Verəcəyik — bu gün» from the pending
  // `GET /v1/balances/today` (BR-62); the real backend matches it as `/balances/{partyId}` (422) or lacks it (404):
  // no party rows, no error, the payroll rows stay.
  test('Q596 b', async () => {
    const legacy = recordRequests('GET', /\/v1\/balances\/today$/);
    expectPending(/BR-62/, 'GET /v1/balances/today');
    server.use(
      http.get(`${v1}/balances/today`, () =>
        HttpResponse.json({
          data: {
            payables: [
              {
                partyId: 'pty-s-01',
                partyName: 'AgroKimya MMC',
                partyType: 'SUPPLIER',
                farmId: 'f1',
                amount: 64_000,
                overdueDays: 16,
                openCount: 2,
                partyTotal: 640_000,
              },
            ],
          },
        }),
      ),
    );
    const { user } = await openCash();
    const payCard = async () =>
      within(
        (await screen.findByRole('heading', { name: t('finance.balances.payToday') })).closest(
          'section',
        )!,
      );
    const pay = await payCard();
    const row = (await pay.findByText('AgroKimya MMC')).parentElement!.parentElement!;
    expect(row).toHaveTextContent(money(64_000));
    expect(row).toHaveTextContent(t('finance.balances.late', { count: 16 }));
    expect(row).toHaveTextContent(t('finance.balances.records', { count: 2 }));
    expect(row).toHaveTextContent(t('finance.balances.partyOwes', { amount: money(640_000) }));
    expect(queryOf(legacy.at(-1))).toEqual({ farmId: 'f1' });
    await user.click(
      within(row).getByRole('button', {
        name: t('finance.payment.titleOut', { party: 'AgroKimya MMC' }),
      }),
    );
    expect(await payDialog(t('finance.payment.titleOut', { party: 'AgroKimya MMC' }))).toBeTruthy();
    cleanup();

    for (const answer of [() => refuse(422, 'VALIDATION'), () => refuse(404, 'NOT_FOUND')]) {
      server.use(http.get(`${v1}/balances/today`, answer));
      await openCash();
      const card = await payCard();
      // The payroll rows of the mock still show; the party rows are none, and no error replaces the card.
      expect(await card.findByText(t('finance.balances.generalSchedule'))).toBeVisible();
      expect(card.queryByText('AgroKimya MMC')).toBeNull();
      expect(screen.queryByRole('button', { name: t('common.actions.retry') })).toBeNull();
      cleanup();
    }
  });
});

describe('BW8j2 party detail', () => {
  test('J2-8', async () => {
    const reads = recordRequests('GET', /\/v1\/balances\/pty-c-02$/);
    balances(
      [
        partyRow({
          partyId: 'pty-c-02',
          name: 'Aaf Meyvə MMC',
          type: 'CUSTOMER',
          balance: -820_000,
        }),
      ],
      [],
    );
    employees([]);
    server.use(
      http.get(`${v1}/balances/pty-c-02`, () =>
        HttpResponse.json({
          data: {
            partyId: 'pty-c-02',
            name: 'Aaf Meyvə MMC',
            type: 'CUSTOMER',
            balance: -820_000,
            payables: [],
            receivables: [
              {
                kind: 'OPENING',
                id: 'ob-1',
                docNo: null,
                businessDate: '2026-01-01',
                amount: 670_000,
                covered: 0,
                open: 670_000,
                ageDays: 300,
                bucket: 'AGE_OVER_90',
                dueDate: null,
                overdueDays: null,
                dueToday: false,
              },
              {
                kind: 'EVENT',
                id: 'ev-gs-002',
                docNo: 'GS-002',
                businessDate: '2026-09-25',
                amount: 150_000,
                covered: 0,
                open: 150_000,
                ageDays: 60,
                bucket: 'AGE_31_60',
                dueDate: '2026-11-20',
                overdueDays: 11,
                dueToday: false,
              },
            ],
          },
        }),
      ),
    );
    const { user, section } = await openSection('receivableExternal');
    await user.click(
      await section.findByRole('button', {
        name: t('finance.balances.details', { party: 'Aaf Meyvə MMC' }),
      }),
    );
    const dialog = within(await screen.findByRole('dialog', { name: 'Aaf Meyvə MMC' }));
    expect(
      await dialog.findByText(t('finance.partyBalance.amount', { amount: money(820_000) })),
    ).toBeVisible();
    const line = (label: string) =>
      dialog
        .getByText(label, { selector: 'dt' })
        .nextElementSibling?.textContent.replace(/\s/g, ' ');
    expect(line(t('finance.partyBalance.opening'))).toBe(
      t('finance.partyBalance.openingOpen', {
        remaining: money(670_000),
        amount: money(670_000),
      }).replace(/\s/g, ' '),
    );
    // Not in the DTO (AN-104): «—».
    expect(line(t('finance.partyBalance.sales'))).toBe('—');
    expect(line(t('finance.partyBalance.paymentsIn'))).toBe('—');
    expect(dialog.getByText('GS-002 · 25.09.2026')).toBeVisible();
    expect(dialog.getByText(t('finance.balances.late', { count: 11 }))).toBeVisible();
    expect(queryOf(reads.at(-1))).toEqual({ farmId: 'f1' });
  });
});

describe('BW8j2 payments', () => {
  test('J2-9', async () => {
    const writes = bodiesOf('POST', /\/v1\/payments$/);
    const { user, section } = await openSection('payableExternal');
    await user.click(
      await section.findByRole('button', {
        name: t('finance.payment.titleOut', { party: 'AgroKimya MMC' }),
      }),
    );
    const dialog = await payDialog(t('finance.payment.titleOut', { party: 'AgroKimya MMC' }));
    const picks = await dialog.findAllByRole('button', {
      name: t('finance.payment.breakdown.pick'),
    });
    for (const button of picks.slice(0, 2)) await user.click(button);
    await pick(user, dialog, startsWith(t('finance.payment.assignedBy')), 'Elşən Quliyev');
    await waitFor(() => expect(saveOf(dialog)).toBeEnabled());
    await user.click(saveOf(dialog));
    await waitFor(() => expect(writes.count()).toBe(1));
    const [body] = await writes.all();
    expect(keysOf(body!)).toEqual([
      'amount',
      'assignedById',
      'businessDate',
      'clientUuid',
      'direction',
      'farmId',
      'paidById',
      'partyId',
      'targets',
    ]);
    expect(body).toMatchObject({ direction: 'OUT', partyId: 'pty-s-01', paidById: 'u-owner' });
    const targets = body!.targets as Record<string, string>[];
    expect(targets.length).toBe(Math.min(2, picks.length));
    for (const target of targets) {
      expect(Object.keys(target).length).toBe(1);
      expect(['eventId', 'openingId']).toContain(Object.keys(target)[0]);
    }
    await waitFor(() => expect(db.payments.at(-1)?.partyId).toBe('pty-s-01'));
    expect(
      await screen.findByText(t('finance.payment.saved', { docNo: db.payments.at(-1)!.docNo })),
    ).toBeVisible();
  });

  test('J2-10', async () => {
    const writes = bodiesOf('POST', /\/v1\/payments$/);
    const { user, section } = await openSection('receivableExternal');
    await user.click(
      await section.findByRole('button', {
        name: t('finance.payment.titleIn', { party: 'Aaf Meyvə MMC' }),
      }),
    );
    const dialog = await payDialog(t('finance.payment.titleIn', { party: 'Aaf Meyvə MMC' }));
    await user.clear(amountOf(dialog));
    await user.type(amountOf(dialog), '500');
    await pick(user, dialog, startsWith(t('finance.payment.receivedBy')), 'Elşən Quliyev');
    await waitFor(() => expect(saveOf(dialog)).toBeEnabled());
    await user.click(saveOf(dialog));
    await waitFor(() => expect(writes.count()).toBe(1));
    const [body] = await writes.all();
    expect(keysOf(body!)).toEqual([
      'amount',
      'businessDate',
      'clientUuid',
      'direction',
      'farmId',
      'partyId',
      'receivedById',
    ]);
    expect(body).toMatchObject({ direction: 'IN', amount: 50_000, receivedById: 'emp-f1-1' });
  });

  test('J2-11', async () => {
    expectPending(/BR-78/, 'POST /v1/payments/wages', 'categoryId');
    expectPending(/BR-78/, 'GET /v1/balances/wages/categories');
    const writes = bodiesOf('POST', /\/v1\/payments\/wages$/);
    const { user, section } = await openSection('payableExternal');
    await user.click(
      await section.findByRole('button', {
        name: t('finance.payment.titleOut', { party: 'Həmyəlidən gələnlər' }),
      }),
    );
    const dialog = await payDialog(t('finance.payment.titleOut', { party: 'Həmyəlidən gələnlər' }));
    await user.clear(amountOf(dialog));
    await user.type(amountOf(dialog), '10');
    await pick(user, dialog, startsWith(t('finance.payment.assignedBy')), 'Elşən Quliyev');
    await waitFor(() => expect(saveOf(dialog)).toBeEnabled());
    await user.click(saveOf(dialog));
    await waitFor(() => expect(writes.count()).toBe(1));
    const [body] = await writes.all();
    expect(keysOf(body!)).toEqual([
      'amount',
      'assignedById',
      'businessDate',
      'categoryId',
      'clientUuid',
      'farmId',
      'paidById',
    ]);
    expect(body).toMatchObject({ categoryId: 'wc-f1-hemyeli', amount: 1_000 });
    await waitFor(() => expect(db.payments.at(-1)?.partyId).toBe('wc-f1-hemyeli'));
    expect(
      await screen.findByText(t('finance.payment.saved', { docNo: db.payments.at(-1)!.docNo })),
    ).toBeVisible();
  });

  test('J2-12', async () => {
    const writes = bodiesOf('POST', /\/v1\/payments\/employees$/);
    balances([], []);
    crews([]);
    employees([
      { employeeId: 'emp-f1-3', name: 'Elnur', surname: 'Məmmədov', active: true, balance: 40_000 },
    ]);
    let { user, section } = await openSection('payableExternal');
    await user.click(
      await section.findByRole('button', {
        name: t('finance.payment.titleOut', { party: 'Elnur Məmmədov' }),
      }),
    );
    let dialog = await payDialog(t('finance.payment.titleOut', { party: 'Elnur Məmmədov' }));
    await user.clear(amountOf(dialog));
    await user.type(amountOf(dialog), '400');
    await pick(user, dialog, startsWith(t('finance.payment.assignedBy')), 'Elşən Quliyev');
    await waitFor(() => expect(saveOf(dialog)).toBeEnabled());
    await user.click(saveOf(dialog));
    await waitFor(() => expect(writes.count()).toBe(1));
    const [body] = await writes.all();
    expect(keysOf(body!)).toEqual([
      'amount',
      'assignedById',
      'businessDate',
      'clientUuid',
      'employeeId',
      'farmId',
      'paidById',
    ]);
    expect(body).toMatchObject({ employeeId: 'emp-f1-3', amount: 40_000, paidById: 'u-owner' });
    cleanup();

    // The Menecer closes an employee's debt and no more (D26④): the backend's 403 names it.
    server.use(http.post(`${v1}/payments/employees`, () => refuse(403, 'FORBIDDEN_SCOPE')));
    ({ user, section } = await openSection('payableExternal', 'menecer@shoomla.az'));
    await user.click(
      await section.findByRole('button', {
        name: t('finance.payment.titleOut', { party: 'Elnur Məmmədov' }),
      }),
    );
    dialog = await payDialog(t('finance.payment.titleOut', { party: 'Elnur Məmmədov' }));
    await user.clear(amountOf(dialog));
    await user.type(amountOf(dialog), '900');
    await pick(user, dialog, startsWith(t('finance.payment.assignedBy')), 'Elşən Quliyev');
    await pick(user, dialog, startsWith(t('finance.payment.paidBy')), 'Rauf Hüseynov');
    await waitFor(() => expect(saveOf(dialog)).toBeEnabled());
    await user.click(saveOf(dialog));
    expect(await screen.findByText(t('finance.payment.errors.overEmployee'))).toBeVisible();
  });

  // FINAL-2026-12 FF-g-1 (docs/inventory/drafts/ff-frontend-fixes.md FF-g1): a monthly employee is no registry party.
  test('FF-g-1: the preview names a monthly employee as `employeeId`, never `partyId`', async () => {
    const previews = bodiesOf('POST', /\/v1\/payments\/preview$/);
    balances([], []);
    crews([]);
    employees([
      { employeeId: 'emp-f1-3', name: 'Elnur', surname: 'Məmmədov', active: true, balance: 40_000 },
    ]);
    const { user, section } = await openSection('payableExternal');
    await user.click(
      await section.findByRole('button', {
        name: t('finance.payment.titleOut', { party: 'Elnur Məmmədov' }),
      }),
    );
    await payDialog(t('finance.payment.titleOut', { party: 'Elnur Məmmədov' }));
    await waitFor(() => expect(previews.count()).toBeGreaterThan(0));
    for (const body of await previews.all()) {
      expect(body).toMatchObject({ employeeId: 'emp-f1-3', farmId: 'f1', direction: 'OUT' });
      expect(body).not.toHaveProperty('partyId');
      expect(body).not.toHaveProperty('categoryId');
    }
  });

  test('J2-13', async () => {
    expectPending(/BR-08/, 'POST /v1/payments/preview');
    server.use(http.post(`${v1}/payments/preview`, () => refuse(404, 'NOT_FOUND')));
    const { user, section } = await openSection('payableExternal');
    await user.click(
      await section.findByRole('button', {
        name: t('finance.payment.titleOut', { party: 'AgroKimya MMC' }),
      }),
    );
    const dialog = await payDialog(t('finance.payment.titleOut', { party: 'AgroKimya MMC' }));
    await pick(user, dialog, startsWith(t('finance.payment.assignedBy')), 'Elşən Quliyev');
    // No preview is no figure, not an error: the kassa line «—», the save is the backend's (D-j1).
    expect(
      dialog.getByText(t('finance.payment.kassaOf', { farm: 'Quba Bağı', amount: '—' })),
    ).toBeVisible();
    expect(dialog.queryByText(t('common.errors.notFound'))).toBeNull();
    await user.clear(amountOf(dialog));
    await user.type(amountOf(dialog), '1');
    await waitFor(() => expect(saveOf(dialog)).toBeEnabled());
    server.use(
      http.post(`${v1}/payments`, () =>
        refuse(409, 'OVERDRAFT', { rule: 'R-01', details: { balance: 0 } }),
      ),
    );
    await user.click(saveOf(dialog));
    expect(await dialog.findByText(t('finance.payment.errors.overdraftSaved'))).toBeVisible();
  });

  test('J2-14', async () => {
    const answers: Record<string, unknown>[] = [];
    server.events.on('response:mocked', ({ request, response }) => {
      if (request.method === 'POST' && new URL(request.url).pathname.endsWith('/v1/payments'))
        void response
          .clone()
          .json()
          .then((json: { data?: Record<string, unknown> }) => json.data && answers.push(json.data));
    });
    onTestFinished(() => {
      server.events.removeAllListeners('response:mocked');
    });
    const { user, section } = await openSection('receivableExternal');
    await user.click(
      await section.findByRole('button', {
        name: t('finance.payment.titleIn', { party: 'Aaf Meyvə MMC' }),
      }),
    );
    const dialog = await payDialog(t('finance.payment.titleIn', { party: 'Aaf Meyvə MMC' }));
    await user.clear(amountOf(dialog));
    await user.type(amountOf(dialog), '100');
    await pick(user, dialog, startsWith(t('finance.payment.receivedBy')), 'Elşən Quliyev');
    await waitFor(() => expect(saveOf(dialog)).toBeEnabled());
    await user.click(saveOf(dialog));
    await waitFor(() => expect(answers.length).toBe(1));
    // The mock answers `PaymentResponseDTO`.
    expect(keysOf(answers[0]!)).toEqual([
      'amount',
      'assignedById',
      'businessDate',
      'createdAt',
      'direction',
      'docNo',
      'employeeId',
      'farmId',
      'id',
      'note',
      'paidById',
      'paidByUser',
      'partyId',
      'payee',
      'receivedById',
      'receivedByUser',
      'status',
      'targets',
      'updatedAt',
      'voidReason',
    ]);
    expect(answers[0]).toMatchObject({ payee: 'PARTY', receivedById: 'emp-f1-1', targets: [] });
    expect(
      await screen.findByText(t('finance.payment.saved', { docNo: answers[0]!.docNo as string })),
    ).toBeVisible();
  });

  test('J2-15', async () => {
    const writes = bodiesOf('POST', /\/v1\/payments\/[^/]+\/cancel$/);
    db.payments.push({
      id: 'pay-j215',
      farmId: 'f1',
      docNo: 'ÖD-215',
      partyId: 'pty-s-02',
      partyKind: 'PARTY',
      direction: 'OUT',
      amount: 1_000,
      businessDate: '2026-10-20',
      targets: [],
      assignedById: 'emp-f1-1',
      executedById: 'emp-f1-2',
      note: null,
      status: 'CONFIRMED',
      voidReason: null,
      createdAt: '2026-10-20T10:00:00Z',
    });
    // A payment of a deleted party is not voided (owner §38): 422 `3.9.5-payee`.
    db.parties = db.parties.filter((party) => party.id !== 'pty-s-02');
    const { user } = await openCash();
    await user.click(
      await screen.findByRole('button', {
        name: t('finance.voidPayment.button', { docNo: 'ÖD-215' }),
      }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.voidPayment.title') }),
    );
    await user.type(
      dialog.getByRole('textbox', { name: t('finance.voidPayment.reasonLabel') }),
      'səhv yazılıb',
    );
    await user.click(dialog.getByRole('button', { name: t('finance.voidPayment.confirm') }));
    expect(await screen.findByText(t('finance.voidPayment.payeeGone'))).toBeVisible();
    const [body] = await writes.all();
    expect(body).toEqual({ farmId: 'f1', reason: 'səhv yazılıb' });
  });

  test('J2-16', async () => {
    server.use(
      http.post(`${v1}/payments`, () =>
        refuse(403, 'FORBIDDEN_SCOPE', { rule: 'R-53', details: { field: 'paidById' } }),
      ),
    );
    const { user, section } = await openSection('payableExternal');
    await user.click(
      await section.findByRole('button', {
        name: t('finance.payment.titleOut', { party: 'AgroKimya MMC' }),
      }),
    );
    const dialog = await payDialog(t('finance.payment.titleOut', { party: 'AgroKimya MMC' }));
    await pick(user, dialog, startsWith(t('finance.payment.assignedBy')), 'Elşən Quliyev');
    await waitFor(() => expect(saveOf(dialog)).toBeEnabled());
    await user.click(saveOf(dialog));
    expect(await dialog.findByText(t('finance.expenseForm.errors.noCashPermission'))).toBeVisible();
  });

  test('J2-17', async () => {
    const { user, section } = await openSection('payableExternal');
    await user.click(
      await section.findByRole('button', {
        name: t('finance.payment.titleOut', { party: 'AgroKimya MMC' }),
      }),
    );
    const dialog = await payDialog(t('finance.payment.titleOut', { party: 'AgroKimya MMC' }));
    // Q63 b: «Ödəyən» opens with the signed-in Sahib, a person of the farm's cash list.
    await waitFor(() =>
      expect(
        dialog.getByRole('combobox', { name: startsWith(t('finance.payment.paidBy')) }),
      ).toHaveValue(OWNER),
    );
    // The payer list is the cash list (employees with the grant and the system users), not the employees' flags.
    await user.click(
      dialog.getByRole('combobox', { name: startsWith(t('finance.payment.paidBy')) }),
    );
    const box = dialog.getByRole('combobox', { name: startsWith(t('finance.payment.paidBy')) });
    const names = (await within(box.parentElement!).findAllByRole('option')).map((option) =>
      option.textContent.trim(),
    );
    expect(names).toContain(OWNER);
  });
});

describe('BW8j2 roles and scope', () => {
  test('J2-18', async () => {
    const { section } = await openSection('payableExternal', 'menecer@shoomla.az');
    expect(
      await section.findByRole('button', {
        name: t('finance.payment.titleOut', { party: 'Həmyəlidən gələnlər' }),
      }),
    ).toBeVisible();
    expect(
      section.queryByRole('button', {
        name: t('finance.payment.titleOut', { party: 'AgroKimya MMC' }),
      }),
    ).toBeNull();
    cleanup();
    const view = await openSection('payableExternal', 'baxis@shoomla.az');
    expect(await view.section.findByText('AgroKimya MMC')).toBeVisible();
    expect(view.section.queryByRole('button', { name: /^Ödə/ })).toBeNull();
  });

  test('J2-19', async () => {
    const reads = recordRequests('GET', /\/v1\/balances$/);
    const payroll = recordRequests('GET', /\/v1\/finance\/payroll-today$/);
    useFarmScopeStore.setState({ selection: ALL_FARMS });
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
    await user.click(
      await screen.findByRole('button', {
        name: startsWith(t('finance.balances.payableExternal')),
      }),
    );
    expect(await screen.findByText('AgroKimya MMC')).toBeVisible();
    expect(screen.queryByRole('button', { name: /^Ödə/ })).toBeNull();
    await waitFor(() => expect(reads.length).toBeGreaterThan(0));
    for (const url of reads) expect(params(url).get('farmId')).toBe('all');
    await waitFor(() => expect(payroll.length).toBeGreaterThan(0));
    expect(queryOf(payroll.at(-1))).toEqual({ farmId: 'all' });
  });

  test('drift', () => {
    expect(driftOf('GET /v1/balances', 'bucket')).toBeUndefined();
    expect(driftOf('GET /v1/balances', 'sort')).toBeUndefined();
    expect(driftOf('GET /v1/balances', 'type')).toBeUndefined();
    expect(driftOf('POST /v1/payments', 'executedById')).toBeUndefined();
  });
});
