import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { http } from 'msw';
import { createSessionBridge } from '@/features/auth';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { fieldWorkApi } from '@/features/field-work/api/fieldWorkApi';
import type {
  MachineClass,
  MaterialCategory,
  PurchaseRequest,
  StockSummary,
} from '@/features/materials';
import { materialsApi } from '@/features/materials/api/materialsApi';
import { purchaseSchema } from '@/features/materials/schemas';
import { todayIso } from '@/features/plantings';
import { ok } from '@/mocks/respond';
import { apiPage, configureApiAuth } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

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

type CardState = 'IN_FIELD' | 'IN_STOCK' | 'UNUSABLE';
const startsWith = (text: string) => new RegExp(`^${text}`);
const stateCard = (state: CardState) =>
  screen.getByRole('button', { name: startsWith(t(`materials.stock.states.${state}.label`)) });
const categoryCard = (id: MaterialCategory | MachineClass) =>
  screen.getByRole('button', { name: startsWith(t(`materials.stock.categories.${id}.label`)) });
const groupHeading = (state: Exclude<CardState, 'IN_FIELD'>) =>
  screen.queryByRole('heading', { name: t(`materials.stock.states.${state}.label`) });
function groupOf(state: Exclude<CardState, 'IN_FIELD'>) {
  const section = groupHeading(state)?.closest('section');
  if (!section) throw new Error(`No group ${state}`);
  return within(section);
}
/** formatMoney as the DOM text matcher sees it (no-break spaces normalised to spaces). */
const money = (qepik: number) => formatMoney(qepik).replace(/\u00a0/g, ' ');
const findStock = () => screen.findByText(t('materials.stock.footNote'));

// Deliberately inconsistent figures (the total is not the sum of the categories, the counts match no rows): the page
// can show them as sent only if it computes nothing itself.
const SUMMARY: StockSummary = {
  farmId: 'f1',
  states: { IN_FIELD: null, IN_STOCK: 41, UNUSABLE: 3 },
  categories: [
    {
      category: 'INVENTORY',
      count: 11,
      valueInStock: 0,
      states: { IN_FIELD: null, IN_STOCK: 9, UNUSABLE: 2 },
    },
    {
      category: 'AGROCHEMICAL',
      count: 12,
      valueInStock: 123_450,
      states: { IN_FIELD: null, IN_STOCK: 30, UNUSABLE: 1 },
    },
    {
      category: 'SEEDLING',
      count: 13,
      valueInStock: 50_000,
      states: { IN_FIELD: null, IN_STOCK: 2, UNUSABLE: 0 },
    },
  ],
  machines: [
    { class: 'SELF_PROPELLED', count: 4, purchaseTotal: 990_000 },
    { class: 'IMPLEMENT', count: 5, purchaseTotal: 10_000 },
  ],
  valueInStock: 777_700,
  pricedBatchCount: 21,
  unpricedBatchCount: 7,
};

test('cards, value strip, state cards and banner show the summary as the backend sends it', async () => {
  server.use(http.get(`${env.apiBaseUrl}/v1/materials/stock-summary`, () => ok(SUMMARY)));
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.materials);
  await findStock();

  const sub = (
    key: 'recordsOf' | 'machinesOf',
    id: MaterialCategory | MachineClass,
    count: number,
  ) =>
    t(`materials.stock.${key}`, {
      count,
      description: t(`materials.stock.categories.${id}.description`),
    });
  const inventory = within(categoryCard('INVENTORY'));
  expect(inventory.getByText(sub('recordsOf', 'INVENTORY', 11))).toBeVisible();
  expect(inventory.getByText('—')).toBeVisible();
  expect(within(categoryCard('AGROCHEMICAL')).getByText(money(123_450))).toBeVisible();
  expect(within(categoryCard('SEEDLING')).getByText(money(50_000))).toBeVisible();
  const machine = within(categoryCard('SELF_PROPELLED'));
  expect(machine.getByText(sub('machinesOf', 'SELF_PROPELLED', 4))).toBeVisible();
  expect(machine.getByText(money(990_000))).toBeVisible();
  expect(within(categoryCard('IMPLEMENT')).getByText(money(10_000))).toBeVisible();

  expect(screen.getByText(money(777_700))).toBeVisible();
  expect(screen.getByText(startsWith(t('materials.stock.priced', { count: 21 })))).toBeVisible();
  expect(screen.getByText(t('materials.stock.unpricedBanner', { count: 7 }))).toBeVisible();

  // «Sahədə işlək» waits for AN-87 (owner Q42): shown, disabled, «tezliklə».
  expect(stateCard('IN_FIELD')).toBeDisabled();
  expect(within(stateCard('IN_FIELD')).getByText(t('common.soon'))).toBeVisible();
  expect(within(stateCard('IN_STOCK')).getByText('41')).toBeVisible();
  expect(within(stateCard('UNUSABLE')).getByText('3')).toBeVisible();
  expect(groupOf('IN_STOCK').getByText(t('materials.stock.records', { count: 41 }))).toBeVisible();

  // A category uses its own state counts and hides «Sahədə işlək» for spent materials (P:10058).
  await user.click(categoryCard('AGROCHEMICAL'));
  expect(categoryCard('AGROCHEMICAL')).toHaveAttribute('aria-pressed', 'true');
  expect(within(stateCard('IN_STOCK')).getByText('30')).toBeVisible();
  expect(
    screen.queryByRole('button', {
      name: startsWith(t('materials.stock.states.IN_FIELD.label')),
    }),
  ).not.toBeInTheDocument();
  const stockGroup = groupOf('IN_STOCK');
  expect(stockGroup.getByText(t('materials.stock.records', { count: 30 }))).toBeVisible();
  expect(stockGroup.getByRole('button', { name: /Topaz 100 EC/ })).toBeVisible();
  expect(stockGroup.queryByRole('button', { name: /Parsinka/ })).not.toBeInTheDocument();
});

test('the unpriced banner is not shown when the summary has no unpriced batch', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/materials/stock-summary`, () =>
      ok({ ...SUMMARY, unpricedBatchCount: 0 }),
    ),
  );
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.materials);
  await findStock();
  expect(screen.queryByText(/material qeydinin alış qiyməti yoxdur/)).not.toBeInTheDocument();
  expect(screen.getByText(t('materials.stock.priced', { count: 21 }))).toBeVisible();
});

test('material rows show the backend totals and open to batch and disposal lines; a state card filters', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.materials);
  await findStock();
  const stockGroup = groupOf('IN_STOCK');
  const topaz = stockGroup.getByRole('button', { name: /Topaz 100 EC/ });
  // 7,50 L is the stock row's inStockMilli as sent, not a sum of the batches.
  expect(within(topaz).getByText('7,50 L')).toBeVisible();
  expect(topaz).toHaveAttribute('aria-expanded', 'false');
  await user.click(topaz);
  expect(topaz).toHaveAttribute('aria-expanded', 'true');
  // One line per batch (owner Q40): document and day, price per unit, stock left.
  expect(stockGroup.getByText('MA-001 · 02.09.2026')).toBeVisible();
  expect(stockGroup.getByText(`${money(4_800)}/L`)).toBeVisible();
  expect(stockGroup.getByText('2,50 L')).toBeVisible();
  expect(stockGroup.getByText('MA-002 · 05.10.2026')).toBeVisible();
  await user.click(stockGroup.getByRole('button', { name: /Karbamid/ }));
  expect(stockGroup.getByText('MA-003 · 10.09.2026').nextElementSibling).toHaveTextContent('—');

  const unusable = groupOf('UNUSABLE');
  await user.click(unusable.getByRole('button', { name: /Parsinka \(stolba\)/ }));
  expect(unusable.getByText('Yolda qırıldı · 20.04.2026')).toBeVisible();

  await user.click(stateCard('UNUSABLE'));
  expect(stateCard('UNUSABLE')).toHaveAttribute('aria-pressed', 'true');
  expect(groupHeading('IN_STOCK')).not.toBeInTheDocument();
  expect(groupHeading('UNUSABLE')).toBeVisible();
  await user.click(stateCard('UNUSABLE'));
  expect(groupHeading('IN_STOCK')).toBeVisible();
});

test('search filters the loaded rows on the client and hides the groups it empties', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.materials);
  await findStock();
  const search = screen.getByRole('textbox', { name: t('materials.stock.searchLabel') });
  expect(search).toHaveAttribute('placeholder', t('materials.stock.search'));

  // A batch document matches its material, which keeps all its lines.
  await user.type(search, 'MA-002');
  const stockGroup = groupOf('IN_STOCK');
  expect(stockGroup.getByRole('button', { name: /Topaz 100 EC/ })).toBeVisible();
  expect(stockGroup.queryByRole('button', { name: /Bordo/ })).not.toBeInTheDocument();
  expect(groupHeading('UNUSABLE')).not.toBeInTheDocument();
  // The backend has no count for a search, so the group count is not shown.
  expect(stockGroup.queryByText(/qeyd$/)).not.toBeInTheDocument();

  await user.clear(search);
  await user.type(search, 'xyz-yoxdur');
  expect(screen.getByText(t('materials.stock.noMatch'))).toBeVisible();

  await user.click(screen.getByRole('button', { name: t('common.actions.clear') }));
  expect(search).toHaveValue('');
  expect(groupHeading('UNUSABLE')).toBeVisible();
});

test('Operator sees the stock without any money', async () => {
  signInAs('operator@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.materials);
  await findStock();
  expect(screen.queryByText(t('materials.stock.value'))).not.toBeInTheDocument();
  expect(screen.queryByText(/material qeydinin alış qiyməti yoxdur/)).not.toBeInTheDocument();
  expect(screen.getByRole('textbox', { name: t('materials.stock.searchLabel') })).toHaveAttribute(
    'placeholder',
    t('materials.stock.searchNoMoney'),
  );
  await user.click(screen.getByRole('button', { name: /Topaz 100 EC/ }));
  expect(screen.getByText('MA-001 · 02.09.2026')).toBeVisible();
  expect(screen.queryAllByText(/₼/)).toHaveLength(0);
});

test('«Bütün bağlar» shows the org totals with the farm on every row and no writes', async () => {
  apiAs('sahib@shoomla.az');
  const org = await materialsApi.summary(null);
  const f1 = await materialsApi.summary('f1');
  expect(org.farmId).toBeNull();
  expect(org.states.IN_STOCK).toBeGreaterThan(f1.states.IN_STOCK);
  const rows = await materialsApi.stock(null);
  expect(new Set(rows.map((row) => row.farmName))).toEqual(new Set(['Quba Bağı', 'Şamaxı Bağı']));
  expect((await materialsApi.stock('f1')).every((row) => row.farmName === undefined)).toBe(true);

  useFarmScopeStore.setState({ selection: ALL_FARMS });
  renderApp(MODULE_PATHS.materials);
  await findStock();
  expect(within(stateCard('IN_STOCK')).getByText(String(org.states.IN_STOCK))).toBeVisible();
  expect(screen.getByText(money(org.valueInStock ?? 0))).toBeVisible();
  const topaz = groupOf('IN_STOCK').getAllByRole('button', { name: /Topaz 100 EC/ });
  expect(topaz.map((row) => row.textContent)).toEqual([
    expect.stringContaining('Quba Bağı'),
    expect.stringContaining('Şamaxı Bağı'),
  ]);
  expect(screen.queryByRole('button', { name: t('materials.purchase') })).not.toBeInTheDocument();
});
