import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n, { type ParseKeys } from 'i18next';
import { http, HttpResponse } from 'msw';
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
import { financeApi } from '@/features/finance/api/financeApi';
import { materialsApi } from '@/features/materials/api/materialsApi';
import { purchaseFormSchema, purchaseSchema } from '@/features/materials/schemas';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { FARM_SETTINGS } from '@/mocks/fixtures';
import { ok, page } from '@/mocks/respond';
import { apiPage, configureApiAuth } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { holdRequests, recordRequests, slowDoubleClick } from './requests';
import { server } from './server';
import { BASE_TERMS } from './terms';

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
  // LT (owner 2026-12-20): no page subtitle.
  expect(screen.queryByText(/^3 vəziyyətli material inventarı/)).toBeNull();
  expect(screen.getByRole('button', { name: t('materials.purchase') })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: t('materials.tabs.stock') })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(screen.queryByText(t('common.readOnlyRole'))).not.toBeInTheDocument();
});

// The Tara segment is built in S3 B11a: `materialsTaraTypes.test.tsx`.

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
  expect(topaz).toMatchObject({ inStockMilli: 7_500, valueInStock: 38_000 });
  // The category is the stock line's own (BE stock line, W25 T-25.2).
  expect(
    (await materialsApi.stockRows('f1')).find((row) => row.materialId === 'mat-f1-topaz'),
  ).toMatchObject({ category: 'AGROCHEMICAL' });
  expect(stock.find((row) => row.materialId === 'mat-f1-post')).toMatchObject({
    unusableMilli: 35_000,
    unpricedBatchCount: 1,
  });

  const summary = await materialsApi.summary('f1');
  // «Sahədə işlək» counts the field records (S3 B9a, AN-87).
  const field = await materialsApi.field('f1');
  expect(summary.states).toEqual({
    IN_FIELD: field.reduce((sum, row) => sum + row.records, 0),
    IN_STOCK: 6,
    UNUSABLE: 1,
  });

  const unpriced = await materialsApi.batches('f1', { unpriced: true });
  expect(unpriced.map((batch) => [batch.id, batch.docNo])).toEqual([
    ['bt-4', 'MA-003'],
    ['bt-7', 'MA-004'],
  ]);

  const disposals = await materialsApi.disposals('f2');
  expect(disposals).toMatchObject([
    { reason: 'Korlandı', quantityMilli: 80_000, derivedValue: 6_800 },
  ]);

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
    // The store category rides with the batch (AN-79): fertigation lists and defaults by it (FW-07).
    category: 'AGROCHEMICAL',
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
  // openapi `PurchasePreviewRequestDTO`: the figures' keys only, a material or a person is refused.
  const draft = {
    farmId: body.farmId,
    quantityMilli: 10_000,
    unitPrice: 4_800,
    payMethod: 'CASH' as const,
    businessDate: todayIso(),
  };
  await expect(materialsApi.previewPurchase(draft)).resolves.toEqual({
    amount: 48_000,
    cashBalance: 1_250_000,
    overdraft: null,
    advanceIssue: null,
  });
  await expect(
    materialsApi.previewPurchase({ ...draft, quantityMilli: 300_000 }),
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
  // BW8h1: the money key is left out (openapi); `unpricedBatchCount` is a DTO count every reader gets (not shown).
  for (const row of stock) expect(row).not.toHaveProperty('valueInStock');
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
  expect(
    disposals.every((item) => item.derivedValue === undefined && item.valueOverride === undefined),
  ).toBe(true);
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
const findStock = () => screen.findByText(t('materials.stock.footNote', BASE_TERMS));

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

  // «Sahədə işlək» (S3 B9a, AN-87): a filter card; this backend answer has no field count, so «—».
  expect(stateCard('IN_FIELD')).toBeEnabled();
  expect(within(stateCard('IN_FIELD')).getByText('—')).toBeVisible();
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
  expect(topaz).toHaveAccessibleName('Topaz 100 EC 7,50 L');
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
  // A move's place is its reason (P:2996, S3 B4).
  expect(unusable.getByText('Yolda qırıldı')).toBeVisible();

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
  // While searching no count from the shown lines (owner Q398 b: the backend's, AN-78 / AN-80; gate BG5 G-1).
  expect(stockGroup.queryByText(/^\d+ qeyd$/)).not.toBeInTheDocument();

  await user.clear(search);
  await user.type(search, 'xyz-yoxdur');
  // No hit: no chip, the no-match text (Q613 default).
  expect(screen.queryByTestId('stock-search-count')).not.toBeInTheDocument();
  expect(screen.getByText(t('materials.stock.noMatch'))).toBeVisible();
  expect(groupHeading('IN_STOCK')).not.toBeInTheDocument();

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
  // One farm's read names it too (BE stock line, W25 T-25.2); the screen shows it under «Bütün bağlar» only.
  expect((await materialsApi.stock('f1')).every((row) => row.farmName === 'Quba Bağı')).toBe(true);

  useFarmScopeStore.setState({ selection: ALL_FARMS });
  renderApp(MODULE_PATHS.materials);
  await findStock();
  expect(within(stateCard('IN_STOCK')).getByText(String(org.states.IN_STOCK))).toBeVisible();
  expect(screen.getByText(money(org.valueInStock ?? 0))).toBeVisible();
  const topaz = groupOf('IN_STOCK').getAllByRole('button', { name: /Topaz 100 EC/ });
  expect(topaz).toHaveLength(2);
  expect(topaz[0]).toHaveAccessibleName(/Quba Bağı/);
  expect(topaz[1]).toHaveAccessibleName(/Şamaxı Bağı/);
  expect(screen.queryByRole('button', { name: t('materials.purchase') })).not.toBeInTheDocument();
});

// Purchase drawer F1 (MATERIALS_SPEC 3.1, 16d).
const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function openPurchase() {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.materials);
  await findStock();
  await user.click(screen.getByRole('button', { name: t('materials.purchase') }));
  const drawer = within(
    await screen.findByRole('dialog', { name: t('materials.purchaseForm.title') }),
  );
  const field = (key: ParseKeys) => drawer.getByLabelText(new RegExp(`^${escapeRegExp(t(key))}`));
  // Save waits for a fresh preview answer (the overdraft gate).
  const save = async () => {
    const button = drawer.getByRole('button', { name: t('common.actions.save') });
    await waitFor(() => expect(button).toBeEnabled());
    await user.click(button);
  };
  // Search picker (prototype `mkSel`): focus opens the list, a click picks.
  const pick = async (key: ParseKeys, label: string) => {
    await user.click(field(key));
    await user.click(await drawer.findByRole('option', { name: label }));
  };
  return { user, drawer, field, save, pick };
}

async function fillCashTopaz({ user, field, pick }: Awaited<ReturnType<typeof openPurchase>>) {
  await pick('materials.purchaseForm.material', 'Topaz 100 EC');
  await user.type(field('materials.purchaseForm.quantity'), '10');
  await user.type(field('materials.purchaseForm.price'), '48');
  await pick('materials.purchaseForm.assignedBy', 'Elşən Quliyev');
  await pick('materials.purchaseForm.paidBy', 'Rauf Hüseynov');
}

test('purchase drawer: «Xərc» and the kassa come from the preview, only while fresh; save adds the stock', async () => {
  const form = await openPurchase();
  const { user, drawer, field, save } = form;
  // The kassa line needs no typed figure: the preview answers with the farm balance.
  expect(
    await drawer.findByText(
      t('materials.purchaseForm.kassa', { farm: 'Quba Bağı', balance: money(1_250_000) }),
    ),
  ).toBeVisible();
  const cost = drawer.getByText(t('materials.purchaseForm.cost')).nextElementSibling;
  // No amount yet: «0 ₼» like the prototype (P:5119).
  await waitFor(() => expect(cost).toHaveTextContent(money(0)));
  await fillCashTopaz(form);
  await waitFor(() => expect(cost).toHaveTextContent(money(48_000)));
  // A changed quantity hides the old figure until the backend answers again.
  await user.type(field('materials.purchaseForm.quantity'), '0');
  expect(cost).toHaveTextContent('—');
  await waitFor(() => expect(cost).toHaveTextContent(money(480_000)));
  await user.clear(field('materials.purchaseForm.quantity'));
  await user.type(field('materials.purchaseForm.quantity'), '10');
  await waitFor(() => expect(cost).toHaveTextContent(money(48_000)));

  await save();
  expect(
    await screen.findByText(t('materials.purchaseForm.created', { docNo: 'MA-010' })),
  ).toBeVisible();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  const topaz = groupOf('IN_STOCK').getByRole('button', { name: /Topaz 100 EC/ });
  await waitFor(() => expect(topaz).toHaveAccessibleName('Topaz 100 EC 17,50 L'));
});

test('purchase drawer: the backend overdraft answer shows the red box and blocks the save', async () => {
  const form = await openPurchase();
  const { user, drawer, field, save } = form;
  await fillCashTopaz(form);
  await user.clear(field('materials.purchaseForm.quantity'));
  await user.type(field('materials.purchaseForm.quantity'), '300');
  expect(
    await drawer.findByText(
      t('materials.purchaseForm.overdraft', { farm: 'Quba Bağı', balance: money(1_250_000) }),
    ),
  ).toBeVisible();
  expect(drawer.getByRole('button', { name: t('common.actions.save') })).toBeDisabled();
  // «Nisyə» moves no cash now: the box goes; the supplier note shows and save stays grey until one is picked.
  await user.selectOptions(field('materials.purchaseForm.pay'), 'CREDIT');
  expect(await drawer.findByText(t('materials.purchaseForm.errors.supplier'))).toBeVisible();
  expect(drawer.queryByLabelText(new RegExp(`^${t('materials.purchaseForm.paidBy')}`))).toBeNull();
  await waitFor(() =>
    expect(drawer.queryByText(/bundan artıq nağd\/köçürmə alış olmaz/)).not.toBeInTheDocument(),
  );
  expect(drawer.getByRole('button', { name: t('common.actions.save') })).toBeDisabled();
  await form.pick('materials.purchaseForm.supplier', 'AgroKimya MMC');
  await save();
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});

test('purchase drawer: pickers search like the prototype; a typed supplier is added and picked', async () => {
  const { user, drawer, field } = await openPurchase();
  const material = field('materials.purchaseForm.material');
  await user.click(material);
  // ə / e and I / ı fold together (P:7660).
  await user.type(material, 'meft');
  expect(await drawer.findByRole('option', { name: 'Məftil' })).toBeVisible();
  expect(drawer.queryByRole('option', { name: 'Topaz 100 EC' })).toBeNull();
  // The material full form is the registry «Yeni material» (S3 RC6, owner Q260 a; tested in registryCatalogRc6Readers).
  expect(
    drawer.getByRole('button', {
      name: new RegExp(escapeRegExp(t('materials.purchaseForm.addMaterial'))),
    }),
  ).toBeEnabled();
  await user.clear(material);
  await user.type(material, 'zzzz');
  expect(drawer.getByRole('button', { name: /Yeni material/ })).toBeEnabled();

  const supplier = field('materials.purchaseForm.supplier');
  await user.click(supplier);
  await user.type(supplier, 'Kənd Təchizat');
  await user.click(
    drawer.getByRole('button', {
      name: t('materials.purchaseForm.quickSupplier', { name: 'Kənd Təchizat' }),
    }),
  );
  await waitFor(() => expect(supplier).toHaveValue('Kənd Təchizat'));
  await user.click(drawer.getByRole('button', { name: t('common.actions.clear') }));
  expect(supplier).toHaveValue('');
});

test('purchase drawer: «Köhnə qeyd» asks for no persons and sends retro without them', async () => {
  let sent: unknown;
  server.use(
    http.post(`${env.apiBaseUrl}/v1/purchases`, async ({ request }) => {
      sent = await request.clone().json();
    }),
  );
  const { user, drawer, field, save, pick } = await openPurchase();
  await pick('materials.purchaseForm.material', 'Topaz 100 EC');
  await user.type(field('materials.purchaseForm.quantity'), '5');
  await user.selectOptions(field('materials.purchaseForm.pay'), 'RETRO');
  expect(
    drawer.queryByLabelText(new RegExp(`^${t('materials.purchaseForm.assignedBy')}`)),
  ).toBeNull();
  await save();
  await waitFor(() => expect(sent).toBeDefined());
  const { clientUuid, ...body } = sent as Record<string, unknown>;
  expect(typeof clientUuid).toBe('string');
  expect(body).toEqual({
    farmId: 'f1',
    materialId: 'mat-f1-topaz',
    quantityMilli: 5_000,
    kind: 'CAPEX',
    businessDate: todayIso(),
    retro: true,
  });
});

test.each([
  ['R-28', 'dueDate', 'materials.purchaseForm.errors.duePast', 'CREDIT'],
  ['3.0.9-3', 'businessDate', 'materials.purchaseForm.errors.futureDate', 'CASH'],
  ['3.10.5-fk', 'paidById', 'materials.purchaseForm.errors.inactive', 'CASH'],
] as const)(
  'purchase drawer: 422 %s on %s shows its text on the field',
  async (rule, field, key, pay) => {
    server.use(
      http.post(`${env.apiBaseUrl}/v1/purchases`, () =>
        HttpResponse.json(
          { error: { code: 'VALIDATION', message: 'Invalid', rule, details: { field } } },
          { status: 422 },
        ),
      ),
    );
    const form = await openPurchase();
    await fillCashTopaz(form);
    if (pay === 'CREDIT') {
      await form.user.selectOptions(form.field('materials.purchaseForm.pay'), 'CREDIT');
      await form.pick('materials.purchaseForm.supplier', 'AgroKimya MMC');
    }
    await form.save();
    expect(await form.drawer.findByText(t(key))).toBeVisible();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  },
);

test('purchase drawer: 409 OVERDRAFT at save says why and keeps the drawer', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/purchases`, () =>
      HttpResponse.json(
        { error: { code: 'OVERDRAFT', message: 'Over', rule: 'R-01', details: { balance: 0 } } },
        { status: 409 },
      ),
    ),
  );
  const form = await openPurchase();
  await fillCashTopaz(form);
  await form.save();
  expect(await form.drawer.findByText(t('materials.purchaseForm.errors.overdraft'))).toBeVisible();
});

test('purchase form: a figure that rounds to 0 at the API scale is not accepted', () => {
  const values = {
    materialId: 'mat-f1-topaz',
    quantity: '1',
    price: '48',
    kind: 'CAPEX',
    pay: 'RETRO',
    assignedById: '',
    paidById: '',
    partyId: '',
    dueDate: '',
    advance: '',
    date: todayIso(),
  } as const;
  expect(purchaseFormSchema.safeParse(values).success).toBe(true);
  expect(purchaseFormSchema.safeParse({ ...values, quantity: '0,0004' }).success).toBe(false);
  expect(purchaseFormSchema.safeParse({ ...values, price: '0,004' }).success).toBe(false);
});

// Bulk price F3 (MATERIALS_SPEC 3.3, 16f).
async function openBulkPrice() {
  apiAs('sahib@shoomla.az');
  const before = await materialsApi.summary('f1');
  const unpriced = await materialsApi.batches('f1', { unpriced: true });
  const { user } = renderApp(MODULE_PATHS.materials);
  await findStock();
  await user.click(screen.getByRole('button', { name: t('materials.stock.bulkPriceButton') }));
  const dialog = within(
    await screen.findByRole('dialog', { name: t('materials.bulkPrice.title') }),
  );
  await dialog.findAllByRole('listitem');
  return { user, dialog, before, unpriced };
}

const priceInput = (
  dialog: Awaited<ReturnType<typeof openBulkPrice>>['dialog'],
  name: string,
  docNo: string,
) => dialog.getByLabelText(t('materials.bulkPrice.priceOf', { name, docNo }));

test('bulk price: the backend list, a typed price saved, the banner count from the server', async () => {
  const { user, dialog, before, unpriced } = await openBulkPrice();
  expect(dialog.getAllByRole('listitem')).toHaveLength(unpriced.length);
  const urea = unpriced.find((batch) => batch.materialName === 'Karbamid');
  if (!urea) throw new Error('seed Karbamid batch missing');
  expect(
    dialog.getByText(
      // The place is the batch's own, sent by the backend (AN-277, LF5).
      t('materials.bulkPrice.meta', { place: 'Quba Bağı anbarı', qty: '50 kq' }),
    ),
  ).toBeVisible();
  const save = dialog.getByRole('button', { name: t('materials.bulkPrice.save') });
  expect(save).toBeDisabled();
  await user.type(priceInput(dialog, 'Karbamid', urea.docNo ?? ''), '1,2');
  expect(save).toBeEnabled();
  await user.click(save);
  expect(await screen.findByText(t('materials.bulkPrice.saved', { count: 1 }))).toBeVisible();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  const after = await materialsApi.summary('f1');
  expect(after.unpricedBatchCount).toBe((before.unpricedBatchCount ?? 0) - 1);
  expect(
    await screen.findByText(
      // The banner counts the field rows too (AN-172, S3 B4).
      t('materials.stock.unpricedBanner', { count: after.pricelessCount ?? 0 }),
    ),
  ).toBeVisible();
});

test('bulk price: a spent batch shows 0 and a locked one blocks the save with nothing written', async () => {
  let posted = false;
  server.use(
    http.get(`${env.apiBaseUrl}/v1/materials/batches`, ({ request }) => {
      if (new URL(request.url).searchParams.get('unpriced') !== 'true') return undefined;
      const base = {
        farmId: 'f1',
        materialId: 'mat-f1-urea',
        materialName: 'Karbamid',
        unit: 'kq',
        receivedOn: '2026-09-10',
        effectivePrice: null,
        unpriced: true,
        isSeedling: false,
        unitPrice: null,
        source: 'PURCHASE',
        purchaseId: null,
        place: 'Quba Bağı anbarı',
        unusableMilli: 0,
      };
      return page(
        [
          { ...base, id: 'bt-spent', docNo: 'MA-003', inStockMilli: 0 },
          {
            ...base,
            id: 'bt-locked',
            docNo: 'MA-011',
            inStockMilli: 20_000,
            lockedBy: { docNo: 'Sİ-012', date: '2026-09-20' },
          },
        ],
        { page: 1, limit: 20, total: 2 },
      );
    }),
    http.post(`${env.apiBaseUrl}/v1/price-overrides`, () => {
      posted = true;
    }),
  );
  const { user, dialog } = await openBulkPrice();
  expect(
    dialog.getByText(
      t('materials.bulkPrice.meta', {
        place: 'Quba Bağı anbarı',
        qty: t('materials.bulkPrice.spent', { qty: '0 kq' }),
      }),
    ),
  ).toBeVisible();
  expect(
    dialog.getByText(t('materials.bulkPrice.locked', { lock: 'Sİ-012 · 20.09.2026' }).trim(), {
      exact: false,
    }),
  ).toBeVisible();
  await user.type(priceInput(dialog, 'Karbamid', 'MA-011'), '2');
  await user.click(dialog.getByRole('button', { name: t('materials.bulkPrice.save') }));
  expect(
    await screen.findByText(
      t('materials.bulkPrice.lockedError', { list: 'Karbamid (Sİ-012 · 20.09.2026)' }),
    ),
  ).toBeVisible();
  expect(posted).toBe(false);
  expect(screen.getByRole('dialog')).toBeInTheDocument();
});

test('bulk price: a 423 R-52 at save says the period is closed and keeps the modal', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/price-overrides`, () =>
      HttpResponse.json(
        { error: { code: 'LOCKED', message: 'Locked', rule: 'R-52', details: { batchIds: [] } } },
        { status: 423 },
      ),
    ),
  );
  const { user, dialog, unpriced } = await openBulkPrice();
  const first = unpriced[0];
  if (!first) throw new Error('no unpriced seed batch');
  await user.type(priceInput(dialog, first.materialName, first.docNo ?? ''), '3');
  await user.click(dialog.getByRole('button', { name: t('materials.bulkPrice.save') }));
  expect(await screen.findByText(t('materials.bulkPrice.lockedNow'))).toBeVisible();
  expect(screen.getByRole('dialog')).toBeInTheDocument();
});

test('bulk price: no «Toplu qiymət ver» for Operator, Mühasib or «Bütün bağlar»', async () => {
  for (const email of ['operator@shoomla.az', 'muhasib@shoomla.az']) {
    signInAs(email);
    renderApp(MODULE_PATHS.materials);
    await findStock();
    expect(
      screen.queryByRole('button', { name: t('materials.stock.bulkPriceButton') }),
    ).not.toBeInTheDocument();
    cleanup();
  }
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  renderApp(MODULE_PATHS.materials);
  await findStock();
  expect(
    screen.queryByRole('button', { name: t('materials.stock.bulkPriceButton') }),
  ).not.toBeInTheDocument();
});

// Stocktake F2 (MATERIALS_SPEC 3.2, 16g).
async function openStocktake(name = 'Topaz 100 EC') {
  apiAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.materials);
  await findStock();
  const row = groupOf('IN_STOCK').getByRole('button', {
    name: new RegExp(`^${name}`),
  }).parentElement;
  if (!row) throw new Error(`no row ${name}`);
  await user.click(within(row).getByRole('button', { name: t('materials.stock.count') }));
  const dialog = within(
    await screen.findByRole('dialog', { name: t('materials.stocktake.title', { name }) }),
  );
  const counted = dialog.getByLabelText(new RegExp(`^${t('materials.stocktake.counted')}`));
  const save = dialog.getByRole('button', { name: t('common.actions.save') });
  const reason = () => dialog.queryByLabelText(new RegExp(`^${t('materials.stocktake.reason')}`));
  return { user, dialog, counted, save, reason };
}

test('stocktake: the difference comes from the preview; a shortage needs a reason and leaves FIFO', async () => {
  const { user, dialog, counted, save, reason } = await openStocktake();
  // «Sistemdə» is the stock row's figure, raw like the prototype.
  expect(dialog.getByText('7,5 L')).toBeVisible();
  expect(dialog.getByText(t('materials.stocktake.diff.IDLE'))).toBeVisible();
  expect(save).toBeDisabled();
  expect(reason()).not.toBeInTheDocument();

  await user.type(counted, '6');
  // The reason opens on the equality check alone (owner Q43 a); the text waits for the backend.
  expect(reason()).toBeInTheDocument();
  expect(
    await dialog.findByText(t('materials.stocktake.diff.SHORTAGE', { qty: '1,5 L' })),
  ).toBeVisible();
  const field = reason();
  if (!field) throw new Error('no reason field');
  await user.type(field, 'ab');
  expect(save).toBeDisabled();
  await user.type(field, 'c');
  expect(save).toBeEnabled();
  await user.click(save);
  expect(await screen.findByText(t('materials.stocktake.saved.SHORTAGE'))).toBeVisible();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  await waitFor(() =>
    expect(groupOf('IN_STOCK').getByRole('button', { name: /^Topaz 100 EC/ })).toHaveAccessibleName(
      'Topaz 100 EC 6 L',
    ),
  );
  // FIFO: the oldest batch (MA-001, 2,5 L) gave the 1,5 L.
  const batches = await materialsApi.batches('f1', { materialId: 'mat-f1-topaz' });
  expect(batches.map((batch) => [batch.docNo, batch.inStockMilli])).toEqual([
    ['MA-001', 1_000],
    ['MA-002', 5_000],
  ]);
});

test('stocktake: surplus and equal texts; an equal count is saved without a reason', async () => {
  let body: unknown;
  const onRequest = ({ request }: { request: Request }) => {
    if (request.method === 'POST' && new URL(request.url).pathname.endsWith('/v1/stocktakes')) {
      void request
        .clone()
        .json()
        .then((json: unknown) => (body = json));
    }
  };
  server.events.on('request:start', onRequest);
  try {
    const { user, dialog, counted, save, reason } = await openStocktake();
    await user.type(counted, '9');
    expect(
      await dialog.findByText(t('materials.stocktake.diff.SURPLUS', { qty: '1,5 L' })),
    ).toBeVisible();
    await user.clear(counted);
    await user.type(counted, '7,5');
    expect(await dialog.findByText(t('materials.stocktake.diff.EQUAL'))).toBeVisible();
    expect(reason()).not.toBeInTheDocument();
    await user.click(save);
    expect(await screen.findByText(t('materials.stocktake.saved.EQUAL'))).toBeVisible();
    expect(body).toEqual({
      // BW8h3: one `clientUuid` per open dialog (`CreateStocktakeRequestDTO`).
      clientUuid: expect.any(String) as unknown,
      farmId: 'f1',
      lines: [{ materialId: 'mat-f1-topaz', countedMilli: 7_500, systemMilli: 7_500 }],
    });
  } finally {
    server.events.removeListener('request:start', onRequest);
  }
});

test('stocktake: a 409 when the stock moved shows the new system figure and keeps the modal', async () => {
  const { user, dialog, counted, save, reason } = await openStocktake();
  await user.type(counted, '7');
  const field = reason();
  if (!field) throw new Error('no reason field');
  await user.type(field, 'səhv sayılıb');
  await waitFor(() => expect(save).toBeEnabled());
  // Field work spent 0,5 L of the oldest batch after the modal read the stock.
  db.stockBatches = db.stockBatches.map((batch) =>
    batch.id === 'bt-3' ? { ...batch, inStockMilli: batch.inStockMilli - 500 } : batch,
  );
  await user.click(save);
  expect(await dialog.findByText(t('materials.stocktake.stale'))).toBeVisible();
  expect(await dialog.findByText('7 L')).toBeVisible();
  expect(await dialog.findByText(t('materials.stocktake.diff.EQUAL'))).toBeVisible();
  // The answered form is gone once it changes.
  await user.type(counted, '0');
  expect(dialog.queryByText(t('materials.stocktake.stale'))).not.toBeInTheDocument();
});

test('stocktake: the backend refuses a differing line without a reason (422 on the field)', async () => {
  apiAs('sahib@shoomla.az');
  // BW8h3: the backend's R-12 refusal names the material, not a field path (BE stocktake.service.ts).
  await expect(
    materialsApi.createStocktake({
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      lines: [{ materialId: 'mat-f1-topaz', countedMilli: 7_000, systemMilli: 7_500 }],
    }),
  ).rejects.toMatchObject({ status: 422, rule: 'R-12', details: { materialId: 'mat-f1-topaz' } });
  server.use(
    http.post(`${env.apiBaseUrl}/v1/stocktakes`, () =>
      HttpResponse.json(
        {
          error: {
            code: 'VALIDATION',
            message: 'Invalid',
            rule: 'R-12',
            details: { materialId: 'mat-f1-topaz' },
          },
        },
        { status: 422 },
      ),
    ),
  );
  const { user, dialog, counted, save, reason } = await openStocktake();
  await user.type(counted, '7');
  const field = reason();
  if (!field) throw new Error('no reason field');
  await user.type(field, 'abc');
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  expect(await dialog.findByText(t('validation.reasonTooShort'))).toBeVisible();
});

test('row buttons: no «Sayım» for Operator, Mühasib or «Bütün bağlar»; no «Transfer» on saplings', async () => {
  for (const email of ['operator@shoomla.az', 'muhasib@shoomla.az']) {
    signInAs(email);
    renderApp(MODULE_PATHS.materials);
    await findStock();
    expect(
      screen.queryByRole('button', { name: t('materials.stock.count') }),
    ).not.toBeInTheDocument();
    cleanup();
  }
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  renderApp(MODULE_PATHS.materials);
  await findStock();
  expect(
    screen.queryByRole('button', { name: t('materials.stock.count') }),
  ).not.toBeInTheDocument();
  cleanup();

  useFarmScopeStore.setState({ selection: 'f1' });
  renderApp(MODULE_PATHS.materials);
  await findStock();
  const rowOf = (name: string) =>
    groupOf('IN_STOCK').getByRole('button', { name: new RegExp(`^${name}`) }).parentElement;
  const topaz = rowOf('Topaz 100 EC');
  if (!topaz) throw new Error('no Topaz row');
  expect(within(topaz).getByRole('button', { name: t('materials.stock.transfer') })).toBeEnabled();
  const seedling = rowOf('Alma tingi');
  if (!seedling) throw new Error('no sapling row');
  expect(
    within(seedling).queryByRole('button', { name: t('materials.stock.transfer') }),
  ).not.toBeInTheDocument();
  expect(within(seedling).getByRole('button', { name: t('materials.stock.count') })).toBeEnabled();
});

// Transfer F4 (MATERIALS_SPEC 3.4, 16h).
const transferTitle = (name: string) => t('materials.transfer.title', { name });

async function openTransfer(name: string) {
  apiAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.materials);
  await findStock();
  const row = groupOf('IN_STOCK').getByRole('button', {
    name: new RegExp(`^${escapeRegExp(name)}`),
  }).parentElement;
  if (!row) throw new Error(`no ${name} row`);
  await user.click(within(row).getByRole('button', { name: t('materials.stock.transfer') }));
  const dialog = within(await screen.findByRole('dialog', { name: transferTitle(name) }));
  const field = (label: string) => dialog.getByLabelText(new RegExp(`^${label}`));
  const quantity = field(t('materials.transfer.quantity', { unit: '' }).split(' (')[0] ?? '');
  const submit = dialog.getByRole('button', { name: t('materials.transfer.submit') });
  const pick = async (label: string, option: string) => {
    await user.click(field(label));
    await user.click(await dialog.findByRole('option', { name: option }));
  };
  const pickPersons = async () => {
    await pick(t('materials.transfer.requestedBy'), 'Vasif Məmmədov');
    await pick(t('materials.transfer.handedOverBy'), 'Elşən Quliyev');
  };
  return { user, dialog, quantity, submit, pickPersons };
}

test('transfer: the FIFO split, value and debt come from the preview; save moves the stock between farms', async () => {
  const { user, dialog, quantity, submit, pickPersons } = await openTransfer('Topaz 100 EC');
  expect(dialog.getByText('Quba Bağı')).toBeVisible();
  expect(dialog.getByText(t('materials.transfer.available', { qty: '7,5 L' }))).toBeVisible();
  expect(submit).toBeDisabled();
  await user.type(quantity, '3');
  const share = (docNo: string, price: number) =>
    t('materials.transfer.share', {
      docNo,
      price: t('materials.stock.perUnit', { price: formatMoney(price), unit: 'L' }),
    }).replace(/\u00a0/g, ' ');
  expect(await dialog.findByText(share('MA-001', 4_800))).toBeVisible();
  expect(dialog.getByText(share('MA-002', 5_200))).toBeVisible();
  expect(dialog.getByText('2,5 L')).toBeVisible();
  expect(dialog.getByText('0,5 L')).toBeVisible();
  expect(dialog.getByText(money(14_600))).toBeVisible();
  expect(
    dialog.getByText(
      t('materials.transfer.debt', {
        to: 'Şamaxı Bağı',
        from: 'Quba Bağı',
        amount: formatMoney(14_600),
      }).replace(/\u00a0/g, ' '),
    ),
  ).toBeVisible();
  expect(submit).toBeDisabled();
  await pickPersons();
  await waitFor(() => expect(submit).toBeEnabled());
  await user.click(submit);
  expect(
    await screen.findByText(
      t('materials.transfer.savedDebt', { amount: formatMoney(14_600) }).replace(/\u00a0/g, ' '),
    ),
  ).toBeVisible();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  const topaz = async (farmId: string) =>
    (await materialsApi.stock(farmId)).find((row) => row.name === 'Topaz 100 EC');
  expect((await topaz('f1'))?.inStockMilli).toBe(4_500);
  expect((await topaz('f2'))?.inStockMilli).toBe(4_000);
  const arrived = await materialsApi.batches('f2', { materialId: 'mat-f2-topaz' });
  expect(
    arrived.filter((batch) => batch.source === 'TRANSFER').map((b) => b.effectivePrice),
  ).toEqual([4_800, 5_200]);
});

test('transfer: more than the stock shows the backend answer as the quantity error and keeps the save grey', async () => {
  const { user, dialog, quantity, submit, pickPersons } = await openTransfer('Topaz 100 EC');
  await pickPersons();
  await user.type(quantity, '9');
  expect(await dialog.findByText(t('materials.transfer.errors.quantity'))).toBeVisible();
  expect(submit).toBeDisabled();
});

test('transfer: unpriced batches write no debt and say so', async () => {
  const { user, dialog, quantity } = await openTransfer('Parsinka (stolba)');
  await user.type(quantity, '100');
  expect(await dialog.findByText(t('materials.transfer.noDebt'))).toBeVisible();
  // BW8h1: the unit is the unit row's short (`unitId`), «əd» for a piece.
  expect(dialog.getByText(t('materials.transfer.unpriced', { qty: '100 əd' }))).toBeVisible();
});

test('transfer: a material missing from the receiving catalogue is blamed on «Haraya»', async () => {
  const { user, dialog, quantity, submit, pickPersons } = await openTransfer('Bordo qarışığı');
  await user.type(quantity, '2');
  await pickPersons();
  await waitFor(() => expect(submit).toBeEnabled());
  await user.click(submit);
  expect(await dialog.findByText(t('materials.transfer.errors.noMaterial'))).toBeVisible();
  expect(screen.getByRole('dialog')).toBeInTheDocument();
});

test('transfer: a 409 STOCK_INSUFFICIENT at save keeps the modal and says the quantity no longer fits', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/stock-transfers`, () =>
      HttpResponse.json(
        { error: { code: 'STOCK_INSUFFICIENT', message: 'short', details: { availableMilli: 1 } } },
        { status: 409 },
      ),
    ),
  );
  const { user, quantity, submit, pickPersons } = await openTransfer('Topaz 100 EC');
  await user.type(quantity, '1');
  await pickPersons();
  await waitFor(() => expect(submit).toBeEnabled());
  await user.click(submit);
  expect(await screen.findByText(t('materials.transfer.errors.quantity'))).toBeVisible();
  expect(screen.getByRole('dialog')).toBeInTheDocument();
});

// BW8h3 (BR-08, the caller's rule «a save must not wait for a pending preview»): the save no longer stays grey.
test('transfer: a failed preview says so under the quantity and leaves the save to the backend', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/stock-transfers/preview`, () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'boom' } }, { status: 500 }),
    ),
  );
  const { user, dialog, quantity, submit, pickPersons } = await openTransfer('Topaz 100 EC');
  await pickPersons();
  await user.type(quantity, '2');
  expect(await dialog.findByText(t('common.errors.generic'))).toBeVisible();
  expect(submit).toBeEnabled();
});

// Beh and payer permission (16i, AN-83, AN-91).
async function fillCreditTopaz(form: Awaited<ReturnType<typeof openPurchase>>, price = '48') {
  const { user, field, pick } = form;
  await pick('materials.purchaseForm.material', 'Topaz 100 EC');
  await user.type(field('materials.purchaseForm.quantity'), '10');
  await user.type(field('materials.purchaseForm.price'), price);
  await user.selectOptions(field('materials.purchaseForm.pay'), 'CREDIT');
  await pick('materials.purchaseForm.assignedBy', 'Elşən Quliyev');
  await pick('materials.purchaseForm.supplier', 'AgroKimya MMC');
}
const payerField = (drawer: Awaited<ReturnType<typeof openPurchase>>['drawer']) =>
  drawer.queryByLabelText(new RegExp(`^${t('materials.purchaseForm.paidBy')}`));

test('beh: a credit purchase with a beh asks «Ödəyən» from permitted payers and pays it out of the kassa', async () => {
  const form = await openPurchase();
  const { user, drawer, field, pick, save } = form;
  await fillCreditTopaz(form);
  expect(payerField(drawer)).toBeNull();
  await user.type(field('materials.purchaseForm.advance'), '100');
  const payer = payerField(drawer);
  if (!payer) throw new Error('no «Ödəyən» with a beh');
  await user.click(payer);
  // The drivers of the mock may not pay out of the kassa (R-53): they are not offered.
  expect(await drawer.findByRole('option', { name: 'Rauf Hüseynov' })).toBeVisible();
  expect(drawer.queryByRole('option', { name: 'Elnur Məmmədov' })).not.toBeInTheDocument();
  expect(drawer.queryByRole('option', { name: 'Kamran Əliyev' })).not.toBeInTheDocument();
  await user.click(drawer.getByRole('option', { name: 'Rauf Hüseynov' }));
  await pick('materials.purchaseForm.assignedBy', 'Elşən Quliyev');
  await save();
  expect(
    await screen.findByText(t('materials.purchaseForm.createdAdvance', { amount: money(10_000) })),
  ).toBeVisible();
  apiAs('sahib@shoomla.az');
  const after = await materialsApi.previewPurchase({ farmId: 'f1' });
  expect(after.cashBalance).toBe(1_250_000 - 10_000);
});

test('beh: the whole amount or more than the kassa is the backend answer and blocks the save', async () => {
  const form = await openPurchase();
  const { user, drawer, field } = form;
  await fillCreditTopaz(form, '5000');
  const advance = field('materials.purchaseForm.advance');
  await user.type(advance, '20000');
  expect(
    await drawer.findByText(
      t('materials.purchaseForm.errors.advanceOverBalance', {
        farm: 'Quba Bağı',
        balance: money(1_250_000),
      }),
    ),
  ).toBeVisible();
  await user.clear(advance);
  await user.type(advance, '50000');
  expect(
    await drawer.findByText(
      t('materials.purchaseForm.errors.advanceOverAmount', { amount: money(5_000_000) }),
    ),
  ).toBeVisible();
  expect(drawer.getByRole('button', { name: t('common.actions.save') })).toBeDisabled();
});

test('payer: the cash payer list leaves out people without the cash permission; a 422 R-53 shows on «Ödəyən»', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/purchases`, () =>
      HttpResponse.json(
        {
          error: {
            code: 'VALIDATION',
            message: 'no permission',
            rule: 'R-53',
            details: { field: 'paidById' },
          },
        },
        { status: 422 },
      ),
    ),
  );
  const form = await openPurchase();
  const { user, drawer, field, save } = form;
  await fillCashTopaz(form);
  await user.clear(field('materials.purchaseForm.paidBy'));
  expect(await drawer.findByRole('option', { name: 'Elşən Quliyev' })).toBeVisible();
  expect(drawer.queryByRole('option', { name: 'Kamran Əliyev' })).not.toBeInTheDocument();
  await user.click(drawer.getByRole('option', { name: 'Rauf Hüseynov' }));
  await save();
  expect(
    await drawer.findByText(t('materials.purchaseForm.errors.noCashPermission')),
  ).toBeVisible();
});

test('beh: a real ÖD receipt leaves the kassa and lowers the supplier debt, the purchase stays credit', async () => {
  apiAs('sahib@shoomla.az');
  const body: PurchaseRequest = {
    farmId: 'f1',
    materialId: 'mat-f1-topaz',
    quantityMilli: 10_000,
    unitPrice: 4_800,
    kind: 'EXPENSE',
    payMethod: 'CREDIT',
    partyId: 'pty-s-02',
    businessDate: todayIso(),
    assignedById: 'emp-f1-1',
  };
  const kassaBefore = (await materialsApi.previewPurchase({ farmId: 'f1' })).cashBalance;
  const debtBefore = await financeApi.partyBalance('f1', 'pty-s-02');
  const purchase = await materialsApi.createPurchase({
    ...body,
    advance: { amount: 10_000, paidById: 'emp-f1-2' },
    clientUuid: 'beh-1',
  });
  expect(purchase.advance?.docNo).toMatch(/^ÖD-/);
  await expect(materialsApi.previewPurchase({ farmId: 'f1' })).resolves.toMatchObject({
    cashBalance: kassaBefore - 10_000,
  });
  const balance = await financeApi.partyBalance('f1', 'pty-s-02');
  expect(JSON.stringify(balance)).toContain(purchase.docNo);
  // 480 ₼ on credit less the 100 ₼ beh: the rest stays payable, on top of the supplier's earlier debt.
  expect(Math.abs(balance.amount) - Math.abs(debtBefore.amount)).toBe(38_000);
});

test('R-52: a purchase with a beh and a transfer into a locked day answer 423, nothing moves', async () => {
  apiAs('sahib@shoomla.az');
  const lockDate = FARM_SETTINGS.f2?.lockDate ?? null;
  const settings = FARM_SETTINGS.f2;
  if (!settings) throw new Error('no f2 settings');
  FARM_SETTINGS.f2 = { ...settings, lockDate: '2099-12-31' };
  FARM_SETTINGS.f1 = { ...FARM_SETTINGS.f1!, lockDate: '2099-12-31' };
  try {
    const kassaBefore = (await materialsApi.previewPurchase({ farmId: 'f1' })).cashBalance;
    await expect(
      materialsApi.createPurchase({
        farmId: 'f1',
        materialId: 'mat-f1-topaz',
        quantityMilli: 10_000,
        unitPrice: 4_800,
        kind: 'EXPENSE',
        payMethod: 'CREDIT',
        partyId: 'pty-s-02',
        businessDate: todayIso(),
        assignedById: 'emp-f1-1',
        advance: { amount: 10_000, paidById: 'emp-f1-2' },
        clientUuid: 'lock-1',
      }),
    ).rejects.toMatchObject({ status: 423, code: 'LOCKED', rule: 'R-52' });
    await expect(
      materialsApi.createTransfer({
        fromFarmId: 'f1',
        toFarmId: 'f2',
        materialId: 'mat-f1-topaz',
        quantityMilli: 1_000,
        businessDate: todayIso(),
        requestedById: 'emp-f2-1',
        handedOverById: 'emp-f1-1',
        clientUuid: 'lock-2',
      }),
    ).rejects.toMatchObject({ status: 423, rule: 'R-52' });
    const stock = await materialsApi.stock('f1');
    expect(stock.find((row) => row.materialId === 'mat-f1-topaz')?.inStockMilli).toBe(7_500);
    await expect(materialsApi.previewPurchase({ farmId: 'f1' })).resolves.toMatchObject({
      cashBalance: kassaBefore,
    });
  } finally {
    FARM_SETTINGS.f2 = { ...settings, lockDate };
    FARM_SETTINGS.f1 = { ...FARM_SETTINGS.f1, lockDate: null };
  }
});

// S4 (owner rule 2026-11-09): one request per click on a busy machine, a spinner while it runs.
describe('S4 request buttons', () => {
  test('RB-17: the purchase save sends one POST, busy, the drawer cannot be cancelled meanwhile', async () => {
    const posts = recordRequests('POST', /\/v1\/purchases$/);
    const form = await openPurchase();
    await fillCashTopaz(form);
    const save = form.drawer.getByRole('button', { name: t('common.actions.save') });
    await waitFor(() => expect(save).toBeEnabled());
    await slowDoubleClick(save);
    expect(save).toHaveAttribute('aria-busy', 'true');
    expect(form.drawer.getByRole('button', { name: t('common.actions.cancel') })).toBeDisabled();
    expect(
      await screen.findByText(t('materials.purchaseForm.created', { docNo: 'MA-010' })),
    ).toBeVisible();
    expect(posts).toHaveLength(1);
  });

  test('RB-18: a double click on the quick supplier row adds one supplier; the picker is busy meanwhile', async () => {
    const posts = recordRequests('POST', /\/v1\/parties$/);
    const { user, drawer, field } = await openPurchase();
    const supplier = field('materials.purchaseForm.supplier');
    await user.click(supplier);
    await user.type(supplier, 'Kənd Təchizat');
    const add = drawer.getByRole('button', {
      name: t('materials.purchaseForm.quickSupplier', { name: 'Kənd Təchizat' }),
    });
    const release = holdRequests('post', '/v1/parties');
    await slowDoubleClick(add);
    expect(supplier).toHaveAttribute('aria-busy', 'true');
    expect(supplier).toBeDisabled();
    // Gate G-4: a close would drop the pick of the new supplier.
    expect(drawer.getByRole('button', { name: t('common.actions.cancel') })).toBeDisabled();
    release();
    await waitFor(() => expect(supplier).toHaveValue('Kənd Təchizat'));
    expect(supplier).toBeEnabled();
    expect(posts).toHaveLength(1);
    expect(db.parties.filter((party) => party.name === 'Kənd Təchizat')).toHaveLength(1);
  });

  test('RB-16: «Qiymətləri yadda saxla» sends one request', async () => {
    const posts = recordRequests('POST', '/v1/price-overrides');
    const { user, dialog, unpriced } = await openBulkPrice();
    const urea = unpriced.find((batch) => batch.materialName === 'Karbamid')!;
    await user.type(priceInput(dialog, 'Karbamid', urea.docNo ?? ''), '1,2');
    const save = dialog.getByRole('button', { name: t('materials.bulkPrice.save') });
    await slowDoubleClick(save);
    expect(save).toHaveAttribute('aria-busy', 'true');
    expect(await screen.findByText(t('materials.bulkPrice.saved', { count: 1 }))).toBeVisible();
    expect(posts).toHaveLength(1);
  });

  test('RB-15: the stocktake save sends one request', async () => {
    const posts = recordRequests('POST', /\/v1\/stocktakes$/);
    const { user, dialog, counted, save } = await openStocktake();
    await user.type(counted, '7,5');
    await dialog.findByText(t('materials.stocktake.diff.EQUAL'));
    await waitFor(() => expect(save).toBeEnabled());
    await slowDoubleClick(save);
    expect(save).toHaveAttribute('aria-busy', 'true');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(posts).toHaveLength(1);
  });

  test('RB-14: «Transfer et» sends one request', async () => {
    const posts = recordRequests('POST', /\/v1\/stock-transfers$/);
    const { user, quantity, submit, pickPersons } = await openTransfer('Topaz 100 EC');
    await user.type(quantity, '3');
    await pickPersons();
    await waitFor(() => expect(submit).toBeEnabled());
    await slowDoubleClick(submit);
    expect(submit).toHaveAttribute('aria-busy', 'true');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(posts).toHaveLength(1);
  });
});
