import { cleanup, screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { createSessionBridge } from '@/features/auth';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import type { FinanceTab } from '@/features/finance';
import { financeApi } from '@/features/finance/api/financeApi';
import { configureApiAuth } from '@/shared/api';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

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
