import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http } from 'msw';
import { createSessionBridge } from '@/features/auth';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import type { FinanceTab } from '@/features/finance';
import { financeApi } from '@/features/finance/api/financeApi';
import { ok } from '@/mocks/respond';
import { configureApiAuth } from '@/shared/api';
import { env } from '@/shared/config/env';
import { formatMoney } from '@/shared/lib/format';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

const t = i18n.t.bind(i18n);
const findHeading = () => screen.findByRole('heading', { name: t('shell.nav.finance') });
const tabButton = (id: FinanceTab) => screen.getByRole('button', { name: t(`finance.tabs.${id}`) });

function apiAs(email: string) {
  signInAs(email);
  configureApiAuth(createSessionBridge(() => undefined));
}

test('the tab bar shows the four main tabs, «Daha çox» opens Sərmayə and Ziyan, and the tab lives in the URL', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.finance);
  await findHeading();
  expect(screen.getByText(t('finance.subtitles.gelir'))).toBeVisible();
  expect(tabButton('gelir')).toHaveAttribute('aria-current', 'page');
  for (const id of ['xerc', 'odenisler', 'maya'] as const) expect(tabButton(id)).toBeVisible();
  expect(screen.queryByRole('button', { name: t('finance.tabs.ziyan') })).not.toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: t('finance.more') }));
  expect(tabButton('sermaye')).toBeVisible();
  await user.click(tabButton('ziyan'));
  // The menu closes; the picked «more» tab stays after the main four (P:16745).
  expect(screen.getByRole('button', { name: t('finance.more') })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
  expect(tabButton('ziyan')).toHaveAttribute('aria-current', 'page');
  expect(screen.queryByRole('button', { name: t('finance.tabs.sermaye') })).not.toBeInTheDocument();
  // Maya and Ziyan have no subtitle in the prototype (P:8556-8557).
  expect(screen.queryByText(t('finance.subtitles.gelir'))).not.toBeInTheDocument();
});

test('a deep link opens a «more» tab with the menu closed', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(`${MODULE_PATHS.finance}?tab=sermaye`);
  await findHeading();
  expect(tabButton('sermaye')).toHaveAttribute('aria-current', 'page');
  expect(screen.getByText(t('finance.subtitles.sermaye'))).toBeVisible();
  expect(screen.queryByRole('button', { name: t('finance.tabs.ziyan') })).not.toBeInTheDocument();
});

test('the lock chip shows the farm lock date, «bağ-bağ» when the farms differ', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.finance);
  await findHeading();
  expect(await screen.findByText(t('finance.lock.date', { date: '30.09.2026' }))).toBeVisible();
  cleanup();

  useFarmScopeStore.setState({ selection: ALL_FARMS });
  renderApp(MODULE_PATHS.finance);
  await findHeading();
  expect(await screen.findByText(t('finance.lock.perFarm'))).toBeVisible();
});

test('roles: writers get the create button, Menecer and Baxış do not, Baxış reads with the banner', async () => {
  for (const email of ['sahib@shoomla.az', 'muhasib@shoomla.az']) {
    signInAs(email);
    renderApp(MODULE_PATHS.finance);
    await findHeading();
    const create = screen.getByRole('button', { name: t('finance.create.gelir') });
    // The forms are later phases: shown «tezliklə».
    expect(create).toBeDisabled();
    expect(within(create.parentElement!).getByText(t('common.soon'))).toBeInTheDocument();
    cleanup();
  }
  signInAs('menecer@shoomla.az');
  renderApp(MODULE_PATHS.finance);
  await findHeading();
  expect(screen.queryByRole('button', { name: t('finance.create.gelir') })).not.toBeInTheDocument();
  expect(screen.queryByText(t('common.readOnlyRole'))).not.toBeInTheDocument();
  cleanup();

  signInAs('baxis@shoomla.az');
  renderApp(MODULE_PATHS.finance);
  await findHeading();
  expect(screen.getByText(t('common.readOnlyRole'))).toBeVisible();
  expect(screen.queryByRole('button', { name: t('finance.create.gelir') })).not.toBeInTheDocument();
});

test('Aqronom and Operator have no finance: the route sends them to their own module', async () => {
  for (const email of ['aqronom@shoomla.az', 'operator@shoomla.az']) {
    signInAs(email);
    renderApp(MODULE_PATHS.finance);
    // The guard redirects before any finance content renders.
    await screen.findAllByRole('heading');
    expect(screen.queryByRole('heading', { name: t('shell.nav.finance') })).not.toBeInTheDocument();
    cleanup();
  }
});

test('finance events answer in the schema shape, with purchases from Materials and the derived payment state', async () => {
  apiAs('sahib@shoomla.az');
  const paging = { page: 1, limit: 100 };
  const { items: expenses, meta } = await financeApi.events('f1', { kind: 'EXPENSE' }, paging);
  expect(meta.total).toBe(expenses.length);
  expect(expenses.every((event) => event.farmId === 'f1' && event.kind === 'EXPENSE')).toBe(true);
  expect(expenses.find((event) => event.docNo === 'MS-002')).toMatchObject({
    payment: 'OWED',
    partyName: 'AgroKimya MMC',
    paidAmount: 40_000,
    openAmount: 80_000,
    paymentState: 'PARTIAL',
  });
  expect(expenses.find((event) => event.docNo === 'MS-004')).toMatchObject({ status: 'VOID' });
  // A priced purchase is a finance record (owner Q45 a): MA-001, 2,5 L × 48 ₼, cash.
  expect(expenses.find((event) => event.docNo === 'MA-001')).toMatchObject({
    sourceModule: 'PURCHASE',
    amount: 12_000,
    payment: 'PAID',
  });
  const { items: capex } = await financeApi.events('f1', { kind: 'CAPEX' }, paging);
  expect(capex.map((event) => event.docNo)).toContain('SR-001');
  // Newest first (S0:109).
  const dates = expenses.map((event) => event.businessDate);
  expect(dates).toEqual(dates.toSorted().reverse());

  apiAs('operator@shoomla.az');
  await expect(financeApi.events('f1', {}, paging)).rejects.toMatchObject({ status: 403 });
});

// Məsrəf tab (FINANCE_SPEC 2.2, 17c).
const money = (qepik: number) => formatMoney(qepik).replace(/\u00a0/g, ' ');
const groupOf = (name: RegExp | string) => {
  const heading = screen.getByRole('heading', { name });
  const section = heading.closest('section');
  if (!section) throw new Error('no group');
  return within(section);
};

async function openExpenses(email: string, query = '') {
  signInAs(email);
  const view = renderApp(`${MODULE_PATHS.finance}?tab=xerc${query}`);
  await screen.findByRole('heading', { name: t('finance.expenses.allGroup') });
  return view;
}

test('Məsrəf cards show the summary as the backend sends it', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/finance/summary`, () =>
      ok({
        yearTotal: 123_456,
        year: '2026',
        years: ['2026', '2025'],
        total: 999_900,
        openTotal: 11_100,
        count: 7,
        categories: [{ id: 'fc-1', name: 'Kommunal' }],
        salary: { month: '2026-10', staffCount: 3, calculatedCount: 1, leftCount: 2 },
      }),
    ),
  );
  await openExpenses('sahib@shoomla.az');
  expect(screen.getByText(money(123_456))).toBeVisible();
  expect(screen.getByRole('combobox', { name: t('finance.expenses.year') })).toHaveValue('2026');
  expect(
    screen.getByText(t('finance.salary.banner', { count: 3, month: '2026-10', done: 1, left: 2 })),
  ).toBeVisible();
  expect(
    within(groupOf(t('finance.expenses.allGroup')).getByRole('heading').parentElement!).getByText(
      money(999_900),
    ),
  ).toBeVisible();
});

test('Məsrəf groups: open records on top oldest first with the open rest; the rest below', async () => {
  await openExpenses('sahib@shoomla.az');
  const open = groupOf(/^Ödəniləsilər/);
  // MS-002 (18.09, partly paid) before MS-005 (12.10); MA-002 is the credit purchase of Materials.
  const parties = open
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.textContent.replace(/\u00a0/g, ' '));
  expect(parties[0]).toContain('AgroKimya MMC · MS-002');
  expect(parties[0]).toContain(money(80_000));
  expect(parties[0]).toContain(t('finance.status.partial'));
  expect(open.getByText(/MS-005/)).toBeVisible();
  const all = groupOf(t('finance.expenses.allGroup'));
  expect(all.queryByText(/MS-002/)).not.toBeInTheDocument();
  expect(all.getByText(/MA-001/)).toBeVisible();
  expect(all.getByText('MS-004').closest('td')).toHaveClass('line-through');
});

test('Məsrəf filters go to the backend and show its result count', async () => {
  await openExpenses('sahib@shoomla.az', '&status=void');
  // MS-004 and the void purchase MA-006 of Materials.
  expect(await screen.findByText(t('finance.expenses.results', { count: 2 }))).toBeVisible();
  expect(screen.queryByRole('heading', { name: /^Ödəniləsilər/ })).not.toBeInTheDocument();
  const all = groupOf(t('finance.expenses.allGroup'));
  expect(await all.findByText('MS-004')).toBeVisible();
  expect(all.getByText(/MA-006/)).toBeVisible();
  expect(all.queryByText(/MS-001/)).not.toBeInTheDocument();
});

test('Veriləcəklər shows the backend payees, biggest first, with records and the full list', async () => {
  await openExpenses('sahib@shoomla.az');
  const strip = within(
    (await screen.findByRole('heading', { name: t('finance.payables.title') })).closest('div')!
      .parentElement!.parentElement!,
  );
  const names = strip.getAllByText(/MMC|Azerbaijan/).map((node) => node.textContent);
  expect(names).toEqual(['Box Pak MMC', 'AgroKimya MMC', 'Yara Azerbaijan']);
  expect(
    strip.getByText(t('finance.payables.amountRecords', { amount: money(106_000), count: 2 })),
  ).toBeVisible();
  expect(strip.getByText(money(1_020_000))).toBeVisible();
});

test('Veriləcəklər: late days and the rest button open the searchable full list', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/balances/payables/summary`, () =>
      ok({
        total: 5_000,
        top: [
          {
            payeeId: 'pty-s-01',
            payeeName: 'AgroKimya MMC',
            payeeType: 'SUPPLIER',
            farmId: 'f1',
            amount: 3_000,
            recordCount: 1,
            lateDays: 4,
          },
        ],
        rest: { count: 2, amount: 2_000 },
      }),
    ),
  );
  const view = await openExpenses('sahib@shoomla.az');
  expect(await screen.findByText(t('finance.payables.late', { count: 4 }))).toBeVisible();
  await view.user.click(
    // The amount carries a no-break space; the role name keeps it.
    screen.getByRole('button', { name: /^\+2 tərəf · 20\s₼ — hamısına bax$/ }),
  );
  const dialog = within(
    await screen.findByRole('dialog', { name: t('finance.payables.allTitle') }),
  );
  expect(await dialog.findByText('Yara Azerbaijan')).toBeVisible();
  await view.user.type(dialog.getByRole('searchbox'), 'yara');
  await waitFor(() => expect(dialog.queryByText('Box Pak MMC')).not.toBeInTheDocument());
});

test('Baxış reads Məsrəf in one list without «Ödə» or «Ləğv et»', async () => {
  await openExpenses('baxis@shoomla.az');
  expect(screen.queryByRole('heading', { name: /^Ödəniləsilər/ })).not.toBeInTheDocument();
  const all = groupOf(t('finance.expenses.allGroup'));
  expect(await all.findByText(/MS-002/)).toBeVisible();
  expect(screen.queryByRole('button', { name: t('finance.expenses.pay') })).not.toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: t('finance.expenses.void', { docNo: 'MS-001' }) }),
  ).not.toBeInTheDocument();
});
