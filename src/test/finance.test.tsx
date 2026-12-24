import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { todayIso } from '@/features/plantings';
import { createSessionBridge } from '@/features/auth';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { fieldWorkApi } from '@/features/field-work/api/fieldWorkApi';
import { mayaOverviewSchema } from '@/features/finance/schemas';
import { expenseEventQuery, financeApi } from '@/features/finance/api/financeApi';
import { materialsApi } from '@/features/materials/api/materialsApi';
import { db } from '@/mocks/db';
import { nextFinanceDocNo } from '@/mocks/financeDocNo';
import { WORKER_CATEGORIES } from '@/mocks/fieldWork';
import { FARM_SETTINGS } from '@/mocks/fixtures';
import { settingsResponse } from '@/mocks/handlers/farmSettings';
import { ok } from '@/mocks/respond';
import { configureApiAuth } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import {
  formatDate,
  formatKg,
  formatMoney,
  formatNumber,
  formatPerKg,
  formatTons,
} from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { delayOtherReads } from './requests';
import { server } from './server';
import { BASE_TERMS } from './terms';
import { explainRecords } from './mayaRecords';
import { mayaHandlers, mockMayaOverview, sharePage } from './mayaFixtures';

/** A record list as the app reads it (BW8j3: pages of 100 of `GET /v1/finance/events`, the rows with the mock's extras). */
const expensesOf = (
  farmId: string,
  kind: 'EXPENSE' | 'CAPEX',
  group: 'PAYABLE' | 'REST' | 'ALL',
  filters: Parameters<typeof expenseEventQuery>[2],
  limit: number,
) => financeApi.events(farmId, expenseEventQuery(kind, group, filters), Math.ceil(limit / 100));

const t = i18n.t.bind(i18n);

// Due days, overdue counts and aging move with the date: the finance mocks read today from the clock.
beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-10-30T09:00:00Z'), toFake: ['Date'] });
});
afterEach(() => {
  vi.useRealTimers();
});
const findHeading = () => screen.findByRole('heading', { name: t('shell.nav.finance') });
const strip = () => within(screen.getByRole('navigation', { name: t('finance.tabsLabel') }));
const tabButton = (label: string) => strip().getByRole('button', { name: label });

test('finance page: Gəlir by default, the daily tabs, «Daha çox» and the tab in the URL', async () => {
  signInAs('sahib@shoomla.az');
  const { user, router } = renderApp(MODULE_PATHS.finance);
  await findHeading();
  // LT3 (owner 2026-12-20): no page subtitle on any finance tab.
  expect(document.querySelector('h1 + p')).toBeNull();
  expect(tabButton(t('finance.tabs.income.label'))).toHaveAttribute('aria-pressed', 'true');
  for (const id of ['opex', 'cash', 'cost-price'] as const) {
    expect(tabButton(t(`finance.tabs.${id}.label`))).toBeVisible();
  }
  expect(strip().queryByRole('button', { name: t('finance.tabs.capex.label') })).toBeNull();
  expect(screen.getByRole('button', { name: t('finance.tabs.income.action') })).toBeEnabled();

  await user.click(tabButton(t('finance.more')));
  await user.click(tabButton(t('finance.tabs.capex.label')));
  expect(router.state.location.search).toBe('?tab=capex');
  // LT3 (owner 2026-12-20): no page subtitle on any finance tab.
  expect(document.querySelector('h1 + p')).toBeNull();
  // The active hidden tab stays in the row after «Daha çox» closes (P:16746).
  expect(tabButton(t('finance.tabs.capex.label'))).toHaveAttribute('aria-pressed', 'true');
  expect(strip().queryByRole('button', { name: t('finance.tabs.shipments.label') })).toBeNull();
  expect(tabButton(t('finance.more'))).toHaveAttribute('aria-expanded', 'false');

  // Ziyan has no subtitle and no header primary in the prototype's maps.
  await user.click(tabButton(t('finance.more')));
  await user.click(tabButton(t('finance.tabs.write-offs.label')));
  expect(router.state.location.search).toBe('?tab=write-offs');
  expect(await screen.findByText(t('finance.writeOffs.note'))).toBeVisible();
  // Only «İxrac» in the header: no sub-tab's primary.
  for (const id of ['income', 'opex', 'cash', 'capex', 'shipments', 'storage-lots'] as const) {
    expect(screen.queryByRole('button', { name: t(`finance.tabs.${id}.action`) })).toBeNull();
  }
});

test('finance page opens on the tab of the URL', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(`${MODULE_PATHS.finance}?tab=cash`);
  await findHeading();
  // LT3 (owner 2026-12-20): no page subtitle on any finance tab.
  expect(document.querySelector('h1 + p')).toBeNull();
  expect(tabButton(t('finance.tabs.cash.label'))).toHaveAttribute('aria-pressed', 'true');
});

test('finance roles: Operator and Aqronom have no Maliyyə; Baxış and Menecer read without the primary', async () => {
  for (const email of ['operator@shoomla.az', 'aqronom@shoomla.az']) {
    signInAs(email);
    renderApp(MODULE_PATHS.fieldWork);
    const nav = (await screen.findAllByRole('navigation', { name: t('shell.mainNav') }))[0];
    if (!nav) throw new Error('no main nav');
    expect(within(nav).queryByRole('link', { name: t('shell.nav.finance') })).toBeNull();
    cleanup();
  }
  for (const email of ['baxis@shoomla.az', 'menecer@shoomla.az']) {
    signInAs(email);
    renderApp(MODULE_PATHS.finance);
    await findHeading();
    expect(screen.queryByRole('button', { name: t('finance.tabs.income.action') })).toBeNull();
    cleanup();
  }
  signInAs('muhasib@shoomla.az');
  renderApp(MODULE_PATHS.finance);
  await findHeading();
  expect(screen.getByRole('button', { name: t('finance.tabs.income.action') })).toBeEnabled();
});

test('lock chip shows the backend lock date, per farm in «Bütün bağlar»', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.finance);
  await findHeading();
  expect(await strip().findByRole('button', { name: t('finance.lock') })).toBeEnabled();
  cleanup();

  server.use(
    http.get(`${env.apiBaseUrl}/v1/farm-settings`, ({ request }) => {
      const farmId = new URL(request.url).searchParams.get('farmId') ?? '';
      return ok({ ...settingsResponse(farmId), lockDate: farmId === 'f1' ? '2026-09-30' : null });
    }),
  );
  renderApp(MODULE_PATHS.finance);
  await findHeading();
  expect(
    await strip().findByRole('button', { name: t('finance.lockedUntil', { date: '30.09.2026' }) }),
  ).toBeVisible();
  cleanup();

  useFarmScopeStore.setState({ selection: ALL_FARMS });
  renderApp(MODULE_PATHS.finance);
  await findHeading();
  expect(await strip().findByRole('button', { name: t('finance.lockPerFarm') })).toBeVisible();
});

test('a failed lock read shows no lock chip', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/farm-settings`, () =>
      HttpResponse.json({ error: { code: 'FORBIDDEN_SCOPE', message: 'no' } }, { status: 403 }),
    ),
  );
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.finance);
  await findHeading();
  await waitFor(() =>
    expect(strip().queryByRole('button', { name: t('finance.lock') })).toBeNull(),
  );
  expect(strip().getByRole('button', { name: t('finance.tabs.income.label') })).toBeVisible();
});

// F9 period lock (FINANCE_SPEC 3.8, 17n). The clock is 2026-10-30, so the latest day to close is 29.10.
const openLock = async (email = 'sahib@shoomla.az') => {
  signInAs(email);
  const view = renderApp(MODULE_PATHS.finance);
  await findHeading();
  await view.user.click(await strip().findByRole('button', { name: t('finance.lock') }));
  const dialog = within(await screen.findByRole('dialog', { name: t('finance.lockDialog.title') }));
  return { ...view, dialog };
};
const lockInfo = (quba: string, samaxi: string) =>
  t('finance.lockDialog.infoFarms', {
    list: [
      t('finance.lockDialog.infoFarm', { farm: 'Quba Bağı', date: quba }),
      t('finance.lockDialog.infoFarm', { farm: 'Şamaxı Bağı', date: samaxi }),
    ].join(' · '),
  });

test('F9: the Sahib closes both farms, sees the open items first; a pull back needs a reason of 3 (Q504 a)', async () => {
  const { user, dialog } = await openLock();
  const none = t('finance.lockDialog.none');
  expect(dialog.getByText(lockInfo(none, none))).toBeVisible();
  const save = dialog.getByRole('button', { name: t('finance.lockDialog.save') });
  expect(save).toBeDisabled();

  await user.click(
    dialog.getByRole('button', { name: t('finance.lockDialog.scopeAll', { n: 2 }) }),
  );
  await user.click(dialog.getByRole('button', { name: t('finance.lockDialog.lastMonthEnd') }));
  expect(dialog.getByLabelText(t('finance.lockDialog.date'))).toHaveValue('2026-09-30');
  fireEvent.change(dialog.getByLabelText(t('finance.lockDialog.date')), {
    target: { value: '2026-10-29' },
  });
  // The seed's pending plans and unpriced batches stay open in the closed period (AN-107 dry run, mock figures).
  const plans = db.workEntries.filter(
    (entry) => entry.status === 'PENDING' && entry.businessDate <= '2026-10-29',
  ).length;
  // The two closed farms only (the season orchards hold stock too, seed S-1).
  const batches = db.stockBatches.filter(
    (batch) =>
      ['f1', 'f2'].includes(batch.farmId) &&
      batch.unpriced &&
      !batch.isSeedling &&
      batch.inStockMilli > 0 &&
      batch.receivedOn !== null &&
      batch.receivedOn <= '2026-10-29',
  ).length;
  expect(plans * batches).toBeGreaterThan(0);
  expect(
    await dialog.findByText(
      t('finance.lockDialog.open', {
        list: [
          t('finance.lockDialog.openPlans', { n: plans }),
          t('finance.lockDialog.openBatches', { n: batches }),
        ].join(' · '),
      }),
    ),
  ).toBeVisible();
  await user.click(save);
  expect(
    await screen.findByText(
      t('finance.lockDialog.done', {
        scope: t('finance.lockDialog.scopeToast', { n: 2 }),
        date: '29.10.2026',
      }),
    ),
  ).toBeVisible();
  expect([FARM_SETTINGS.f1?.lockDate, FARM_SETTINGS.f2?.lockDate]).toEqual([
    '2026-10-29',
    '2026-10-29',
  ]);
  // The closed modal hands the page back to the reader (Radix hides it while the modal is open).
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  const chip = await strip().findByRole('button', {
    name: t('finance.lockedUntil', { date: '29.10.2026' }),
  });

  // Pulling Quba Bağı back opens a closed period: the reason is required, 3 letters (backend; owner Q504 a over P:15911's 5).
  await user.click(chip);
  const again = within(await screen.findByRole('dialog', { name: t('finance.lockDialog.title') }));
  expect(again.getByText(lockInfo('29.10.2026', '29.10.2026'))).toBeVisible();
  fireEvent.change(again.getByLabelText(t('finance.lockDialog.date')), {
    target: { value: '2026-10-01' },
  });
  const reason = again.getByPlaceholderText(t('finance.lockDialog.reasonPlaceholder'));
  const saveAgain = again.getByRole('button', { name: t('finance.lockDialog.save') });
  await user.type(reason, 'ge');
  expect(saveAgain).toBeDisabled();
  await user.type(reason, 'c');
  await user.click(saveAgain);
  expect(
    await screen.findByText(
      t('finance.lockDialog.done', { scope: 'Quba Bağı', date: '01.10.2026' }),
    ),
  ).toBeVisible();
  expect([FARM_SETTINGS.f1?.lockDate, FARM_SETTINGS.f2?.lockDate]).toEqual([
    '2026-10-01',
    '2026-10-29',
  ]);
});

test('F9: other readers see the lock read-only; a stale lock answers 409 and the dialog stays', async () => {
  FARM_SETTINGS.f1 = { ...FARM_SETTINGS.f1!, lockDate: '2026-09-30' };
  signInAs('muhasib@shoomla.az');
  const { user: reader } = renderApp(MODULE_PATHS.finance);
  await findHeading();
  await reader.click(
    await strip().findByRole('button', { name: t('finance.lockedUntil', { date: '30.09.2026' }) }),
  );
  const dialog = within(await screen.findByRole('dialog', { name: t('finance.lockDialog.title') }));
  expect(dialog.getByText(t('finance.lockDialog.notOwner'))).toBeVisible();
  expect(dialog.queryByRole('button', { name: t('finance.lockDialog.clear') })).toBeNull();
  fireEvent.change(dialog.getByLabelText(t('finance.lockDialog.date')), {
    target: { value: '2026-09-01' },
  });
  expect(dialog.getByText(t('finance.lockDialog.backBlocked'))).toBeVisible();
  expect(dialog.queryByPlaceholderText(t('finance.lockDialog.reasonPlaceholder'))).toBeNull();
  expect(dialog.getByRole('button', { name: t('finance.lockDialog.save') })).toBeDisabled();
  cleanup();

  server.use(
    http.put(`${env.apiBaseUrl}/v1/farm-settings/lock-date`, () =>
      HttpResponse.json(
        { error: { code: 'STALE_UPDATE', message: 'stale', rule: '3.0.4' } },
        { status: 409 },
      ),
    ),
  );
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.finance);
  await findHeading();
  await user.click(
    await strip().findByRole('button', { name: t('finance.lockedUntil', { date: '30.09.2026' }) }),
  );
  const owner = within(await screen.findByRole('dialog', { name: t('finance.lockDialog.title') }));
  fireEvent.change(owner.getByLabelText(t('finance.lockDialog.date')), {
    target: { value: '2026-10-15' },
  });
  await user.click(owner.getByRole('button', { name: t('finance.lockDialog.save') }));
  expect(await screen.findByText(t('common.errors.stale'))).toBeVisible();
  expect(screen.getByRole('dialog', { name: t('finance.lockDialog.title') })).toBeVisible();
});

// BW8d1: the token is required in `FarmSettingsResponseDTO` (openapi); an answer without it fails the read, so no lock
// is claimed and the dialog, which could not save without it, is not offered.
test('F9: settings without a token claim no lock and offer no dialog to save', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/farm-settings`, ({ request }) => {
      const farmId = new URL(request.url).searchParams.get('farmId') ?? '';
      return ok({ ...settingsResponse(farmId), updatedAt: undefined, lockDate: '2026-09-30' });
    }),
  );
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.finance);
  await findHeading();
  await waitFor(() =>
    expect(strip().queryByRole('button', { name: t('finance.lock') })).toBeNull(),
  );
  expect(
    strip().queryByRole('button', { name: t('finance.lockedUntil', { date: '30.09.2026' }) }),
  ).toBeNull();
  expect(screen.queryByRole('dialog', { name: t('finance.lockDialog.title') })).toBeNull();
});

test('a money write into a closed period gets the lock toast with the farm and its date (one mapper)', async () => {
  FARM_SETTINGS.f1 = { ...FARM_SETTINGS.f1!, lockDate: '2026-09-30' };
  const { user } = await openExpenses();
  await user.click(
    screen.getByRole('button', { name: t('finance.expenses.voidOf', { docNo: 'MS-001' }) }),
  );
  const dialog = within(
    await screen.findByRole('dialog', { name: t('finance.voidPayment.title') }),
  );
  await user.type(
    dialog.getByRole('textbox', { name: t('finance.voidPayment.reasonLabel') }),
    'səhv',
  );
  await user.click(dialog.getByRole('button', { name: t('finance.voidPayment.confirm') }));
  expect(
    await screen.findByText(
      t('common.errors.periodLocked', { farm: 'Quba Bağı', date: '30.09.2026' }),
    ),
  ).toBeVisible();
  expect(db.financeEvents.find((item) => item.docNo === 'MS-001')?.status).not.toBe('VOID');
});

test('the mock kassa is derived from records and starts at the seeded balances', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const balance = async (farmId: string) =>
    (await materialsApi.previewPurchase({ farmId })).cashBalance;
  expect(await balance('f1')).toBe(1_250_000);
  expect(await balance('f2')).toBe(300_000);
  // One opening per farm at most (FN-h).
  const openings = db.cashOperations.filter((op) => op.op === 'OPENING').map((op) => op.farmId);
  expect(new Set(openings).size).toBe(openings.length);
  // A cash purchase is a kassa movement by being recorded; void records move nothing.
  await materialsApi.createPurchase({
    farmId: 'f2',
    materialId: 'mat-f2-topaz',
    quantityMilli: 1_000,
    unitPrice: 5_000,
    kind: 'EXPENSE',
    businessDate: '2026-10-01',
    payMethod: 'CASH',
    assignedById: 'emp-f2-1',
    paidById: 'emp-f2-2',
    clientUuid: crypto.randomUUID(),
  });
  await waitFor(async () => expect(await balance('f2')).toBe(295_000));
});

// Kassa read (FINANCE_SPEC 2.3, 17c).
const money = (qepik: number) => formatMoney(qepik).replace(/\u00a0/g, ' ');
async function openCashOf(farm: string) {
  signInAs('sahib@shoomla.az');
  const view = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
  await screen.findByText(t('finance.cash.balanceOf', { farm }));
  return view;
}
async function openCash(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
  await screen.findByText(t('finance.cash.balanceOf', { farm: 'Quba Bağı' }));
  return view;
}

test('kassa cards show the backend balances; «Bütün bağlar» adds the backend total', async () => {
  await openCash();
  expect(screen.getByText(money(1_250_000))).toBeVisible();
  expect(screen.getByText(t('finance.cash.notCounted'))).toBeVisible();
  expect(screen.getByRole('button', { name: t('finance.cash.count') })).toBeEnabled();
  expect(screen.queryByText(t('finance.cash.total'))).toBeNull();
  cleanup();

  // Deliberately not the sum of the farms: the page shows what the backend sends (dashboard `cash`, Q550 a).
  server.use(
    http.get(`${env.apiBaseUrl}/v1/accounts/cash`, () =>
      ok([
        { farmId: 'f1', balance: 100, lastCount: null },
        {
          farmId: 'f2',
          balance: 200,
          lastCount: { businessDate: '2026-10-20', difference: -1_500 },
        },
      ]),
    ),
    http.get(`${env.apiBaseUrl}/v1/dashboard/summary`, () => ok({ cash: 999_900 })),
  );
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  await openCash();
  expect(screen.getByText(t('finance.cash.total'))).toBeVisible();
  expect(screen.getByText(money(999_900))).toBeVisible();
  expect(
    screen.getByText(
      t('finance.cash.lastCount', { date: '20.10.2026', result: `−${money(1_500)}` }),
    ),
  ).toBeVisible();
});

// F8 kassa count (FINANCE_SPEC 3.7, 17o, AN-101 mocked).
test('F8: a shortage needs a reason of 5; the count row and the last count follow', async () => {
  const { user } = await openCash();
  await user.click(screen.getByRole('button', { name: t('finance.cash.count') }));
  const dialog = within(
    await screen.findByRole('dialog', { name: t('finance.count.title', { farm: 'Quba Bağı' }) }),
  );
  expect(await dialog.findByText(money(1_250_000))).toBeVisible();
  const confirm = dialog.getByRole('button', { name: t('finance.count.confirm') });
  expect(dialog.getByText(t('finance.count.typeAmount'))).toBeVisible();
  expect(confirm).toBeDisabled();

  await user.type(dialog.getByRole('textbox', { name: /^Sayılan məbləğ/ }), '12 400');
  expect(
    await dialog.findByText(t('finance.count.short', { amount: money(10_000) })),
  ).toBeVisible();
  const reason = dialog.getByRole('textbox', { name: /^Fərqin səbəbi/ });
  await user.type(reason, 'xərc');
  expect(confirm).toBeDisabled();
  await user.type(reason, 'i');
  await waitFor(() => expect(confirm).toBeEnabled());
  await user.click(confirm);
  expect(
    await screen.findByText(
      t('finance.count.done', { difference: `−${money(10_000)}`, amount: money(1_240_000) }),
    ),
  ).toBeVisible();
  const count = db.cashOperations.find((item) => item.op === 'COUNT');
  expect(count).toMatchObject({ amount: -10_000, countedAmount: 1_240_000, note: 'xərci' });
  expect(
    await screen.findByText(
      t('finance.cash.lastCount', { date: formatDate(todayIso()), result: `−${money(10_000)}` }),
    ),
  ).toBeVisible();
  expect(
    await screen.findByText(`Kassa sayımı — əskik çıxdı — xərci · ${count?.docNo ?? ''}`),
  ).toBeVisible();
});

test('F8 mock: a match needs no reason, a difference needs one; the count moves the kassa', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const preview = await financeApi.cashCountPreview({ farmId: 'f1', countedAmount: 1_260_000 });
  expect(preview).toEqual({ systemBalance: 1_250_000, difference: 10_000 });
  await expect(
    financeApi.createCashCount({
      farmId: 'f1',
      countedAmount: 1_260_000,
      clientUuid: crypto.randomUUID(),
    }),
  ).rejects.toMatchObject({ code: 'VALIDATION', rule: '3.9.5-count' });
  await expect(
    financeApi.createCashCount({
      farmId: 'f1',
      countedAmount: 1_250_000,
      clientUuid: crypto.randomUUID(),
    }),
  ).resolves.toMatchObject({ difference: 0 });
  const surplus = await financeApi.createCashCount({
    farmId: 'f1',
    countedAmount: 1_260_000,
    reason: 'qəbz itib',
    clientUuid: crypto.randomUUID(),
  });
  expect(surplus).toMatchObject({
    difference: 10_000,
    systemAmount: 1_250_000,
    countedAmount: 1_260_000,
  });
  // A wrong count is voided in the cashbook (P:6603; Q552 re-decided b, pending BR-68): the kassa goes back.
  await financeApi.voidCashCount(surplus.id, { farmId: 'f1', reason: 'səhv sayım' });
  const after = await financeApi.cashCountPreview({ farmId: 'f1', countedAmount: 1_250_000 });
  expect(after).toEqual({ systemBalance: 1_250_000, difference: 0 });
});

test('cashbook: newest first, search and kind go to the backend, detail opens on a row', async () => {
  const requests: URL[] = [];
  const onRequest = ({ request }: { request: Request }) => {
    const url = new URL(request.url);
    if (url.pathname.endsWith('/accounts/cashbook')) requests.push(url);
  };
  server.events.on('request:start', onRequest);
  try {
    const { user } = await openCash();
    await screen.findByText('Sərmayə — Quyu / su infrastrukturu · SR-001');
    // Row 0 is the header row: the newest movement (the cash sale of 20.09) comes first, then 15.09.
    const rows = screen.getAllByRole('row');
    expect(rows[1]).toHaveTextContent('Satış — Bakı Marketləri ASC · Alma — Golden · GS-001');
    expect(rows[2]).toHaveTextContent('Sərmayə — Quyu / su infrastrukturu · SR-001');
    // A transfer shows on the sending farm's book as money out.
    expect(screen.getByText('Köçürmə — Şamaxı Bağı · KS-004')).toBeVisible();
    expect(screen.getByText(`−${money(100_000)}`)).toBeVisible();

    await user.click(screen.getByRole('button', { name: t('finance.cashbook.kinds.PURCHASE') }));
    expect(await screen.findByText(t('finance.cashbook.hints.PURCHASE'))).toBeVisible();
    await waitFor(() => expect(requests.at(-1)?.searchParams.get('kind')).toBe('PURCHASE'));
    await waitFor(() => expect(screen.queryByText('Köçürmə — Şamaxı Bağı · KS-004')).toBeNull());

    await user.click(screen.getByRole('button', { name: t('finance.cashbook.all') }));
    await user.type(
      screen.getByRole('textbox', { name: t('finance.cashbook.searchLabel') }),
      'kredit',
    );
    expect(await screen.findByText(t('finance.cashbook.results', { count: 1 }))).toBeVisible();
    expect(requests.at(-1)?.searchParams.get('q')).toBe('kredit');

    await user.click(
      screen.getByRole('button', { name: 'Məxaric — bank kreditinin faizi · KS-006' }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.movement.kinds.CASH_OP.title') }),
    );
    expect(dialog.getByText(`−${money(20_000)}`)).toBeVisible();
    expect(dialog.getByText(t('finance.movement.kassaOf', { farm: 'Quba Bağı' }))).toBeVisible();
    expect(dialog.getByText(t('finance.movement.kinds.CASH_OP.explain'))).toBeVisible();
    // The footer «Bağla» (the header × has the same name).
    const close = dialog.getAllByRole('button', { name: t('common.actions.close') }).at(-1);
    if (!close) throw new Error('no close button');
    await user.click(close);
    expect(screen.queryByRole('dialog')).toBeNull();
  } finally {
    server.events.removeListener('request:start', onRequest);
  }
});

test('cashbook says how many older movements the backend has beyond this page', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/accounts/cashbook`, () =>
      HttpResponse.json({
        data: [
          {
            source: 'PAYMENT',
            id: 'x',
            farmId: 'f1',
            assignedByName: null,
            executedByName: null,
            businessDate: '2026-10-01',
            what: 'PARTY',
            direction: 'OUT',
            amount: 5_000,
            description: 'AgroKimya MMC',
            docNo: 'ÖD-009',
            isDeposit: false,
            status: 'VOID',
            voidReason: 'ikiqat yazılıb',
          },
        ],
        meta: { page: 1, limit: 25, total: 40, totalCapped: false },
      }),
    ),
  );
  await openCash();
  expect(await screen.findByText(t('finance.cashbook.older', { count: 39 }))).toBeVisible();
  // A void receipt stays in the book, struck, with its reason.
  expect(
    screen.getByText(
      t('finance.cashbook.voidNote', { reason: 'ikiqat yazılıb', amount: money(5_000) }),
    ),
  ).toBeVisible();
  expect(screen.queryByText(`−${money(5_000)}`)).toBeNull();
});

test('cashbook read is refused to roles without finance read', async () => {
  signInAs('operator@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  await expect(financeApi.cashbook('f1', { q: '', kind: null })).rejects.toMatchObject({
    status: 403,
  });
});

// Balance sections (FINANCE_SPEC 2.3 items 1-5, 17d).
const sectionCard = (label: string) =>
  screen.getByRole('button', { name: new RegExp(`^${label}`) });

// Inter-farm debts (FINANCE_SPEC 2.3 item 5, 17o-2, AN-102 mocked).
test('bağlararası: NET per pair with the gross once money came back; «Qaytar» opens the reverse transfer', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  // Şamaxı returns 400 ₼ of the seed's 1 000 ₼: 600 ₼ NET left.
  await financeApi.createCashOperation({
    op: 'TRANSFER',
    farmId: 'f2',
    counterFarmId: 'f1',
    debt: true,
    amount: 40_000,
    businessDate: '2026-10-20',
    assignedById: 'emp-f2-1',
    paidById: 'u-owner',
    clientUuid: crypto.randomUUID(),
  });
  cleanup();
  const { user } = await openCash();
  await user.click(sectionCard(t('finance.balances.receivableInterFarm')));
  const section = within(
    (await screen.findByRole('heading', { name: /Alacaq — bağlararası/ })).closest('section')!,
  );
  expect(
    await section.findByText(
      t('finance.interFarm.owes', { debtor: 'Şamaxı Bağı', creditor: 'Quba Bağı' }),
    ),
  ).toBeVisible();
  expect(section.getAllByText(money(60_000)).length).toBeGreaterThan(0);
  expect(
    section.getByText(
      `${t('finance.interFarm.last', { date: '20.10.2026' })} · ${t('finance.interFarm.gross', {
        sent: money(100_000),
        returned: money(40_000),
      })}`,
    ),
  ).toBeVisible();
  // Quba owes nobody: the payable card is the muted zero one and its list is empty.
  await user.click(sectionCard(t('finance.balances.payableInterFarm')));
  expect(await screen.findByText(t('finance.interFarm.payable.empty'))).toBeVisible();

  await user.click(sectionCard(t('finance.balances.receivableInterFarm')));
  await user.click(await screen.findByRole('button', { name: t('finance.interFarm.return') }));
  const drawer = within(await screen.findByRole('dialog'));
  expect(drawer.getByDisplayValue('600')).toBeVisible();
  expect(drawer.getByDisplayValue(t('finance.interFarm.returnNote'))).toBeVisible();
  // Quba is the creditor: the money comes in from Şamaxı, the debtor (a return, not a new debt).
  expect(drawer.getByRole('button', { name: t('finance.cashOp.bring') })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(drawer.getByRole('combobox', { name: t('finance.cashOp.otherFarm') })).toHaveValue('f2');
  cleanup();

  // From the debtor's side the same «Qaytar» sends the money out to Quba.
  useFarmScopeStore.setState({ selection: 'f2' });
  const debtor = await openCashOf('Şamaxı Bağı');
  await debtor.user.click(sectionCard(t('finance.balances.payableInterFarm')));
  await debtor.user.click(
    await screen.findByRole('button', { name: t('finance.interFarm.return') }),
  );
  const out = within(await screen.findByRole('dialog'));
  expect(out.getByRole('button', { name: t('finance.cashOp.send') })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(out.getByRole('combobox', { name: t('finance.cashOp.otherFarm') })).toHaveValue('f1');
  cleanup();

  // «Bütün bağlar» is view only (OQ-2 c, BW7): the pair is read there, «Qaytar» needs one orchard.
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  const all = await openCashOf('Quba Bağı');
  await all.user.click(sectionCard(t('finance.balances.receivableInterFarm')));
  expect(
    await screen.findByText(
      t('finance.interFarm.owes', { debtor: 'Şamaxı Bağı', creditor: 'Quba Bağı' }),
    ),
  ).toBeVisible();
  expect(screen.queryByRole('button', { name: t('finance.interFarm.return') })).toBeNull();
});

test('bağlararası: readers see the debts without «Qaytar»', async () => {
  const { user } = await openCash('baxis@shoomla.az');
  await user.click(sectionCard(t('finance.balances.receivableInterFarm')));
  expect(
    await screen.findByText(
      t('finance.interFarm.owes', { debtor: 'Şamaxı Bağı', creditor: 'Quba Bağı' }),
    ),
  ).toBeVisible();
  expect(screen.queryByRole('button', { name: t('finance.interFarm.return') })).toBeNull();
});

test('section cards show the backend totals; «Bu gün» is picked and lists due rows', async () => {
  await openCash();
  const today = await screen.findByRole('button', {
    name: new RegExp(`^${t('finance.balances.today')}`),
  });
  expect(today).toHaveAttribute('aria-pressed', 'true');
  // Receivables of Quba Bağı: the two customers' fixture balances (12 400 + 8 200 ₼).
  expect(sectionCard(t('finance.balances.receivableExternal'))).toHaveTextContent(money(2_060_000));
  // The seed's debt transfer KS f1 -> f2 (1 000 ₼): Şamaxı owes Quba (AN-102).
  expect(sectionCard(t('finance.balances.receivableInterFarm'))).toHaveTextContent(money(100_000));
  expect(
    await screen.findByRole('heading', { name: t('finance.balances.payToday') }),
  ).toBeVisible();
  // The crews' due wages per pay schedule (`/finance/payroll-today`, owner Q557 a): «Həmyəlidən gələnlər» has no
  // schedule of its own, so it is in the farm's general one.
  expect(await screen.findByText(t('finance.balances.generalSchedule'))).toBeVisible();
  expect(screen.getAllByText(t('finance.balances.types.WORKER')).length).toBeGreaterThan(0);
  expect(screen.getByText(t('finance.balances.nothingToday'))).toBeVisible();
});

test('receivables: aging chips filter the read rows (Q555 a); a row opens the party detail', async () => {
  const requests: URL[] = [];
  const onRequest = ({ request }: { request: Request }) => {
    const url = new URL(request.url);
    if (url.pathname.endsWith('/v1/balances')) requests.push(url);
  };
  server.events.on('request:start', onRequest);
  try {
    const { user } = await openCash();
    await user.click(
      await screen.findByRole('button', {
        name: new RegExp(`^${t('finance.balances.receivableExternal')}`),
      }),
    );
    // Aaf Meyvə MMC: an opening of 6 700 ₼ plus the open credit sale GS-002 (1 500 ₼).
    await user.click(
      await screen.findByRole('button', {
        name: t('finance.balances.details', { party: 'Aaf Meyvə MMC' }),
      }),
    );
    const dialog = within(await screen.findByRole('dialog', { name: 'Aaf Meyvə MMC' }));
    expect(
      await dialog.findByText(t('finance.partyBalance.amount', { amount: money(820_000) })),
    ).toBeVisible();
    expect(dialog.getByText(t('finance.partyBalance.openSales'))).toBeVisible();
    expect(dialog.getByText('GS-002 · 25.09.2026')).toBeVisible();
    expect(dialog.getByText('Alma — Golden · GS-002 · 2 t')).toBeVisible();
    // The footer «Bağla» (the header × has the same name).
    const close = dialog.getAllByRole('button', { name: t('common.actions.close') }).at(-1);
    if (!close) throw new Error('no close button');
    await user.click(close);

    const chip = screen.getByRole('button', {
      // A function, not a RegExp: «90+» has a regex character.
      name: (name) => name.startsWith(t('finance.balances.ages.AGE_OVER_90')),
    });
    await user.click(chip);
    expect(chip).toHaveAttribute('aria-pressed', 'true');
    // The rows read are filtered (owner Q555 a): `/v1/balances` declares no `bucket`.
    expect(requests.length).toBeGreaterThan(0);
    expect(requests.every((url) => !url.searchParams.has('bucket'))).toBe(true);
    await user.click(screen.getByRole('button', { name: t('finance.balances.allAges') }));
    // The unfiltered answer is still cached, so no new request: the chip and «Hamısı ×» reset.
    expect(chip).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByRole('button', { name: t('finance.balances.allAges') })).toBeNull();
  } finally {
    server.events.removeListener('request:start', onRequest);
  }
});

// F1 (audit M-1, M-2, M-3): a sale in the party detail opens its nisyə detail; «Ödəniş al» pays exactly that sale.
const nisyeLine = (dialog: Pick<typeof screen, 'getByText'>, key: string) =>
  dialog.getByText(key, { selector: 'dt' }).nextElementSibling?.textContent.replace(/\s+/g, ' ');
const receipt = (seed: Partial<(typeof db.payments)[number]>) => ({
  id: `pay-${seed.docNo ?? ''}`,
  farmId: 'f1',
  docNo: 'ÖD-001',
  partyId: 'pty-c-02',
  partyKind: 'PARTY' as const,
  direction: 'IN' as const,
  amount: 0,
  businessDate: '2026-09-25',
  targets: ['ev-gs-002'],
  assignedById: null,
  executedById: 'emp-f1-1',
  note: null,
  status: 'CONFIRMED' as const,
  voidReason: null,
  createdAt: '2026-09-25T10:00:00Z',
  ...seed,
});
async function openSaleDetail(email = 'sahib@shoomla.az') {
  const view = await openCash(email);
  await view.user.click(
    await screen.findByRole('button', {
      name: new RegExp(`^${t('finance.balances.receivableExternal')}`),
    }),
  );
  await view.user.click(
    await screen.findByRole('button', {
      name: t('finance.balances.details', { party: 'Aaf Meyvə MMC' }),
    }),
  );
  const party = within(await screen.findByRole('dialog', { name: 'Aaf Meyvə MMC' }));
  const row = await party.findByRole('button', { name: /GS-002 · 25\.09\.2026/ });
  expect(row).toHaveAttribute('title', 'Sətrə klik — satışın tam detalı');
  // Gate F1 G-9: the sub-line names the sale (P:8303, P:12828).
  expect(party.getByText('Alma — Golden · GS-002 · 2 t')).toBeVisible();
  await view.user.click(row);
  const dialog = within(await screen.findByRole('dialog', { name: 'GS-002 · açıq nisyə' }));
  // Gate F1 G-1: the party detail closes (`set({ arDetail:null, nisyeDetail })`, P:12828).
  expect(screen.queryByRole('dialog', { name: 'Aaf Meyvə MMC' })).toBeNull();
  return { ...view, dialog };
}

test('F1: a sale row in the party detail opens its nisyə detail: lines, beh and receipts', async () => {
  db.payments.push(
    receipt({ docNo: 'ÖD-001', amount: 20_000, note: 'Beh — GS-002' }),
    receipt({ docNo: 'ÖD-002', amount: 30_000, businessDate: '2026-10-05', executedById: null }),
  );
  const { dialog } = await openSaleDetail();
  // LT5 (owner 2026-12-20): the sub line repeated the info box; it left.
  expect(dialog.queryByText(/qeyd-qeyd izlənir/)).toBeNull();
  expect(await dialog.findByText(`${money(100_000)} qalıq`)).toBeVisible();
  expect(nisyeLine(dialog, 'Müştəri')).toBe('Aaf Meyvə MMC');
  expect(nisyeLine(dialog, 'Bağ / kassa')).toBe('Quba Bağı kassası');
  expect(nisyeLine(dialog, 'Satış tarixi')).toBe('25.09.2026');
  expect(nisyeLine(dialog, 'Məhsul')).toBe('Alma — Golden — 2 t × 0,75 ₼/kq');
  expect(nisyeLine(dialog, 'Ümumi məbləğ')).toBe(money(150_000));
  expect(nisyeLine(dialog, 'Beh (satış anında)')).toBe(`${money(20_000)} — ÖD-001`);
  expect(nisyeLine(dialog, 'Sonrakı hədəfli ödənişlər')).toBe(money(30_000));
  expect(nisyeLine(dialog, 'QALIQ — ödənilməli')).toBe(money(100_000));
  expect(nisyeLine(dialog, 'Gözlənilən ödəniş')).toBe('20.11.2026');
  expect(nisyeLine(dialog, 'Yaradan')).toMatch(/^Elçin Şəfa · \d\d\.\d\d\.\d{4} \d\d:\d\d$/);
  // Empty lines are dropped (P:12790): no export, lot or pool share on this sale.
  expect(dialog.queryByText('Təyinat — ixrac')).toBeNull();
  expect(dialog.queryByText('Ümumi ödənişlərdən düşən pay')).toBeNull();
  expect(dialog.getByText('BU QEYDİN ÖDƏNİŞ QƏBZLƏRİ')).toBeVisible();
  expect(
    dialog.getByText(`ÖD-001 · 25.09.2026 · ${money(20_000)} · BEH · qəbul edən: Elşən Quliyev`),
  ).toBeVisible();
  expect(dialog.getByText(`ÖD-002 · 05.10.2026 · ${money(30_000)}`)).toBeVisible();
  expect(
    dialog.getByText(/^«Ödəniş al» düyməsi MƏHZ bu qeydi bağlayır \(hədəfli ÖD\)\./),
  ).toBeVisible();
});

test('F1: «Ödəniş al» in the nisyə detail pays that sale; a view role has no button', async () => {
  const { user, dialog } = await openSaleDetail();
  await user.click(await dialog.findByRole('button', { name: 'Ödəniş al' }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog', { name: 'GS-002 · açıq nisyə' })).toBeNull(),
  );
  const pay = within(
    await screen.findByRole('dialog', { name: 'Ödəniş al — Aaf Meyvə MMC · GS-002' }),
  );
  expect(
    pay.getByText(
      `Qeydin qalığı: ${money(150_000)} — bu ödəniş məhz GS-002 qeydinə bağlanır; qismən ödəniş mümkündür.`,
    ),
  ).toBeVisible();
  const amount = pay.getByRole('textbox', {
    name: (name) => name.startsWith(t('finance.payment.amount')),
  });
  await waitFor(() => expect(amount).toHaveValue('1500'));
  // Gate F1 G-2: over the sale's remaining warns (P:16264).
  await user.clear(amount);
  await user.type(amount, '1600');
  expect(
    await pay.findByText(
      t('finance.payment.overpay.in', {
        open: money(150_000),
        amount: money(160_000),
        over: money(10_000),
      }),
    ),
  ).toBeVisible();
  await user.clear(amount);
  await user.type(amount, '500');
  await pick(
    user,
    pay.getByRole('combobox', { name: new RegExp(t('finance.payment.receivedBy')) }),
    // The receiver needs the kassa-in permission (R-53, P:16182): on Quba only Elşən Quliyev has it.
    'Elşən Quliyev',
  );
  const save = pay.getByRole('button', { name: t('finance.payment.save') });
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  expect(await screen.findByText(t('finance.payment.saved', { docNo: 'ÖD-001' }))).toBeVisible();
  expect(db.payments.at(-1)).toMatchObject({
    direction: 'IN',
    partyId: 'pty-c-02',
    amount: 50_000,
    targets: ['ev-gs-002'],
  });
  // Back on the Kassa list (G-1), which follows the backend after the write.
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(await screen.findByText(money(770_000))).toBeVisible();
  cleanup();

  const view = await openSaleDetail('baxis@shoomla.az');
  expect(await view.dialog.findByText('QALIQ — ödənilməli')).toBeVisible();
  expect(view.dialog.queryByRole('button', { name: 'Ödəniş al' })).toBeNull();
});

test('payables: type and sort pick from the read rows; a date range sum is «—» (Q555 a)', async () => {
  const { user } = await openCash();
  await user.click(
    await screen.findByRole('button', {
      name: new RegExp(`^${t('finance.balances.payableExternal')}`),
    }),
  );
  expect(await screen.findByText('AgroKimya MMC')).toBeVisible();
  expect(screen.getByText('Həmyəlidən gələnlər')).toBeVisible();
  await user.click(screen.getByRole('button', { name: t('finance.balances.types.SUPPLIER') }));
  await waitFor(() => expect(screen.queryByText('Həmyəlidən gələnlər')).toBeNull());
  expect(screen.getByText('AgroKimya MMC')).toBeVisible();

  // The range's sum is not in the backend (BR-62): «—», and the list stays as it is.
  await user.type(screen.getByLabelText(t('finance.balances.from')), '2026-09-01');
  expect(await screen.findByText(t('finance.balances.rangeUnknown'))).toBeVisible();
  expect(screen.getByText('AgroKimya MMC')).toBeVisible();
  await user.click(screen.getByRole('button', { name: t('finance.balances.clearRange') }));
  await waitFor(() => expect(screen.queryByText(t('finance.balances.rangeUnknown'))).toBeNull());
});

// Payments (FINANCE_SPEC 3.5, 3.6, 17e).
async function pick(
  user: ReturnType<typeof renderApp>['user'],
  combobox: HTMLElement,
  option: string,
) {
  await user.click(combobox);
  await user.click(await within(combobox.parentElement!).findByRole('option', { name: option }));
}

test('payment: a picked record, the backend overpay, one receipt; the balance and cashbook follow', async () => {
  const { user } = await openCash();
  await user.click(
    await screen.findByRole('button', {
      name: new RegExp(`^${t('finance.balances.payableExternal')}`),
    }),
  );
  await user.click(
    await screen.findByRole('button', {
      name: t('finance.payment.titleOut', { party: 'Box Pak MMC' }),
    }),
  );
  const dialog = within(
    await screen.findByRole('dialog', {
      name: t('finance.payment.titleOut', { party: 'Box Pak MMC' }),
    }),
  );
  expect(
    dialog.getByText(t('finance.payment.intro.out', { amount: money(120_000) })),
  ).toBeVisible();
  // The open record of the debt; a pick marks it and the amount stays its remaining (backend sum).
  expect(await dialog.findByText('MS-002')).toBeVisible();
  await user.click(dialog.getByRole('button', { name: t('finance.payment.breakdown.pick') }));
  expect(dialog.getByText(t('finance.payment.breakdown.picked'))).toBeVisible();
  const amount = dialog.getByRole('textbox', {
    name: (name) => name.startsWith(t('finance.payment.amount')),
  });
  await waitFor(() => expect(amount).toHaveValue('1200'));
  expect(
    await dialog.findByText(
      t('finance.payment.kassaOf', { farm: 'Quba Bağı', amount: money(1_250_000) }),
    ),
  ).toBeVisible();

  // Over the debt: the backend's overpay goes to the amber note; the save is still allowed.
  await user.clear(amount);
  await user.type(amount, '1500');
  expect(
    await dialog.findByText(
      t('finance.payment.overpay.out', {
        open: money(120_000),
        amount: money(150_000),
        over: money(30_000),
      }),
    ),
  ).toBeVisible();
  await user.clear(amount);
  await user.type(amount, '500');
  await waitFor(() => expect(dialog.queryByText(new RegExp(money(30_000)))).toBeNull());
  const save = dialog.getByRole('button', { name: t('finance.payment.save') });
  expect(save).toBeDisabled();
  await pick(
    user,
    dialog.getByRole('combobox', { name: new RegExp(t('finance.payment.assignedBy')) }),
    'Elşən Quliyev',
  );
  await pick(
    user,
    dialog.getByRole('combobox', { name: new RegExp(t('finance.payment.paidBy')) }),
    'Rauf Hüseynov',
  );
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  expect(await screen.findByText(t('finance.payment.saved', { docNo: 'ÖD-001' }))).toBeVisible();
  expect(db.payments).toMatchObject([
    {
      docNo: 'ÖD-001',
      partyId: 'pty-s-03',
      direction: 'OUT',
      amount: 50_000,
      targets: ['ev-ms-002'],
    },
  ]);
  // The party's open balance and the kassa are the backend's after the write.
  expect(await screen.findByText(money(70_000))).toBeVisible();
  expect(await screen.findByText(money(1_200_000))).toBeVisible();
  expect(
    await screen.findByText('Borc ödənildi — Box Pak MMC · Elşən Quliyev · Rauf Hüseynov · ÖD-001'),
  ).toBeVisible();
});

// MX-3 (docs/inventory/drafts/mx-mutate-remount.md): paid in full, the party leaves the payables list when the balance
// read lands, before the other finance refetches the save awaits; its «Ödə» and the dialog go, the toast still comes.
test('MX-3: the payment toast comes when the paid row leaves the list before the other refetches', async () => {
  const start = delayOtherReads(/\/v1\/balances(\/employees|\/wages\/categories)?$/);
  const { user } = await openCash();
  await user.click(
    await screen.findByRole('button', {
      name: new RegExp(`^${t('finance.balances.payableExternal')}`),
    }),
  );
  const payOf = () =>
    screen.queryByRole('button', { name: t('finance.payment.titleOut', { party: 'Box Pak MMC' }) });
  await user.click(await waitFor(() => payOf()!));
  const dialog = within(
    await screen.findByRole('dialog', {
      name: t('finance.payment.titleOut', { party: 'Box Pak MMC' }),
    }),
  );
  expect(await dialog.findByText('MS-002')).toBeVisible();
  await user.click(dialog.getByRole('button', { name: t('finance.payment.breakdown.pick') }));
  const amount = dialog.getByRole('textbox', {
    name: (name) => name.startsWith(t('finance.payment.amount')),
  });
  await waitFor(() => expect(amount).toHaveValue('1200'));
  await pick(
    user,
    dialog.getByRole('combobox', { name: new RegExp(t('finance.payment.assignedBy')) }),
    'Elşən Quliyev',
  );
  await pick(
    user,
    dialog.getByRole('combobox', { name: new RegExp(t('finance.payment.paidBy')) }),
    'Rauf Hüseynov',
  );
  const save = dialog.getByRole('button', { name: t('finance.payment.save') });
  await waitFor(() => expect(save).toBeEnabled());
  start();
  await user.click(save);
  await waitFor(() => expect(payOf()).toBeNull());
  expect(
    await screen.findByText(
      t('finance.payment.saved', { docNo: 'ÖD-001' }),
      {},
      { timeout: 5_000 },
    ),
  ).toBeVisible();
});

test('payment void: × on an ÖD row, reason required, the receipt stays struck', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  await financeApi.createPayment({
    farmId: 'f1',
    partyId: 'pty-s-02',
    direction: 'OUT',
    amount: 20_000,
    businessDate: '2026-10-20',
    assignedById: 'emp-f1-1',
    paidById: 'emp-f1-2',
    clientUuid: crypto.randomUUID(),
  });
  cleanup();
  const { user } = await openCash();
  await user.click(
    await screen.findByRole('button', {
      name: t('finance.voidPayment.button', { docNo: 'ÖD-001' }),
    }),
  );
  const dialog = within(
    await screen.findByRole('dialog', { name: t('finance.voidPayment.title') }),
  );
  expect(
    dialog.getByText(
      t('finance.voidPayment.meta', {
        docNo: 'ÖD-001',
        kind: t('finance.voidPayment.paid'),
        party: 'Yara Azerbaijan',
        amount: money(20_000),
      }),
    ),
  ).toBeVisible();
  const confirm = dialog.getByRole('button', { name: t('finance.voidPayment.confirm') });
  await user.type(
    dialog.getByRole('textbox', { name: t('finance.voidPayment.reasonLabel') }),
    'ab',
  );
  expect(confirm).toBeDisabled();
  await user.type(dialog.getByRole('textbox', { name: t('finance.voidPayment.reasonLabel') }), 'c');
  await user.click(confirm);
  expect(await screen.findByText(t('finance.voidPayment.done', { docNo: 'ÖD-001' }))).toBeVisible();
  expect(db.payments[0]).toMatchObject({ status: 'VOID', voidReason: 'abc' });
  expect(
    await screen.findByText(
      t('finance.cashbook.voidNote', { reason: 'abc', amount: money(20_000) }),
    ),
  ).toBeVisible();
  expect(
    screen.queryByRole('button', { name: t('finance.voidPayment.button', { docNo: 'ÖD-001' }) }),
  ).toBeNull();
});

test('payment roles: Menecer pays only wage debts, Baxış pays nothing', async () => {
  const { user } = await openCash('menecer@shoomla.az');
  await user.click(
    await screen.findByRole('button', {
      name: new RegExp(`^${t('finance.balances.payableExternal')}`),
    }),
  );
  expect(
    await screen.findByRole('button', {
      name: t('finance.payment.titleOut', { party: 'Həmyəlidən gələnlər' }),
    }),
  ).toBeVisible();
  expect(
    screen.queryByRole('button', { name: t('finance.payment.titleOut', { party: 'Box Pak MMC' }) }),
  ).toBeNull();
  cleanup();
  await openCash('baxis@shoomla.az');
  await screen.findByText(t('finance.balances.generalSchedule'));
  expect(screen.queryByRole('button', { name: t('finance.balances.pay') })).toBeNull();
  expect(screen.queryByRole('button', { name: /^Ödə/ })).toBeNull();
});

test('payment mock rules: FIFO and advance, overdraft, date before the debt, spent cash void', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const base = {
    farmId: 'f1',
    partyId: 'pty-s-03',
    direction: 'OUT' as const,
    assignedById: 'emp-f1-1',
    paidById: 'emp-f1-2',
  };
  const ask = { farmId: 'f1', partyId: 'pty-s-03', direction: 'OUT' as const, targets: [] };
  // Over the debt: the rest becomes an advance, the supplier owes us (the preview says how much).
  const preview = await financeApi.paymentPreview({ ...ask, amount: 150_000 });
  expect(preview).toMatchObject({
    open: 120_000,
    overpay: 30_000,
    overdraft: null,
    minDate: '2026-09-15',
  });
  await financeApi.createPayment({
    ...base,
    amount: 150_000,
    businessDate: '2026-10-01',
    clientUuid: crypto.randomUUID(),
  });
  const party = await financeApi.partyBalance('f1', 'pty-s-03');
  expect(party.amount).toBe(30_000);
  // The advance is no debt record of the DTO (BW8j2): it is the advance block's (pending AN-147).
  expect(party.advance).toMatchObject({ paidOut: 150_000 });
  // R-01: over the kassa.
  const huge = await financeApi.paymentPreview({ ...ask, partyId: 'pty-s-02', amount: 2_000_000 });
  expect(huge.overdraft).toEqual({ balance: 1_100_000 });
  await expect(
    financeApi.createPayment({
      ...base,
      partyId: 'pty-s-02',
      amount: 2_000_000,
      businessDate: '2026-10-01',
      clientUuid: crypto.randomUUID(),
    }),
  ).rejects.toMatchObject({ code: 'OVERDRAFT' });
  // B10: not before the debt.
  await expect(
    financeApi.createPayment({
      ...base,
      partyId: 'pty-s-02',
      amount: 1_000,
      businessDate: '2026-09-01',
      clientUuid: crypto.randomUUID(),
    }),
  ).rejects.toMatchObject({ code: 'VALIDATION', rule: 'B10' });
  // Money in names only who received it; its void is refused once the cash is spent.
  const collected = await financeApi.createPayment({
    farmId: 'f2',
    partyId: 'pty-c-04',
    direction: 'IN',
    amount: 100_000,
    businessDate: '2026-10-20',
    receivedById: 'emp-f2-1',
    clientUuid: crypto.randomUUID(),
  });
  await materialsApi.createPurchase({
    farmId: 'f2',
    materialId: 'mat-f2-topaz',
    quantityMilli: 1_000,
    unitPrice: 350_000,
    kind: 'EXPENSE',
    businessDate: '2026-10-21',
    payMethod: 'CASH',
    assignedById: 'emp-f2-1',
    paidById: 'emp-f2-2',
    clientUuid: crypto.randomUUID(),
  });
  // The cash went on a past day (21.10): that day would close below zero, the backend's Z-06 answer (AM2).
  await expect(
    financeApi.cancelPayment(collected.id, { farmId: 'f2', reason: 'səhv' }),
  ).rejects.toMatchObject({
    code: 'HARD_CAP_RETRO',
  });
});

// Kassa operations (FINANCE_SPEC 3.4, Q51-Q53, 17f).
test('kassa drawer: «Pul gətir» sends the other farm as the source, with the debt flag and both persons', async () => {
  const bodies: unknown[] = [];
  const onRequest = ({ request }: { request: Request }) => {
    if (
      request.method === 'POST' &&
      new URL(request.url).pathname.endsWith('/v1/cash-operations')
    ) {
      void request
        .clone()
        .json()
        .then((body: unknown) => bodies.push(body));
    }
  };
  server.events.on('request:start', onRequest);
  try {
    const { user } = await openCash();
    await user.click(screen.getByRole('button', { name: t('finance.tabs.cash.action') }));
    const drawer = within(await screen.findByRole('dialog', { name: t('finance.cashOp.title') }));
    expect(drawer.getByLabelText(t('finance.cashOp.kind'))).toHaveValue('TRANSFER');
    // Both farms have an opening in the seed: no «Açılış qalığı» (Q52 a).
    expect(
      drawer.queryByRole('option', { name: t('finance.cashOp.ops.OPENING.label') }),
    ).toBeNull();
    expect(
      drawer.getByText(
        t('finance.cashOp.kassaOf', { farm: 'Quba Bağı', amount: money(1_250_000) }),
      ),
    ).toBeVisible();
    expect(drawer.getByRole('button', { name: t('finance.cashOp.bring') })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.selectOptions(drawer.getByLabelText(t('finance.cashOp.otherFarm')), 'f2');
    await user.type(
      drawer.getByRole('textbox', { name: (name) => name.startsWith(t('finance.payment.amount')) }),
      '400',
    );
    await pick(
      user,
      drawer.getByRole('combobox', { name: new RegExp(t('finance.cashOp.assignedBy')) }),
      'Elşən Quliyev',
    );
    await pick(
      user,
      drawer.getByRole('combobox', { name: new RegExp(t('finance.payment.paidBy')) }),
      'Elçin Şəfa (siz)',
    );
    const save = drawer.getByRole('button', { name: t('finance.cashOp.save') });
    await waitFor(() => expect(save).toBeEnabled());
    const docNo = `KS-${String(db.cashOperations.length + 1).padStart(3, '0')}`;
    await user.click(save);
    expect(await screen.findByText(t('finance.cashOp.saved', { docNo }))).toBeVisible();
    expect(bodies.at(-1)).toMatchObject({
      op: 'TRANSFER',
      farmId: 'f2',
      counterFarmId: 'f1',
      debt: true,
      amount: 40_000,
      assignedById: 'emp-f1-1',
      paidById: 'u-owner',
    });
    expect(await screen.findByText(money(1_290_000))).toBeVisible();
  } finally {
    server.events.removeListener('request:start', onRequest);
  }
});

test('kassa drawer: a cash out needs a reason; money in names only who received it', async () => {
  const { user } = await openCash();
  await user.click(screen.getByRole('button', { name: t('finance.tabs.cash.action') }));
  const drawer = within(await screen.findByRole('dialog', { name: t('finance.cashOp.title') }));
  await user.selectOptions(drawer.getByLabelText(t('finance.cashOp.kind')), 'CASH_OUT');
  expect(drawer.getByText(t('finance.cashOp.noteNeeded'))).toBeVisible();
  expect(drawer.getByPlaceholderText(t('finance.cashOp.counterpartyPlaceholder'))).toBeVisible();
  await user.type(drawer.getByPlaceholderText(t('finance.cashOp.notePlaceholder')), 'kredit');
  expect(drawer.queryByText(t('finance.cashOp.noteNeeded'))).toBeNull();
  // Over the kassa: the backend's overdraft blocks the save.
  await user.type(
    drawer.getByRole('textbox', { name: (name) => name.startsWith(t('finance.payment.amount')) }),
    '20000',
  );
  expect(
    await drawer.findByText(
      t('finance.cashOp.overdraft', { farm: 'Quba Bağı', amount: money(1_250_000) }),
    ),
  ).toBeVisible();
  expect(drawer.getByRole('button', { name: t('finance.cashOp.save') })).toBeDisabled();

  await user.selectOptions(drawer.getByLabelText(t('finance.cashOp.kind')), 'CASH_IN');
  expect(
    drawer.queryByRole('combobox', { name: new RegExp(t('finance.cashOp.assignedBy')) }),
  ).toBeNull();
  expect(
    drawer.getByRole('combobox', { name: new RegExp(t('finance.payment.receivedBy')) }),
  ).toBeVisible();
  await waitFor(() =>
    expect(drawer.queryByText(new RegExp(t('finance.cashOp.overdraft').slice(0, 8)))).toBeNull(),
  );
});

test('kassa void: × on a KS row, the operation leaves the book and the kassa', async () => {
  const { user } = await openCash();
  const withdrawal = db.cashOperations.find((op) => op.op === 'OWNER_WITHDRAWAL');
  if (!withdrawal) throw new Error('no seed withdrawal');
  await user.click(
    await screen.findByRole('button', {
      name: t('finance.voidPayment.buttonOp', { docNo: withdrawal.docNo }),
    }),
  );
  const dialog = within(
    await screen.findByRole('dialog', { name: t('finance.voidPayment.title') }),
  );
  expect(
    dialog.getByText(
      t('finance.voidPayment.metaOp', { docNo: withdrawal.docNo, amount: money(50_000) }),
    ),
  ).toBeVisible();
  await user.type(
    dialog.getByRole('textbox', { name: t('finance.voidPayment.reasonLabel') }),
    'səhv yazılıb',
  );
  await user.click(dialog.getByRole('button', { name: t('finance.voidPayment.confirm') }));
  expect(
    await screen.findByText(t('finance.voidPayment.doneOp', { docNo: withdrawal.docNo })),
  ).toBeVisible();
  expect(await screen.findByText(money(1_300_000))).toBeVisible();
  await waitFor(() =>
    expect(
      screen.queryByRole('button', {
        name: t('finance.voidPayment.buttonOp', { docNo: withdrawal.docNo }),
      }),
    ).toBeNull(),
  );
});

test('cash operation mock rules: one opening, scope, locks, spent transfer void', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  expect(await financeApi.hasOpening('f1')).toBe(true);
  expect(await financeApi.hasOpening('f2')).toBe(true);
  const base = { businessDate: '2026-10-20', clientUuid: crypto.randomUUID() };
  await expect(
    financeApi.createCashOperation({ ...base, op: 'OPENING', farmId: 'f1', amount: 1_000 }),
  ).rejects.toMatchObject({ code: 'VALIDATION', rule: '3.9.5-opening' });
  // R-52 on the receiving farm of a transfer too.
  FARM_SETTINGS.f1 = { ...FARM_SETTINGS.f1!, lockDate: '2026-10-25' };
  try {
    await expect(
      financeApi.createCashOperation({
        ...base,
        clientUuid: crypto.randomUUID(),
        op: 'TRANSFER',
        farmId: 'f2',
        counterFarmId: 'f1',
        amount: 1_000,
        assignedById: 'emp-f2-1',
        paidById: 'u-owner',
      }),
    ).rejects.toMatchObject({ code: 'LOCKED' });
  } finally {
    FARM_SETTINGS.f1 = { ...FARM_SETTINGS.f1, lockDate: null };
  }
  // A transfer into f2 whose cash f2 has spent cannot be voided (R-01 on the receiving kassa).
  const transfer = await financeApi.createCashOperation({
    ...base,
    clientUuid: crypto.randomUUID(),
    op: 'TRANSFER',
    farmId: 'f1',
    counterFarmId: 'f2',
    amount: 100_000,
    assignedById: 'emp-f1-1',
    paidById: 'u-owner',
  });
  await financeApi.createCashOperation({
    ...base,
    clientUuid: crypto.randomUUID(),
    op: 'OWNER_WITHDRAWAL',
    farmId: 'f2',
    amount: 350_000,
    assignedById: 'emp-f2-1',
    paidById: 'emp-f2-2',
  });
  // A past day of f2 would close below zero: the backend's Z-06 answer (AM2).
  await expect(
    financeApi.cancelCashOperation(transfer.id, { farmId: 'f1', reason: 'səhv' }),
  ).rejects.toMatchObject({
    code: 'HARD_CAP_RETRO',
  });
});

// Məsrəf (FINANCE_SPEC 2.2, 3.6, 3.10; 17g).
async function openExpenses(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(`${MODULE_PATHS.finance}?tab=opex`);
  await screen.findByRole('heading', { name: t('finance.expenses.allGroup') });
  return view;
}
/** The card (section) under a heading. */
const sectionOf = (name: string) => {
  const section = screen.getByRole('heading', { name }).closest('section');
  if (!section) throw new Error(`no section for ${name}`);
  return within(section);
};
const rowOf = (text: string) => {
  const row = screen.getByText(text).closest('tr');
  if (!row) throw new Error(`no row for ${text}`);
  return within(row);
};

test('Məsrəf: year total, salary banner, Veriləcəklər and both groups are the backend figures', async () => {
  const { user } = await openExpenses();
  expect(await sectionOf(t('finance.expenses.total')).findByText(money(438_150))).toBeVisible();
  expect(
    screen.getByText(
      t('finance.expenses.salaryLine', { count: 2, month: '2026-10', done: 0, left: 2 }),
    ),
  ).toBeVisible();
  // Veriləcəklər: the five biggest debts, record counts and overdue chips, the rest behind «hamısına bax»; the total
  // and the rest's count and sum are not in `/v1/balances` (owner Q555 a, BR-62): «—».
  const debts = sectionOf(t('finance.expenses.debtsTitle'));
  expect(await debts.findByText('—')).toBeVisible();
  expect(debts.getByText(money(640_000))).toBeVisible();
  expect(
    debts.getByText(t('finance.expenses.debtAmountCount', { amount: money(46_500), count: 8 })),
  ).toBeVisible();
  // The crew's oldest open line is due on the orchard's pay day, the next Friday (weekly, RS4b P:7799-7807).
  expect(debts.getByText(t('finance.balances.late', { count: 28 }))).toBeVisible();
  await user.click(
    debts.getByRole('button', {
      // The accessible name keeps the no-break space of the amount.
      name: t('finance.expenses.debtsMoreAll'),
    }),
  );
  const all = within(
    await screen.findByRole('dialog', { name: t('finance.expenses.allDebtsTitle') }),
  );
  expect(await all.findByText('Alətli işçi')).toBeVisible();
  await user.type(all.getByRole('textbox'), 'zzz');
  expect(all.getByText(t('finance.expenses.allDebtsEmpty'))).toBeVisible();
  await user.keyboard('{Escape}');

  // «Ödəniləsilər»: 14 owed rows, 10 first, the remaining sum from the backend; «Daha 4 göstər».
  const payable = sectionOf(t('finance.expenses.payableGroup', { count: 14 }));
  expect(payable.getByText(money(269_500))).toBeVisible();
  expect(payable.getAllByRole('row')).toHaveLength(11);
  await user.click(
    payable.getByRole('button', { name: t('finance.expenses.more', { count: 4, left: 4 }) }),
  );
  await waitFor(() => expect(payable.getAllByRole('row')).toHaveLength(15));
  // Auto field-work rows are voided at the source: no ×; a typed-in record has one.
  expect(
    screen.queryByRole('button', { name: t('finance.expenses.voidOf', { docNo: 'MS-021' }) }),
  ).toBeNull();
  expect(
    screen.getByRole('button', { name: t('finance.expenses.voidOf', { docNo: 'MS-002' }) }),
  ).toBeVisible();
  // «Bütün məsrəflər»: the rest, with the struck void and «köhnə qeyd».
  const rest = sectionOf(t('finance.expenses.allGroup'));
  // The list has every year: the 2025 record MS-008 of the closed Alma season too (S3 B7).
  expect(rest.getByText(money(498_150))).toBeVisible();
  expect(
    within(rest.getByText('MS-006').closest('tr')!).getByText(t('finance.expenses.states.VOID')),
  ).toBeVisible();
  // The driver-pay record (wage detail gate G-6) moved MS-005 to the second page.
  fireEvent.click(rest.getByRole('button', { name: /^Daha \d+ göstər/ }));
  expect((await screen.findByText('MS-005')).closest('tr')!.textContent).toContain(
    t('finance.expenses.states.RETRO'),
  );
});

test('Məsrəf filters go to the backend: search, status, count and «Təmizlə»', async () => {
  const { user } = await openExpenses();
  await user.type(screen.getByRole('textbox', { name: t('finance.expenses.searchLabel') }), 'Box');
  expect(await screen.findByText(t('finance.expenses.results', { count: 1 }))).toBeVisible();
  expect(screen.getByText('Box Pak MMC · MS-002')).toBeVisible();
  expect(screen.queryByText('MS-001')).toBeNull();
  await user.click(screen.getByRole('button', { name: t('finance.expenses.clear') }));
  await user.selectOptions(
    screen.getByRole('combobox', { name: t('finance.expenses.stateLabel') }),
    'RETRO',
  );
  // One more since 17q: MS-007, the seeded shipment cost, is a «köhnə qeyd» too; and the 2025 MS-008 (S3 B7).
  expect(await screen.findByText(t('finance.expenses.results', { count: 4 }))).toBeVisible();
  expect(screen.getByText('MS-005')).toBeVisible();
  expect(screen.queryByText('Box Pak MMC · MS-002')).toBeNull();
});

test('Məsrəf row «Ödə» opens the payment with that record picked and its remaining', async () => {
  const { user } = await openExpenses();
  await user.click(
    rowOf('Yara Azerbaijan · MS-004').getByRole('button', {
      name: t('finance.payment.titleOut', { party: 'Yara Azerbaijan' }),
    }),
  );
  // F1 (audit M-6): the title names the record, the intro its remaining (P:3265, P:16258).
  const box = await screen.findByRole('dialog', { name: 'Ödə — Yara Azerbaijan · MS-004' });
  const dialog = within(box);
  expect(await dialog.findByText(t('finance.payment.breakdown.picked'))).toBeVisible();
  expect(
    dialog.getByText(
      `Qeydin qalığı: ${money(60_000)} — bu ödəniş məhz MS-004 qeydinə bağlanır; qismən ödəniş mümkündür.`,
    ),
  ).toBeVisible();
  const amount = dialog.getByRole('textbox', {
    name: (name) => name.startsWith(t('finance.payment.amount')),
  });
  await waitFor(() => expect(amount).toHaveValue('600'));
  // The row click (detail) did not fire under the payment.
  expect(screen.queryByRole('dialog', { name: /MS-004 · / })).toBeNull();
  // A pick toggle drops the header target (P:16024-16026): the party title and intro come back.
  await user.click(dialog.getByRole('button', { name: t('finance.payment.breakdown.unpick') }));
  expect(box).toHaveAccessibleName('Ödə — Yara Azerbaijan');
  // Gate F1 G-2: the maximum stays the record's (P:16018): the amount and the intro say 600.
  expect(dialog.getByText(t('finance.payment.intro.out', { amount: money(60_000) }))).toBeVisible();
  await waitFor(() => expect(amount).toHaveValue('600'));
});

test('Məsrəf detail: state, remaining and payments from the backend; labour shows its crew', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  // A payment that names MS-002 closes part of it.
  await financeApi.createPayment({
    farmId: 'f1',
    partyId: 'pty-s-03',
    direction: 'OUT',
    amount: 50_000,
    businessDate: '2026-10-20',
    targets: [{ eventId: 'ev-ms-002' }],
    assignedById: 'emp-f1-1',
    paidById: 'emp-f1-2',
    clientUuid: crypto.randomUUID(),
  });
  cleanup();
  const { user } = await openExpenses();
  const row = rowOf('Box Pak MMC · MS-002');
  // A partly paid record shows what is left, and says its whole amount.
  expect(row.getByText(money(70_000))).toBeVisible();
  expect(row.getByText(t('finance.expenses.states.PARTIAL'))).toBeVisible();
  await user.click(
    row.getByRole('button', { name: t('finance.expenses.viewOf', { docNo: 'MS-002' }) }),
  );
  const dialog = within(
    await screen.findByRole('dialog', {
      name: t('finance.expenseDetail.title', { docNo: 'MS-002', name: 'Qablaşdırma' }),
    }),
  );
  expect(await dialog.findByText(t('finance.expenseDetail.statePartial'))).toBeVisible();
  expect(
    dialog.getByText(t('finance.expenseDetail.paidTargeted', { paid: money(50_000) })),
  ).toBeVisible();
  expect(dialog.getByText(money(70_000))).toBeVisible();
  expect(dialog.getByText(/^ÖD-001 · 20\.10\.2026/)).toBeVisible();
  // The date fix works (AN-108, FC1): financeDateFixFc1.test.tsx.
  expect(dialog.getByLabelText(t('finance.expenseDetail.editTitle'))).toBeEnabled();
  // The footer «Bağla» (the header × has the same name).
  const close = dialog.getAllByRole('button', { name: t('common.actions.close') }).at(-1);
  if (!close) throw new Error('no close button');
  await user.click(close);

  await user.click(
    screen.getByRole('button', { name: t('finance.expenses.viewOf', { docNo: 'MS-021' }) }),
  );
  const labour = within(await screen.findByRole('dialog', { name: /^MS-021 · / }));
  expect(await labour.findByText(t('finance.expenseDetail.workersTitle'))).toBeVisible();
  // Wage record detail (F3 gate G-10): every record that is not void takes the date block (`fdCanEdit` P:16090), the
  // note line «Qeyd» (P:16061), the source names the work line's block (P:16078).
  expect(labour.getByLabelText(t('finance.expenseDetail.editTitle'))).toBeEnabled();
  expect(labour.queryByText(t('finance.expenseDetail.noEdit'))).toBeNull();
  expect(labour.getByText('Avto — Sİ-001 Budama (Şaftalı bağı · 1-ci kvartal)')).toBeVisible();
  expect(labour.getByText(/Sİ-001 · Budama · Şaftalı bağı · 1-ci kvartal/)).toBeVisible();
});

test('wage record detail round 1: author, labour title case, gender, monthly staff (G-1, G-2, G-3, G-5; P:15187, P:3470, P:16076)', async () => {
  // G-5: monthly staff on the line → «İşçi — {n} nəfər · aylıq maaşlı» (P:16076).
  db.workEntries.find((entry) => entry.docNo === 'Sİ-001')!.staffIds = ['emp-f1-1', 'emp-f1-2'];
  const { user } = await openExpenses();
  await user.click(
    screen.getByRole('button', { name: t('finance.expenses.viewOf', { docNo: 'MS-021' }) }),
  );
  const labour = within(await screen.findByRole('dialog', { name: /^MS-021 · / }));
  // G-1: the user who completed the line; the seed's lines were completed by the Sahib (like the finance seed).
  const created = (await labour.findByText(t('finance.expenseDetail.date'))).nextElementSibling;
  expect(created?.textContent).toMatch(/^\d{2}\.\d{2}\.\d{4} · Elçin Şəfa$/);
  // G-2: the labour title is not forced to capitals (P:3470).
  expect(labour.getByText(t('finance.expenseDetail.workersTitle'))).not.toHaveClass('uppercase');
  // G-3: the stored gender «Kişi» (P:16076, P:14024).
  expect(labour.getByText('Həmyəlidən gələnlər — 2 nəfər × 25 ₼/gün · Kişi')).toBeVisible();
  expect(labour.getByText('İşçi — 2 nəfər · aylıq maaşlı')).toBeVisible();
});

test('wage record detail round 1: a line completed now names its author (G-1, R2-1, P:15187)', async () => {
  // Through the real completion request as the Menecer: the wage record names who completed the line.
  signInAs('menecer@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const entry = db.workEntries.find((item) => item.docNo === 'Sİ-011')!;
  await fieldWorkApi.complete(entry.id, {
    farmId: 'f1',
    actualMilli: 5_000,
    belowNormReason: 'yağış düşdü',
    attendeeIds: [],
    wageStatus: 'PAYABLE',
    assignedById: 'emp-f1-1',
  } as never);
  const detail = await financeApi.expenseDetail(entry.id, 'f1');
  expect(detail.createdByName).toBe('Tural Quliyev');
});

test('record detail: «Yaranma tarixi» names who wrote the record «{date} · {who}» (audit M-11, P:16054)', async () => {
  const { user } = await openExpenses();
  await user.click(
    rowOf('Box Pak MMC · MS-002').getByRole('button', {
      name: t('finance.expenses.viewOf', { docNo: 'MS-002' }),
    }),
  );
  const dialog = within(
    await screen.findByRole('dialog', {
      name: t('finance.expenseDetail.title', { docNo: 'MS-002', name: 'Qablaşdırma' }),
    }),
  );
  const created = (await dialog.findByText(t('finance.expenseDetail.date'))).nextElementSibling;
  expect(created?.textContent).toMatch(/^\d{2}\.\d{2}\.\d{4} · Elçin Şəfa$/);
});

test('Məsrəf void: reason required, the record stays struck; a paid-on debt is blocked', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  await financeApi.createPayment({
    farmId: 'f1',
    partyId: 'pty-s-02',
    direction: 'OUT',
    amount: 10_000,
    businessDate: '2026-10-20',
    assignedById: 'emp-f1-1',
    paidById: 'emp-f1-2',
    clientUuid: crypto.randomUUID(),
  });
  cleanup();
  const { user } = await openExpenses();
  await user.click(
    screen.getByRole('button', { name: t('finance.expenses.voidOf', { docNo: 'MS-001' }) }),
  );
  const dialog = within(
    await screen.findByRole('dialog', { name: t('finance.voidPayment.title') }),
  );
  expect(
    dialog.getByText(`MS-001 · ${t('finance.voidExpense.kind.EXPENSE')} · ${money(45_000)}`),
  ).toBeVisible();
  const confirm = dialog.getByRole('button', { name: t('finance.voidPayment.confirm') });
  const reason = dialog.getByRole('textbox', { name: t('finance.voidPayment.reasonLabel') });
  await user.type(reason, 'ab');
  expect(confirm).toBeDisabled();
  await user.type(reason, 'c');
  await user.click(confirm);
  expect(await screen.findByText(t('finance.voidExpense.done', { docNo: 'MS-001' }))).toBeVisible();
  expect(db.financeEvents.find((item) => item.docNo === 'MS-001')).toMatchObject({
    status: 'VOID',
    voidReason: 'abc',
  });
  await waitFor(() =>
    expect(rowOf('MS-001').getByText(t('finance.expenses.states.VOID'))).toBeVisible(),
  );

  // MS-004 has only a FIFO share of the Yara payment, which names no record: the void is open, as in the backend.
  await user.click(
    screen.getByRole('button', { name: t('finance.expenses.voidOf', { docNo: 'MS-004' }) }),
  );
  const covered = within(
    await screen.findByRole('dialog', { name: t('finance.voidPayment.title') }),
  );
  await user.type(
    covered.getByRole('textbox', { name: t('finance.voidPayment.reasonLabel') }),
    'səhv',
  );
  expect(covered.getByRole('button', { name: t('finance.voidPayment.confirm') })).toBeEnabled();
});

test('Məsrəf roles: Baxış sees one list without actions; Mühasib voids events, not purchases', async () => {
  await openExpenses('baxis@shoomla.az');
  expect(screen.queryByRole('heading', { name: /^Ödəniləsilər/ })).toBeNull();
  expect(screen.queryByRole('button', { name: /— ləğv et$/ })).toBeNull();
  expect(
    screen.queryByRole('button', { name: t('finance.payment.titleOut', { party: 'Box Pak MMC' }) }),
  ).toBeNull();
  // Every row in the one list, owed ones included.
  expect(
    sectionOf(t('finance.expenses.allGroup')).getByText(
      // 16 since the 2025 record MS-008 (S3 B7); 17 with the void wage duplicate MS-061 (seed B19a).
      t('finance.expenses.more', { count: 17, left: 17 }),
    ),
  ).toBeVisible();
  cleanup();

  // Menecer pays wage rows only: one list, «Ödə» on a crew's labour row, none on a supplier's.
  const manager = await openExpenses('menecer@shoomla.az');
  expect(screen.queryByRole('heading', { name: /^Ödəniləsilər/ })).toBeNull();
  await manager.user.type(
    screen.getByRole('textbox', { name: t('finance.expenses.searchLabel') }),
    'MS-002',
  );
  await screen.findByText('Box Pak MMC · MS-002');
  expect(
    rowOf('Box Pak MMC · MS-002').queryByRole('button', {
      name: t('finance.payment.titleOut', { party: 'Box Pak MMC' }),
    }),
  ).toBeNull();
  await manager.user.clear(
    screen.getByRole('textbox', { name: t('finance.expenses.searchLabel') }),
  );
  await manager.user.type(
    screen.getByRole('textbox', { name: t('finance.expenses.searchLabel') }),
    'MS-021',
  );
  expect(
    (await screen.findByText('Həmyəlidən gələnlər 2 nəfər · MS-021')).closest('tr'),
  ).not.toBeNull();
  expect(
    rowOf('Həmyəlidən gələnlər 2 nəfər · MS-021').getByRole('button', {
      name: t('finance.payment.titleOut', { party: 'Həmyəlidən gələnlər 2 nəfər' }),
    }),
  ).toHaveAttribute('title', 'Borcu ödə');
  cleanup();

  await openExpenses('muhasib@shoomla.az');
  expect(
    screen.getByRole('button', { name: t('finance.expenses.voidOf', { docNo: 'MS-002' }) }),
  ).toBeVisible();
  expect(
    screen.queryByRole('button', { name: t('finance.expenses.voidOf', { docNo: 'MA-002' }) }),
  ).toBeNull();
});

test('Məsrəf mock rules: event cancel and purchase void, order 409 → 423 → 422', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const empty = { q: '', state: null, categoryIds: '', from: '', to: '' };
  // Reason ≥ 3 (422), then the second void is 409 STALE_UPDATE.
  await expect(
    financeApi.cancelEvent('ev-ms-003', { farmId: 'f1', reason: 'ab' }),
  ).rejects.toMatchObject({
    code: 'VALIDATION',
  });
  await financeApi.cancelEvent('ev-ms-003', { farmId: 'f1', reason: 'səhv' });
  await expect(
    financeApi.cancelEvent('ev-ms-003', { farmId: 'f1', reason: 'səhv' }),
  ).rejects.toMatchObject({
    code: 'STALE_UPDATE',
  });
  // A debt with a payment on it: 423 `3.9.5-named`.
  await financeApi.createPayment({
    farmId: 'f1',
    partyId: 'pty-s-03',
    direction: 'OUT',
    amount: 1_000,
    businessDate: '2026-10-20',
    targets: [{ eventId: 'ev-ms-002' }],
    assignedById: 'emp-f1-1',
    paidById: 'emp-f1-2',
    clientUuid: crypto.randomUUID(),
  });
  await expect(
    financeApi.cancelEvent('ev-ms-002', { farmId: 'f1', reason: 'səhv' }),
  ).rejects.toMatchObject({
    code: 'LOCKED',
    rule: '3.9.5-named',
  });
  // R-52 after the lock date.
  FARM_SETTINGS.f1 = { ...FARM_SETTINGS.f1!, lockDate: '2026-09-20' };
  try {
    await expect(
      financeApi.cancelEvent('ev-ms-001', { farmId: 'f1', reason: 'səhv' }),
    ).rejects.toMatchObject({
      code: 'LOCKED',
      rule: 'R-52',
    });
  } finally {
    FARM_SETTINGS.f1 = { ...FARM_SETTINGS.f1, lockDate: null };
  }
  // A purchase whose batch moved: 423 R-13; an untouched one leaves the list struck.
  const rows = await expensesOf('f1', 'EXPENSE', 'ALL', empty, 50);
  const credit = rows.items.find((item) => item.docNo === 'MA-002');
  const cash = rows.items.find((item) => item.docNo === 'MA-001');
  const touched = db.purchases.find((item) => item.id === credit?.sourceId);
  db.stockBatches = db.stockBatches.map((batch) =>
    batch.id === touched?.batchId ? { ...batch, inStockMilli: batch.inStockMilli - 1 } : batch,
  );
  await expect(
    financeApi.voidPurchase(credit?.sourceId ?? '', { farmId: 'f1', reason: 'səhv' }),
  ).rejects.toMatchObject({
    code: 'LOCKED',
    rule: 'R-13',
  });
  await financeApi.voidPurchase(cash?.sourceId ?? '', { farmId: 'f1', reason: 'səhv' });
  const after = await expensesOf('f1', 'EXPENSE', 'ALL', { ...empty, state: 'VOID' }, 50);
  expect(after.items.map((item) => item.docNo)).toEqual(
    expect.arrayContaining(['MA-001', 'MS-003']),
  );
  // Auto rows answer the detail; field work has no void here (422 from the source module).
  const labour = rows.items.find((item) => item.docNo === 'MS-021');
  const detail = await financeApi.expenseDetail(labour?.id ?? '', 'f1');
  expect(detail.workers?.length).toBeGreaterThan(0);
});

/** Requests to one endpoint, as sent (the tests read the body the drawer built). */
function captureBodies(path: string) {
  const bodies: unknown[] = [];
  const onRequest = ({ request }: { request: Request }) => {
    if (request.method === 'POST' && new URL(request.url).pathname.endsWith(path)) {
      void request
        .clone()
        .json()
        .then((body: unknown) => bodies.push(body));
    }
  };
  server.events.on('request:start', onRequest);
  return { bodies, stop: () => server.events.removeListener('request:start', onRequest) };
}
async function openExpenseDrawer(email = 'sahib@shoomla.az') {
  const view = await openExpenses(email);
  await view.user.click(screen.getByRole('button', { name: t('finance.tabs.opex.action') }));
  const drawer = within(
    await screen.findByRole('dialog', { name: t('finance.expenseForm.title') }),
  );
  return { ...view, drawer };
}
/** The toast of the next `MS-` record (the mock numbers them on from the seed). */
const savedToast = () =>
  t('finance.expenseForm.saved', {
    // One MS series over the finance records and the wage docs (crew-pay gate R2-4).
    docNo: nextFinanceDocNo('MS'),
  });
const saveButton = (drawer: Pick<typeof screen, 'getByRole'>) =>
  drawer.getByRole('button', { name: t('finance.expenseForm.save') });

test('Məsrəf drawer: a paid whole-farm expense names both persons and leaves the kassa', async () => {
  const sent = captureBodies('/v1/finance/events');
  try {
    const { user, drawer } = await openExpenseDrawer();
    // Prototype defaults (P:16436): the first registry category, whole farm, paid, today; the farm's kassa.
    expect(
      await drawer.findByRole('combobox', {
        name: (name) => name.startsWith(t('finance.expenseForm.category')),
      }),
    ).toHaveValue('Əməliyyat');
    expect(
      drawer.getByRole('button', { name: t('finance.expenseForm.scopeFarm') }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(drawer.getByRole('button', { name: t('finance.expenseForm.pay.PAID') })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(
      await drawer.findByText(
        t('finance.cashOp.kassaOf', { farm: 'Quba Bağı', amount: money(1_250_000) }),
      ),
    ).toBeVisible();
    await user.type(
      drawer.getByRole('textbox', {
        name: (name) => name.startsWith(t('finance.expenseForm.amount')),
      }),
      '150,5',
    );
    // Both persons are required while cash leaves (R-26).
    expect(saveButton(drawer)).toBeDisabled();
    await pick(
      user,
      drawer.getByRole('combobox', { name: new RegExp(t('finance.cashOp.assignedBy')) }),
      'Elşən Quliyev',
    );
    await pick(
      user,
      drawer.getByRole('combobox', { name: new RegExp(t('finance.payment.paidBy')) }),
      'Rauf Hüseynov',
    );
    await user.selectOptions(
      drawer.getByLabelText(new RegExp(t('finance.expenseForm.machine'))),
      'mc-f1-mtz82',
    );
    await waitFor(() => expect(saveButton(drawer)).toBeEnabled());
    const toastText = savedToast();
    await user.click(saveButton(drawer));
    expect(await screen.findByText(toastText)).toBeVisible();
    expect(sent.bodies.at(-1)).toMatchObject({
      kind: 'EXPENSE',
      farmId: 'f1',
      categoryId: 'fc-f1-operations',
      amount: 15_050,
      payment: 'PAID',
      assignedById: 'emp-f1-1',
      paidById: 'emp-f1-2',
      machineId: 'mc-f1-mtz82',
    });
    expect(sent.bodies.at(-1)).not.toHaveProperty('lines');
    // The kassa read follows the record (FN-c).
    const boxes = await financeApi.cash();
    expect(boxes.find((box) => box.farmId === 'f1')?.balance).toBe(1_250_000 - 15_050);
  } finally {
    sent.stop();
  }
}, 20_000);

test('Məsrəf drawer: a split sends the lines, CƏMİ and the row checks are the backend preview', async () => {
  const sent = captureBodies('/v1/finance/events');
  try {
    const { user, drawer } = await openExpenseDrawer();
    await user.click(
      drawer.getByRole('button', { name: t('finance.expenseForm.scopeSplit', BASE_TERMS) }),
    );
    const line = (key: 'lineParcel' | 'lineAmount' | 'lineVariety' | 'lineRows', n: number) =>
      t(`finance.expenseForm.${key}`, { ...BASE_TERMS, n });
    await pick(
      user,
      drawer.getByRole('combobox', { name: line('lineParcel', 1) }),
      'Alma bağı · 2-ci kvartal',
    );
    await user.type(drawer.getByRole('textbox', { name: line('lineAmount', 1) }), '300');
    await pick(user, drawer.getByRole('combobox', { name: line('lineVariety', 1) }), 'Gala');
    // Gala is planted on rows 45-60 only: the backend names the rows without it (R-05).
    await user.type(drawer.getByRole('textbox', { name: line('lineRows', 1) }), '40-46');
    expect(
      await drawer.findByText(
        t('finance.expenseForm.missingRows', {
          ...BASE_TERMS,
          variety: 'Gala',
          rows: '40, 41, 42, 43, 44',
        }),
      ),
    ).toBeVisible();
    await user.clear(drawer.getByRole('textbox', { name: line('lineRows', 1) }));
    await user.type(drawer.getByRole('textbox', { name: line('lineRows', 1) }), '45-99');
    expect(await drawer.findByText(t('finance.expenseForm.rowsInvalid', BASE_TERMS))).toBeVisible();
    await user.clear(drawer.getByRole('textbox', { name: line('lineRows', 1) }));
    await user.type(drawer.getByRole('textbox', { name: line('lineRows', 1) }), '45-60');
    await user.click(
      drawer.getByRole('button', { name: t('finance.expenseForm.addLine', BASE_TERMS) }),
    );
    await pick(
      user,
      drawer.getByRole('combobox', { name: line('lineParcel', 2) }),
      'Alma bağı · 3-cü kvartal',
    );
    await user.type(drawer.getByRole('textbox', { name: line('lineAmount', 2) }), '200');
    expect(await drawer.findByText(money(50_000))).toBeVisible();
    await waitFor(() =>
      expect(drawer.queryByText(t('finance.expenseForm.rowsInvalid', BASE_TERMS))).toBeNull(),
    );

    // «Veriləcək»: the party is required and nobody pays now.
    await user.click(drawer.getByRole('button', { name: t('finance.expenseForm.pay.OWED') }));
    expect(
      drawer.queryByRole('combobox', { name: new RegExp(t('finance.payment.paidBy')) }),
    ).toBeNull();
    await pick(
      user,
      drawer.getByRole('combobox', { name: new RegExp(t('finance.cashOp.assignedBy')) }),
      'Elşən Quliyev',
    );
    expect(saveButton(drawer)).toBeDisabled();
    await pick(
      user,
      drawer.getByRole('combobox', {
        name: (name) => name.startsWith(t('finance.expenseForm.party')),
      }),
      'Box Pak MMC',
    );
    await waitFor(() => expect(saveButton(drawer)).toBeEnabled());
    const toastText = savedToast();
    await user.click(saveButton(drawer));
    const saved = await screen.findByText(toastText);
    expect(sent.bodies.at(-1)).toMatchObject({
      amount: 50_000,
      payment: 'OWED',
      partyId: 'pty-s-03',
      assignedById: 'emp-f1-1',
      lines: [
        {
          parcelId: 'f1k2',
          amount: 30_000,
          varietyId: 'var-f1-gala',
          rowRanges: [{ fromRow: 45, toRow: 60 }],
        },
        { parcelId: 'f1k3', amount: 20_000 },
      ],
    });
    expect(sent.bodies.at(-1)).not.toHaveProperty('paidById');
    // The new record is still owed, with the scope text of both lines (`finScopeStr`, P:8114).
    const docNo = saved.textContent.split(' ')[0] ?? '';
    const rows = await expensesOf(
      'f1',
      'EXPENSE',
      'PAYABLE',
      { q: '', state: null, categoryIds: '', from: '', to: '' },
      100,
    );
    const record = rows.items.find((item) => item.docNo === docNo);
    expect(record?.state).toBe('OWED');
    expect(record?.description).toMatch(
      // The prototype's line text (kvNameOf P:8216, `fmt` P:8222; crew-pay gate R2-1).
      /^Alma bağı · 2-ci kvartal: 300\s₼ · hədəf: Gala · cərgə 45-60 {3}· {3}Alma bağı · 3-cü kvartal: 200\s₼/,
    );
  } finally {
    sent.stop();
  }
}, 20_000);

test('Məsrəf drawer: over the kassa the save is blocked and «Sahibkar qoyuluşu» opens the kassa drawer', async () => {
  const { user, drawer } = await openExpenseDrawer();
  await user.type(
    drawer.getByRole('textbox', {
      name: (name) => name.startsWith(t('finance.expenseForm.amount')),
    }),
    '13000',
  );
  expect(
    await drawer.findByText(t('finance.expenseForm.overdraft', { amount: money(1_250_000) })),
  ).toBeVisible();
  expect(saveButton(drawer)).toBeDisabled();
  // «Köhnə qeyd» moves no cash: no box, and no persons (R-26 v4).
  await user.click(drawer.getByRole('button', { name: t('finance.expenseForm.pay.RETRO') }));
  await waitFor(() => expect(drawer.queryByText(/^Kassada bu məbləğ yoxdur/)).toBeNull());
  expect(
    drawer.queryByRole('combobox', { name: new RegExp(t('finance.cashOp.assignedBy')) }),
  ).toBeNull();
  await user.click(drawer.getByRole('button', { name: t('finance.expenseForm.pay.PAID') }));
  await user.click(await drawer.findByRole('button', { name: t('finance.expenseForm.topUp') }));
  // The shortfall the backend named, as a cash in of the same farm, date and «Sahibkar qoyuluşu» (P:15606).
  const kassa = within(await screen.findByRole('dialog', { name: t('finance.cashOp.title') }));
  expect(kassa.getByLabelText(t('finance.cashOp.kind'))).toHaveValue('CASH_IN');
  expect(
    kassa.getByRole('textbox', { name: (name) => name.startsWith(t('finance.payment.amount')) }),
  ).toHaveValue('500');
  expect(kassa.getByPlaceholderText(t('finance.cashOp.notePlaceholder'))).toHaveValue(
    t('finance.expenseForm.topUpNote'),
  );
  expect(screen.queryByRole('dialog', { name: t('finance.expenseForm.title') })).toBeNull();
}, 20_000);

test('Məsrəf drawer: a date in the closed apple season needs a reason, sent as lateReason', async () => {
  const sent = captureBodies('/v1/finance/events');
  try {
    const { user, drawer } = await openExpenseDrawer();
    const date = drawer.getByLabelText(new RegExp(`^${t('finance.expenseForm.date')}`));
    await user.clear(date);
    await user.type(date, '2025-06-10');
    expect(
      await drawer.findByText(
        t('finance.expenseForm.late', {
          seasons: t('finance.expenseForm.lateSeason', {
            product: 'Alma',
            from: formatDate('2025-01-01'),
            to: formatDate('2025-12-31'),
          }),
        }),
      ),
    ).toBeVisible();
    // Owner Q711 a (AV2 D-14): no text under «Qeyd»; the save asks the reason.
    expect(drawer.queryByText(t('finance.expenseForm.lateNeeded'))).toBeNull();
    expect(drawer.getByText(/^Keçmiş tarixə yazırsınız: 10\.06\.2025/)).toBeVisible();
    await user.type(
      drawer.getByRole('textbox', {
        name: (name) => name.startsWith(t('finance.expenseForm.amount')),
      }),
      '20',
    );
    await user.click(drawer.getByRole('button', { name: t('finance.expenseForm.pay.RETRO') }));
    await waitFor(() => expect(saveButton(drawer)).toBeEnabled());
    await user.click(saveButton(drawer));
    expect(await screen.findByText(t('finance.expenseForm.lateNeeded'))).toBeVisible();
    await user.type(
      drawer.getByPlaceholderText(t('finance.expenseForm.notePlaceholder')),
      'gec faktura',
    );
    await waitFor(() => expect(saveButton(drawer)).toBeEnabled());
    const toastText = savedToast();
    await user.click(saveButton(drawer));
    expect(await screen.findByText(toastText)).toBeVisible();
    expect(sent.bodies.at(-1)).toMatchObject({
      payment: 'RETRO',
      businessDate: '2025-06-10',
      note: 'gec faktura',
      lateReason: 'gec faktura',
    });
    expect(sent.bodies.at(-1)).not.toHaveProperty('assignedById');
  } finally {
    sent.stop();
  }
}, 20_000);

test('Məsrəf create mock rules: R-06, R-05, R-26, R-07f, 409 overdraft, roles', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const base = {
    kind: 'EXPENSE' as const,
    farmId: 'f1',
    businessDate: '2026-10-20',
    categoryId: 'fc-f1-operations',
    amount: 10_000,
    payment: 'PAID' as const,
    assignedById: 'emp-f1-1',
    paidById: 'emp-f1-2',
  };
  const send = (patch: Record<string, unknown>) =>
    financeApi.createExpense({ ...base, clientUuid: crypto.randomUUID(), ...patch });
  await expect(send({ categoryId: 'fc-f1-crop-sales' })).rejects.toMatchObject({ rule: 'R-06' });
  await expect(send({ lines: [{ parcelId: 'f1k2', amount: 9_000 }] })).rejects.toMatchObject({
    rule: 'R-05',
    field: 'lines',
  });
  await expect(send({ lines: [{ parcelId: 'f2k1', amount: 10_000 }] })).rejects.toMatchObject({
    rule: 'R-05',
  });
  await expect(send({ paidById: undefined })).rejects.toMatchObject({ rule: 'R-26' });
  await expect(send({ payment: 'OWED', paidById: undefined })).rejects.toMatchObject({
    field: 'partyId',
  });
  await expect(
    send({
      payment: 'RETRO',
      assignedById: undefined,
      paidById: undefined,
      businessDate: '2025-05-01',
    }),
  ).rejects.toMatchObject({ rule: 'R-07f' });
  await expect(send({ amount: 2_000_000 })).rejects.toMatchObject({ code: 'OVERDRAFT' });
  const saved = await send({ machineId: 'mc-f1-mtz82' });
  expect(saved.docNo).toMatch(/^MS-\d+$/);
  // Same clientUuid: the first answer again, no second record.
  const uuid = crypto.randomUUID();
  const first = await financeApi.createExpense({ ...base, clientUuid: uuid });
  const again = await financeApi.createExpense({ ...base, clientUuid: uuid });
  expect(again.id).toBe(first.id);
  // Menecer does not write events (S9:45).
  signInAs('menecer@shoomla.az');
  await expect(send({})).rejects.toMatchObject({ code: 'FORBIDDEN_SCOPE' });
});

// Sərmayə (FINANCE_SPEC 2.5, 3.3, 17i).
async function openCapex(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(`${MODULE_PATHS.finance}?tab=capex`);
  await screen.findByText(t('finance.capex.title'));
  return view;
}

test('Sərmayə lists capex events and purchases with the backend figures', async () => {
  await openCapex();
  const table = await screen.findByRole('table');
  await within(table).findByText('Quyu / su infrastrukturu');
  // The number has its line under the category and closes the description (P:8128).
  expect(within(table).getAllByText('SR-001')).toHaveLength(2);
  // Purchases carry their own name; no Məsrəf row is here.
  expect(within(table).getAllByText(/— anbar alışı$/).length).toBeGreaterThan(0);
  expect(within(table).queryByText('MS-001')).toBeNull();
  expect(screen.getByText(t('finance.capex.initialEmpty'))).toBeVisible();
  // LT3-35: the definition sits in the «i» of «Qeyd olunan sərmayə» (lt3MayaCapexText.test.tsx).
  expect(screen.queryByText(t('finance.capex.recordedSub'))).toBeNull();

  // Deliberately not a sum of the rows: the cards show what the backend sends (AN-94, AN-113).
  cleanup();
  server.use(
    http.get(`${env.apiBaseUrl}/v1/finance/capex-summary`, () =>
      ok({
        total: 11_100,
        initialCapital: 22_200,
        grandTotal: 99_900,
        categories: [],
        categoriesMore: false,
      }),
    ),
    // BW8d5: «İlkin sərmayə» is its own read (`InitialInvestmentResponseDTO`).
    http.get(`${env.apiBaseUrl}/v1/farm-settings/initial-investment`, () =>
      ok({ farmId: 'f1', amount: 22_200, updatedAt: FARM_SETTINGS.f1!.updatedAt }),
    ),
  );
  await openCapex();
  expect(await screen.findByText(money(11_100))).toBeVisible();
  expect(screen.getByText(money(22_200))).toBeVisible();
  expect(
    screen.getByText(t('finance.capex.recordedWithInitial', { amount: money(99_900) })),
  ).toBeVisible();
});

test('Sərmayə filters go to the backend and show «N / M qeyd»', async () => {
  const { user } = await openCapex();
  const table = await screen.findByRole('table');
  await within(table).findByText('Quyu / su infrastrukturu');
  await user.selectOptions(
    screen.getByRole('combobox', { name: t('finance.expenses.categoryLabel') }),
    await screen.findByRole('option', { name: 'Quyu / su infrastrukturu' }),
  );
  await waitFor(() => expect(within(table).queryByText(/— anbar alışı$/)).toBeNull());
  expect(within(table).getByText('Quyu / su infrastrukturu')).toBeVisible();
  expect(screen.getByText(/^1 \/ \d+ qeyd$/)).toBeVisible();
});

test('«İlkin sərmayə»: Sahib of one farm edits, the kassa stays; others only read', async () => {
  const { user } = await openCapex();
  await user.click(await screen.findByRole('button', { name: t('finance.capex.initialEdit') }));
  const input = screen.getByRole('textbox', { name: t('finance.capex.initial') });
  await user.type(input, 'abc{Enter}');
  expect(await screen.findByRole('alert')).toHaveTextContent(t('finance.capex.initialInvalid'));
  await user.clear(input);
  await user.type(input, '2000000{Enter}');
  expect(await screen.findByText(money(200_000_000))).toBeVisible();
  expect(db.initialCapital.get('f1')).toBe(200_000_000);
  expect(await materialsApi.previewPurchase({ farmId: 'f1' })).toMatchObject({
    cashBalance: 1_250_000,
  });
  cleanup();

  await openCapex('muhasib@shoomla.az');
  expect(screen.queryByRole('button', { name: t('finance.capex.initialEdit') })).toBeNull();
  cleanup();

  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  renderApp(`${MODULE_PATHS.finance}?tab=capex`);
  expect(await screen.findByText(t('finance.capex.initialSubAll'))).toBeVisible();
  expect(screen.queryByRole('button', { name: t('finance.capex.initialEdit') })).toBeNull();
});

test('Sərmayə drawer: capex categories only, no «Köhnə qeyd», owed needs a party', async () => {
  const { user } = await openCapex();
  await user.click(screen.getByRole('button', { name: t('finance.tabs.capex.action') }));
  const drawer = within(await screen.findByRole('dialog', { name: t('finance.capexForm.title') }));
  expect(drawer.queryByRole('button', { name: t('finance.expenseForm.pay.RETRO') })).toBeNull();
  const pick = async (label: RegExp, query: string, option: RegExp) => {
    await user.type(drawer.getByRole('combobox', { name: label }), query);
    await user.click(await drawer.findByRole('option', { name: option }));
  };
  const category = drawer.getByRole('combobox', { name: /^Kateqoriya/ });
  await user.click(category);
  expect(await drawer.findByRole('option', { name: 'Tikili (anbar, hasar…)' })).toBeVisible();
  expect(drawer.queryByRole('option', { name: 'Kommunal' })).toBeNull();
  await pick(/^Kateqoriya/, 'Tikili', /^Tikili \(anbar, hasar…\)$/);
  await pick(/^Obyekt/, 'Alma', /^Alma bağı — Kvartal: hamısı/);
  await user.type(drawer.getByRole('textbox', { name: /^Məbləğ/ }), '1500');
  await user.click(drawer.getByRole('button', { name: t('finance.expenseForm.pay.OWED') }));
  await pick(/^Tapşırıq verən/, 'Elşən', /^Elşən Quliyev$/);
  const save = drawer.getByRole('button', { name: t('finance.capexForm.save') });
  expect(save).toBeDisabled();
  await pick(/^Tərəf/, 'Box', /^Box Pak MMC$/);
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  expect(await screen.findByText('SR-003 — sərmayə qeyd olundu')).toBeVisible();

  const table = await screen.findByRole('table');
  const row = (await within(table).findAllByText('SR-003'))[0]?.closest('tr');
  if (!row) throw new Error('No SR-003 row');
  expect(row).toHaveTextContent('Alma bağı — bütün kvartallar');
  expect(row).toHaveTextContent(t('finance.expenses.states.OWED'));
  // An owed record leaves the kassa alone.
  expect(await materialsApi.previewPurchase({ farmId: 'f1' })).toMatchObject({
    cashBalance: 1_250_000,
  });
}, 30_000);

test('Sərmayə create mock rules: R-06, no machine, no closed-season gate, series SR-', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const base = {
    kind: 'CAPEX' as const,
    farmId: 'f1',
    businessDate: '2026-10-20',
    categoryId: 'fc-f1-buildings',
    amount: 10_000,
    payment: 'PAID' as const,
    assignedById: 'emp-f1-1',
    paidById: 'emp-f1-2',
  };
  const send = (patch: Record<string, unknown>) =>
    financeApi.createExpense({ ...base, clientUuid: crypto.randomUUID(), ...patch });
  await expect(send({ categoryId: 'fc-f1-utilities' })).rejects.toMatchObject({ rule: 'R-06' });
  await expect(send({ machineId: 'mc-f1-mtz82' })).rejects.toMatchObject({
    rule: '3.8.5-machine',
  });
  // An old record: a paid one of that day would close a day of the kassa below zero (HARD_CAP_RETRO).
  const old = await send({
    businessDate: '2025-05-01',
    payment: 'RETRO',
    assignedById: undefined,
    paidById: undefined,
  });
  expect(old.docNo).toBe('SR-003');
  const filters = { q: '', state: null, categoryIds: '', from: '', to: '' };
  const expenses = await expensesOf('f1', 'EXPENSE', 'ALL', filters, 200);
  expect(expenses.items.some((row) => row.docNo === 'SR-003')).toBe(false);
  const capex = await expensesOf('f1', 'CAPEX', 'ALL', filters, 200);
  expect(capex.items.some((row) => row.docNo === 'SR-003')).toBe(true);
});

test('«İlkin sərmayə»: clearing a recorded figure asks first; Escape leaves it', async () => {
  db.initialCapital.set('f1', 500_000);
  const { user } = await openCapex();
  await user.click(await screen.findByRole('button', { name: t('finance.capex.initialEdit') }));
  const input = screen.getByRole('textbox', { name: t('finance.capex.initial') });
  await user.clear(input);
  await user.click(screen.getByRole('button', { name: t('finance.capex.initialSave') }));
  const dialog = within(await screen.findByRole('dialog', { name: t('finance.capex.clearTitle') }));
  await user.click(dialog.getByRole('button', { name: t('common.actions.cancel') }));
  expect(db.initialCapital.get('f1')).toBe(500_000);

  await user.click(screen.getByRole('button', { name: t('finance.capex.initialSave') }));
  await user.click(
    within(await screen.findByRole('dialog')).getByRole('button', {
      name: t('finance.capex.clearConfirm'),
    }),
  );
  await screen.findByText(t('finance.capex.initialEmpty'));
  expect(db.initialCapital.get('f1')).toBe(0);
});

// Gəlir read (FINANCE_SPEC 2.1, 17j).
async function openIncome(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(MODULE_PATHS.finance);
  await screen.findByText(t('finance.income.summaryTitle'));
  return view;
}
const incomeSummary = {
  salesTotal: 111_100,
  quantityGram: 2_500_000,
  averagePrice: 77,
  cost: 22_200,
  margin: 33_300,
  costPerKgE4: 1_500,
  // One fruit: the note reads its figure and its sold weight (owner Q54 a).
  costPerKgByFruit: [
    { farmName: null, productName: 'Alma', costPerKgE4: 1_500, quantityGram: 2_500_000 },
  ],
  uncosted: null,
  channels: [{ key: 'EXPORT', amount: 44_400, count: 7, averagePrice: 90, sharePercent: 38 }],
  denominator: { harvestedGram: 1_000_000, soldGram: 2_300_000, ratio: 2.3 },
  writeOffs: { amount: 5_500, count: 2 },
};

test('Gəlir shows only what the backend sends', async () => {
  // Deliberately not consistent: sales − cost ≠ margin, so a frontend sum would show.
  server.use(http.get(`${env.apiBaseUrl}/v1/finance/income-summary`, () => ok(incomeSummary)));
  const { user } = await openIncome();
  expect(await screen.findByText(money(111_100))).toBeVisible();
  expect(screen.getByText(money(22_200))).toBeVisible();
  expect(screen.getByText(money(33_300))).toBeVisible();
  expect(screen.getByText('2,5 t')).toBeVisible();
  // Owner Q730 a: the note states the rule (LT3: in the «i» of «Maya dəyəri»); the per-kg figure is not in the head.
  await user.click(
    within(screen.getByText(t('finance.income.cost')).parentElement!).getByRole('button', {
      name: t('common.explain'),
    }),
  );
  expect(
    within(await screen.findByRole('dialog')).getByText(
      /^Maya dəyəri = satılan sortların öz mayasının cəmi/,
    ),
  ).toBeVisible();
  await user.keyboard('{Escape}');
  expect(screen.queryByText(/0,1500/)).toBeNull();
  expect(
    screen.getByText(t('finance.income.channel.EXPORT'), { selector: 'span.text-body' }),
  ).toBeVisible();
  expect(screen.getByText(/satışın 38%-i/)).toBeVisible();
  expect(screen.getByText(/Məxrəc şübhəlidir: satış yığımı 2,3×/)).toBeVisible();
  // LT3 (owner 2026-12-20): no Ziyan line on Gəlir, the Ziyan tab has it.
  expect(screen.queryByRole('button', { name: /Ziyan — bu il/ })).toBeNull();
});

test('Gəlir lists sales, other income apart, and the product balance with its amber line', async () => {
  await openIncome();
  const table = await screen.findByRole('table');
  await within(table).findByText('Armud');
  // Income without a product is in the backend's list too, with no product and no «Yerli», and has its own card.
  const other = within(table)
    .getAllByText(/GS-006/)[0]!
    .closest('tr')!;
  expect(other).not.toHaveTextContent(t('finance.income.channel.LOCAL'));
  expect(screen.getByText(t('finance.income.otherTitle'))).toBeVisible();
  expect(screen.getByText('Traktor xidməti')).toBeVisible();
  // Void sales stay listed.
  expect(within(table).getAllByText(/GS-005/).length).toBeGreaterThan(0);
  expect(await screen.findByText(/Quba Bağı · Golden/)).toBeVisible();
}, 20_000);

test('Gəlir filters and sort go to the backend', async () => {
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  const { user } = await openIncome();
  const table = await screen.findByRole('table');
  await within(table).findByText('Üzüm — Mədrəsə');
  await user.selectOptions(
    screen.getByRole('combobox', { name: t('finance.income.channelLabel') }),
    'EXPORT',
  );
  await waitFor(() => expect(within(table).queryByText('Armud')).toBeNull());
  expect(within(table).getByText('Üzüm — Mədrəsə')).toBeVisible();
  expect(screen.getByText(/^1 \/ \d+ qeyd$/)).toBeVisible();
  await user.click(screen.getByRole('button', { name: t('finance.expenses.clear') }));
  await within(table).findByText('Armud');

  const rows = () => within(table).getAllByRole('row').slice(1);
  await user.click(within(table).getByRole('button', { name: t('finance.expenses.colAmount') }));
  await waitFor(() => expect(rows()[0]).toHaveTextContent('Traktor xidməti'));
  expect(rows()[1]).toHaveTextContent('Armud');
  await user.click(within(table).getByRole('button', { name: /Məbləğ/ }));
  await waitFor(() => expect(rows()[0]).toHaveTextContent('Üzüm — Mədrəsə'));
}, 20_000);

test('a sale opens its detail and voids through the shared modal; roles without write see no ×', async () => {
  const { user } = await openIncome();
  const table = await screen.findByRole('table');
  await within(table).findByText('Armud');
  await user.click(within(table).getByRole('button', { name: /^GS-001 — ətraflı bax/ }));
  const detail = await screen.findByRole('dialog', { name: /GS-001/ });
  expect(detail).toHaveTextContent('Alma — Golden');
  await user.keyboard('{Escape}');
  await user.click(within(table).getByRole('button', { name: /^GS-004 — ləğv et/ }));
  const dialog = within(await screen.findByRole('dialog'));
  expect(dialog.getByText(/GS-004 · Gəlir/)).toBeVisible();
  await user.type(
    dialog.getByRole('textbox', { name: t('finance.voidPayment.reasonLabel') }),
    'səhv qeyd',
  );
  await user.click(dialog.getByRole('button', { name: t('finance.voidPayment.confirm') }));
  await waitFor(() =>
    expect(db.financeEvents.find((item) => item.docNo === 'GS-004')?.status).toBe('VOID'),
  );
  cleanup();

  await openIncome('baxis@shoomla.az');
  const readOnly = await screen.findByRole('table');
  await within(readOnly).findAllByText('Alma — Golden');
  expect(within(readOnly).queryByRole('button', { name: /ləğv et/ })).toBeNull();
}, 20_000);

test('sale void: a FIFO share warns and voids, spent cash shows the kassa', async () => {
  // A general payment closes the party's older items first, then 500 ₼ of GS-002 (1 500 ₼ nisyə).
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const opening = db.partyOpenings.find((item) => item.partyId === 'pty-c-02')?.amount ?? 0;
  await financeApi.createPayment({
    farmId: 'f1',
    partyId: 'pty-c-02',
    direction: 'IN',
    amount: opening + 50_000,
    businessDate: '2026-10-20',
    receivedById: 'emp-f1-1',
    clientUuid: crypto.randomUUID(),
  });
  const { user } = await openIncome();
  const table = await screen.findByRole('table');
  await within(table).findByText('Armud');
  await user.click(within(table).getByRole('button', { name: /^GS-002 — ləğv et/ }));
  const dialog = within(await screen.findByRole('dialog'));
  expect(dialog.getByText(/500\s₼ pay düşüb/)).toBeVisible();
  await user.type(
    dialog.getByRole('textbox', { name: t('finance.voidPayment.reasonLabel') }),
    'səhv satış',
  );
  await user.click(dialog.getByRole('button', { name: t('finance.voidPayment.confirm') }));
  await waitFor(() =>
    expect(db.financeEvents.find((item) => item.docNo === 'GS-002')?.status).toBe('VOID'),
  );
  cleanup();

  server.use(
    http.post(`${env.apiBaseUrl}/v1/finance/events/:id/cancel`, () =>
      HttpResponse.json(
        { error: { code: 'OVERDRAFT', message: 'spent', details: { balance: 10_000 } } },
        { status: 409 },
      ),
    ),
  );
  const again = await openIncome();
  const next = await screen.findByRole('table');
  await within(next).findByText('Armud');
  await again.user.click(within(next).getByRole('button', { name: /^GS-001 — ləğv et/ }));
  const second = within(await screen.findByRole('dialog'));
  await again.user.type(
    second.getByRole('textbox', { name: t('finance.voidPayment.reasonLabel') }),
    'səhv satış',
  );
  await again.user.click(second.getByRole('button', { name: t('finance.voidPayment.confirm') }));
  expect(await second.findByText(/Bu gəlirin pulu artıq xərclənib/)).toBeVisible();
  expect(second.getByRole('button', { name: t('finance.voidPayment.confirm') })).toBeDisabled();
}, 20_000);

// Gəlir drawer F1 (FINANCE_SPEC 3.1, 17k).
async function openIncomeDrawer() {
  const view = await openIncome();
  await view.user.click(screen.getByRole('button', { name: t('finance.tabs.income.action') }));
  const drawer = within(await screen.findByRole('dialog', { name: t('finance.incomeForm.title') }));
  const pick = async (label: RegExp, query: string, option: RegExp) => {
    await view.user.type(drawer.getByRole('combobox', { name: label }), query);
    await view.user.click(await drawer.findByRole('option', { name: option }));
  };
  return { ...view, drawer, pick };
}
const saleOf = (docNo: string) => db.financeEvents.find((item) => item.docNo === docNo);

test('cash sale: the amount and stock line are the backend answer; the kassa rises', async () => {
  const { user, drawer, pick } = await openIncomeDrawer();
  const save = drawer.getByRole('button', { name: t('finance.incomeForm.save') });
  await pick(/^Məhsul & sort/, 'Fuji', /^Fuji — Alma/);
  await user.type(drawer.getByRole('textbox', { name: /^Miqdar/ }), '100');
  await user.type(drawer.getByRole('textbox', { name: /^Qiymət/ }), '1,5');
  await drawer.findByText(money(15_000));
  expect(await drawer.findByText(/^Bu sezon: yığılıb/)).toBeVisible();
  await pick(/^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
  expect(save).toBeDisabled();
  await pick(/^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  expect(await screen.findByText('GS-007 — gəlir qeyd olundu')).toBeVisible();
  expect(saleOf('GS-007')).toMatchObject({
    amount: 15_000,
    payment: 'PAID',
    product: 'Alma — Fuji',
    quantityGram: 100_000,
  });
  expect(await materialsApi.previewPurchase({ farmId: 'f1' })).toMatchObject({
    cashBalance: 1_265_000,
  });
}, 30_000);

test('credit sale: due date gates, a late one wants a reason, a beh is its own receipt', async () => {
  const { user, drawer, pick } = await openIncomeDrawer();
  const save = drawer.getByRole('button', { name: t('finance.incomeForm.save') });
  await pick(/^Məhsul & sort/, 'Fuji', /^Fuji — Alma/);
  await user.type(drawer.getByRole('textbox', { name: /^Miqdar/ }), '100');
  await user.type(drawer.getByRole('textbox', { name: /^Qiymət/ }), '2');
  await pick(/^Müştəri/, 'Aaf', /^Aaf Meyvə MMC$/);
  await user.click(drawer.getByRole('button', { name: t('finance.incomeForm.pay.OWED') }));
  const due = drawer.getByLabelText(/^Gözlənilən ödəniş tarixi/);
  await user.type(due, '2026-01-01');
  expect(await drawer.findByText(t('finance.incomeForm.dueBeforeSale'))).toBeVisible();
  await user.clear(due);
  await user.type(drawer.getByLabelText(/^Tarix/), '{selectall}');
  await user.clear(drawer.getByLabelText(/^Tarix/));
  await user.type(drawer.getByLabelText(/^Tarix/), '2026-10-01');
  await user.type(due, '2026-10-10');
  const reason = await drawer.findByRole('textbox', { name: t('finance.incomeForm.dueReason') });
  // The field shows from the dates (owner Q600 a); the days are the preview's, debounced.
  expect(await drawer.findByText(/gecikib 20 gün/)).toBeVisible();
  await user.type(drawer.getByRole('textbox', { name: /^Beh/ }), '300');
  expect(await drawer.findByText(/Beh satış məbləğinə bərabər/)).toBeVisible();
  await user.clear(drawer.getByRole('textbox', { name: /^Beh/ }));
  await user.type(drawer.getByRole('textbox', { name: /^Beh/ }), '50');
  await pick(/^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
  expect(save).toBeDisabled();
  await user.type(reason, 'dəftərdən köçürmə');
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  await screen.findByText('GS-007 — gəlir qeyd olundu');
  expect(saleOf('GS-007')).toMatchObject({
    payment: 'OWED',
    dueDate: '2026-10-10',
    amount: 20_000,
  });
  expect(db.payments.at(-1)).toMatchObject({
    amount: 5_000,
    direction: 'IN',
    targets: ['ev-gs-007'],
  });
}, 30_000);

test('other income goes apart: no product fields, its own categories, its own card', async () => {
  const { user, drawer, pick } = await openIncomeDrawer();
  await user.click(drawer.getByRole('button', { name: t('finance.incomeForm.kindOther') }));
  expect(drawer.queryByRole('combobox', { name: /^Məhsul & sort/ })).toBeNull();
  expect(drawer.queryByRole('option', { name: 'Məhsul satışı' })).toBeNull();
  await user.selectOptions(
    drawer.getByRole('combobox', { name: /^Kateqoriya/ }),
    await drawer.findByRole('option', { name: 'Xidmət' }),
  );
  await user.type(drawer.getByRole('textbox', { name: /^Məbləğ/ }), '75');
  await pick(/^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
  await pick(/^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
  const save = drawer.getByRole('button', { name: t('finance.incomeForm.save') });
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  await screen.findByText('GS-007 — gəlir qeyd olundu');
  expect(saleOf('GS-007')).toMatchObject({ product: null, categoryId: 'fc-f1-services' });
}, 30_000);

test('İxrac needs a destination; «Digər məhsul» warns; a free name is sent as text', async () => {
  const { user, drawer, pick } = await openIncomeDrawer();
  await pick(/^Məhsul & sort/, 'Digər', /^Digər məhsul…$/);
  expect(drawer.getByText(/Sərbəst yazılan məhsul adı/)).toBeVisible();
  await user.type(
    drawer.getByRole('textbox', { name: t('finance.incomeForm.productNamePlaceholder') }),
    'Odun',
  );
  await user.type(drawer.getByRole('textbox', { name: /^Miqdar/ }), '10');
  await user.type(drawer.getByRole('textbox', { name: /^Qiymət/ }), '1');
  await pick(/^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
  await pick(/^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
  const save = drawer.getByRole('button', { name: t('finance.incomeForm.save') });
  await user.click(drawer.getByRole('button', { name: t('finance.income.channel.EXPORT') }));
  expect(drawer.getByText(t('finance.incomeForm.destNeeded'))).toBeVisible();
  expect(save).toBeDisabled();
  await user.type(drawer.getByRole('textbox', { name: /^Təyinat/ }), 'Dubai');
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  await screen.findByText('GS-007 — gəlir qeyd olundu');
  expect(saleOf('GS-007')).toMatchObject({ product: 'Odun', isExport: true });
}, 30_000);

test('a sale over a PHI batch shows the amber gate and needs a reason', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const base = { farmId: 'f1', businessDate: '2026-10-29', payment: 'PAID' as const };
  const preview = await financeApi.incomePreview({
    ...base,
    varietyId: 'var-f1-golden',
    quantityGram: 100_000_000,
    price: 100,
  });
  expect(preview.phi?.entries.length).toBeGreaterThan(0);
  expect(preview.stock?.overGram).toBeGreaterThan(0);
  await expect(
    financeApi.createIncome({
      ...base,
      varietyId: 'var-f1-golden',
      quantityGram: 100_000_000,
      price: 100,
      saleType: 'LOCAL',
      partyId: 'pty-c-01',
      receivedById: 'emp-f1-1',
      clientUuid: crypto.randomUUID(),
    }),
  ).rejects.toMatchObject({ field: 'phiReason' });
});

test('an unreadable beh blocks the save instead of booking the whole debt', async () => {
  const { user, drawer, pick } = await openIncomeDrawer();
  const save = drawer.getByRole('button', { name: t('finance.incomeForm.save') });
  await pick(/^Məhsul & sort/, 'Fuji', /^Fuji — Alma/);
  await user.type(drawer.getByRole('textbox', { name: /^Miqdar/ }), '100');
  await user.type(drawer.getByRole('textbox', { name: /^Qiymət/ }), '2');
  await pick(/^Müştəri/, 'Aaf', /^Aaf Meyvə MMC$/);
  await user.click(drawer.getByRole('button', { name: t('finance.incomeForm.pay.OWED') }));
  await user.type(drawer.getByLabelText(/^Gözlənilən ödəniş tarixi/), '2026-11-30');
  await waitFor(() => expect(save).toBeEnabled());
  await user.type(drawer.getByRole('textbox', { name: /^Beh/ }), '50 ₼');
  expect(drawer.getByText(t('finance.incomeForm.advanceInvalid'))).toBeVisible();
  expect(save).toBeDisabled();
}, 30_000);

test('a refused beh leaves no sale behind', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const before = db.financeEvents.length;
  await expect(
    financeApi.createIncome({
      farmId: 'f1',
      businessDate: '2026-10-29',
      payment: 'OWED',
      productName: 'Odun',
      quantityGram: 100_000,
      price: 100,
      saleType: 'LOCAL',
      dueDate: '2026-11-30',
      // The beh rides inside the sale with its receiver (owner Q563 b, BR-67).
      advance: { amount: 1_000, receivedById: 'emp-f2-1' },
      partyId: 'pty-c-01',
      clientUuid: crypto.randomUUID(),
    }),
  ).rejects.toMatchObject({ field: 'receivedById' });
  expect(db.financeEvents).toHaveLength(before);
});

// Maya tab (FINANCE_SPEC 2.4, 17l-1).
const mayaAnswer = {
  seasonCount: 3,
  attention: { denominator: null, young: null, noHarvest: null },
  unpriced: null,
  forecastSales: [],
  fruits: [
    {
      key: 'f1|prd-f1-alma',
      farmName: 'Quba Bağı',
      productName: 'Alma',
      harvestGram: 6_000_000,
      cost: 117_138,
      costPerKgE4: 1_952,
      salePrice: 80,
      marginE4: 6_048,
      varieties: [
        {
          id: 'v-fuji',
          name: 'Fuji',
          harvestGram: 1_000_000,
          cost: 37_105,
          costPerKgE4: 3_711,
          salePrice: null,
          marginE4: null,
          deviationPercent: 90,
        },
      ],
    },
  ],
  parcels: [
    {
      parcelId: 'f1k1',
      farmId: 'f1',
      name: 'Alma bağı · Kvartal 1',
      productName: 'Alma',
      varietiesText: 'Fuji',
      harvestGram: 1_000_000,
      cost: 37_105,
      costMinE4: 3_711,
      costMaxE4: 3_711,
      unassignedHarvestGram: 0,
      forecast: null,
      varieties: [
        {
          id: 'v-fuji',
          name: 'Fuji',
          harvestGram: 1_000_000,
          direct: 7_105,
          share: 30_000,
          total: 37_105,
          costPerKgE4: 3_711,
        },
      ],
    },
    {
      parcelId: 'f1k2',
      farmId: 'f1',
      name: 'Alma bağı · Kvartal 2',
      productName: 'Alma',
      varietiesText: '',
      harvestGram: 0,
      cost: 5_000,
      costMinE4: null,
      costMaxE4: null,
      unassignedHarvestGram: 0,
      forecast: null,
      varieties: [],
    },
  ],
  fruitsMore: false,
  parcelsMore: false,
  unallocated: [{ farmName: 'Şamaxı Bağı', amount: 12_000 }],
};

test('Maya shows the backend figures: fruit average first, varieties and kvartals open on a click', async () => {
  server.use(...mayaHandlers(mayaAnswer));
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=cost-price`);
  await screen.findByText(t('finance.maya.title'));
  // BW8j5: the open seasons read (Quba: Alma, Şaftalı), one block each.
  expect(screen.getByText('Bütün sezonlar cari · 2 (bağ · məhsul)')).toBeVisible();
  const fruit = screen.getByRole('button', { name: /^Alma.*sort/ });
  expect(fruit).toHaveTextContent('0,1952');
  expect(fruit).toHaveTextContent('1 sort ortadan ±20%-dən çox fərqlənir');
  expect(screen.queryByText('+90% ortadan')).toBeNull();
  await user.click(fruit);
  expect(screen.getByText('+90% ortadan')).toBeVisible();
  expect(screen.getByText(t('finance.maya.noSale'))).toBeVisible();

  expect(screen.getByText(t('finance.maya.chipNoHarvest'))).toBeVisible();
  await user.click(screen.getByRole('button', { name: /Kvartal 1/ }));
  expect(screen.getByRole('columnheader', { name: t('finance.maya.colDirect') })).toBeVisible();
  await user.click(screen.getByRole('button', { name: /Kvartal 2/ }));
  expect(screen.getByText(t('finance.maya.noHarvestNote', BASE_TERMS))).toBeVisible();
  expect(screen.getByText(/Şamaxı Bağı: ümumi bağ xərci/)).toBeVisible();
});

test('Maya mock: fruit and variety rows come from the records; a void expense stays out', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const before = await mockMayaOverview('f1');
  expect(before.fruits.length).toBeGreaterThan(0);
  expect(before.parcels.every((row) => row.name.includes('Kvartal'))).toBe(true);
  const total = (data: typeof before) => data.parcels.reduce((sum, row) => sum + row.cost, 0);
  const live = db.financeEvents.find((item) => item.docNo === 'MS-001');
  if (!live) throw new Error('No MS-001');
  await financeApi.cancelEvent(live.id, { farmId: 'f1', reason: 'səhv qeyd' });
  expect(total(await mockMayaOverview('f1'))).toBeLessThan(total(before));
});

test('Maya mock: the fruit average is the variety cost over their harvest, and the Gəlir note agrees', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const { fruits } = await mockMayaOverview('f1');
  const alma = fruits.find((fruit) => fruit.productName === 'Alma');
  if (!alma) throw new Error('No Alma');
  expect(alma.cost).toBe(alma.varieties.reduce((sum, row) => sum + row.cost, 0));
  // A weighted average sits between its parts.
  const rates = alma.varieties.flatMap((row) => row.costPerKgE4 ?? []);
  expect(alma.costPerKgE4).toBeGreaterThanOrEqual(Math.min(...rates));
  expect(alma.costPerKgE4).toBeLessThanOrEqual(Math.max(...rates));
  expect(fruits.every((fruit) => fruit.varieties.length > 0)).toBe(true);
  expect((await financeApi.incomeSummary('f1')).costPerKgE4).not.toBeNull();
});

// Xərc-izahat (FINANCE_SPEC 2.4, 17l-2).
const mayaLine = {
  farmId: 'f1',
  parcelId: 'f1k1',
  parcelName: 'Alma bağı · Kvartal 1',
  varietyId: 'v-fuji',
  varietyName: 'Fuji',
  type: 'SHARED' as const,
  sharePercent: 37.5,
  amount: 3_000,
  crew: [],
  materialText: null,
};
const explainAnswer = (costPerKgE4: number | null) => ({
  summary: {
    recordCount: 2,
    lineCount: 3,
    amount: 8_000,
    harvestGram: 1_000_000,
    costPerKgE4,
    noHarvestCost: costPerKgE4 === null ? 0 : 5_000,
  },
  records: [
    {
      key: 'r1',
      eventId: 'ev-1',
      businessDate: '2026-05-12',
      docNo: 'MS-101',
      description: 'Gübrə',
      partyName: 'Aqro MMC',
      assignedByName: 'Elçin',
      paidByName: null,
      fullAmount: 8_000,
      amount: 3_000,
      lines: [mayaLine],
    },
    {
      key: 'r2',
      eventId: 'ev-2',
      businessDate: '2026-05-10',
      docNo: 'MS-100',
      description: 'Yanacaq',
      partyName: null,
      assignedByName: null,
      paidByName: null,
      fullAmount: 5_000,
      amount: 5_000,
      lines: [
        { ...mayaLine, type: 'TARGETED' as const, sharePercent: 60, amount: 3_000 },
        {
          ...mayaLine,
          varietyId: 'v-gala',
          varietyName: 'Gala',
          type: 'TARGETED' as const,
          sharePercent: 40,
          amount: 2_000,
        },
      ],
    },
  ],
});

test('Xərc-izahat: a variety row filters it, a record opens its split and its line, a bar narrows the rows', async () => {
  const queries: URLSearchParams[] = [];
  server.use(
    ...mayaHandlers(mayaAnswer),
    http.get(`${env.apiBaseUrl}/v1/finance/maya/explain`, ({ request }) => {
      const query = new URL(request.url).searchParams;
      queries.push(query);
      return sharePage(explainAnswer(query.get('varietyId') ? 3_711 : null));
    }),
    // BW8j5: a bar names its category by `categoryId` (the catalogue's), its percent pending AN-304.
    http.get(`${env.apiBaseUrl}/v1/finance/maya/categories`, () =>
      ok([{ source: 'EVENT', categoryId: 'fc-f1-operations', amount: 8_000, sharePercent: 100 }]),
    ),
  );
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=cost-price`);
  // BW8j5 (J5-8): the head sums nothing; its amount is the figure explained, the fruit's `totalAmount`.
  await screen.findByText('2 qeyd · 3 bölgü sətri · cəmi 1 171,38 ₼');
  expect(screen.getByText(t('finance.maya.explain.pickVariety'))).toBeVisible();
  expect(screen.getByText('mayaya düşən: 30 ₼')).toBeVisible();

  await user.click(screen.getByRole('button', { name: /^Alma.*sort/ }));
  await user.click(screen.getByTitle(t('finance.maya.explainVariety')));
  await screen.findByText('bu sorta: 30 ₼');
  // BW8j5: the fixture's Fuji is the catalogue's (names are joined by id).
  expect(queries.at(-1)?.get('varietyId')).toBe('var-f1-fuji');
  expect(queries.at(-1)?.get('parcelId')).toBeNull();
  // The table shows the same figure: the strip adds one more.
  expect(screen.getAllByText('0,3711 ₼/kq').length).toBeGreaterThan(1);
  expect(screen.getByText(/o cümlədən yığımı olmayan kvartal üzrə xərc 50/)).toBeVisible();

  // A record of several lines opens its split; a line opens the detail.
  const group = screen.getByRole('button', { name: /MS-100/ });
  expect(group).toHaveAttribute('aria-expanded', 'false');
  await user.click(group);
  await user.click(screen.getByRole('button', { name: /Kvartal 1 · Gala/ }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText('40% = 20 ₼')).toBeVisible();
  expect(
    within(dialog).getByText(t('finance.maya.explain.rule.TARGETED', BASE_TERMS)),
  ).toBeVisible();
  await user.keyboard('{Escape}');

  await user.click(screen.getByRole('button', { name: /100%$/ }));
  await waitFor(() => expect(queries.at(-1)?.get('categoryId')).toBe('fc-f1-operations'));
  expect(queries.at(-1)?.get('varietyId')).toBe('var-f1-fuji');
  // The picker's own «×» carries the same name; the bar's button comes last.
  const clear = screen.getAllByRole('button', { name: t('common.actions.clear') }).at(-1);
  if (!clear) throw new Error('No clear button');
  await user.click(clear);
  // Back on the first key: the cached answer shows, no new request.
  await screen.findByText(t('finance.maya.explain.pickVariety'));
});

/** A peach harvest on f1k4 (Redhaven 2 t) and its sale, so the orchard has two fruits with harvest and sales. */
function seedPeachHarvestAndSale() {
  const apple = db.workEntries.find((entry) => entry.docNo === 'Sİ-007')!;
  db.workEntries.push({
    ...apple,
    id: 'we-peach',
    planId: 'wp-peach',
    docNo: 'Sİ-990',
    parcelId: 'f1k4',
    harvest: [{ varietyId: 'var-f1-redhaven', quantityGram: 2_000_000 }],
    machineId: null,
    machineHoursMilli: null,
    driverPay: null,
    wageStatus: null,
    wageShare: null,
    wageTotal: null,
    wageDocNo: null,
  });
  db.financeEvents.push({
    ...db.financeEvents.find((item) => item.docNo === 'GS-002')!,
    id: 'ev-gs-990',
    docNo: 'GS-990',
    product: 'Şaftalı — Redhaven',
    quantityGram: 1_000_000,
    amount: 120_000,
  });
}

/**
 * The head's figures from the season read itself (owner Q616 b, BR-179 `DOC2-2026-12.md:1891-1894`, AGV OC2-5): Σ of the
 * open seasons' `varieties[].costOfSold` that are not null, and Σ of the same rows' revenue minus that cost.
 */
async function seasonHead(farmIds: string[]) {
  const seasons = db.seasons.filter(
    (season) => farmIds.includes(season.farmId) && season.status === 'OPEN',
  );
  const reads = await Promise.all(
    seasons.map((season) => financeApi.seasonIncome(season.farmId, season.id)),
  );
  const costed = reads.flatMap((read) => read.varieties).filter((row) => row.costOfSold !== null);
  const cost = costed.reduce((sum, row) => sum + (row.costOfSold ?? 0), 0);
  return { cost, margin: costed.reduce((sum, row) => sum + (row.revenue ?? 0), 0) - cost };
}

test('Q616 b + Q70 a: cost of sold and margin equal the season read; a fruit without harvest stays uncosted', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  // One fruit (the seed): Golden 3,2 t sold. The head equals the season variety table (owner Q616 b / BR-179); the
  // per-kg line keeps the orchard × fruit figure (BR-179 «Unchanged»). The 300 kq «Armud» sale (GS-004, 210 ₼) has no
  // harvest fact: out of cost and margin, named apart.
  const one = await financeApi.incomeSummary('f1');
  expect(one.costPerKgByFruit).toEqual([
    { farmName: null, productName: 'Alma', costPerKgE4: 2_917, quantityGram: 3_200_000 },
  ]);
  const head = await seasonHead(['f1']);
  expect(head.cost).toBeGreaterThan(0);
  expect(one.cost).toBe(head.cost);
  expect(one.margin).toBe(head.margin);
  expect(one.uncosted).toEqual({ products: ['Armud'], quantityGram: 300_000, amount: 21_000 });

  seedPeachHarvestAndSale();
  const two = await financeApi.incomeSummary('f1');
  const fruits = (await mockMayaOverview('f1')).fruits;
  const peach = fruits.find((fruit) => fruit.productName === 'Şaftalı')!;
  const apple = fruits.find((fruit) => fruit.productName === 'Alma')!;
  // The seeded Redhaven 4 t (Sİ-036) and the test's 2 t.
  expect(peach.harvestGram).toBe(6_000_000);
  expect(two.costPerKgByFruit).toEqual([
    {
      farmName: null,
      productName: 'Alma',
      costPerKgE4: apple.costPerKgE4,
      quantityGram: 3_200_000,
    },
    {
      farmName: null,
      productName: 'Şaftalı',
      costPerKgE4: peach.costPerKgE4,
      quantityGram: 1_000_000,
    },
  ]);
  const both = await seasonHead(['f1']);
  expect(both.cost).toBeGreaterThan(head.cost);
  expect(two.cost).toBe(both.cost);
  expect(two.margin).toBe(both.margin);
  expect(two.uncosted?.products).toEqual(['Armud']);
});

test('Q616 b: a sale of a sort without harvest (Gala) has null costOfSold and goes to uncosted under its variety', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  // «Alma — Gala» 0,5 t: Gala has no harvest fact -> costOfSold is null, so it is uncosted under Q616 b / BR-179 and
  // named by the variety (BR-179 «named in `uncosted`», AGV OC2-3). The head no longer prints the per-fruit clause
  // (owner Q730 a), so the fruit line's sold weight is not asserted here (AGV OC2-2).
  db.financeEvents.push({
    ...db.financeEvents.find((item) => item.docNo === 'GS-002')!,
    id: 'ev-gs-991',
    docNo: 'GS-991',
    product: 'Alma — Gala',
    quantityGram: 500_000,
    amount: 40_000,
  });
  const summary = await financeApi.incomeSummary('f1');
  const head = await seasonHead(['f1']);
  expect(summary.cost).toBe(head.cost);
  expect(summary.margin).toBe(head.margin);
  expect(summary.uncosted).toEqual({
    products: ['Armud', 'Gala'],
    quantityGram: 800_000,
    amount: 61_000,
  });
});

test('Q70 a: a fruit sold without a harvest fact has no clause; its sale is named apart', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  // «Armud» (seed GS-004, 300 kq, 210 ₼): no planting and no variety of that fruit, so no harvest fact (the peach has
  // the seeded Redhaven harvest since gate BG3 G-26). A second Armud sale is named in the same line.
  db.financeEvents.push({
    ...db.financeEvents.find((item) => item.docNo === 'GS-004')!,
    id: 'ev-gs-992',
    docNo: 'GS-992',
    quantityGram: 1_000_000,
    amount: 120_000,
  });
  const summary = await financeApi.incomeSummary('f1');
  expect(summary.costPerKgByFruit.map((row) => row.productName)).toEqual(['Alma']);
  expect(summary.cost).toBe((await seasonHead(['f1'])).cost);
  expect(summary.uncosted).toEqual({
    products: ['Armud'],
    quantityGram: 1_300_000,
    amount: 141_000,
  });
});

test('Q71 a: under «Bütün bağlar» one clause per orchard × fruit', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const all = await financeApi.incomeSummary(null);
  const fruits = (await mockMayaOverview(null)).fruits;
  const quba = fruits.find((fruit) => fruit.productName === 'Alma' && fruit.key.startsWith('f1|'))!;
  expect(all.costPerKgByFruit).toContainEqual({
    farmName: quba.farmName,
    productName: 'Alma',
    costPerKgE4: quba.costPerKgE4,
    quantityGram: 3_200_000,
  });
  // f2's 5 t «Üzüm — Mədrəsə» has no harvest on f2: named apart with the pear, not costed; each
  // with its orchard and by its variety (BR-179, AGV OC2-3; the bare «Armud» sale names no variety).
  expect(all.uncosted?.quantityGram).toBe(5_300_000);
  expect(all.uncosted?.products).toEqual(
    [`${quba.farmName} · Armud`, 'Şamaxı Bağı · Mədrəsə'].toSorted((a, b) =>
      a.localeCompare(b, 'az'),
    ),
  );
});

test('Q730 a + Q70 a: the Gəlir note states the cost-of-sold rule, no per-fruit ₼/kq clause; the sales without a maya named apart', async () => {
  type Clause = {
    farmName: string | null;
    productName: string;
    costPerKgE4: number;
    quantityGram: number;
  };
  const summary = (
    byFruit: Clause[],
    uncosted: { products: string[]; quantityGram: number; amount: number } | null,
  ) =>
    http.get(`${env.apiBaseUrl}/v1/finance/income-summary`, () =>
      ok({
        salesTotal: 600_000,
        quantityGram: 4_500_000,
        averagePrice: 133,
        cost: 200_000,
        margin: 400_000,
        costPerKgE4: byFruit.length === 1 ? byFruit[0]!.costPerKgE4 : null,
        costPerKgByFruit: byFruit,
        uncosted,
        channels: [],
        denominator: null,
        writeOffs: null,
      }),
    );
  const plain = (text: string) => text.replaceAll(String.fromCharCode(160), ' ');
  server.use(
    summary(
      [
        { farmName: 'Quba Bağı', productName: 'Alma', costPerKgE4: 4_391, quantityGram: 3_500_000 },
        {
          farmName: 'Şamaxı Bağı',
          productName: 'Alma',
          costPerKgE4: 6_250,
          quantityGram: 1_000_000,
        },
      ],
      { products: ['Armud'], quantityGram: 300_000, amount: 21_000 },
    ),
  );
  // Owner Q730 a (MORNING_QUESTIONS.md:4835-4836): the rule, word for word; the per-fruit average leaves the head.
  // LT3: the clause on the variety table left with the table; the note sits in the «i» of «Maya dəyəri».
  const RULE =
    'Maya dəyəri = satılan sortların öz mayasının cəmi. Sort üzrə bölgü: Məsrəf → Maya paneli.';
  const openRule = async (view: ReturnType<typeof renderApp>) => {
    const label = await screen.findByText(t('finance.income.cost'));
    await view.user.click(
      await within(label.parentElement!).findByRole('button', { name: t('common.explain') }),
    );
    return within(await screen.findByRole('dialog'));
  };
  signInAs('sahib@shoomla.az');
  let tip = await openRule(renderApp(`${MODULE_PATHS.finance}?tab=income`));
  expect(tip.getByText(RULE)).toBeInTheDocument();
  expect(screen.queryByText(new RegExp(formatPerKg(4_391)))).toBeNull();
  expect(screen.queryByText(/Canlı maya/)).toBeNull();
  expect(
    tip.getByText(
      plain(t('finance.income.uncostedNote', { tons: formatTons(300_000), products: 'Armud' })),
    ),
  ).toBeInTheDocument();
  // One fruit, one orchard: the same rule, nothing uncosted.
  cleanup();
  server.use(
    summary(
      [{ farmName: null, productName: 'Alma', costPerKgE4: 4_391, quantityGram: 3_500_000 }],
      null,
    ),
  );
  tip = await openRule(renderApp(`${MODULE_PATHS.finance}?tab=income`));
  expect(tip.getByText(RULE)).toBeInTheDocument();
  expect(screen.queryByText(new RegExp(formatPerKg(4_391)))).toBeNull();
  expect(screen.queryByText(/mayası yoxdur/)).toBeNull();
  // No harvest fact: the empty note stays (P:10197).
  cleanup();
  server.use(summary([], null));
  tip = await openRule(renderApp(`${MODULE_PATHS.finance}?tab=income`));
  expect(tip.getByText(t('finance.income.costNoteEmpty'))).toBeInTheDocument();
  expect(screen.queryByText(RULE)).toBeNull();
});

test('Q55 b: a variety or kvartal explain click brings Xərc-izahat into view; a fruit row click does not (owner 2026-11-08)', async () => {
  const scrolled: { node: Element; options: ScrollIntoViewOptions | boolean | undefined }[] = [];
  const original = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function (
    this: Element,
    options?: ScrollIntoViewOptions | boolean,
  ) {
    scrolled.push({ node: this, options });
  };
  try {
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(`${MODULE_PATHS.finance}?tab=cost-price`);
    const fruit = await screen.findByRole('button', { name: /^Alma.*sort/ });
    await user.click(fruit);
    expect(scrolled).toHaveLength(0);
    await user.click(screen.getAllByTitle(t('finance.maya.explainVariety'))[0]!);
    await waitFor(() => expect(scrolled).toHaveLength(1));
    const card = scrolled[0]!.node;
    expect(within(card as HTMLElement).getByText(/Xərc-izahat/)).toBeInTheDocument();
    expect(scrolled[0]!.options).toEqual({ behavior: 'smooth', block: 'start' });
    // The same sort again scrolls again.
    await user.click(screen.getAllByTitle(t('finance.maya.explainVariety'))[0]!);
    await waitFor(() => expect(scrolled).toHaveLength(2));
    // The kvartal table click too (its sort rows open under the kvartal).
    await user.click(screen.getByRole('button', { name: 'Alma bağı · Kvartal 1' }));
    await user.click(screen.getAllByTitle(t('finance.maya.explainRow'))[0]!);
    await waitFor(() => expect(scrolled).toHaveLength(3));
  } finally {
    Element.prototype.scrollIntoView = original;
  }
});

test('Q55 b: with reduced motion the jump is instant', async () => {
  const calls: (ScrollIntoViewOptions | boolean | undefined)[] = [];
  const original = Element.prototype.scrollIntoView;
  const media = window.matchMedia;
  Element.prototype.scrollIntoView = (options?: ScrollIntoViewOptions | boolean) => {
    calls.push(options);
  };
  window.matchMedia = (query: string) =>
    ({ matches: query.includes('prefers-reduced-motion'), media: query }) as MediaQueryList;
  try {
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(`${MODULE_PATHS.finance}?tab=cost-price`);
    await user.click(await screen.findByRole('button', { name: /^Alma.*sort/ }));
    await user.click(screen.getAllByTitle(t('finance.maya.explainVariety'))[0]!);
    await waitFor(() => expect(calls).toEqual([{ behavior: 'auto', block: 'start' }]));
  } finally {
    Element.prototype.scrollIntoView = original;
    window.matchMedia = media;
  }
});

test('Maya mock: Xərc-izahat foots to the qəpik, and a variety figure equals the table', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const none = { parcelId: '', varietyId: '', type: '', q: '', categoryId: '' } as const;
  // BW8j5: the season read and the pending overview are one model in the mock.
  const season = await financeApi.seasonMaya('f1', 'sz-f1-alma');
  const variety = season.varieties.find((row) => row.harvestGram > 0);
  if (!variety) throw new Error('No variety with harvest');
  const { fruits } = await mockMayaOverview('f1');
  const table = fruits
    .flatMap((fruit) => fruit.varieties)
    .find((row) => row.id === variety.varietyId);
  expect(variety.costPerKgE4).toBe(table?.costPerKgE4);
  expect(variety.harvestGram).toBe(table?.harvestGram);

  const all = await explainRecords('f1', none);
  expect(all.records.length).toBeGreaterThan(0);
  // A record's shares foot to its part in the figure (the pending `recordAmount`, BR-64), per season: an orchard-wide
  // record has a part in each season's figure (the peach season has harvest since gate BG3 G-26).
  for (const seasonId of ['sz-f1-alma', 'sz-f1-saftali']) {
    const { shares } = await financeApi.mayaExplain('f1', seasonId, none, 10);
    expect(shares.length).toBeGreaterThan(0);
    for (const share of shares) {
      const sum = shares
        .filter((item) => item.recordKey === share.recordKey)
        .reduce((total, item) => total + (item.amount ?? 0), 0);
      expect(sum).toBe(share.recordAmount);
    }
  }

  const picked = await explainRecords('f1', { ...none, varietyId: variety.varietyId });
  expect(picked.records.length).toBeGreaterThan(0);
  expect(picked.shares.every((share) => share.varietyId === variety.varietyId)).toBe(true);

  const category = (await financeApi.mayaCategories('f1', 'sz-f1-alma', none))[0];
  if (!category?.categoryId) throw new Error('No category');
  const narrowed = await explainRecords('f1', { ...none, categoryId: category.categoryId });
  expect(narrowed.amount).toBeLessThanOrEqual(all.amount);
  const typed = await explainRecords('f1', { ...none, q: 'tapılmayan-söz' });
  expect(typed.shares).toHaveLength(0);
  expect(
    await financeApi.mayaCategories('f1', 'sz-f1-alma', { ...none, q: 'tapılmayan-söz' }),
  ).toEqual([]);

  // One page of 100 names the whole count (`meta.total`) and the record count (pending BR-64).
  const page = await financeApi.mayaExplain('f1', 'sz-f1-alma', none, 1);
  expect(page.total).toBeGreaterThanOrEqual(page.shares.length);
  expect(page.recordCount).toBeGreaterThan(0);
});

test('Xərc-izahat: an old answer keeps its own labels, a failed bars read says so, a line without a record has no link', async () => {
  let release = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  server.use(
    ...mayaHandlers(mayaAnswer),
    http.get(`${env.apiBaseUrl}/v1/finance/maya/explain`, async ({ request }) => {
      const picked = new URL(request.url).searchParams.get('varietyId');
      if (picked) await gate;
      const answer = explainAnswer(picked ? 3_711 : null);
      return sharePage({
        ...answer,
        records: answer.records.map((row) => ({ ...row, eventId: null })),
      });
    }),
    http.get(`${env.apiBaseUrl}/v1/finance/maya/categories`, () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'boom' } }, { status: 500 }),
    ),
  );
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=cost-price`);
  await screen.findByText('mayaya düşən: 30 ₼');
  await screen.findByRole('button', { name: t('common.actions.retry') });

  await user.click(screen.getByRole('button', { name: /^Alma.*sort/ }));
  await user.click(screen.getByTitle(t('finance.maya.explainVariety')));
  // The request is still out: the rows on screen are the unfiltered ones and say so.
  expect(screen.getByText('mayaya düşən: 30 ₼')).toBeVisible();
  expect(screen.queryByText('bu sorta: 30 ₼')).toBeNull();
  release();
  await screen.findByText('bu sorta: 30 ₼');

  await user.click(screen.getByRole('button', { name: /MS-101/ }));
  const dialog = await screen.findByRole('dialog');
  // Shown on every line (audit Y-8, AM2-10); off without a record to open.
  expect(
    within(dialog).getByRole('button', { name: t('finance.maya.explain.line.openFull') }),
  ).toBeDisabled();
});

// Attention list and forecast (FINANCE_SPEC 2.4, 17l-3).
test('Maya attention: closed until asked, each point opens its detail, the backend list decides what shows', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/finance/maya/overview`, () =>
      ok(
        mayaOverviewSchema.parse({
          ...mayaAnswer,
          attention: {
            denominator: { harvestedGram: 100_000, soldGram: 250_000, ratio: 2.5 },
            young: {
              cost: 30_000,
              parcels: [
                { name: 'Kvartal 9', cost: 30_000, productiveYear: 2029, harvestGram: 5_000 },
              ],
            },
            noHarvest: { amount: 5_000, parcels: ['Alma bağı · Kvartal 2'] },
          },
          unpriced: { count: 2, samples: ['Topaz'] },
        }),
      ),
    ),
    http.get(`${env.apiBaseUrl}/v1/finance/maya/explain`, () => sharePage(explainAnswer(null))),
    http.get(`${env.apiBaseUrl}/v1/finance/maya/categories`, () => ok([])),
  );
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=cost-price`);
  const head = await screen.findByRole('button', { name: /diqqət tələb edən 3 məqam/ });
  expect(screen.queryByText(/Məxrəc şübhəlidir/)).toBeNull();
  await user.click(head);
  await user.click(screen.getByRole('button', { name: /Məxrəc şübhəlidir: satış yığımı 2,5×/ }));
  expect(screen.getByText(/yığılıb 100 kq, satılıb 250 kq/)).toBeVisible();
  await user.click(screen.getByRole('button', { name: /Cavan kvartal: 1 · / }));
  expect(screen.getByText(/Kvartal 9 300 ₼ · məhsuldar 2029/)).toBeVisible();
  expect(screen.getByText(/Kvartal 9 — 5 kq yığım var/)).toBeVisible();
  expect(screen.getByText(/maya NATAMAMDIR: Topaz …/)).toBeVisible();
});

test('Maya forecast: live figures from the preview, saved and counted, emptied only through the confirm', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=cost-price`);
  const toggle = await screen.findByRole('button', { name: t('finance.maya.forecast') });
  await user.click(toggle);
  // LT3-25: the note sits in the «i» beside the toggle (lt3MayaCapexText.test.tsx).
  expect(screen.queryByText(t('finance.maya.fc.note'))).toBeNull();
  const name = 'Alma bağı · Kvartal 1';
  const tons = screen.getByRole('textbox', { name: `${name}: gözlənilən ton` });
  await user.type(tons, '10');
  expect(await screen.findByText(t('finance.maya.fc.needPrice'))).toBeVisible();
  await user.type(
    screen.getByRole('textbox', { name: `${name}: gözlənilən satış qiyməti` }),
    '0,5',
  );
  expect(await screen.findByText('5 000 ₼')).toBeVisible();
  // Unsaved figures survive the toggle.
  await user.click(screen.getByRole('button', { name: t('finance.maya.forecast') }));
  await user.click(screen.getByRole('button', { name: t('finance.maya.forecast') }));
  expect(screen.getByRole('textbox', { name: `${name}: gözlənilən ton` })).toHaveValue('10');
  await user.click(screen.getByRole('button', { name: t('finance.maya.fc.save') }));
  await screen.findByText(t('finance.maya.fc.saved'));
  await screen.findByRole('button', { name: 'Proqnoz · 1' });
  expect(screen.queryByRole('button', { name: t('finance.maya.fc.save') })).toBeNull();
  expect(screen.getByText(/Alma: gözlənilən gəlir 5 000 ₼/)).toBeVisible();

  await user.clear(screen.getByRole('textbox', { name: `${name}: gözlənilən ton` }));
  await user.click(screen.getByRole('button', { name: t('finance.maya.fc.save') }));
  const dialog = await screen.findByRole('dialog');
  await user.click(within(dialog).getByRole('button', { name: t('finance.maya.fc.clearConfirm') }));
  await screen.findByRole('button', { name: t('finance.maya.forecast') });
});

test('Maya forecast: a read-only role sees it, cannot type, and the mock refuses the write', async () => {
  signInAs('baxis@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  await expect(
    financeApi.saveMayaForecast({
      farmId: 'f1',
      seasonId: 'sz-f1-alma',
      parcelId: 'f1k1',
      expectedGram: 1000,
    }),
  ).rejects.toMatchObject({ status: 403 });
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=cost-price`);
  await user.click(await screen.findByRole('button', { name: t('finance.maya.forecast') }));
  expect(screen.getAllByRole('textbox', { name: /gözlənilən ton/ })[0]).toBeDisabled();
});

// F10 salary (FINANCE_SPEC 3.9, 17m).
// The faked clock's month (beforeEach): read at import time, `todayIso()` would still see the real one.
const salaryMonth = '2026-10';
const openSalary = async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=opex`);
  await user.click(
    await screen.findByRole('button', { name: t('finance.expenses.calculateSalary') }),
  );
  return { user, dialog: within(await screen.findByRole('dialog')) };
};

test('F10: a salary paid now leaves the kassa, a changed amount needs a reason, the row then shows its record', async () => {
  const { user, dialog } = await openSalary();
  const rows = await dialog.findAllByRole('checkbox');
  // Only the first employee stays picked.
  for (const box of rows.slice(1)) await user.click(box);
  const confirm = dialog.getByRole('button', { name: t('finance.salary.confirm') });
  expect(confirm).toBeDisabled();

  const amount = dialog.getByRole('textbox', { name: 'Elşən Quliyev: məbləğ' });
  await user.clear(amount);
  await user.type(amount, '700');
  expect(dialog.getByText('kartda 800 ₼ · dəyişib')).toBeVisible();
  await user.type(
    dialog.getByRole('textbox', { name: t('finance.salary.earlyReason') }),
    'tez yazılır',
  );
  const people = dialog.getAllByPlaceholderText(t('finance.salary.personSearch'));
  await user.click(people[0] as HTMLElement);
  await user.click(await screen.findByRole('option', { name: 'Rauf Hüseynov' }));
  await user.click(await dialog.findByText(t('finance.salary.assignedBy')));
  // «Ödəyən» shows once the preview has the payout (a slow answer must not leave «Tapşırıq verən» as the last input).
  const payer = await dialog.findByRole('combobox', {
    name: new RegExp(t('finance.salary.executedBy')),
  });
  await user.click(payer);
  await user.click(await screen.findByRole('option', { name: 'Elşən Quliyev' }));
  expect(confirm).toBeDisabled();
  await user.type(dialog.getByRole('textbox', { name: t('finance.salary.reason') }), 'az işləyib');
  await waitFor(() => expect(confirm).toBeEnabled());
  const before = db.payments.length;
  await user.click(confirm);
  // BW8j7 J7-13: a paid booking names its payment after the count.
  await screen.findByText(new RegExp(`^1 maaş qeydi yaradıldı \\(${salaryMonth}\\) · ödəniş ÖD-`));
  expect(db.payments).toHaveLength(before + 1);
  expect(db.financeEvents[0]).toMatchObject({ docNo: 'MW-001', amount: 70_000 });
});

test('F10: «Veriləcək» takes no payer and no kassa; a 409 DUPLICATE marks the row', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/finance/salaries/calculate`, () =>
      HttpResponse.json(
        {
          error: {
            code: 'DUPLICATE',
            message: 'Already',
            // openapi: the stamped employees of the month (BW8j7).
            details: { month: salaryMonth, employeeIds: ['emp-f1-1'], docNos: ['MW-001'] },
          },
        },
        { status: 409 },
      ),
    ),
  );
  const { user, dialog } = await openSalary();
  const rows = await dialog.findAllByRole('checkbox');
  for (const box of rows.slice(1)) await user.click(box);
  await user.click(dialog.getByRole('button', { name: t('finance.salary.owed') }));
  await user.type(
    dialog.getByRole('textbox', { name: t('finance.salary.earlyReason') }),
    'tez yazılır',
  );
  await user.click(dialog.getByPlaceholderText(t('finance.salary.personSearch')));
  await user.click(await screen.findByRole('option', { name: 'Rauf Hüseynov' }));
  await waitFor(() =>
    expect(dialog.getAllByPlaceholderText(t('finance.salary.personSearch'))).toHaveLength(1),
  );
  const confirm = dialog.getByRole('button', { name: t('finance.salary.confirm') });
  await waitFor(() => expect(confirm).toBeEnabled());
  await user.click(confirm);
  expect(await dialog.findByText(t('finance.salary.duplicate'))).toBeVisible();
});

test('F1 (audit M-6): a salary record «Ödə» names the record in the payment head (P:12025, P:3265)', async () => {
  const { user, dialog } = await openSalary();
  const rows = await dialog.findAllByRole('checkbox');
  for (const box of rows.slice(1)) await user.click(box);
  await user.click(dialog.getByRole('button', { name: t('finance.salary.owed') }));
  await user.type(
    dialog.getByRole('textbox', { name: t('finance.salary.earlyReason') }),
    'tez yazılır',
  );
  await user.click(dialog.getByPlaceholderText(t('finance.salary.personSearch')));
  await user.click(await screen.findByRole('option', { name: 'Rauf Hüseynov' }));
  await waitFor(() =>
    expect(dialog.getAllByPlaceholderText(t('finance.salary.personSearch'))).toHaveLength(1),
  );
  const confirm = dialog.getByRole('button', { name: t('finance.salary.confirm') });
  await waitFor(() => expect(confirm).toBeEnabled());
  await user.click(confirm);
  await screen.findByText(/maaş qeydi yaradıldı/);
  if (!screen.queryByRole('dialog')) {
    await user.click(screen.getByRole('button', { name: t('finance.expenses.calculateSalary') }));
  }
  const pay = await screen.findByRole('button', {
    name: (name) => name.startsWith(t('finance.salary.payRemaining', { amount: '' }).trim()),
  });
  await user.click(pay);
  const payment = await screen.findByRole('dialog', { name: /^Ödə — .+ · MW-001$/ });
  expect(
    within(payment).getByText(/^Qeydin qalığı: .+ — bu ödəniş məhz MW-001 qeydinə bağlanır;/),
  ).toBeVisible();
});

test('F10 mock: paidNow is capped by the salary, the kassa refuses more than it holds, a calculated month is a duplicate', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const row = { employeeId: 'emp-f1-1', amount: 80_000, isPaid: true };
  const capped = await financeApi.salaryPreview({
    farmId: 'f1',
    month: salaryMonth,
    rows: [{ ...row, paidNow: 90_000 }],
  });
  expect(capped.rows[0]).toMatchObject({ paidNow: 80_000, maxPaidNow: 80_000, isOver: true });
  const owed = await financeApi.salaryPreview({
    farmId: 'f1',
    month: salaryMonth,
    rows: [{ ...row, isPaid: false, paidNow: null }],
  });
  expect(owed).toMatchObject({ paidNowTotal: 0, debtTotal: 80_000 });

  // BW8j7: openapi `BookSalariesRequestDTO` (the farm in the body, the card amount by default, nothing paid left out).
  const body = {
    clientUuid: crypto.randomUUID(),
    farmId: 'f1',
    month: salaryMonth,
    assignedById: 'emp-f1-2',
    earlyReason: 'tez yazılır',
    rows: [{ employeeId: 'emp-f1-1' }],
  };
  const first = await financeApi.calculateSalaries(body);
  // The same key is a retry and answers like the first call; a new key is a duplicate.
  await expect(financeApi.calculateSalaries(body)).resolves.toEqual(first);
  await expect(
    financeApi.calculateSalaries({ ...body, clientUuid: crypto.randomUUID() }),
  ).rejects.toMatchObject({ code: 'DUPLICATE' });
  const month = await financeApi.salaries('f1', salaryMonth);
  expect(month.calculatedCount).toBe(1);
  expect(month.rows.find((item) => item.employeeId === 'emp-f1-1')?.booked).toMatchObject({
    docNo: 'MW-001',
    state: 'OWED',
    remaining: 80_000,
  });
  // The month under way without its reason (Z-03 b; the backend books a later month too, with the reason).
  const { earlyReason: _reason, ...noReason } = body;
  await expect(
    financeApi.calculateSalaries({
      ...noReason,
      clientUuid: crypto.randomUUID(),
      rows: [{ employeeId: 'emp-f1-2' }],
    }),
  ).rejects.toMatchObject({ status: 422 });
});

test('F10: a typo in «İndi ödənilən» blocks the save instead of paying the full salary', async () => {
  const { user, dialog } = await openSalary();
  const rows = await dialog.findAllByRole('checkbox');
  for (const box of rows.slice(1)) await user.click(box);
  await user.click(dialog.getByRole('button', { name: t('finance.salary.partOpen') }));
  await user.type(
    dialog.getByRole('textbox', { name: t('finance.salary.earlyReason') }),
    'tez yazılır',
  );
  const paidNow = dialog.getByRole('textbox', { name: t('finance.salary.paidNow') });
  await user.clear(paidNow);
  await user.type(paidNow, '3oo');
  expect(paidNow).toHaveAttribute('aria-invalid', 'true');
  expect(dialog.getByRole('button', { name: t('finance.salary.confirm') })).toBeDisabled();
});

test('F10 mock: an employee advance lowers what may leave the kassa, readers get no pay rows', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const month = salaryMonth;
  db.parties = [
    ...db.parties,
    { ...(db.parties[0] as (typeof db.parties)[number]), id: 'emp-f1-1', name: 'Elşən Quliyev' },
  ];
  await financeApi.createPayment({
    farmId: 'f1',
    employeeId: 'emp-f1-1',
    amount: 20_000,
    businessDate: todayIso(),
    assignedById: 'emp-f1-2',
    paidById: 'emp-f1-2',
    clientUuid: crypto.randomUUID(),
  });
  const answer = await financeApi.salaryPreview({
    farmId: 'f1',
    month,
    rows: [{ employeeId: 'emp-f1-1', amount: 80_000, isPaid: true, paidNow: null }],
  });
  expect(answer.rows[0]).toMatchObject({
    paidNow: 60_000,
    maxPaidNow: 60_000,
    advanceUsed: 20_000,
    debt: 0,
  });
  // SALARIES READ is the Sahib's and the Mühasib's (BE rbac-matrix; BW8j7 J7-14): a reader is refused.
  signInAs('baxis@shoomla.az');
  await expect(financeApi.salaries('f1', month)).rejects.toMatchObject({ status: 403 });
});

// V8 Ziyan journal (FINANCE_SPEC 2.8, 17p-1, AN-110 mocked).
test('Ziyan: the rows come from the backend, the cards from its totals (C5); chips, search and a reversed range filter', async () => {
  const requests: URL[] = [];
  const onRequest = ({ request }: { request: Request }) => {
    const url = new URL(request.url);
    if (url.pathname.endsWith('/finance/damage-journal')) requests.push(url);
  };
  server.events.on('request:start', onRequest);
  try {
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(`${MODULE_PATHS.finance}?tab=write-offs`);
    const fruitLosses = db.losses.filter((loss) =>
      db.parcels.some(
        (parcel) =>
          parcel.farmId === 'f1' &&
          parcel.id === db.plantings.find((item) => item.id === loss.plantingId)?.parcelId,
      ),
    );
    expect(fruitLosses.length).toBeGreaterThan(0);
    // The card sums are the backend's (Q455 a): `/damage-journal/totals`.
    const tile = (await screen.findByText(t('finance.writeOffs.trees'))).parentElement!;
    const trees = fruitLosses.reduce((sum, item) => sum + item.qty, 0);
    expect(
      await within(tile).findByText(
        t('finance.writeOffs.treeCount', { count: trees, n: formatNumber(trees) }),
      ),
    ).toBeVisible();
    const loss = fruitLosses[0]!;
    expect(
      (
        await screen.findAllByText(
          t('finance.writeOffs.treeCount', { count: loss.qty, n: formatNumber(loss.qty) }),
        )
      )[0],
    ).toBeVisible();
    expect(screen.getByText(t('finance.writeOffs.note'))).toBeVisible();
    expect(screen.getAllByText('Quruma').length).toBeGreaterThan(0);

    await user.click(
      screen.getByRole('button', {
        name: new RegExp(`^${t('finance.writeOffs.categories.TREE_LOSS')}`),
      }),
    );
    await waitFor(() => expect(requests.at(-1)?.searchParams.get('category')).toBe('TREE_LOSS'));
    await user.type(screen.getByRole('textbox', { name: t('finance.writeOffs.search') }), 'quru');
    await waitFor(() => expect(requests.at(-1)?.searchParams.get('q')).toBe('quru'));

    fireEvent.change(screen.getByLabelText(t('finance.writeOffs.from')), {
      target: { value: '2026-10-01' },
    });
    // From October on, the July «Quruma» loss is out.
    await waitFor(() => expect(requests.at(-1)?.searchParams.get('from')).toBe('2026-10-01'));
    await waitFor(() => expect(screen.queryByText('Quruma')).toBeNull());
    fireEvent.change(screen.getByLabelText(t('finance.writeOffs.to')), {
      target: { value: '2026-09-01' },
    });
    expect(await screen.findByText(t('finance.writeOffs.rangeBad'))).toBeVisible();
    // A reversed range is ignored (P:13583): the July row is back, and no request carries it.
    expect(await screen.findByText('Quruma')).toBeVisible();
    expect(requests.some((url) => url.searchParams.get('to') === '2026-09-01')).toBe(false);
    await user.click(screen.getByRole('button', { name: t('finance.writeOffs.clear') }));
    await waitFor(() => expect(requests.at(-1)?.searchParams.get('category')).toBeNull());
  } finally {
    server.events.removeListener('request:start', onRequest);
  }
});

// F12 Ziyan value, detail and delete (17p-2, AN-110 mocked).
const openWriteOffs = async (email = 'sahib@shoomla.az') => {
  signInAs(email);
  const view = renderApp(`${MODULE_PATHS.finance}?tab=write-offs`);
  await screen.findByText(t('finance.writeOffs.note'));
  await screen.findAllByText('Quruma');
  return view;
};

test('Ziyan: a value on a tree loss joins the total; the detail shows the source and goes to the kvartal', async () => {
  const { user, router } = await openWriteOffs();
  const tree = screen
    .getAllByRole('button', { name: t('finance.writeOffs.addValue') })
    .find((button) => button.closest('div')?.textContent.includes('Quruma'));
  await user.click(tree as HTMLElement);
  const dialog = within(
    await screen.findByRole('dialog', { name: t('finance.writeOffs.valueTitle') }),
  );
  await user.type(dialog.getByRole('textbox'), '45,5');
  await user.click(dialog.getByRole('button', { name: t('finance.writeOffs.save') }));
  expect(await screen.findByText(t('finance.writeOffs.valueSaved'))).toBeVisible();
  expect(db.writeOffValues.get('tree-ls-e2-1')).toBe(4_550);
  expect(await screen.findAllByText(money(4_550))).not.toHaveLength(0);

  const loss = db.losses.find((item) => item.id === 'ls-e2-1');
  const planting = db.plantings.find((item) => item.id === loss?.plantingId);
  await user.click(
    screen
      .getAllByRole('button', { name: /— ətraflı$/ })
      .find((button) => button.parentElement?.textContent.includes('Quruma')) as HTMLElement,
  );
  const detail = within(
    await screen.findByRole('dialog', { name: t('finance.writeOffs.detail.title') }),
  );
  expect(detail.getByText(t('finance.writeOffs.sources.TREE_LOSS'))).toBeVisible();
  expect(detail.getByText(money(4_550))).toBeVisible();
  await user.click(
    detail.getByRole('button', { name: t('finance.writeOffs.detail.goToParcel', BASE_TERMS) }),
  );
  await waitFor(() =>
    expect(router.state.location.pathname).toBe(ROUTES.parcel(planting?.parcelId ?? '')),
  );
});

test('Ziyan: a record by hand is cancelled with a reason; disposals and tree losses have no ×', async () => {
  const disposal = db.disposals.find((item) => item.farmId === 'f1');
  expect(disposal).toBeDefined();
  db.writeOffs.push({
    id: 'wo-fin',
    farmId: 'f1',
    businessDate: '2026-10-05',
    category: 'PRODUCT',
    parcelId: null,
    description: 'Dolu vurdu',
    quantityMilli: null,
    unit: null,
    value: null,
    reason: 'dolu',
    materialId: null,
    machineId: null,
    createdByName: null,
    createdAt: '2026-10-05T10:00:00.000Z',
  });
  const { user } = await openWriteOffs();
  // BW8j8 (J8-13): only the record by hand has ×; a disposal is corrected by a count.
  expect(screen.getAllByRole('button', { name: /— sil$/ })).toHaveLength(1);
  await user.click(
    screen.getByRole('button', {
      name: t('finance.writeOffs.deleteOf', { object: 'Dolu vurdu' }),
    }),
  );
  const dialog = within(
    await screen.findByRole('dialog', { name: t('finance.writeOffs.deleteTitle') }),
  );
  await user.type(
    dialog.getByRole('textbox', { name: t('finance.writeOffs.cancelReason') }),
    'səhv yazılıb',
  );
  await user.click(dialog.getByRole('button', { name: t('finance.writeOffs.delete') }));
  expect(await screen.findByText(t('finance.writeOffs.deleted'))).toBeVisible();
  expect(db.writeOffDeleted.has('wo-fin')).toBe(true);
});

test('Ziyan: readers open the detail but write no value and delete nothing', async () => {
  await openWriteOffs('baxis@shoomla.az');
  expect(screen.queryByRole('button', { name: t('finance.writeOffs.addValue') })).toBeNull();
  expect(screen.queryAllByRole('button', { name: /— sil$/ })).toHaveLength(0);
  expect(screen.getAllByRole('button', { name: /— ətraflı$/ }).length).toBeGreaterThan(0);
});

test('Ziyan: a written value opens again and an empty field clears it', async () => {
  db.writeOffValues.set('tree-ls-e2-1', 4_550);
  const { user } = await openWriteOffs();
  await user.click(screen.getByTitle(t('finance.writeOffs.editValueTitle')));
  const dialog = within(
    await screen.findByRole('dialog', { name: t('finance.writeOffs.valueTitle') }),
  );
  const save = dialog.getByRole('button', { name: t('finance.writeOffs.save') });
  // The same value is nothing to save.
  expect(save).toBeDisabled();
  await user.clear(dialog.getByRole('textbox'));
  await user.click(save);
  expect(await screen.findByText(t('finance.writeOffs.valueCleared'))).toBeVisible();
  expect(db.writeOffValues.has('tree-ls-e2-1')).toBe(false);
});

// F12 «+ Yeni qeyd» (17p-3, AN-110 mocked).
const openRecord = async () => {
  const view = await openWriteOffs();
  await view.user.click(screen.getByRole('button', { name: t('finance.tabs.write-offs.action') }));
  const dialog = within(
    await screen.findByRole('dialog', { name: t('finance.writeOffForm.title') }),
  );
  return { ...view, dialog };
};
const choose = async (
  user: ReturnType<typeof renderApp>['user'],
  combobox: HTMLElement,
  option: RegExp,
) => {
  await user.click(combobox);
  await user.click(await within(combobox.parentElement!).findByRole('option', { name: option }));
};

test('Ziyan record: a produce loss goes into the journal only; a kvartal shows its recent works', async () => {
  const { user, dialog } = await openRecord();
  const save = dialog.getByRole('button', { name: t('finance.writeOffForm.save') });
  expect(save).toBeDisabled();
  // f1k4 is the peach orchard's first kvartal.
  await choose(user, dialog.getByRole('combobox', { name: /^Kvartal/ }), /^Şaftalı bağı · 1-ci/);
  // Sİ-011 of 26.10 on Kvartal 4 is in the last 14 days, still pending.
  expect(await dialog.findByText(t('finance.writeOffForm.recentTitle', BASE_TERMS))).toBeVisible();
  expect(dialog.getByText(/Sİ-011/)).toBeVisible();
  expect(dialog.getByText(t('finance.writeOffForm.journalOnly'))).toBeVisible();
  await user.type(dialog.getByRole('textbox', { name: /^Nə zərər gördü/ }), '300 kq alma zay');
  await user.type(dialog.getByRole('textbox', { name: /^Səbəb/ }), 'dolu');
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  expect(await screen.findByText(t('finance.writeOffForm.done'))).toBeVisible();
  expect(db.writeOffs[0]).toMatchObject({
    category: 'PRODUCT',
    parcelId: 'f1k4',
    description: '300 kq alma zay',
    reason: 'dolu',
    materialId: null,
  });
  expect(await screen.findByText(/300 kq alma zay/)).toBeVisible();
});

test('Ziyan record: material leaves the stock to unusable with its FIFO value; more than the stock is blocked', async () => {
  const batch = db.stockBatches.find(
    (item) =>
      item.farmId === 'f1' && item.inStockMilli > 0 && item.unitPrice !== null && !item.isSeedling,
  );
  expect(batch).toBeDefined();
  const { user, dialog } = await openRecord();
  fireEvent.change(dialog.getByRole('combobox', { name: t('finance.writeOffForm.category') }), {
    target: { value: 'MATERIAL' },
  });
  expect(dialog.getByText(t('finance.writeOffForm.stockFlow'))).toBeVisible();
  await choose(
    user,
    await dialog.findByRole('combobox', { name: /^Material/ }),
    new RegExp(`^${batch?.materialName ?? ''}`),
  );
  const quantity = dialog.getByRole('textbox', { name: /^Miqdar/ });
  await user.type(quantity, '999999');
  expect(await dialog.findByText(/^Qalıqdan çox yazmayın — .* var \(anbardan\)\.$/)).toBeVisible();
  const save = dialog.getByRole('button', { name: t('finance.writeOffForm.save') });
  expect(save).toBeDisabled();
  await user.clear(quantity);
  await user.type(quantity, '1');
  // BW8j8: a loss always names its reason (owner 2026-11-30).
  await user.type(dialog.getByRole('textbox', { name: /^Səbəb/ }), 'qırıldı');
  expect(await dialog.findByText(/^Dəyər partiya qiymətindən/)).toBeVisible();
  await waitFor(() => expect(save).toBeEnabled());
  const unusableOf = () =>
    db.stockBatches
      .filter((item) => item.farmId === 'f1' && item.materialId === batch?.materialId)
      .reduce((sum, item) => sum + item.unusableMilli, 0);
  const before = unusableOf();
  await user.click(save);
  expect(await screen.findByText(t('finance.writeOffForm.doneStock'))).toBeVisible();
  expect(unusableOf()).toBe(before + 1_000);
  // BW8j8: the loss is a store disposal (`POST /v1/stock-disposals`), Materials and Ziyan read the same row.
  expect(db.disposals.at(-1)).toMatchObject({
    materialId: batch?.materialId,
    quantityMilli: 1_000,
    origin: 'WRITE_OFF',
  });
  expect(db.disposals.at(-1)?.value).toBeGreaterThan(0);
  expect(db.writeOffs).toHaveLength(0);
});

test('Ziyan record: machinery needs a machine of the registry', async () => {
  const { user, dialog } = await openRecord();
  fireEvent.change(dialog.getByRole('combobox', { name: t('finance.writeOffForm.category') }), {
    target: { value: 'MACHINERY' },
  });
  await user.type(dialog.getByRole('textbox', { name: /^Nə zərər gördü/ }), 'şin partladı');
  await user.type(dialog.getByRole('textbox', { name: /^Səbəb/ }), 'yol');
  const save = dialog.getByRole('button', { name: t('finance.writeOffForm.save') });
  expect(save).toBeDisabled();
  fireEvent.change(await dialog.findByRole('combobox', { name: /^Texnika/ }), {
    target: { value: 'mc-f1-mtz82' },
  });
  // The hint names the machine's purchase price from the register (audit F2-04, P:13847).
  expect(
    await dialog.findByText(
      t('finance.writeOffForm.machineHintPrice', { price: money(4_500_000) }),
    ),
  ).toBeVisible();
  await waitFor(() => expect(save).toBeEnabled());
});

// V6 Göndərmələr (FINANCE_SPEC 2.6, 17q-1, AN-112 mocked).
test('Göndərmələr: stats, tab counts and rows are the backend figures; filters go to it; a row opens the sale', async () => {
  const requests: URL[] = [];
  const onRequest = ({ request }: { request: Request }) => {
    const url = new URL(request.url);
    if (url.pathname.endsWith('/finance/shipments')) requests.push(url);
  };
  server.events.on('request:start', onRequest);
  try {
    signInAs('sahib@shoomla.az');
    useFarmScopeStore.setState({ selection: ALL_FARMS });
    const { user } = renderApp(`${MODULE_PATHS.finance}?tab=shipments`);
    expect(await screen.findByText(money(567_000))).toBeVisible();
    // Net over the complete loads only, with how many are incomplete (P:12369).
    // Golden loads at 0,2845 ₼/kq (142 228 ÷ 5 000 kq, gate BG3 G-26), net of its R-07g carry-out (S3 B7).
    expect(screen.getByText(`+${money(122_960)}`)).toBeVisible();
    expect(
      screen.getByText(t('finance.shipments.statNetSub', { complete: 2, incomplete: 2 })),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Açıq · 4' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Sonlandırılmış · 0' })).toBeVisible();
    expect(requests.at(-1)?.searchParams.get('status')).toBe('OPEN');

    // GS-002: production at the variety cost price + its weight share of MS-007; net and margin.
    const load = rowOf('Aaf Meyvə MMC');
    expect(load.getByText(money(76_900))).toBeVisible();
    expect(load.getByText(`+${money(73_100)}`)).toBeVisible();
    expect(load.getByText(t('finance.shipments.margin', { percent: '48,7' }))).toBeVisible();
    expect(load.getByText(t('finance.shipments.overdue', { age: 35, days: 30 }))).toBeVisible();
    // No cost price for Mədrəsə yet: no net, «maya natamam».
    const incomplete = rowOf('Gənclik Şərab MMC');
    expect(incomplete.getByText(t('finance.shipments.incomplete'))).toBeVisible();
    expect(incomplete.getAllByText('—')).toHaveLength(2);

    await user.type(
      screen.getByRole('textbox', { name: t('finance.shipments.search') }),
      'Mədrəsə',
    );
    await waitFor(() => expect(requests.at(-1)?.searchParams.get('q')).toBe('Mədrəsə'));
    await waitFor(() => expect(screen.queryByText('Aaf Meyvə MMC')).toBeNull());
    await user.clear(screen.getByRole('textbox', { name: t('finance.shipments.search') }));
    await user.click(screen.getByRole('button', { name: 'Sonlandırılmış · 0' }));
    expect(await screen.findByText(t('finance.shipments.emptyFiltered'))).toBeVisible();
    expect(requests.at(-1)?.searchParams.get('status')).toBe('CLOSED');
    await user.click(screen.getByRole('button', { name: 'Hamısı · 4' }));
    await user.selectOptions(
      screen.getByRole('combobox', { name: t('finance.shipments.seasonLabel') }),
      '2026',
    );
    await waitFor(() => expect(requests.at(-1)?.searchParams.get('season')).toBe('2026'));

    await user.click(
      await screen.findByRole('button', {
        name: t('finance.shipments.openOf', { docNo: 'GS-001' }),
      }),
    );
    expect(await screen.findByRole('dialog', { name: /^GS-001 · / })).toBeVisible();
  } finally {
    server.events.removeListener('request:start', onRequest);
  }
});

test('Göndərmələr: the header «Yeni satış (göndərmə)» opens the Gəlir drawer; no loads says where they come from', async () => {
  db.financeEvents = db.financeEvents.filter((item) => item.kind !== 'INCOME');
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=shipments`);
  expect(await screen.findByText(t('finance.shipments.empty'))).toBeVisible();
  await user.click(screen.getByRole('button', { name: t('finance.tabs.shipments.action') }));
  expect(await screen.findByRole('dialog', { name: t('finance.incomeForm.title') })).toBeVisible();
});

// Load card in F6 (FINANCE_SPEC 2.6, 17q-2, AN-112 mocked).
async function openLoad(docNo: string, email = 'sahib@shoomla.az') {
  signInAs(email);
  // The load's own orchard: the card's writes need one, «Bütün bağlar» is view only (OQ-2 c, BW7).
  useFarmScopeStore.setState({ selection: docNo === 'GS-003' ? 'f2' : 'f1' });
  const view = renderApp(`${MODULE_PATHS.finance}?tab=shipments`);
  await view.user.click(
    await screen.findByRole('button', { name: t('finance.shipments.openOf', { docNo }) }),
  );
  const dialog = within(await screen.findByRole('dialog', { name: new RegExp(`^${docNo} · `) }));
  await dialog.findByText(t('finance.shipments.card.title'));
  return { ...view, dialog };
}

test('load card: production at the variety cost, the weight share of a linked expense, totals and per-kq figures', async () => {
  const { dialog } = await openLoad('GS-002');
  expect(
    dialog.getByText(
      t('finance.shipments.card.productionDetail', {
        kg: formatKg(2_000_000),
        // Golden net of its R-07g carry-out (S3 B7): 142 228 ÷ 5 000 kq (gate BG3 G-26).
        rate: formatPerKg(2_845),
      }).replaceAll(String.fromCharCode(160), ' '),
    ),
  ).toBeVisible();
  // MS-007 covers GS-001 (1,2 t) and GS-002 (2 t): 62,5% of 320 ₼ by weight, from the backend.
  const share = dialog.getByText('MS-007 · Logistika').parentElement;
  if (!share) throw new Error('no share row');
  expect(
    within(share).getByText(
      t('finance.shipments.card.share', { amount: money(32_000), percent: '62,5' }),
    ),
  ).toBeVisible();
  expect(within(share).getByText(money(20_000))).toBeVisible();
  expect(dialog.getByText(money(76_900))).toBeVisible();
  expect(dialog.getByText(`+${money(73_100)}`)).toBeVisible();
  expect(
    dialog.getByRole('spinbutton', { name: t('finance.shipments.card.reminderLabel') }),
  ).toHaveValue(30);
  expect(dialog.getByText(`· ${t('finance.shipments.card.age', { count: 35 })}`)).toBeVisible();
});

test('load card: reminder days saved on leaving the field; below one is refused before any request', async () => {
  const { user, dialog } = await openLoad('GS-002');
  const days = dialog.getByRole('spinbutton', { name: t('finance.shipments.card.reminderLabel') });
  await user.clear(days);
  await user.type(days, '0');
  await user.tab();
  expect(await screen.findByText(t('finance.shipments.card.reminderMin'))).toBeVisible();
  expect(db.financeEvents.find((item) => item.id === 'ev-gs-002')?.shipReminderDays).toBeNull();
  await user.clear(days);
  await user.type(days, '45');
  await user.tab();
  expect(
    await screen.findByText(t('finance.shipments.card.reminderSaved', { count: 45 })),
  ).toBeVisible();
  expect(db.financeEvents.find((item) => item.id === 'ev-gs-002')?.shipReminderDays).toBe(45);
});

test('load card: the Sahib closes a load (frozen) and reopens it with a reason', async () => {
  const { user, dialog } = await openLoad('GS-002');
  await user.click(dialog.getByRole('button', { name: t('finance.shipments.card.close') }));
  const ask = within(
    await screen.findByRole('dialog', { name: t('finance.shipments.card.closeTitle') }),
  );
  await user.click(ask.getByRole('button', { name: t('finance.shipments.card.confirm') }));
  expect(
    await screen.findByText(t('finance.shipments.card.closedToast', { docNo: 'GS-002' })),
  ).toBeVisible();
  expect(db.shipmentClosures.get('ev-gs-002')?.figures.net).toBe(73_100);
  // The title carries the local closing time; the frozen prefix is enough here.
  const closedPrefix = t('finance.shipments.card.titleClosed', { when: '|' }).split('|')[0] ?? '';
  expect(await dialog.findByText((text) => text.startsWith(closedPrefix))).toBeVisible();
  expect(
    dialog.queryByRole('spinbutton', { name: t('finance.shipments.card.reminderLabel') }),
  ).toBeNull();

  await user.click(dialog.getByRole('button', { name: t('finance.shipments.card.reopen') }));
  const reopen = within(
    await screen.findByRole('dialog', { name: t('finance.shipments.card.reopenTitle') }),
  );
  const confirm = reopen.getByRole('button', { name: t('finance.shipments.card.confirm') });
  expect(confirm).toBeDisabled();
  await user.type(reopen.getByLabelText(t('finance.shipments.card.reason')), 'qaytarma');
  await user.click(confirm);
  expect(
    await screen.findByText(t('finance.shipments.card.reopened', { docNo: 'GS-002' })),
  ).toBeVisible();
  expect(db.shipmentClosures.has('ev-gs-002')).toBe(false);
  expect(await dialog.findByText(t('finance.shipments.card.title'))).toBeVisible();
});

test('load card: an incomplete cost price cannot be closed; only the Sahib closes; Baxış reads the reminder', async () => {
  const { user, dialog } = await openLoad('GS-003');
  expect(dialog.getByText(t('finance.shipments.card.productionMissing'))).toBeVisible();
  await user.click(dialog.getByRole('button', { name: t('finance.shipments.card.close') }));
  expect(await screen.findByText(t('finance.shipments.card.closeIncomplete'))).toBeVisible();
  expect(screen.queryByRole('dialog', { name: t('finance.shipments.card.closeTitle') })).toBeNull();
  cleanup();

  const accountant = await openLoad('GS-002', 'muhasib@shoomla.az');
  expect(
    accountant.dialog.queryByRole('button', { name: t('finance.shipments.card.close') }),
  ).toBeNull();
  expect(
    accountant.dialog.getByRole('spinbutton', { name: t('finance.shipments.card.reminderLabel') }),
  ).toBeEnabled();
  cleanup();

  const viewer = await openLoad('GS-002', 'baxis@shoomla.az');
  expect(
    viewer.dialog.getByRole('spinbutton', { name: t('finance.shipments.card.reminderLabel') }),
  ).toBeDisabled();
});

// Shipment costs (FINANCE_SPEC 2.6, 17q-3, AN-112 mocked).
async function openShipmentCost(docNo: string) {
  const view = await openLoad(docNo);
  await view.user.click(
    view.dialog.getByRole('button', { name: t('finance.shipments.card.addCost') }),
  );
  const drawer = within(
    await screen.findByRole('dialog', { name: t('finance.expenseForm.title') }),
  );
  return { ...view, drawer };
}

test('load card «+ Xərc əlavə et»: the Məsrəf drawer links the load, a second load splits by weight, saved out of maya', async () => {
  const { user, drawer, router } = await openShipmentCost('GS-002');
  expect(router.state.location.search).toBe('?tab=opex');
  expect(drawer.getByText(t('finance.expenseForm.shipTitle'))).toBeVisible();
  expect(drawer.getByPlaceholderText(t('finance.expenseForm.notePlaceholder'))).toHaveValue(
    t('finance.expenseForm.shipmentNote', { docNo: 'GS-002' }),
  );
  // Farm-level, no machine: no scope switch (P:5858).
  expect(drawer.queryByText(t('finance.expenseForm.scope'))).toBeNull();
  await user.type(
    drawer.getByRole('textbox', {
      name: (name) => name.startsWith(t('finance.expenseForm.amount')),
    }),
    '100',
  );
  await user.click(drawer.getByRole('button', { name: t('finance.expenseForm.pay.RETRO') }));
  await user.selectOptions(
    drawer.getByRole('combobox', { name: t('finance.expenseForm.shipAdd') }),
    'ev-gs-001',
  );
  // GS-002 2 t, GS-001 1,2 t: the backend's 62,5% / 37,5% of 100 ₼.
  expect(
    await drawer.findByText(
      t('finance.expenseForm.shipSplit', {
        split: `GS-002 — 62,5% (${money(6_250)}) · GS-001 — 37,5% (${money(3_750)})`,
      }),
    ),
  ).toBeVisible();
  const toast = savedToast();
  await waitFor(() => expect(saveButton(drawer)).toBeEnabled());
  await user.click(saveButton(drawer));
  expect(await screen.findByText(toast)).toBeVisible();
  expect(db.financeEvents[0]).toMatchObject({
    categoryId: 'fc-f1-logistics',
    amount: 10_000,
    shipmentIds: ['ev-gs-002', 'ev-gs-001'],
    lines: null,
  });
});

test('shipment cost: a load closed meanwhile refuses the save with the prototype toast (P:15848)', async () => {
  const { user, drawer } = await openShipmentCost('GS-001');
  db.shipmentClosures.set('ev-gs-001', {
    closedAt: '2026-10-30T09:00:00.000Z',
    closedByName: 'Elçin Şəfa',
    figures: {
      lines: [],
      fullCost: 0,
      fullPerKgE4: null,
      revenuePerKgE4: 0,
      net: 0,
      netPerKgE4: null,
      marginPercent: null,
    },
  });
  await user.type(
    drawer.getByRole('textbox', {
      name: (name) => name.startsWith(t('finance.expenseForm.amount')),
    }),
    '50',
  );
  await user.click(drawer.getByRole('button', { name: t('finance.expenseForm.pay.RETRO') }));
  // The fresh preview marks the chip closed; no inline alert, the save stays on (audit F2-16, P:15847).
  expect(await drawer.findByText(new RegExp(t('finance.expenseForm.shipClosedTag')))).toBeVisible();
  const written = db.financeEvents.length;
  await waitFor(() => expect(saveButton(drawer)).toBeEnabled());
  expect(drawer.queryByRole('alert')).toBeNull();
  await user.click(saveButton(drawer));
  expect(await screen.findByText(t('finance.expenseForm.shipClosed'))).toBeVisible();
  expect(db.financeEvents).toHaveLength(written);
  expect(screen.getByRole('dialog', { name: t('finance.expenseForm.title') })).toBeVisible();
  // The backend refuses it too.
  await expect(
    financeApi.createExpense({
      kind: 'EXPENSE',
      farmId: 'f1',
      businessDate: '2026-10-30',
      categoryId: 'fc-f1-logistics',
      amount: 5_000,
      payment: 'RETRO',
      shipmentIds: ['ev-gs-001'],
      clientUuid: crypto.randomUUID(),
    }),
  ).rejects.toMatchObject({ rule: 'ship-closed' });
});

// V7 Saxlama lotları (FINANCE_SPEC 2.7, 17r-1, AN-111 mocked).
test('Saxlama lotları: rows and counts are the backend figures; chips and search go to it; a row opens the lot card', async () => {
  const requests: URL[] = [];
  const onRequest = ({ request }: { request: Request }) => {
    const url = new URL(request.url);
    if (url.pathname.endsWith('/finance/storage-lots')) requests.push(url);
  };
  server.events.on('request:start', onRequest);
  try {
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(`${MODULE_PATHS.finance}?tab=storage-lots`);
    expect(await screen.findByText(t('finance.lots.count', { count: 2, open: 2 }))).toBeVisible();
    // LT-001: 300 kq of Golden at the live variety cost price (0,2845 ₼/kq net of R-07g, S3 B7; gate BG3 G-26); past
    // its 90 days.
    const old = rowOf('Quba Soyuducu MMC — kənar');
    expect(old.getByText(money(8_535))).toBeVisible();
    expect(old.getByText(formatPerKg(2_845, { unit: false }))).toBeVisible();
    expect(old.getByText(t('finance.lots.age', { count: 102 }))).toHaveClass('text-warning');
    expect(rowOf('Quba Bağı — öz').getByText(t('finance.lots.age', { count: 25 }))).toHaveClass(
      'text-muted',
    );

    await user.click(screen.getByRole('button', { name: t('finance.lots.status.CLOSED') }));
    expect(await screen.findByText(t('finance.lots.emptyFiltered'))).toBeVisible();
    expect(requests.at(-1)?.searchParams.get('status')).toBe('CLOSED');
    await user.click(screen.getByRole('button', { name: t('finance.lots.status.CLOSED') }));
    await user.type(screen.getByRole('textbox', { name: t('finance.lots.search') }), 'soyuducu');
    await waitFor(() => expect(requests.at(-1)?.searchParams.get('q')).toBe('soyuducu'));
    await waitFor(() => expect(screen.queryByText('Quba Bağı — öz')).toBeNull());

    await user.click(
      screen.getByRole('button', { name: t('finance.lots.openOf', { docNo: 'LT-001' }) }),
    );
    const card = within(await screen.findByRole('dialog', { name: 'LT-001 · Alma' }));
    expect(await card.findByText(t('finance.lots.sourceOwn'))).toBeVisible();
    expect(
      card.getByText(t('finance.lots.age', { count: 102 }) + t('finance.lots.ageOver')),
    ).toBeVisible();
    expect(card.getByText(t('finance.lots.lineOwn', { variety: 'Golden' }))).toBeVisible();
    expect(card.getAllByText(money(8_535)).length).toBeGreaterThan(0);
    expect(
      card.getByText(
        t('finance.lots.leftDetail', { sold: formatKg(0), all: formatKg(300_000) }).replaceAll(
          String.fromCharCode(160),
          ' ',
        ),
      ),
    ).toBeVisible();
  } finally {
    server.events.removeListener('request:start', onRequest);
  }
});

test('Saxlama lotları: Baxış sees no «+ Xərc əlavə et»; no lots says how they come', async () => {
  signInAs('baxis@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=storage-lots`);
  await user.click(
    await screen.findByRole('button', { name: t('finance.lots.openOf', { docNo: 'LT-002' }) }),
  );
  const card = within(await screen.findByRole('dialog', { name: 'LT-002 · Alma' }));
  expect(await card.findByText('Soyuq anbar, 2-ci kamera')).toBeVisible();
  expect(card.queryByRole('button', { name: t('finance.shipments.card.addCost') })).toBeNull();
  cleanup();

  db.storageLots = [];
  signInAs('sahib@shoomla.az');
  renderApp(`${MODULE_PATHS.finance}?tab=storage-lots`);
  expect(await screen.findByText(t('finance.lots.empty'))).toBeVisible();
});

// «Yeni saxlama lotu» (FINANCE_SPEC 2.7, 17r-2, AN-111 mocked).
async function openLotForm() {
  signInAs('sahib@shoomla.az');
  const view = renderApp(`${MODULE_PATHS.finance}?tab=storage-lots`);
  await view.user.click(
    await screen.findByRole('button', { name: t('finance.tabs.storage-lots.action') }),
  );
  const form = within(await screen.findByRole('dialog', { name: t('finance.lotForm.title') }));
  return { ...view, form };
}

test('new lot (own harvest): the free remainder from the backend, an outside place, created and opened', async () => {
  const { user, form } = await openLotForm();
  await user.selectOptions(
    await form.findByRole('combobox', { name: new RegExp(`^${t('finance.lotForm.product')}`) }),
    'Alma',
  );
  await pick(
    user,
    form.getByRole('combobox', { name: t('finance.lotForm.lineVariety', { n: 1 }) }),
    'Fuji',
  );
  await user.type(
    form.getByRole('textbox', { name: t('finance.lotForm.lineKg', { n: 1 }) }),
    '100',
  );
  expect(await form.findByText(/^sərbəst: /)).toBeVisible();
  await user.click(form.getByRole('button', { name: t('finance.lotForm.placeExternal') }));
  const save = form.getByRole('button', { name: t('finance.lotForm.save') });
  expect(save).toBeDisabled();
  await user.type(
    form.getByRole('textbox', { name: new RegExp(`^${t('finance.lotForm.externalParty')}`) }),
    'Xaçmaz Soyuducu',
  );
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  expect(await screen.findByText(t('finance.lotForm.saved', { docNo: 'LT-003' }))).toBeVisible();
  expect(await screen.findByRole('dialog', { name: 'LT-003 · Alma' })).toBeVisible();
  expect(db.storageLots[0]).toMatchObject({
    docNo: 'LT-003',
    product: 'Alma',
    lines: [{ varietyName: 'Fuji', quantityGram: 100_000, unitPrice: null }],
    location: { kind: 'EXTERNAL', partyName: 'Xaçmaz Soyuducu' },
    warnDays: 90,
    purchaseEventId: null,
  });
});

test('new lot: over the free remainder needs a reason; the same variety twice is refused', async () => {
  const { user, form } = await openLotForm();
  await user.selectOptions(
    await form.findByRole('combobox', { name: new RegExp(`^${t('finance.lotForm.product')}`) }),
    'Alma',
  );
  await pick(
    user,
    form.getByRole('combobox', { name: t('finance.lotForm.lineVariety', { n: 1 }) }),
    'Golden',
  );
  await user.type(
    form.getByRole('textbox', { name: t('finance.lotForm.lineKg', { n: 1 }) }),
    '99999',
  );
  expect(await form.findByText(t('finance.lotForm.overTitle'))).toBeVisible();
  const save = form.getByRole('button', { name: t('finance.lotForm.save') });
  expect(save).toBeDisabled();
  await user.type(
    form.getByRole('textbox', { name: t('finance.lotForm.overTitle') }),
    'keçən ildən',
  );
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(form.getByRole('button', { name: t('finance.lotForm.addLine') }));
  await pick(
    user,
    form.getByRole('combobox', { name: t('finance.lotForm.lineVariety', { n: 2 }) }),
    'Golden',
  );
  expect(form.getByText(t('finance.lotForm.duplicate'))).toBeVisible();
  expect(save).toBeDisabled();
});

test('new lot (purchase): the sum and kassa from the backend, a cash purchase record out of the cost price', async () => {
  const { user, form } = await openLotForm();
  await user.click(form.getByRole('button', { name: t('finance.lotForm.sourcePurchase') }));
  await user.selectOptions(
    await form.findByRole('combobox', { name: new RegExp(`^${t('finance.lotForm.product')}`) }),
    'Alma',
  );
  await pick(
    user,
    form.getByRole('combobox', { name: t('finance.lotForm.lineVariety', { n: 1 }) }),
    'Fuji',
  );
  await user.type(
    form.getByRole('textbox', { name: t('finance.lotForm.lineKg', { n: 1 }) }),
    '100',
  );
  await user.type(
    form.getByRole('textbox', { name: t('finance.lotForm.linePrice', { n: 1 }) }),
    '0,8',
  );
  expect(await form.findByText(/^Alış cəmi: 80 ₼ — kassadan çıxır/)).toBeVisible();
  await pick(
    user,
    form.getByRole('combobox', { name: new RegExp(`^${t('finance.lotForm.seller')}`) }),
    'Box Pak MMC',
  );
  await pick(
    user,
    form.getByRole('combobox', { name: new RegExp(`^${t('finance.lotForm.assignedBy')}`) }),
    'Elşən Quliyev',
  );
  await pick(
    user,
    form.getByRole('combobox', { name: new RegExp(`^${t('finance.lotForm.paidBy')}`) }),
    'Elşən Quliyev',
  );
  const save = form.getByRole('button', { name: t('finance.lotForm.save') });
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  expect(await screen.findByText(t('finance.lotForm.saved', { docNo: 'LT-003' }))).toBeVisible();
  const lot = db.storageLots[0];
  expect(lot).toMatchObject({ isPurchase: true, lines: [{ varietyName: 'Fuji', unitPrice: 80 }] });
  expect(db.financeEvents[0]).toMatchObject({
    categoryId: 'fc-f1-trade-goods',
    amount: 8_000,
    payment: 'PAID',
    partyId: 'pty-s-03',
    purchaseLotId: lot?.id,
  });
});

// Lot close / reopen (FINANCE_SPEC 2.7, 17r-3a, R-42, AN-111 mocked).
async function openLotCard(docNo: string, email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(`${MODULE_PATHS.finance}?tab=storage-lots`);
  await view.user.click(
    await screen.findByRole('button', { name: t('finance.lots.openOf', { docNo }) }),
  );
  const card = within(await screen.findByRole('dialog', { name: new RegExp(`^${docNo} · `) }));
  await card.findByText(t('finance.lots.sourceOwn'));
  return { ...view, card };
}

test('lot close: the remainder becomes a valued Ziyan row; reopen with a reason removes it', async () => {
  const { user, card } = await openLotCard('LT-001');
  await user.click(card.getByRole('button', { name: t('finance.lots.close') }));
  const ask = within(await screen.findByRole('dialog', { name: t('finance.lots.closeTitle') }));
  expect(
    ask.getByText(
      (text) => text.includes('Golden 300') && text.includes(money(8_535).replace(' ₼', '')),
    ),
  ).toBeVisible();
  await user.click(ask.getByRole('button', { name: t('finance.lots.close') }));
  expect(await screen.findByText(t('finance.lots.closedLeft', { docNo: 'LT-001' }))).toBeVisible();
  expect(db.storageLots.find((lot) => lot.docNo === 'LT-001')?.status).toBe('CLOSED');
  expect(db.writeOffs[0]).toMatchObject({
    // BW8j8: the backend's name (openapi `DamageCategory` PRODUCT).
    category: 'PRODUCT',
    lotId: 'lot-001',
    value: 8_535,
    quantityMilli: 300_000,
    reason: 'Lot yekunlaşdı — satılmamış qalıq',
  });

  await user.click(await card.findByRole('button', { name: t('finance.lots.reopen') }));
  const reopen = within(await screen.findByRole('dialog', { name: t('finance.lots.reopenTitle') }));
  const confirm = reopen.getByRole('button', { name: t('finance.lots.reopenConfirm') });
  expect(confirm).toBeDisabled();
  await user.type(reopen.getByLabelText(/^Səbəb/), 'gec faktura');
  await user.click(confirm);
  expect(await screen.findByText(t('finance.lots.reopened', { docNo: 'LT-001' }))).toBeVisible();
  const lot = db.storageLots.find((item) => item.docNo === 'LT-001');
  expect(lot?.status).toBe('OPEN');
  expect(lot?.reopened).toHaveLength(1);
  expect(db.writeOffs.some((item) => item.lotId === 'lot-001')).toBe(false);
});

test('lot close: only the Sahib sees the buttons', async () => {
  const { card } = await openLotCard('LT-002', 'muhasib@shoomla.az');
  expect(card.queryByRole('button', { name: t('finance.lots.close') })).toBeNull();
  expect(card.queryByRole('button', { name: t('finance.lots.reopen') })).toBeNull();
});

// Lot costs (FINANCE_SPEC 2.7, 17r-3b, AN-111 mocked).
test('lot card «+ Xərc əlavə et»: the Məsrəf drawer links the lot, a second lot splits by weight, saved out of maya', async () => {
  const { user, card, router } = await openLotCard('LT-001');
  await user.click(card.getByRole('button', { name: t('finance.shipments.card.addCost') }));
  const drawer = within(
    await screen.findByRole('dialog', { name: t('finance.expenseForm.title') }),
  );
  expect(router.state.location.search).toBe('?tab=opex');
  expect(screen.queryByRole('dialog', { name: 'LT-001 · Alma' })).toBeNull();
  expect(drawer.getByText(t('finance.expenseForm.lotTitle'))).toBeVisible();
  expect(drawer.getByPlaceholderText(t('finance.expenseForm.notePlaceholder'))).toHaveValue(
    t('finance.expenseForm.lotNote', { docNo: 'LT-001' }),
  );
  // Farm-level like a load cost: no scope switch, no second «Lota bağla» entry (P:5858, P:15651).
  expect(drawer.queryByText(t('finance.expenseForm.scope'))).toBeNull();
  expect(drawer.queryByText(t('finance.expenseForm.lotEntry'))).toBeNull();
  await user.type(
    drawer.getByRole('textbox', {
      name: (name) => name.startsWith(t('finance.expenseForm.amount')),
    }),
    '100',
  );
  await user.click(drawer.getByRole('button', { name: t('finance.expenseForm.pay.RETRO') }));
  expect(await drawer.findByText(t('finance.expenseForm.lotHint', BASE_TERMS))).toBeVisible();
  await user.selectOptions(
    drawer.getByRole('combobox', { name: t('finance.expenseForm.lotAdd') }),
    'lot-002',
  );
  // LT-001 300 kq, LT-002 1 500 kq (S3 FC4 seed): the backend's 16,7% / 83,3% of 100 ₼.
  expect(
    await drawer.findByText(
      t('finance.expenseForm.lotSplit', {
        split: `LT-001 — 16,7% (${money(1_667)}) · LT-002 — 83,3% (${money(8_333)})`,
      }),
    ),
  ).toBeVisible();
  const toast = savedToast();
  await waitFor(() => expect(saveButton(drawer)).toBeEnabled());
  await user.click(saveButton(drawer));
  expect(await screen.findByText(toast)).toBeVisible();
  expect(db.financeEvents[0]).toMatchObject({
    categoryId: 'fc-f1-logistics',
    amount: 10_000,
    lotIds: ['lot-001', 'lot-002'],
    shipmentIds: null,
    lines: null,
  });
});

test('Məsrəf drawer «Lota bağla»: picks an open lot, hides the split; a lot closed meanwhile blocks the save', async () => {
  const { user, drawer } = await openExpenseDrawer();
  const machine = () => drawer.getByLabelText(new RegExp(t('finance.expenseForm.machine')));
  await user.selectOptions(await waitFor(machine), 'mc-f1-mtz82');
  await user.click(
    drawer.getByRole('button', { name: t('finance.expenseForm.scopeSplit', BASE_TERMS) }),
  );
  await user.selectOptions(
    await drawer.findByRole('combobox', {
      name: (name) => name.startsWith(t('finance.expenseForm.lotEntry')),
    }),
    'lot-002',
  );
  // A lot cost is farm-level and no machine's: the hidden picks go (P:16560).
  expect(drawer.queryByLabelText(new RegExp(t('finance.expenseForm.machine')))).toBeNull();
  expect(drawer.getByText(t('finance.expenseForm.lotTitle'))).toBeVisible();
  expect(drawer.queryByText(t('finance.expenseForm.scope'))).toBeNull();
  expect(
    drawer.queryByRole('button', { name: t('finance.expenseForm.addLine', BASE_TERMS) }),
  ).toBeNull();
  await user.type(
    drawer.getByRole('textbox', {
      name: (name) => name.startsWith(t('finance.expenseForm.amount')),
    }),
    '40',
  );
  await user.click(drawer.getByRole('button', { name: t('finance.expenseForm.pay.RETRO') }));
  await waitFor(() => expect(saveButton(drawer)).toBeEnabled());

  const lot = db.storageLots.find((item) => item.id === 'lot-002');
  if (lot) lot.status = 'CLOSED';
  await user.type(
    drawer.getByRole('textbox', {
      name: (name) => name.startsWith(t('finance.expenseForm.amount')),
    }),
    '0',
  );
  expect(await drawer.findByRole('alert')).toHaveTextContent(t('finance.expenseForm.lotClosed'));
  expect(drawer.getByText(t('finance.expenseForm.lotBadHint'))).toBeVisible();
  expect(saveButton(drawer)).toBeDisabled();
  // The backend refuses it too, and never a lot and a load at once (R-41a).
  const body = {
    kind: 'EXPENSE' as const,
    farmId: 'f1',
    businessDate: '2026-10-30',
    categoryId: 'fc-f1-logistics',
    amount: 5_000,
    payment: 'RETRO' as const,
  };
  await expect(
    financeApi.createExpense({ ...body, lotIds: ['lot-002'], clientUuid: crypto.randomUUID() }),
  ).rejects.toMatchObject({ rule: 'lot-closed' });
  await expect(
    financeApi.createExpense({
      ...body,
      lotIds: ['lot-001'],
      shipmentIds: ['ev-gs-001'],
      clientUuid: crypto.randomUUID(),
    }),
  ).rejects.toMatchObject({ rule: 'lot-link' });

  // Without the link it is a plain expense again: the entry comes back once the farm has an open lot.
  await user.click(
    drawer.getByRole('button', {
      name: t('finance.expenseForm.shipRemoveOf', { docNo: 'LT-002' }),
    }),
  );
  expect(drawer.queryByText(t('finance.expenseForm.lotTitle'))).toBeNull();
  expect(drawer.getByText(t('finance.expenseForm.scope'))).toBeVisible();
  expect(machine()).toHaveValue('');
  expect(
    drawer.getByRole('combobox', {
      name: (name) => name.startsWith(t('finance.expenseForm.lotEntry')),
    }),
  ).toBeVisible();
});

test('F1 G-3: a record «Ödə» is capped by what the party is owed (P:9145, P:9152)', async () => {
  // Yara Azerbaijan also owes us a 200 ₼ sale: we owe 600 − 200 = 400 ₼ on the balance.
  db.financeEvents.push({
    ...db.financeEvents.find((item) => item.docNo === 'GS-002')!,
    id: 'ev-gs-099',
    docNo: 'GS-099',
    partyId: 'pty-s-02',
    amount: 20_000,
  });
  const { user } = await openExpenses();
  await user.click(
    rowOf('Yara Azerbaijan · MS-004').getByRole('button', {
      name: t('finance.payment.titleOut', { party: 'Yara Azerbaijan' }),
    }),
  );
  const dialog = within(
    await screen.findByRole('dialog', { name: 'Ödə — Yara Azerbaijan · MS-004' }),
  );
  expect(
    await dialog.findByText(
      `Qeydin qalığı: ${money(40_000)} — bu ödəniş məhz MS-004 qeydinə bağlanır; qismən ödəniş mümkündür.`,
    ),
  ).toBeVisible();
  const amount = dialog.getByRole('textbox', {
    name: (name) => name.startsWith(t('finance.payment.amount')),
  });
  await waitFor(() => expect(amount).toHaveValue('400'));
});

test('F1 G-4: a sale due today shows the date only (P:12827)', async () => {
  const sale = db.financeEvents.find((item) => item.docNo === 'GS-002')!;
  sale.dueDate = todayIso();
  const { dialog } = await openSaleDetail();
  expect(await dialog.findByText(formatDate(todayIso()), { selector: 'dd' })).toBeVisible();
  expect(dialog.queryByText(/BU GÜN ödəniş günü/)).toBeNull();
});

// BS7 item 4: paidOut − refunded − owed + opening + creditIncome = the advance; the opening is the opening record alone.
test('BS7: a supplier with our advance and an unpaid credit income names both', async () => {
  const sale = db.financeEvents.find((item) => item.docNo === 'GS-002')!;
  db.financeEvents.push({
    ...sale,
    id: 'ev-bs7',
    docNo: 'GS-907',
    partyId: 'pty-s-03',
    amount: 30_000,
  });
  db.payments.push(
    receipt({
      docNo: 'ÖD-001',
      partyId: 'pty-s-03',
      direction: 'OUT',
      amount: 200_000,
      businessDate: '2026-10-01',
      targets: [],
    }),
  );
  const { user } = await openCash();
  await user.click(
    await screen.findByRole('button', {
      name: new RegExp(`^${t('finance.balances.receivableExternal')}`),
    }),
  );
  await user.click(
    await screen.findByRole('button', {
      name: t('finance.balances.details', { party: 'Box Pak MMC' }),
    }),
  );
  const dialog = within(await screen.findByRole('dialog', { name: 'Box Pak MMC' }));
  expect(await dialog.findByText(`${money(110_000)} avans qalığı`)).toBeVisible();
  expect(nisyeLine(dialog, t('finance.partyBalance.advance.creditIncome'))).toBe(money(30_000));
  expect(dialog.queryByText(t('finance.partyBalance.advance.opening'))).toBeNull();
});

// F3 (audit M-4; map wiki/prototype/Finance Kassa Logic.md §6): a supplier holding our advance shows the advance version.
test('F3: a supplier with our advance shows how it is made up and what it covered (P:12802-12817)', async () => {
  db.payments.push(
    receipt({
      docNo: 'ÖD-001',
      partyId: 'pty-s-03',
      direction: 'OUT',
      amount: 200_000,
      businessDate: '2026-10-01',
      targets: [],
    }),
    receipt({
      docNo: 'ÖD-002',
      partyId: 'pty-s-03',
      direction: 'IN',
      amount: 10_000,
      businessDate: '2026-10-05',
      targets: [],
    }),
  );
  const { user } = await openCash();
  await user.click(
    await screen.findByRole('button', {
      name: new RegExp(`^${t('finance.balances.receivableExternal')}`),
    }),
  );
  await user.click(
    await screen.findByRole('button', {
      name: t('finance.balances.details', { party: 'Box Pak MMC' }),
    }),
  );
  const dialog = within(await screen.findByRole('dialog', { name: 'Box Pak MMC' }));
  expect(dialog.getByText('Alacaq — təchizatçıda AVANSIMIZ var · tərkibi')).toBeVisible();
  expect(await dialog.findByText(`${money(70_000)} avans qalığı`)).toBeVisible();
  expect(nisyeLine(dialog, 'Tərəf')).toBe('Box Pak MMC · Təchizatçı');
  expect(nisyeLine(dialog, 'Bağ / kassa')).toBe('Quba Bağı kassası');
  expect(nisyeLine(dialog, 'Verdiyimiz ödənişlər')).toBe(`${money(200_000)} — 1 qəbz`);
  expect(nisyeLine(dialog, 'Geri aldığımız')).toBe(`− ${money(10_000)} — 1 qəbz`);
  expect(nisyeLine(dialog, 'Nisyə alışlar (avansdan çıxılıb)')).toBe(
    `− ${money(120_000)} — 1 qeyd`,
  );
  expect(nisyeLine(dialog, 'QALAN AVANS — bizim pulumuz tərəfdə')).toBe(money(70_000));
  expect(nisyeLine(dialog, 'Son hərəkət')).toBe('05.10.2026');
  expect(dialog.queryByText('Müştəri')).toBeNull();
  expect(dialog.getByText('NİSYƏ ALIŞLAR — AVANSDAN ÇIXILAN')).toBeVisible();
  const row = dialog.getByRole('button', { name: /^MS-002 · 15\.09\.2026/ });
  expect(within(row).getByText(/ · avansdan örtülüb ✓$/)).toBeVisible();
  expect(within(row).getByText(money(120_000))).toBeVisible();
  expect(
    dialog.getByText(/^Təchizatçıya borcdan ÇOX ödəmişik — fərq bizim avansımızdır \(Alacaq\)\./),
  ).toBeVisible();
  await user.click(row);
  expect(await screen.findByRole('dialog', { name: /^MS-002 · / })).toBeVisible();
  expect(screen.queryByRole('dialog', { name: 'Box Pak MMC' })).toBeNull();
});

test('F3 G-1: a worker category we overpaid lists its wage records, covered by the advance (P:12805-12816)', async () => {
  const wage = db.workEntries.find(
    (entry) =>
      entry.farmId === 'f1' && entry.wageStatus === 'PAYABLE' && (entry.wageShare ?? 0) > 0,
  );
  const categoryId = wage?.crew[0]?.categoryId;
  if (!wage || !categoryId) throw new Error('no payable wage in the seed');
  const owed = db.workEntries
    .filter(
      (entry) =>
        entry.farmId === 'f1' &&
        entry.wageStatus === 'PAYABLE' &&
        (entry.wageShare ?? 0) > 0 &&
        entry.crew[0]?.categoryId === categoryId,
    )
    .reduce((sum, entry) => sum + (entry.wageShare ?? 0), 0);
  db.payments.push(
    receipt({
      docNo: 'ÖD-001',
      partyId: categoryId,
      partyKind: 'WAGE',
      direction: 'OUT',
      amount: owed + 50_000,
      businessDate: todayIso(),
      targets: [],
    }),
  );
  const name = WORKER_CATEGORIES.find((item) => item.id === categoryId)?.name ?? '';
  const { user } = await openCash();
  await user.click(
    await screen.findByRole('button', {
      name: new RegExp(`^${t('finance.balances.receivableExternal')}`),
    }),
  );
  await user.click(
    await screen.findByRole('button', { name: t('finance.balances.details', { party: name }) }),
  );
  const dialog = within(await screen.findByRole('dialog', { name }));
  expect(await dialog.findByText(`${money(50_000)} avans qalığı`)).toBeVisible();
  expect(nisyeLine(dialog, 'Nisyə alışlar (avansdan çıxılıb)')).toMatch(/^− .+ — \d+ qeyd$/);
  expect(dialog.queryByText('Açılış qalığı')).toBeNull();
  expect(dialog.getAllByText('Əmək · avansdan örtülüb ✓').length).toBeGreaterThan(0);
  // Gate F3 G-4b: the wage row is named by its finance record and opens it (P:12807, P:12814).
  const docNo = wage.wageDocNo ?? wage.docNo;
  const row = dialog.getByRole('button', { name: new RegExp(`^${docNo} · `) });
  await user.click(row);
  expect(await screen.findByRole('dialog', { name: new RegExp(`^${docNo} · `) })).toBeVisible();
});

test('F3 G-6: a set-up wage booked as Sərmayə shows its own category in the advance row (P:12807 `r.cat`)', async () => {
  const wage = db.workEntries.find(
    (entry) =>
      entry.farmId === 'f1' && entry.wageStatus === 'PAYABLE' && (entry.wageShare ?? 0) > 0,
  )!;
  wage.isCapex = true;
  const categoryId = wage.crew[0]!.categoryId;
  const owed = db.workEntries
    .filter(
      (entry) =>
        entry.farmId === 'f1' &&
        entry.wageStatus === 'PAYABLE' &&
        (entry.wageShare ?? 0) > 0 &&
        entry.crew[0]?.categoryId === categoryId,
    )
    .reduce((sum, entry) => sum + (entry.wageShare ?? 0), 0);
  db.payments.push(
    receipt({
      docNo: 'ÖD-001',
      partyId: categoryId,
      partyKind: 'WAGE',
      direction: 'OUT',
      amount: owed + 50_000,
      businessDate: todayIso(),
      targets: [],
    }),
  );
  const name = WORKER_CATEGORIES.find((item) => item.id === categoryId)?.name ?? '';
  const { user } = await openCash();
  await user.click(
    await screen.findByRole('button', {
      name: new RegExp(`^${t('finance.balances.receivableExternal')}`),
    }),
  );
  await user.click(
    await screen.findByRole('button', { name: t('finance.balances.details', { party: name }) }),
  );
  const dialog = within(await screen.findByRole('dialog', { name }));
  expect(
    await dialog.findByText('Bağ salınma işçiliyi — podratçı · avansdan örtülüb ✓'),
  ).toBeVisible();
});

test('F3 G-4b: a credit purchase covered by the advance names its material (P:12808)', async () => {
  // AgroKimya MMC owes 6 400 ₼ (MA-002 Topaz among it); 7 000 ₼ paid leaves our 600 ₼ advance.
  db.payments.push(
    receipt({
      docNo: 'ÖD-001',
      partyId: 'pty-s-01',
      direction: 'OUT',
      amount: 700_000,
      businessDate: '2026-10-20',
      targets: [],
    }),
  );
  const { user } = await openCash();
  await user.click(
    await screen.findByRole('button', {
      name: new RegExp(`^${t('finance.balances.receivableExternal')}`),
    }),
  );
  await user.click(
    await screen.findByRole('button', {
      name: t('finance.balances.details', { party: 'AgroKimya MMC' }),
    }),
  );
  const dialog = within(await screen.findByRole('dialog', { name: 'AgroKimya MMC' }));
  expect(await dialog.findByText(`${money(60_000)} avans qalığı`)).toBeVisible();
  const row = dialog.getByRole('button', { name: /^MA-002 · 05\.10\.2026/ });
  expect(within(row).getByText('Topaz 100 EC · avansdan örtülüb ✓')).toBeVisible();
});

test('F3 G-4: an opening debt shows as «Açılış qalığı» in the advance make-up (P:12810)', async () => {
  db.partyOpenings.push({
    partyId: 'pty-s-03',
    farmId: 'f1',
    amount: -30_000,
    businessDate: '2026-01-01',
  });
  db.payments.push(
    receipt({
      docNo: 'ÖD-001',
      partyId: 'pty-s-03',
      direction: 'OUT',
      amount: 200_000,
      businessDate: '2026-10-01',
      targets: [],
    }),
  );
  const { user } = await openCash();
  await user.click(
    await screen.findByRole('button', {
      name: new RegExp(`^${t('finance.balances.receivableExternal')}`),
    }),
  );
  await user.click(
    await screen.findByRole('button', {
      name: t('finance.balances.details', { party: 'Box Pak MMC' }),
    }),
  );
  const dialog = within(await screen.findByRole('dialog', { name: 'Box Pak MMC' }));
  expect(await dialog.findByText(`${money(50_000)} avans qalığı`)).toBeVisible();
  expect(nisyeLine(dialog, 'Açılış qalığı')).toBe(money(-30_000));
  expect(dialog.queryByText('Geri aldığımız')).toBeNull();
});

test('F3 G-2: under our advance every owed record reads «avansdan örtülüb ✓» (`_debtAlloc`, P:9100-9109)', async () => {
  // They owe us an opening 400 ₼; we paid 1 000 ₼ on the 1 200 ₼ MS-002: the balance is our 200 ₼ advance, and FIFO
  // left 200 ₼ of MS-002 open (the opening took the rest), yet the prototype's pool covers it whole.
  db.partyOpenings.push({
    partyId: 'pty-s-03',
    farmId: 'f1',
    amount: 40_000,
    businessDate: '2026-01-01',
  });
  db.payments.push(
    receipt({
      docNo: 'ÖD-001',
      partyId: 'pty-s-03',
      direction: 'OUT',
      amount: 100_000,
      businessDate: '2026-10-01',
      targets: [],
    }),
  );
  const { user } = await openCash();
  await user.click(
    await screen.findByRole('button', {
      name: new RegExp(`^${t('finance.balances.receivableExternal')}`),
    }),
  );
  await user.click(
    await screen.findByRole('button', {
      name: t('finance.balances.details', { party: 'Box Pak MMC' }),
    }),
  );
  const dialog = within(await screen.findByRole('dialog', { name: 'Box Pak MMC' }));
  expect(await dialog.findByText(`${money(20_000)} avans qalığı`)).toBeVisible();
  expect(dialog.getByText(/ · avansdan örtülüb ✓$/)).toBeVisible();
});

// Y-4 (audit; map wiki/prototype/Finance Maya Logic.md §2, §6): the «yığım yoxdur» chip and note mark a kvartal with no
// sort rows and a cost (`poolOnly`, P:12180, P:12210), not any kvartal without harvest.
test('Y-4: «yığım yoxdur» only for a kvartal without sort rows that has a cost (P:12180, P:12186, P:12210)', async () => {
  const poolOnly = mayaAnswer.parcels.at(-1)!;
  const parcels = [
    { ...poolOnly, parcelId: 'y4-a', name: 'Kvartal A' },
    // A sort row with a targeted cost but no harvest yet: no chip.
    {
      ...poolOnly,
      parcelId: 'y4-b',
      name: 'Kvartal B',
      varieties: [
        {
          id: 'v-b',
          name: 'Golden',
          harvestGram: 0,
          direct: 3_000,
          share: 0,
          total: 3_000,
          costPerKgE4: null,
        },
      ],
    },
    // No sort rows and no cost: no chip.
    { ...poolOnly, parcelId: 'y4-c', name: 'Kvartal C', cost: 0 },
    // Gate Y-4 G-1: sortless harvest, no sort rows, a cost: `poolOnly` wins the chip, both notes show (P:12180, P:12210).
    { ...poolOnly, parcelId: 'y4-d', name: 'Kvartal D', unassignedHarvestGram: 25_000 },
  ];
  server.use(...mayaHandlers({ ...mayaAnswer, parcels }));
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=cost-price`);
  await screen.findByText(t('finance.maya.title'));
  // The row button is an overlay; the chip sits in its row.
  const rowOfKv = (name: string) => screen.getByRole('button', { name }).parentElement!;
  await screen.findByRole('button', { name: 'Kvartal A' });
  expect(within(rowOfKv('Kvartal A')).getByText(t('finance.maya.chipNoHarvest'))).toBeVisible();
  expect(within(rowOfKv('Kvartal B')).queryByText(t('finance.maya.chipNoHarvest'))).toBeNull();
  expect(within(rowOfKv('Kvartal C')).queryByText(t('finance.maya.chipNoHarvest'))).toBeNull();
  expect(within(rowOfKv('Kvartal D')).getByText(t('finance.maya.chipNoHarvest'))).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Kvartal D' }));
  expect(screen.getByText(t('finance.maya.noHarvestNote', BASE_TERMS))).toBeVisible();
  expect(screen.getByText(new RegExp(`^Diqqət: `))).toBeVisible();
});

// Maya kvartal cells in whole manat (prototype `fmt(Math.round(x))`, P:12178, P:12207; Y-4 gate G-4).
test('Maya: kvartal, fruit and attention money in whole manat; «Cəmi» carries the R-07g part (P:12178-12179, P:12207, P:12264, P:12191, P:1660)', async () => {
  const kv1 = mayaAnswer.parcels[0]!;
  const answer = {
    ...mayaAnswer,
    attention: {
      ...mayaAnswer.attention,
      young: { cost: 131_115, parcels: [] },
      noHarvest: { amount: 50_049, parcels: ['Alma bağı · Kvartal 2'] },
    },
    parcels: [
      {
        ...kv1,
        // Net of the carry-out like the sort total (P:12179): 371,05 − 41,50.
        cost: 32_955,
        varieties: [{ ...kv1.varieties[0]!, total: 32_955, deferred: 4_150 }],
      },
      ...mayaAnswer.parcels.slice(1),
    ],
  };
  server.use(...mayaHandlers(answer));
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=cost-price`);
  await screen.findByText(t('finance.maya.title'));
  const kv = screen.getByRole('button', { name: 'Alma bağı · Kvartal 1' }).parentElement!;
  expect(within(kv).getByText('330 ₼')).toBeVisible();
  // The fruit card cost (P:12264): 1 171,38 ₼ → «1 171 ₼».
  expect(screen.getAllByText('1 171 ₼').length).toBeGreaterThan(0);
  // Attention amounts (P:12191-12194).
  await user.click(
    screen.getByRole('button', { name: new RegExp(`${t('finance.maya.attention.show')}$`) }),
  );
  expect(screen.getByText(/1 311 ₼/)).toBeVisible();
  expect(screen.getByText(/500 ₼/)).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Alma bağı · Kvartal 1' }));
  expect(screen.getByText('71 ₼')).toBeVisible();
  expect(screen.getAllByText('300 ₼').length).toBeGreaterThan(0);
  // Gate G-1, G-2: «Cəmi» net of the carried part, 600 / ink (P:1660, P:12179).
  const total = screen.getByText('330 ₼ · −42 ₼ növbəti sezona');
  expect(total).toHaveClass('font-semibold', 'text-ink');
});

// Crew «Ödə» breakdown (F3 gate G-9; map wiki/prototype/Finance Payment Logic.md §2): a wage line is named by its
// finance record and «{category} · {note}», the note «Avto — {Sİ} {task} ({kvartal})» (P:15192, P:16016-16044).
test('crew «Ödə»: a wage line reads «{MS} · Əmək · Avto — Sİ-n task (kvartal)», piece part, note cut at 64 (P:15192, P:16027)', async () => {
  // Gate G-4: a seed wage line has its record (Sİ-001 → MS-021, like every wage in the prototype).
  // Gate G-1, G-2: a piece line adds « · işə görə: …» to the note, the note is cut at 64.
  const piece = db.workEntries.find((entry) => entry.docNo === 'Sİ-002')!;
  Object.assign(piece, {
    payMode: 'PIECE',
    pieceRate: 10,
    pieceUnit: 'TREE',
    piece: { mode: 'CREW', payQuantityMilli: 1_050_000, rows: [], rowRanges: null },
  });
  const { user } = await openCash();
  await user.click(
    await screen.findByRole('button', {
      name: new RegExp(`^${t('finance.balances.payableExternal')}`),
    }),
  );
  await user.click(
    await screen.findByRole('button', {
      name: t('finance.payment.titleOut', { party: 'Həmyəlidən gələnlər' }),
    }),
  );
  const dialog = within(await screen.findByRole('dialog'));
  const first = (await dialog.findByText('MS-021')).closest('li')!;
  expect(
    within(first).getByText('Əmək · Avto — Sİ-001 Budama (Şaftalı bağı · 1-ci kvartal)'),
  ).toBeVisible();
  const note = 'Avto — Sİ-002 Budama (Şaftalı bağı · 1-ci kvartal) · işə görə: 1050 ağac × 0,1 ₼';
  const second = dialog.getByText('MS-022').closest('li')!;
  expect(within(second).getByText(`Əmək · ${note.slice(0, 64)}`)).toBeVisible();
});

test('Məsrəf: a wage row reads like the prototype list «{kvartal}: {fmt} · hədəf · cərgə · qeyd: Avto — …» (P:8216-8222, P:15191)', async () => {
  // Round 2 R2-1: the kvartal as «1-ci kvartal» (kvNameOf P:8216) and the amount in `fmt`; R2-2: the one target sort
  // and the rows of the line.
  const golden = db.workEntries.find((entry) => entry.docNo === 'Sİ-001')!;
  Object.assign(golden, { varietyIds: ['var-f1-golden'], rowRanges: [{ fromRow: 46, toRow: 50 }] });
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const empty = { q: '', from: '', to: '', parcelId: '', categoryId: '', state: '' } as never;
  const rows = await expensesOf('f1', 'EXPENSE', 'ALL', empty, 50);
  const wage = rows.items.find((item) => item.docNo === 'MS-021');
  expect(wage?.description).toBe(
    'Şaftalı bağı · 1-ci kvartal: 50\u00a0₼ · hədəf: Golden · cərgə 46-50 · qeyd: Avto — Sİ-001 Budama (Şaftalı bağı · 1-ci kvartal)',
  );
});

test('Sərmayə: a set-up wage row reads «{party} · {note} · {kvartal} · {SR}» (P:8237, P:15190)', async () => {
  // Round 2 R2-5: the Sərmayə path.
  const entry = db.workEntries.find((item) => item.docNo === 'Sİ-001')!;
  Object.assign(entry, { isCapex: true, wageDocNo: 'SR-050' });
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const empty = { q: '', from: '', to: '', parcelId: '', categoryId: '', state: '' } as never;
  const rows = await expensesOf('f1', 'CAPEX', 'ALL', empty, 50);
  const wage = rows.items.find((item) => item.docNo === 'SR-050');
  expect(wage?.description).toBe(
    'Həmyəlidən gələnlər · Avto — Sİ-001 Budama (Şaftalı bağı · 1-ci kvartal) · Şaftalı bağı · 1-ci kvartal · SR-050',
  );
});

test('crew «Ödə»: a per-worker piece note and the exact tree bracket counts each row once (P:15185, P:14965-14977)', async () => {
  // Round 2 R2-5 / R2-3: «{name} {qty}×{rate}={amount}» per worker; rows «1-2 2-3» are 3 rows.
  const each = db.workEntries.find((entry) => entry.docNo === 'Sİ-001')!;
  Object.assign(each, {
    payMode: 'PIECE',
    pieceRate: 20,
    pieceUnit: 'WORK',
    piece: {
      mode: 'EACH',
      payQuantityMilli: 0,
      rows: [{ name: 'Rauf Hüseynov', quantityMilli: 1_200_000, amount: 24_000 }],
      rowRanges: null,
    },
  });
  const crew = db.workEntries.find((entry) => entry.docNo === 'Sİ-002')!;
  Object.assign(crew, {
    payMode: 'PIECE',
    pieceRate: 20,
    pieceUnit: 'TREE',
    piece: {
      mode: 'CREW',
      payQuantityMilli: 210_000,
      rows: [],
      rowRanges: [
        { fromRow: 1, toRow: 2 },
        { fromRow: 2, toRow: 3 },
      ],
    },
  });
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const empty = { q: '', from: '', to: '', parcelId: '', categoryId: '', state: '' } as never;
  const rows = await expensesOf('f1', 'EXPENSE', 'ALL', empty, 50);
  expect(rows.items.find((item) => item.docNo === 'MS-021')?.description).toContain(
    'qeyd: Avto — Sİ-001 Budama (Şaftalı bağı · 1-ci kvartal) · işə görə: Rauf Hüseynov 1200×0,2=240',
  );
  expect(rows.items.find((item) => item.docNo === 'MS-022')?.description).toContain(
    '· işə görə: 210 ağac × 0,2 ₼ (3 cərgədə 210 ağac (dəqiq))',
  );
});

test('a manual Məsrəf number never repeats a wage record number (P:8213, P:15196-15197)', () => {
  // Round 2 R2-4: one series per kind over the finance records and the wage / driver docs.
  const wageDocs = db.workEntries.map((entry) => entry.wageDocNo).filter(Boolean);
  expect(wageDocs).toContain('MS-021');
  expect(wageDocs).not.toContain(nextFinanceDocNo('MS'));
  expect(db.financeEvents.map((event) => event.docNo)).not.toContain(nextFinanceDocNo('MS'));
});

test('Maya Xərc-izahat: the automatic wage records are in the cost price «Əmək (avto — iş haqqı)» (crew-pay gate R2-6, P:12563-12575)', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const none = { parcelId: '', varietyId: '', type: '', q: '', categoryId: '' } as const;
  const explain = await explainRecords('f1', none);
  // Their share falls only on kvartals with a harvest, like every record (P:12563-12575).
  const wages = explain.records.filter((record) => record.description === 'Əmək (avto — iş haqqı)');
  expect(wages.length).toBeGreaterThan(0);
  const docs = db.workEntries.flatMap((entry) => [entry.wageDocNo, entry.driverPay?.financeDocNo]);
  expect(wages.every((record) => docs.includes(record.docNo))).toBe(true);
});

test('Maya wage rows round 1: party, persons, crew lines, search, a yarımçıq line, the sort split by trees (gate G-1..G-6)', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const none = { parcelId: '', varietyId: '', type: '', q: '', categoryId: '' } as const;
  const wageOf = (records: Awaited<ReturnType<typeof explainRecords>>['records']) =>
    records.filter((record) => record.description === 'Əmək (avto — iş haqqı)');
  // G-5: a yarımçıq (PARTIAL) line books its wage too (P:15238, P:8209).
  // A line with a wage row in the explain that is not itself a harvest (its kvartal keeps its harvest weight).
  const before = wageOf((await explainRecords('f1', none)).records);
  const partial = db.workEntries.find(
    (entry) =>
      entry.harvest.length === 0 &&
      entry.crew.length > 0 &&
      before.some((record) => record.docNo === entry.wageDocNo),
  )!;
  partial.status = 'PARTIAL';
  const explain = await explainRecords('f1', none);
  const rows = wageOf(explain.records);
  const row = rows.find((record) => record.docNo === partial.wageDocNo)!;
  expect(row).toBeDefined();
  // G-1, R2-3: the crew as the party «{A}[ + {B} · ]{n} nəfər» (P:14185, P:15190).
  const names = [
    ...new Set(
      partial.crew.map(
        (line) => WORKER_CATEGORIES.find((item) => item.id === line.categoryId)!.name,
      ),
    ),
  ];
  const total =
    partial.crew.reduce((sum, line) => sum + line.headcount, 0) + partial.staffIds.length;
  const crewText =
    names.length <= 1
      ? `${names[0] ?? 'İşçi'} ${String(total)} nəfər`
      : `${names.join(' + ')} · ${String(total)} nəfər`;
  expect(row.partyName).toBe(crewText);
  // G-2: «verən / ödəyən» from the line (P:15189).
  expect(row.assignedByName).not.toBeNull();
  // G-3: the crew lines «{who} — {n} nəfər × {rate} ₼/gün = {sum} ₼» (P:12547).
  const first = partial.crew[0]!;
  expect(row.lines[0]?.crew[0]).toBe(
    `${WORKER_CATEGORIES.find((item) => item.id === first.categoryId)!.name} — ${String(first.headcount)} nəfər × ${String((first.rate ?? 0) / 100)} ₼/gün = ${String((first.headcount * (first.rate ?? 0)) / 100)} ₼`,
  );
  // G-4: the search reads the description and the party too (P:12614).
  const found = await explainRecords('f1', { ...none, q: 'avto' });
  expect(wageOf(found.records).length).toBe(rows.length);
});

test('Maya wage rows round 1: several sorts split by the kvartal trees, each targeted (gate G-6, P:15191, P:7624)', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const entry = db.workEntries.find(
    (item) => item.status === 'COMPLETED' && item.wageDocNo && item.harvest.length > 0,
  )!;
  const sorts = [
    ...new Set(
      db.plantings.filter((item) => item.parcelId === entry.parcelId).map((item) => item.varietyId),
    ),
  ];
  expect(sorts.length).toBeGreaterThan(1);
  entry.varietyIds = sorts.slice(0, 2);
  const none = { parcelId: '', varietyId: '', type: '', q: '', categoryId: '' } as const;
  const explain = await explainRecords('f1', none);
  const row = explain.records.find((record) => record.docNo === entry.wageDocNo)!;
  expect(row.lines.length).toBe(2);
  expect(row.lines.every((line) => line.type === 'TARGETED')).toBe(true);
});

test('Maya wage rows closeout: the driver record of a Sərmayə line, its row fields, a crew of several categories (gate R2-1..R2-4)', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const none = { parcelId: '', varietyId: '', type: '', q: '', categoryId: '' } as const;
  const driven = db.workEntries.find((entry) => (entry.driverPay?.amount ?? 0) > 0)!;
  // R2-1: «Sərmayə» changes only the crew record; the driver's pay stays a Məsrəf in the maya (P:15196-15200).
  driven.isCapex = true;
  const explain = await explainRecords('f1', none);
  const driver = explain.records.find((record) => record.docNo === driven.driverPay!.financeDocNo)!;
  expect(driver).toBeDefined();
  // R2-2: «Tam qeydə bax» opens the driver-pay record (its row id; wage detail gate G-6).
  expect(driver.eventId).toBe(`${driven.id}-driver`);
  // R2-4: «verən» and the line's crew (P:15198, P:12565).
  expect(driver.lines[0]?.crew.length).toBe(driven.crew.length + (driven.staffIds.length ? 1 : 0));
  // R2-3: a crew of several categories «{A} + {B} · {n} nəfər» (P:14185).
  const mixed = db.workEntries.find((entry) => entry.docNo === 'Sİ-009')!;
  const row = explain.records.find((record) => record.docNo === mixed.wageDocNo);
  if (row) expect(row.partyName).toBe('Həmyəlidən gələnlər + Göylərdən · 5 nəfər');
  const party = await explainRecords('f1', { ...none, q: 'Göylərdən · 5' });
  expect(party.records.some((record) => record.docNo === mixed.wageDocNo)).toBe(true);
});

test('Q67 c: a wage record party names the monthly staff after the crews (owner 2026-11-08, P:14185)', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const mixed = db.workEntries.find((entry) => entry.docNo === 'Sİ-009')!;
  mixed.staffIds = ['emp-f1-1', 'emp-f1-2'];
  const party = 'Həmyəlidən gələnlər + Göylərdən + Elşən Quliyev + Rauf Hüseynov · 7 nəfər';
  const empty = { q: '', from: '', to: '', parcelId: '', categoryId: '', state: '' } as never;
  const rows = await expensesOf('f1', 'EXPENSE', 'ALL', empty, 100);
  expect(rows.items.find((item) => item.docNo === mixed.wageDocNo)?.partyName).toBe(party);
  const none = { parcelId: '', varietyId: '', type: '', q: '', categoryId: '' } as const;
  const explain = await explainRecords('f1', none);
  expect(explain.records.find((record) => record.docNo === mixed.wageDocNo)?.partyName).toBe(party);
  // The Maya search finds the line by a staff name.
  const found = await explainRecords('f1', { ...none, q: 'Rauf' });
  expect(found.records.some((record) => record.docNo === mixed.wageDocNo)).toBe(true);
  // A staff id with no employee is left out of the names, still counted.
  mixed.staffIds = ['emp-f1-1', 'emp-gone'];
  const counted = await expensesOf('f1', 'EXPENSE', 'ALL', empty, 100);
  expect(counted.items.find((item) => item.docNo === mixed.wageDocNo)?.partyName).toBe(
    'Həmyəlidən gələnlər + Göylərdən + Elşən Quliyev · 7 nəfər',
  );
});

test('Məsrəf: the driver-pay record is a row with its note, and a crew wage names its crew (wage detail gate G-6, P:15196-15200, P:14185)', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const empty = { q: '', from: '', to: '', parcelId: '', categoryId: '', state: '' } as never;
  const rows = await expensesOf('f1', 'EXPENSE', 'ALL', empty, 100);
  const entry = db.workEntries.find((item) => item.docNo === 'Sİ-007')!;
  const driver = rows.items.find((item) => item.docNo === 'MS-060');
  expect(driver?.partyName).toBe(entry.driverName);
  expect(driver?.description?.replaceAll(String.fromCharCode(160), ' ')).toBe(
    'Alma bağı · 1-ci kvartal: 52 ₼ · qeyd: Avto — sürücü haqqı: 6.5 motor-saat × 8 ₼/saat · Sİ-007 (Məhsul yığımı)',
  );
  // Its record detail: the note, the date block, the line's crew.
  const detail = await financeApi.expenseDetail(driver!.id, 'f1');
  expect(detail.note).toBe(
    'Avto — sürücü haqqı: 6.5 motor-saat × 8 ₼/saat · Sİ-007 (Məhsul yığımı)',
  );
  expect(detail.dateFix).not.toBeNull();
  expect(detail.workers?.length).toBeGreaterThan(0);
  // The Maya row links to it.
  const none = { parcelId: '', varietyId: '', type: '', q: '', categoryId: '' } as const;
  const explain = await explainRecords('f1', none);
  expect(explain.records.find((record) => record.docNo === 'MS-060')?.eventId).toBe(driver!.id);
  // A crew of two categories (P:14185).
  const mixed = db.workEntries.find((item) => item.docNo === 'Sİ-009')!;
  expect(rows.items.find((item) => item.docNo === mixed.wageDocNo)?.partyName).toBe(
    'Həmyəlidən gələnlər + Göylərdən · 5 nəfər',
  );
});

test('driver-pay record round 1: owed, its own number, the assigner, the rows, the author (gate G-1..G-5, P:15196-15200)', async () => {
  signInAs('menecer@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const empty = { q: '', from: '', to: '', parcelId: '', categoryId: '', state: '' } as never;
  // G-1: the seed driver record is owed («veriləcək», P:15199 `paid:false`).
  let rows = await expensesOf('f1', 'EXPENSE', 'ALL', empty, 100);
  const seed = rows.items.find((item) => item.docNo === 'MS-060')!;
  expect(seed.state).toBe('OWED');
  expect(seed.remaining).toBe(5_200);
  // A line with a crew wage and a driver, rows 1-5, completed by the Menecer with an assigner picked.
  const line = db.workEntries.find((item) => item.docNo === 'Sİ-011')!;
  Object.assign(line, {
    rowRanges: [{ fromRow: 1, toRow: 5 }],
    varietyIds: [],
    machine: { machineId: 'mc-f1-mtz82', hoursMilli: 0, driverId: 'emp-f1-3' },
  });
  await fieldWorkApi.complete(line.id, {
    farmId: 'f1',
    actualMilli: 5_000,
    belowNormReason: 'yağış düşdü',
    attendeeIds: [],
    wageStatus: 'PAYABLE',
    assignedById: 'emp-f1-2',
    machineHoursMilli: 2_000,
  } as never);
  const done = db.workEntries.find((item) => item.id === line.id)!;
  rows = await expensesOf('f1', 'EXPENSE', 'ALL', empty, 100);
  const crew = rows.items.find((item) => item.id === line.id)!;
  const driver = rows.items.find((item) => item.id === `${line.id}-driver`);
  if (driver) {
    // G-2: two records, two numbers.
    expect(driver.docNo).not.toBe(crew.docNo);
    // G-4: the rows of the line on the driver record too.
    expect(driver.description).toContain('cərgə 1-5');
    // G-5: the author of a driver record is who completed the line.
    expect((await financeApi.expenseDetail(driver.id, 'f1')).createdByName).toBe('Tural Quliyev');
  }
  expect(done.driverPay?.financeDocNo ?? null).not.toBeNull();
  // G-3: «Tapşırıq verən» is the assigner picked at completion, not the line's responsible person.
  expect(crew.assignedByName).toBe('Rauf Hüseynov');
});

test('driver-pay record closeout: the current user picked as «Ödəyən» keeps the name (gate G-9, P:15198, P:15408-15416)', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const line = db.workEntries.find((item) => item.docNo === 'Sİ-011')!;
  await fieldWorkApi.complete(line.id, {
    farmId: 'f1',
    actualMilli: 5_000,
    belowNormReason: 'yağış düşdü',
    attendeeIds: [],
    wageStatus: 'PAID',
    // Who ordered the work is an employee, never a system user (422 3.10.5-fk).
    assignedById: 'emp-f1-2',
    paidById: 'u-owner',
    machineHoursMilli: 2_000,
  } as never);
  const empty = { q: '', from: '', to: '', parcelId: '', categoryId: '', state: '' } as never;
  const rows = await expensesOf('f1', 'EXPENSE', 'ALL', empty, 100);
  const crew = rows.items.find((item) => item.id === line.id)!;
  expect(crew.assignedByName).toBe('Rauf Hüseynov');
  expect(crew.paidByName).toBe('Elçin Şəfa');
});

test('Maya Xərc-izahat: a monthly salary record reads «{cat} (maaş)» (Maya wage gate G-12, P:12563-12565)', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const base = db.financeEvents.find((item) => item.docNo === 'MS-002')!;
  db.financeEvents.push({
    ...base,
    id: 'ev-mw-900',
    docNo: 'MW-900',
    categoryId: 'fc-f1-labour',
    partyId: 'emp-f1-1',
    lines: null,
    amount: 50_000,
    shipmentIds: null,
    lotIds: null,
    purchaseLotId: null,
    status: 'CONFIRMED',
    businessDate: '2026-10-15',
  });
  const none = { parcelId: '', varietyId: '', type: '', q: '', categoryId: '' } as const;
  const explain = await explainRecords('f1', none);
  expect(explain.records.find((record) => record.docNo === 'MW-900')?.description).toBe(
    'Əmək (maaş)',
  );
});
