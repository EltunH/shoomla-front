import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { createSessionBridge } from '@/features/auth';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { financeApi } from '@/features/finance/api/financeApi';
import { materialsApi } from '@/features/materials/api/materialsApi';
import { db } from '@/mocks/db';
import { FARM_SETTINGS } from '@/mocks/fixtures';
import { ok } from '@/mocks/respond';
import { configureApiAuth } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatKg, formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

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
  expect(screen.getByText(t('finance.tabs.income.subtitle'))).toBeVisible();
  expect(tabButton(t('finance.tabs.income.label'))).toHaveAttribute('aria-pressed', 'true');
  for (const id of ['opex', 'cash', 'cost-price'] as const) {
    expect(tabButton(t(`finance.tabs.${id}.label`))).toBeVisible();
  }
  expect(strip().queryByRole('button', { name: t('finance.tabs.capex.label') })).toBeNull();
  // Forms come with their sub-phases: the header primary is shown «tezliklə».
  expect(screen.getByRole('button', { name: t('finance.tabs.income.action') })).toBeDisabled();

  await user.click(tabButton(t('finance.more')));
  await user.click(tabButton(t('finance.tabs.capex.label')));
  expect(router.state.location.search).toBe('?tab=capex');
  expect(screen.getByText(t('finance.tabs.capex.subtitle'))).toBeVisible();
  // The active hidden tab stays in the row after «Daha çox» closes (P:16746).
  expect(tabButton(t('finance.tabs.capex.label'))).toHaveAttribute('aria-pressed', 'true');
  expect(strip().queryByRole('button', { name: t('finance.tabs.shipments.label') })).toBeNull();
  expect(tabButton(t('finance.more'))).toHaveAttribute('aria-expanded', 'false');

  // Ziyan has no subtitle and no header primary in the prototype's maps.
  await user.click(tabButton(t('finance.more')));
  await user.click(tabButton(t('finance.tabs.write-offs.label')));
  expect(router.state.location.search).toBe('?tab=write-offs');
  expect(screen.getByText(t('finance.notBuilt'))).toBeVisible();
  expect(screen.queryByText(t('finance.tabs.capex.subtitle'))).toBeNull();
  // Only «İxrac» in the header: no sub-tab's primary.
  for (const id of ['income', 'opex', 'cash', 'capex', 'shipments', 'storage-lots'] as const) {
    expect(screen.queryByRole('button', { name: t(`finance.tabs.${id}.action`) })).toBeNull();
  }
});

test('finance page opens on the tab of the URL', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(`${MODULE_PATHS.finance}?tab=cash`);
  await findHeading();
  expect(screen.getByText(t('finance.tabs.cash.subtitle'))).toBeVisible();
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
  expect(screen.getByRole('button', { name: t('finance.tabs.income.action') })).toBeDisabled();
});

test('lock chip shows the backend lock date, per farm in «Bütün bağlar»', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.finance);
  await findHeading();
  expect(await strip().findByRole('button', { name: t('finance.lock') })).toBeDisabled();
  cleanup();

  server.use(
    http.get(`${env.apiBaseUrl}/v1/farm-settings`, ({ request }) => {
      const farmId = new URL(request.url).searchParams.get('farmId') ?? '';
      return ok({ ...FARM_SETTINGS[farmId], lockDate: farmId === 'f1' ? '2026-09-30' : null });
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
      HttpResponse.json({ error: { code: 'FORBIDDEN', message: 'no' } }, { status: 403 }),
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
  expect(screen.getByRole('button', { name: t('finance.cash.count') })).toBeDisabled();
  expect(screen.queryByText(t('finance.cash.total'))).toBeNull();
  cleanup();

  // Deliberately not the sum of the farms: the page shows what the backend sends (AN-117).
  server.use(
    http.get(`${env.apiBaseUrl}/v1/accounts/cash`, () =>
      ok({
        farms: [
          { farmId: 'f1', farmName: 'Quba Bağı', balance: 100, lastCount: null, hasOpening: true },
          {
            farmId: 'f2',
            farmName: 'Şamaxı Bağı',
            balance: 200,
            lastCount: { date: '2026-10-20', difference: -1_500 },
            hasOpening: true,
          },
        ],
        total: 999_900,
      }),
    ),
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
    expect(rows[1]).toHaveTextContent('Satış — Alma — Golden · GS-001');
    expect(rows[2]).toHaveTextContent('Sərmayə — Quyu / su infrastrukturu · SR-001');
    // A transfer shows on the sending farm's book as money out.
    expect(screen.getByText('Köçürmə → Şamaxı Bağı · KS-004')).toBeVisible();
    expect(screen.getByText(`−${money(100_000)}`)).toBeVisible();

    await user.click(screen.getByRole('button', { name: t('finance.cashbook.kinds.PURCHASE') }));
    expect(await screen.findByText(t('finance.cashbook.hints.PURCHASE'))).toBeVisible();
    await waitFor(() => expect(requests.at(-1)?.searchParams.get('kind')).toBe('PURCHASE'));
    await waitFor(() => expect(screen.queryByText('Köçürmə → Şamaxı Bağı · KS-004')).toBeNull());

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
    await user.click(dialog.getByRole('button', { name: t('common.actions.close') }));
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
            id: 'x',
            farmId: 'f1',
            farmName: 'Quba Bağı',
            businessDate: '2026-10-01',
            kind: 'PAYMENT_OUT',
            description: 'Borc ödənildi — AgroKimya MMC · ÖD-009',
            docNo: 'ÖD-009',
            partyName: 'AgroKimya MMC',
            assignedByName: null,
            executedByName: null,
            note: null,
            amountIn: 0,
            amountOut: 5_000,
            status: 'VOID',
            voidReason: 'ikiqat yazılıb',
            paymentId: 'pay-009',
            cashOperationId: null,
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

test('section cards show the backend totals; «Bu gün» is picked and lists due rows', async () => {
  await openCash();
  const today = await screen.findByRole('button', {
    name: new RegExp(`^${t('finance.balances.today')}`),
  });
  expect(today).toHaveAttribute('aria-pressed', 'true');
  // Receivables of Quba Bağı: the two customers' fixture balances (12 400 + 8 200 ₼).
  expect(sectionCard(t('finance.balances.receivableExternal'))).toHaveTextContent(money(2_060_000));
  // Inter-farm debts are not built (AN-102): «tezliklə».
  expect(sectionCard(t('finance.balances.receivableInterFarm'))).toBeDisabled();
  expect(
    await screen.findByRole('heading', { name: t('finance.balances.payToday') }),
  ).toBeVisible();
  expect(screen.getByText('Həmyəlidən gələnlər')).toBeVisible();
  expect(screen.getAllByText(t('finance.balances.types.WORKER')).length).toBeGreaterThan(0);
  expect(screen.getByText(t('finance.balances.nothingToday'))).toBeVisible();
});

test('receivables: aging chips filter through the backend; a row opens the party detail', async () => {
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
    expect(
      dialog.getByText(`Alma — Golden · ${formatKg(2_000_000)}`.replace(/\u00a0/g, ' ')),
    ).toBeVisible();
    await user.click(dialog.getByRole('button', { name: t('common.actions.close') }));

    const chip = screen.getByRole('button', {
      // A function, not a RegExp: «90+» has a regex character.
      name: (name) => name.startsWith(t('finance.balances.ages.AGE_OVER_90')),
    });
    await user.click(chip);
    expect(chip).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => expect(requests.at(-1)?.searchParams.get('bucket')).toBe('AGE_OVER_90'));
    await user.click(screen.getByRole('button', { name: t('finance.balances.allAges') }));
    // The unfiltered answer is still cached, so no new request: the chip and «Hamısı ×» reset.
    expect(chip).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByRole('button', { name: t('finance.balances.allAges') })).toBeNull();
  } finally {
    server.events.removeListener('request:start', onRequest);
  }
});

test('payables: type and sort go to the backend; a date range shows the backend range sum', async () => {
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

  server.use(
    http.get(`${env.apiBaseUrl}/v1/balances`, ({ request }) => {
      const url = new URL(request.url);
      if (url.searchParams.get('side') !== 'PAYABLE') return undefined;
      return ok({
        items: [],
        total: 0,
        types: ['SUPPLIER'],
        range: url.searchParams.get('from') ? { amount: 77_700, count: 3 } : null,
      });
    }),
  );
  await user.type(screen.getByLabelText(t('finance.balances.from')), '2026-09-01');
  expect(
    await screen.findByText(t('finance.balances.rangeSum', { amount: money(77_700), count: 3 })),
  ).toBeVisible();
  await user.click(screen.getByRole('button', { name: t('finance.balances.clearRange') }));
  await waitFor(() => expect(screen.queryByText(t('finance.balances.rangeNote'))).toBeNull());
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
    await screen.findByText(
      'Borc ödənildi — Box Pak MMC · ÖD-001 · tapşırdı: Elşən Quliyev · icra: Rauf Hüseynov',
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
    targets: [],
    assignedById: 'emp-f1-1',
    executedById: 'emp-f1-2',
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
  await screen.findByText('Həmyəlidən gələnlər');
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
    targets: [],
    assignedById: 'emp-f1-1',
    executedById: 'emp-f1-2',
  };
  // Over the debt: the rest becomes an advance, the supplier owes us (the preview says how much).
  const preview = await financeApi.paymentPreview({ ...base, amount: 150_000 });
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
  expect(party.items).toMatchObject([{ kind: 'ADVANCE', remaining: 30_000 }]);
  // R-01: over the kassa.
  const huge = await financeApi.paymentPreview({ ...base, partyId: 'pty-s-02', amount: 2_000_000 });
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
    targets: [],
    executedById: 'emp-f2-1',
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
  await expect(financeApi.cancelPayment(collected.id, 'səhv')).rejects.toMatchObject({
    code: 'OVERDRAFT',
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
      'Vasif Məmmədov',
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
      executedById: 'emp-f2-1',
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
  const accounts = await financeApi.cash(null);
  expect(accounts.farms.every((farm) => farm.hasOpening)).toBe(true);
  const base = { businessDate: '2026-10-20', clientUuid: crypto.randomUUID() };
  await expect(
    financeApi.createCashOperation({ ...base, op: 'OPENING', farmId: 'f1', amount: 1_000 }),
  ).rejects.toMatchObject({ code: 'VALIDATION', rule: 'FN-h' });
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
        executedById: 'emp-f2-2',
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
    executedById: 'emp-f1-2',
  });
  await financeApi.createCashOperation({
    ...base,
    clientUuid: crypto.randomUUID(),
    op: 'OWNER_WITHDRAWAL',
    farmId: 'f2',
    amount: 350_000,
    assignedById: 'emp-f2-1',
    executedById: 'emp-f2-2',
  });
  await expect(financeApi.cancelCashOperation(transfer.id, 'səhv')).rejects.toMatchObject({
    code: 'OVERDRAFT',
  });
});
