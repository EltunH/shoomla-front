import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { createSessionBridge } from '@/features/auth';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { materialsApi } from '@/features/materials/api/materialsApi';
import { db } from '@/mocks/db';
import { FARM_SETTINGS } from '@/mocks/fixtures';
import { ok } from '@/mocks/respond';
import { configureApiAuth } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

const t = i18n.t.bind(i18n);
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
