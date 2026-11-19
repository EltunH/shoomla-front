import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http } from 'msw';
import { createSessionBridge } from '@/features/auth';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { financeApi } from '@/features/finance/api/financeApi';
import { taraKeys } from '@/features/materials/api/taraApi';
import { db } from '@/mocks/db';
import { apiError } from '@/mocks/respond';
import { taraCalc } from '@/mocks/tara';
import { configureApiAuth } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

// S3 group FC, slice FC2 (docs/inventory/drafts/finance-income-tara-fc2.md): the sale's tara block in «Yeni gəlir»
// (audit D-10): lines with the farm's types, «Qayıdır» / «Qayıtmır», the farm balance, the value line (owner Q373 a), the
// save gate, and the save: one TA receipt per line and one automatic «Qablaşdırma» expense for the priced non-returning
// lines (3.08-finance.md:185). Balances, values and the over check are the sale preview's (AN-122 extension).
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) => (text ?? '').replace(/[  ]/g, ' ');
const money = (qepik: number) => plain(formatMoney(qepik));
const farmBalance = (typeId: string, farmId = 'f1') =>
  taraCalc(db.taraMoves, db.taraTypes).balanceOf(`f:${farmId}`, typeId) / 1000;

async function openDrawer(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(MODULE_PATHS.finance);
  await screen.findByText(t('finance.income.summaryTitle'));
  await view.user.click(screen.getByRole('button', { name: t('finance.tabs.income.action') }));
  const drawer = within(await screen.findByRole('dialog', { name: t('finance.incomeForm.title') }));
  const pick = async (label: RegExp, query: string, option: RegExp) => {
    await view.user.type(drawer.getByRole('combobox', { name: label }), query);
    await view.user.click(await drawer.findByRole('option', { name: option }));
  };
  const taraSwitch = () => drawer.getByRole('switch', { name: t('finance.incomeForm.tara') });
  const types = () => drawer.queryAllByRole('combobox', { name: t('finance.incomeForm.taraType') });
  const counts = () =>
    drawer.queryAllByRole('spinbutton', { name: t('finance.incomeForm.taraQty') });
  const save = () => drawer.getByRole('button', { name: t('finance.incomeForm.save') });
  /** A sale that saves without tara: Fuji 10 kq × 2 ₼, Bakı Marketləri, cash with a receiver. */
  const fillSale = async () => {
    await pick(/^Məhsul & sort/, 'Fuji', /^Fuji — Alma/);
    await view.user.type(drawer.getByRole('textbox', { name: /^Miqdar/ }), '10');
    await view.user.type(drawer.getByRole('textbox', { name: /^Qiymət/ }), '2');
    await pick(/^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
    await pick(/^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
    await waitFor(() => expect(save()).toBeEnabled());
  };
  return { ...view, drawer, pick, taraSwitch, types, counts, save, fillSale };
}
const setCount = (input: HTMLElement, value: string) =>
  fireEvent.change(input, { target: { value } });

test('B-1, T-2, T-14: the switch turns on one row with the first type, «Qayıdır» and the farm balance; no «Tezliklə»', async () => {
  const { drawer, user, taraSwitch, types, counts } = await openDrawer();
  expect(drawer.queryByText(t('common.soon'))).toBeNull();
  expect(taraSwitch()).toHaveAttribute('aria-checked', 'false');
  expect(types()).toHaveLength(0);
  await user.click(taraSwitch());
  expect(taraSwitch()).toHaveAttribute('aria-checked', 'true');
  await waitFor(() => expect(types()[0]).toHaveDisplayValue('Plastik yeşik'));
  // The farm's active types only (Köhnə səbət is off).
  expect(
    within(types()[0]!)
      .getAllByRole('option')
      .map((option) => option.textContent),
  ).toEqual(['Plastik yeşik', 'Taxta palet', 'Bim']);
  expect(counts()[0]).toHaveValue(null);
  expect(drawer.getByRole('button', { name: t('finance.incomeForm.taraReturns') })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(
    await drawer.findByText(
      t('finance.incomeForm.taraBalance', { qty: String(farmBalance('tt-f1-box')) }),
    ),
  ).toBeVisible();
  expect(drawer.getByText(t('finance.incomeForm.taraHelp'))).toBeVisible();
});

test('B-2, B-3, B-4, B-5: the count gates the save; over the balance «Anbarda bu qədər yoxdur.»', async () => {
  const { user, drawer, taraSwitch, counts, save, fillSale } = await openDrawer();
  await fillSale();
  await user.click(taraSwitch());
  const balance = farmBalance('tt-f1-box');
  // The switch on with an empty count: grey.
  await waitFor(() => expect(save()).toBeDisabled());
  for (const value of ['0', '-1']) {
    setCount(counts()[0]!, value);
    await waitFor(() => expect(save()).toBeDisabled());
    expect(drawer.queryByText(t('finance.incomeForm.taraOver'))).toBeNull();
  }
  for (const value of ['2.5', String(balance)]) {
    setCount(counts()[0]!, value);
    await waitFor(() => expect(save()).toBeEnabled());
  }
  for (const value of [String(balance + 1), '99999']) {
    setCount(counts()[0]!, value);
    expect(await drawer.findByText(t('finance.incomeForm.taraOver'))).toBeVisible();
    expect(save()).toBeDisabled();
  }
});

test('B-6, B-7 (Q373 a), B-8: «Qayıtmır» shows the backend value once a count is typed; an unpriced type says so', async () => {
  db.taraTypes = db.taraTypes.map((type) =>
    type.id === 'tt-f1-bim' ? { ...type, price: null } : type,
  );
  const { user, drawer, taraSwitch, counts, types } = await openDrawer();
  await user.click(taraSwitch());
  await user.click(drawer.getByRole('button', { name: t('finance.incomeForm.taraNoReturn') }));
  // No count yet: no value line and no false «no price» (Plastik yeşik is 3 ₼).
  await new Promise((resolve) => setTimeout(resolve, 600));
  expect(drawer.queryByText(/^Dəyəri mayaya yazılacaq/)).toBeNull();
  expect(drawer.queryByText(t('finance.incomeForm.taraNoPrice'))).toBeNull();
  setCount(counts()[0]!, '3');
  expect(
    await drawer.findByText(t('finance.incomeForm.taraValue', { amount: money(900) })),
  ).toBeVisible();
  await user.selectOptions(types()[0]!, 'Bim');
  expect(await drawer.findByText(t('finance.incomeForm.taraNoPrice'))).toBeVisible();
  // Back to «Qayıdır»: no line.
  await user.click(drawer.getByRole('button', { name: t('finance.incomeForm.taraReturns') }));
  await waitFor(() => expect(drawer.queryByText(t('finance.incomeForm.taraNoPrice'))).toBeNull());
});

test('B-9, B-10, B-11, B-12: «Tara sətri», × on every row, off and on, a type change', async () => {
  const { user, drawer, taraSwitch, types, save, fillSale } = await openDrawer();
  await fillSale();
  await user.click(taraSwitch());
  await user.click(drawer.getByRole('button', { name: t('finance.incomeForm.taraAdd') }));
  expect(types()).toHaveLength(2);
  expect(types()[1]).toHaveDisplayValue('Plastik yeşik');
  await user.selectOptions(types()[1]!, 'Taxta palet');
  expect(
    await drawer.findByText(
      t('finance.incomeForm.taraBalance', { qty: String(farmBalance('tt-f1-pallet')) }),
    ),
  ).toBeVisible();
  // Off keeps the rows (P:15700), on shows them again.
  await user.click(taraSwitch());
  expect(types()).toHaveLength(0);
  await user.click(taraSwitch());
  expect(types()).toHaveLength(2);
  while (drawer.queryAllByRole('button', { name: t('finance.incomeForm.taraRemove') }).length) {
    await user.click(
      drawer.getAllByRole('button', { name: t('finance.incomeForm.taraRemove') })[0]!,
    );
  }
  expect(types()).toHaveLength(0);
  expect(taraSwitch()).toHaveAttribute('aria-checked', 'true');
  await waitFor(() => expect(save()).toBeDisabled());
  // On again with no rows: one fresh row.
  await user.click(taraSwitch());
  await user.click(taraSwitch());
  expect(types()).toHaveLength(1);
});

test('B-13: a farm without active tara types: the amber line, an empty row, grey save', async () => {
  db.taraTypes = db.taraTypes.filter((type) => type.farmId !== 'f1');
  const { user, drawer, taraSwitch, save, fillSale } = await openDrawer();
  await fillSale();
  await user.click(taraSwitch());
  expect(await drawer.findByText(t('finance.incomeForm.taraNoTypes'))).toBeVisible();
  expect(save()).toBeDisabled();
});

test('B-14, T-21: another farm in the drawer: its own types; the lines start again', async () => {
  const { user, drawer, taraSwitch, types } = await openDrawer();
  await user.click(taraSwitch());
  await user.click(drawer.getByRole('button', { name: t('finance.incomeForm.taraAdd') }));
  await user.selectOptions(drawer.getByRole('combobox', { name: /^Bağ/ }), 'Şamaxı Bağı');
  await waitFor(() => expect(types()).toHaveLength(1));
  await waitFor(() =>
    expect(
      within(types()[0]!)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['Plastik yeşik', 'Bim']),
  );
  expect(
    await drawer.findByText(
      t('finance.incomeForm.taraBalance', { qty: String(farmBalance('tt-f2-box', 'f2')) }),
    ),
  ).toBeVisible();
});

test('B-15: «Xidmət / Digər gəlir» has no tara block', async () => {
  const { user, drawer } = await openDrawer();
  await user.click(drawer.getByRole('button', { name: t('finance.incomeForm.kindOther') }));
  expect(drawer.queryByRole('switch', { name: t('finance.incomeForm.tara') })).toBeNull();
});

test('B-16, B-17: one save on a double click: TA gonder + TA satis, the auto «Qablaşdırma» retro expense linked to the sale', async () => {
  const posts = recordRequests('POST', /\/v1\/finance\/sales$/);
  const { user, drawer, taraSwitch, types, counts, save, fillSale } = await openDrawer();
  const box = farmBalance('tt-f1-box');
  const pallet = farmBalance('tt-f1-pallet');
  const moves = db.taraMoves.length;
  await fillSale();
  await user.click(taraSwitch());
  setCount(counts()[0]!, '2');
  await user.click(drawer.getByRole('button', { name: t('finance.incomeForm.taraAdd') }));
  await user.selectOptions(types()[1]!, 'Taxta palet');
  setCount(counts()[1]!, '1');
  await user.click(
    drawer.getAllByRole('button', { name: t('finance.incomeForm.taraNoReturn') })[1]!,
  );
  expect(
    await drawer.findByText(t('finance.incomeForm.taraValue', { amount: money(1500) })),
  ).toBeVisible();
  await waitFor(() => expect(save()).toBeEnabled());
  await slowDoubleClick(save());
  expect(await screen.findByText('GS-007 — gəlir qeyd olundu')).toBeVisible();
  expect(posts).toHaveLength(1);
  const sale = db.financeEvents.find((item) => item.docNo === 'GS-007')!;
  const written = db.taraMoves.slice(moves);
  expect(written).toMatchObject([
    {
      kind: 'gonder',
      typeId: 'tt-f1-box',
      qtyMilli: 2000,
      from: 'f:f1',
      to: 'p:Bakı Marketləri ASC',
      date: sale.businessDate,
      note: 'Satış yükü ilə — GS-007',
    },
    {
      kind: 'satis',
      typeId: 'tt-f1-pallet',
      qtyMilli: 1000,
      to: 'p:Bakı Marketləri ASC',
      note: 'Satış yükü ilə — GS-007 · qayıtmır',
    },
  ]);
  expect(farmBalance('tt-f1-box')).toBe(box - 2);
  expect(farmBalance('tt-f1-pallet')).toBe(pallet - 1);
  const expense = db.financeEvents.find(
    (item) => item.kind === 'EXPENSE' && item.shipmentIds?.includes(sale.id),
  );
  expect(expense).toMatchObject({
    categoryId: 'fc-f1-packaging',
    amount: 1500,
    payment: 'RETRO',
    partyId: sale.partyId,
    businessDate: sale.businessDate,
    note: `Export tarası — 1 Taxta palet (${written[1]!.id}) · satış: GS-007`,
  });
});

// FC pre-gate reader check (fcx-tara, 2026-11-19): Materiallar › Tara read before the sale kept «bağda 43» after it.
test('a sale with tara lines marks the cached Tara reads stale (balances, journal)', async () => {
  const { user, taraSwitch, counts, save, fillSale, queryClient } = await openDrawer();
  const balances = taraKeys.balances('f1');
  queryClient.setQueryData(balances, []);
  await fillSale();
  await user.click(taraSwitch());
  setCount(counts()[0]!, '2');
  await waitFor(() => expect(save()).toBeEnabled());
  await user.click(save());
  expect(await screen.findByText('GS-007 — gəlir qeyd olundu')).toBeVisible();
  await waitFor(() => expect(queryClient.getQueryState(balances)?.isInvalidated).toBe(true));
});

test('B-18: a refused save (422 over the balance) keeps the drawer and its lines, shows the error', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/finance/sales`, () =>
      apiError(422, 'VALIDATION', 'Balans çatmır', {
        rule: 'R-54',
        details: { field: 'taraLines' },
      }),
    ),
  );
  const { user, taraSwitch, counts, save, fillSale } = await openDrawer();
  await fillSale();
  await user.click(taraSwitch());
  setCount(counts()[0]!, '2');
  await waitFor(() => expect(save()).toBeEnabled());
  await user.click(save());
  expect(await screen.findByText(t('finance.incomeForm.taraRefused'))).toBeVisible();
  expect(screen.getByRole('dialog', { name: t('finance.incomeForm.title') })).toBeVisible();
  expect(counts()[0]).toHaveValue(2);
});

test('B-21: «Bütün bağlar» opens the drawer on a concrete farm with its types', async () => {
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  const { user, taraSwitch, types } = await openDrawer();
  await user.click(taraSwitch());
  await waitFor(() => expect(types()[0]).toHaveDisplayValue('Plastik yeşik'));
});

// The mock's rules (AN-122 / AN-90 extension): the backend decides; these pin what the frontend relies on.
describe('mock sale preview and save with tara lines', () => {
  const sale = {
    farmId: 'f1',
    businessDate: '2026-10-20',
    payment: 'PAID' as const,
    varietyId: 'var-f1-fuji',
    quantityGram: 10_000,
    price: 200,
  };
  beforeEach(() => {
    signInAs('sahib@shoomla.az');
    configureApiAuth(createSessionBridge(() => undefined));
  });

  test('preview: the farm types with balances, per line the balance, the cumulative over check and the value', async () => {
    const box = farmBalance('tt-f1-box') * 1000;
    const preview = await financeApi.incomePreview({
      ...sale,
      taraLines: [
        { typeId: 'tt-f1-box', quantityMilli: box, returns: true },
        { typeId: 'tt-f1-box', quantityMilli: 1000, returns: false },
        { typeId: 'tt-f1-pallet', quantityMilli: 2000, returns: false },
      ],
    });
    expect(preview.tara?.types.map((type) => type.name)).toEqual([
      'Plastik yeşik',
      'Taxta palet',
      'Bim',
    ]);
    expect(preview.tara?.types[0]?.inFarmMilli).toBe(box);
    expect(preview.tara?.lines).toEqual([
      { balanceMilli: box, isOver: false, hasPrice: true, value: null },
      // The same type twice: the second passes the balance (no negative balance, 3.07-materials.md:243).
      { balanceMilli: box, isOver: true, hasPrice: true, value: 300 },
      {
        balanceMilli: farmBalance('tt-f1-pallet') * 1000,
        isOver: false,
        hasPrice: true,
        value: 3000,
      },
    ]);
    // Other income: no tara.
    expect(
      (
        await financeApi.incomePreview({
          farmId: 'f1',
          businessDate: '2026-10-20',
          payment: 'PAID',
          amount: 100,
        })
      ).tara,
    ).toBeNull();
  });

  test('save: a line over the balance is refused 422 and nothing is written', async () => {
    const party = db.parties.find((item) => item.name === 'Bakı Marketləri ASC')!;
    const sales = db.financeEvents.length;
    const moves = db.taraMoves.length;
    await expect(
      financeApi.createIncome({
        ...sale,
        partyId: party.id,
        receivedById: 'emp-f1-1',
        clientUuid: crypto.randomUUID(),
        taraLines: [{ typeId: 'tt-f1-box', quantityMilli: 99_999_000, returns: true }],
      }),
    ).rejects.toMatchObject({ status: 422, field: 'taraLines' });
    expect(db.financeEvents).toHaveLength(sales);
    expect(db.taraMoves).toHaveLength(moves);
  });

  test('save: returning lines only write no expense; the receipt detail names the auto expense of a non-returning one', async () => {
    const party = db.parties.find((item) => item.name === 'Bakı Marketləri ASC')!;
    const events = db.financeEvents.length;
    await financeApi.createIncome({
      ...sale,
      partyId: party.id,
      receivedById: 'emp-f1-1',
      clientUuid: crypto.randomUUID(),
      taraLines: [{ typeId: 'tt-f1-box', quantityMilli: 1000, returns: true }],
    });
    expect(db.financeEvents).toHaveLength(events + 1);
    await financeApi.createIncome({
      ...sale,
      partyId: party.id,
      receivedById: 'emp-f1-1',
      clientUuid: crypto.randomUUID(),
      taraLines: [{ typeId: 'tt-f1-pallet', quantityMilli: 1000, returns: false }],
    });
    const expense = db.financeEvents.find((item) =>
      item.note?.startsWith('Export tarası — 1 Taxta palet'),
    )!;
    expect(expense.amount).toBe(1500);
    // The kassa: a retro record does not move it.
    const kassa = (
      await financeApi.expenses(
        'f1',
        'EXPENSE',
        'ALL',
        { q: '', from: '', to: '', state: null, categoryIds: '' },
        200,
      )
    ).items.find((row) => row.id === expense.id);
    expect(kassa?.state).toBe('RETRO');
  });
});
