import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { createSessionBridge } from '@/features/auth';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { fieldWorkApi } from '@/features/field-work/api/fieldWorkApi';
import type { PurchaseRequest } from '@/features/materials';
import { materialsApi } from '@/features/materials/api/materialsApi';
import { purchaseSchema } from '@/features/materials/schemas';
import { todayIso } from '@/features/plantings';
import { apiPage, configureApiAuth } from '@/shared/api';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

const t = i18n.t.bind(i18n);
const findHeading = () => screen.findByRole('heading', { name: t('shell.nav.materials') });

/** Calls the API straight through apiClient as this user (the handlers' answers, parsed by the feature schemas). */
function apiAs(email: string) {
  signInAs(email);
  configureApiAuth(createSessionBridge(() => undefined));
}

test('page shows the header with «Alış» and the Anbar / Tara segment', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.materials);
  await findHeading();
  expect(screen.getByText(t('materials.subtitle'))).toBeInTheDocument();
  expect(screen.getByRole('button', { name: t('materials.purchase') })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: t('materials.tabs.stock') })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(screen.queryByText(t('common.readOnlyRole'))).not.toBeInTheDocument();
});

test('Tara segment is shown disabled with the «tezliklə» hint', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.materials);
  await findHeading();
  const tara = screen.getByRole('button', { name: t('materials.tabs.tara') });
  expect(tara).toBeDisabled();
  const hint = tara.parentElement!;
  expect(hint).toHaveAttribute('title', t('common.soon'));
  expect(within(hint).getByText(t('common.soon'))).toBeInTheDocument();
});

test('«Bütün bağlar» is view only and offers no purchase', async () => {
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  renderApp(MODULE_PATHS.materials);
  await findHeading();
  expect(screen.getByText(t('materials.allFarmsNotice'))).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: t('materials.purchase') })).not.toBeInTheDocument();
});

test('Operator reads the page without «Alış»', async () => {
  signInAs('operator@shoomla.az');
  renderApp(MODULE_PATHS.materials);
  await findHeading();
  expect(screen.getByText(t('common.readOnlyRole'))).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: t('materials.purchase') })).not.toBeInTheDocument();
});

test('stock, summary, batches, disposals and purchases answer in the schema shape', async () => {
  apiAs('sahib@shoomla.az');
  const stock = await materialsApi.stock('f1');
  const topaz = stock.find((row) => row.materialId === 'mat-f1-topaz');
  // 2,5 L × 48 ₼ + 5 L × 52 ₼, valued by the backend per batch.
  expect(topaz).toMatchObject({
    inStockMilli: 7_500,
    valueInStock: 38_000,
    category: 'AGROCHEMICAL',
  });
  expect(stock.find((row) => row.materialId === 'mat-f1-post')).toMatchObject({
    unusableMilli: 35_000,
    unpricedBatchCount: 1,
  });

  const summary = await materialsApi.summary('f1');
  expect(summary.states).toEqual({ IN_FIELD: null, IN_STOCK: 6, UNUSABLE: 1 });

  const unpriced = await materialsApi.batches('f1', { unpriced: true });
  expect(unpriced.map((batch) => [batch.id, batch.docNo])).toEqual([
    ['bt-4', 'MA-003'],
    ['bt-7', 'MA-004'],
  ]);

  const disposals = await materialsApi.disposals('f2');
  expect(disposals).toMatchObject([{ reason: 'Korlandı', quantityMilli: 80_000, value: 6_800 }]);

  const purchases = await apiPage('/purchases', purchaseSchema, { query: { farmId: 'f1' } });
  expect(purchases.items.find((item) => item.docNo === 'MA-006')).toMatchObject({
    status: 'VOID',
    voidReason: 'səhv miqdar yazılıb',
  });
});

test('field work still reads the batches it spends from', async () => {
  apiAs('sahib@shoomla.az');
  const batches = await fieldWorkApi.stockBatches('f1');
  expect(batches.map((batch) => batch.id)).toEqual([
    'bt-1',
    'bt-2',
    'bt-3',
    'bt-4',
    'bt-5',
    'bt-7',
  ]);
  expect(batches.find((batch) => batch.id === 'bt-3')).toEqual({
    id: 'bt-3',
    materialId: 'mat-f1-topaz',
    materialName: 'Topaz 100 EC',
    unit: 'L',
    receivedOn: '2026-09-02',
    inStockMilli: 2_500,
    effectivePrice: 4_800,
    unpriced: false,
    isSeedling: false,
  });
});

test('a purchase is previewed and written by the backend, and the stock grows', async () => {
  apiAs('sahib@shoomla.az');
  const body: PurchaseRequest = {
    farmId: 'f1',
    materialId: 'mat-f1-topaz',
    quantityMilli: 10_000,
    unitPrice: 4_800,
    kind: 'EXPENSE',
    payMethod: 'CASH',
    businessDate: todayIso(),
    assignedById: 'emp-f1-1',
    paidById: 'emp-f1-2',
  };
  await expect(materialsApi.previewPurchase(body)).resolves.toEqual({
    amount: 48_000,
    cashBalance: 1_250_000,
    overdraft: null,
  });
  await expect(
    materialsApi.previewPurchase({ ...body, quantityMilli: 300_000 }),
  ).resolves.toMatchObject({ overdraft: { kind: 'BALANCE', balance: 1_250_000 } });

  const purchase = await materialsApi.createPurchase({ ...body, clientUuid: 'p-1' });
  expect(purchase).toMatchObject({ docNo: 'MA-010', amount: 48_000, status: 'CONFIRMED' });
  const stock = await materialsApi.stock('f1');
  expect(stock.find((row) => row.materialId === 'mat-f1-topaz')?.inStockMilli).toBe(17_500);

  await expect(
    materialsApi.createPurchase({ ...body, quantityMilli: 300_000, clientUuid: 'p-2' }),
  ).rejects.toMatchObject({ status: 409, code: 'OVERDRAFT' });
  await expect(
    materialsApi.createPurchase({ ...body, payMethod: 'CREDIT', clientUuid: 'p-3' }),
  ).rejects.toMatchObject({ status: 422, rule: 'R-26', field: 'paidById' });
});

test('Operator answers carry no money and no purchases', async () => {
  apiAs('operator@shoomla.az');
  const stock = await materialsApi.stock('f1');
  expect(stock.length).toBeGreaterThan(0);
  for (const row of stock) {
    expect(row.valueInStock ?? null).toBeNull();
    expect(row.unpricedBatchCount ?? null).toBeNull();
  }
  const summary = await materialsApi.summary('f1');
  expect(summary.valueInStock ?? null).toBeNull();
  expect(summary.categories.every((item) => (item.valueInStock ?? null) === null)).toBe(true);
  expect(summary.machines.every((item) => (item.purchaseTotal ?? null) === null)).toBe(true);
  const batches = await materialsApi.batches('f1', {});
  expect(batches.length).toBeGreaterThan(0);
  for (const batch of batches) {
    expect(batch.effectivePrice ?? null).toBeNull();
    expect(batch.unitPrice ?? null).toBeNull();
  }
  const disposals = await materialsApi.disposals('f1');
  expect(disposals.every((item) => (item.value ?? null) === null)).toBe(true);
  await expect(
    apiPage('/purchases', purchaseSchema, { query: { farmId: 'f1' } }),
  ).rejects.toMatchObject({ status: 403 });
});
