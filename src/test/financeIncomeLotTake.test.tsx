import { screen, waitFor, within, type BoundFunctions, type queries } from '@testing-library/react';
import i18n from 'i18next';
import { createSessionBridge } from '@/features/auth';
import { financeApi } from '@/features/finance/api/financeApi';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { VARIETIES } from '@/mocks/plantings';
import { configureApiAuth, isApiError } from '@/shared/api';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatKg } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';

// S3 B8a (audit D-1, plan 17r-4): the sale lot block «Lotdan götür» of «Yeni gəlir» (inventory
// docs/inventory/drafts/finance-income-lot-take.md, maps wiki/prototype/Finance Income Drawer Logic.md §3, Finance
// Lots Logic.md §6.1). Mock seed, Quba Bağı: Golden harvested 3 500 kq, sold 3 200 kq (remainder 300 kq); own open
// lots of Golden LT-001 300 kq (20.07.2026, Quba Soyuducu MMC — kənar) and LT-002 1 500 kq (05.10.2026, own; S3 FC4
// raised it from 500 kq so a lot reaches tons).
const t = i18n.t.bind(i18n);
const f = (key: string, options: Record<string, unknown> = {}) =>
  t(`finance.incomeForm.lots.${key}` as never, options as never) as unknown as string;
const plain = (text: string | null | undefined) => (text ?? '').replace(/[\u00a0\u202f]/g, ' ');
const kg = (gram: number) => plain(formatKg(gram));

async function openDrawer() {
  signInAs('sahib@shoomla.az');
  const view = renderApp(MODULE_PATHS.finance);
  await screen.findByText(t('finance.income.summaryTitle'));
  await view.user.click(screen.getByRole('button', { name: t('finance.tabs.income.action') }));
  const box = await screen.findByRole('dialog', { name: t('finance.incomeForm.title') });
  const drawer = within(box);
  const pick = async (label: RegExp, query: string, option: RegExp) => {
    await view.user.type(drawer.getByRole('combobox', { name: label }), query);
    await view.user.click(await drawer.findByRole('option', { name: option }));
  };
  const type = async (label: RegExp, value: string) => {
    const input = drawer.getByRole('textbox', { name: label });
    await view.user.clear(input);
    if (value) await view.user.type(input, value);
  };
  const text = () => plain(box.textContent);
  return { ...view, box, drawer, pick, type, text };
}
type Scope = BoundFunctions<typeof queries>;
const lotSwitch = (drawer: Scope) => drawer.findByRole('switch', { name: f('switch') });
const lotSelect = (drawer: Scope, n: number) =>
  drawer.getByRole('combobox', { name: f('lineLot', { n }) });
const lotQty = (drawer: Scope, n: number) =>
  drawer.getByRole('textbox', { name: f('lineQty', { n }) });

function purchaseLot(varietyName = 'Golden', quantityGram = 400_000) {
  // A purchase lot's sort is a sort of the farm's catalogue (`LotLineDTO.varietyId`, BW8j4), planted or not.
  if (!VARIETIES.some((item) => item.farmId === 'f1' && item.name === varietyName)) {
    const golden = VARIETIES.find((item) => item.id === 'var-f1-golden')!;
    VARIETIES.push({
      ...golden,
      id: `var-f1-${varietyName.toLowerCase()}`,
      name: varietyName,
      systemKey: null,
    });
  }
  const own = db.storageLots[0]!;
  db.storageLots.push({
    ...structuredClone(own),
    id: 'lot-buy',
    docNo: 'LT-009',
    businessDate: '2026-10-20',
    isPurchase: true,
    location: { kind: 'OWN' },
    lines: [{ varietyName, quantityGram, unitPrice: 50 }],
  });
}

test('I-1, I-2, I-4, I-6, I-11: an open lot of the sort → the hint; the switch shows one line on the first lot', async () => {
  const { user, drawer, pick, text } = await openDrawer();
  await pick(/^Məhsul & sort/, 'Golden', /^Golden — Alma/);
  expect(
    await drawer.findByText(plain(f('hint', { count: 2, ids: 'LT-002, LT-001' }))),
  ).toBeVisible();
  expect(await lotSwitch(drawer)).not.toBeChecked();
  expect(drawer.queryByRole('combobox', { name: f('lineLot', { n: 1 }) })).toBeNull();

  await user.click(await lotSwitch(drawer));
  expect(await lotSwitch(drawer)).toBeChecked();
  expect(drawer.queryByText(plain(f('hint', { count: 2, ids: 'LT-002, LT-001' })))).toBeNull();
  const select = lotSelect(drawer, 1);
  expect(
    within(select)
      .getAllByRole('option')
      .map((item) => plain(item.textContent)),
  ).toEqual([
    f('pick'),
    `LT-002 · 05.10.2026 · Quba Bağı — öz · Golden qalıq ${kg(1_500_000)}`,
    `LT-001 · 20.07.2026 · Quba Soyuducu MMC — kənar · Golden qalıq ${kg(300_000)}`,
  ]);
  expect(select).toHaveValue('lot-002');
  // No sale quantity yet: the line kq stays empty (live B1).
  expect(lotQty(drawer, 1)).toHaveValue('');
  expect(text()).toContain(plain(f('left', { left: formatKg(1_500_000) })));
  expect(text()).toContain(plain(f('help')));
});

test('I-8, I-9, I-10: the backend checks the lines: over the lot, over the sale, the split rest', async () => {
  const { drawer, type, text } = await openDrawer().then(async (view) => {
    await view.pick(/^Məhsul & sort/, 'Golden', /^Golden — Alma/);
    await view.type(/^Miqdar/, '50');
    await view.user.click(await lotSwitch(view.drawer));
    return view;
  });
  await type(new RegExp(`^${f('lineQty', { n: 1 })}`), '20');
  await waitFor(() =>
    expect(text()).toContain(plain(f('split', { sum: formatKg(20_000), rest: formatKg(30_000) }))),
  );
  // A decimal kq stays exact (prototype «lotdan 2.5 kq + … 47.5 kq», the app writes the decimal comma).
  await type(new RegExp(`^${f('lineQty', { n: 1 })}`), '2.5');
  await waitFor(() =>
    expect(text()).toContain(plain(f('split', { sum: '2,5 kq', rest: '47,5 kq' }))),
  );
  await type(new RegExp(`^${f('lineQty', { n: 1 })}`), '60');
  await waitFor(() =>
    expect(text()).toContain(plain(f('sumOver', { sum: formatKg(60_000), qty: formatKg(50_000) }))),
  );
  expect(text()).not.toContain(plain(f('lineOver')));
  // Over LT-002's 1 500 kq.
  await type(new RegExp(`^${f('lineQty', { n: 1 })}`), '1600');
  await waitFor(() => expect(text()).toContain(plain(f('lineOver'))));
  expect(drawer.getByRole('button', { name: t('finance.incomeForm.save') })).toBeDisabled();
});

test('I-5, I-7: «Lot sətri» adds a line; picking a lot fills an empty kq with min(rest of the sale, remainder)', async () => {
  const { user, drawer, pick, type } = await openDrawer();
  await pick(/^Məhsul & sort/, 'Golden', /^Golden — Alma/);
  await type(/^Miqdar/, '50');
  await user.click(await lotSwitch(drawer));
  await type(new RegExp(`^${f('lineQty', { n: 1 })}`), '20');
  await user.click(drawer.getByRole('button', { name: f('add') }));
  expect(lotSelect(drawer, 2)).toHaveValue('');
  await user.selectOptions(lotSelect(drawer, 2), 'lot-002');
  expect(lotQty(drawer, 2)).toHaveValue('30');
  await user.click(drawer.getByRole('button', { name: f('remove', { n: 2 }) }));
  expect(drawer.queryByRole('combobox', { name: f('lineLot', { n: 2 }) })).toBeNull();
});

test('I-15, I-16, I-19: a valid sale sends `lotTake`; the lot remainder drops by it; the same lot twice blocks the save', async () => {
  const sales = recordRequests('POST', /\/finance\/sales$/);
  const { user, drawer, pick, type } = await openDrawer();
  await pick(/^Məhsul & sort/, 'Golden', /^Golden — Alma/);
  await type(/^Miqdar/, '50');
  await type(/^Qiymət/, '1');
  await pick(/^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
  await pick(/^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
  await user.type(
    await drawer.findByRole('textbox', { name: t('finance.incomeForm.phiReason') }),
    'Yalnız şirəyə gedir',
  );
  await user.click(await lotSwitch(drawer));
  await type(new RegExp(`^${f('lineQty', { n: 1 })}`), '20');
  await user.click(drawer.getByRole('button', { name: f('add') }));
  await user.selectOptions(lotSelect(drawer, 2), 'lot-002');
  const save = drawer.getByRole('button', { name: t('finance.incomeForm.save') });
  await waitFor(() => expect(save).toBeDisabled());
  await user.click(drawer.getByRole('button', { name: f('remove', { n: 2 }) }));
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  await waitFor(() => expect(sales.length).toBe(1));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

  configureApiAuth(createSessionBridge(() => undefined));
  const lots = await financeApi.storageLots('f1', { status: 'OPEN', q: '' });
  expect(lots.rows.find((row) => row.docNo === 'LT-002')).toMatchObject({
    soldGram: 20_000,
    remainingGram: 1_480_000,
  });
});

test('I-12: an open purchase lot of a grown sort → «Öz yığımı» / «Lotdan» must be picked', async () => {
  purchaseLot();
  const { user, drawer, pick, type } = await openDrawer();
  await pick(/^Məhsul & sort/, 'Golden', /^Golden — Alma/);
  await type(/^Miqdar/, '50');
  await type(/^Qiymət/, '1');
  await pick(/^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
  await pick(/^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
  await user.type(
    await drawer.findByRole('textbox', { name: t('finance.incomeForm.phiReason') }),
    'Yalnız şirəyə gedir',
  );
  expect(await drawer.findByText(plain(f('choice', { ids: 'LT-009' })))).toBeVisible();
  expect(drawer.queryByRole('switch', { name: f('switch') })).toBeNull();
  const save = drawer.getByRole('button', { name: t('finance.incomeForm.save') });
  expect(save).toBeDisabled();
  await user.click(drawer.getByRole('button', { name: f('sourceLot') }));
  expect(lotSelect(drawer, 1)).toHaveValue('lot-buy');
  expect(lotQty(drawer, 1)).toHaveValue('50');
  await user.click(drawer.getByRole('button', { name: f('sourceOwn') }));
  expect(drawer.queryByRole('combobox', { name: f('lineLot', { n: 1 }) })).toBeNull();
  await waitFor(() => expect(save).toBeEnabled());
});

test('I-17: with lots on, the stock amber names the part outside the lots, or the season with the own lots', async () => {
  const { user, drawer, pick, type, text } = await openDrawer();
  await pick(/^Məhsul & sort/, 'Golden', /^Golden — Alma/);
  // The season's Golden remainder is 1 800 kq (harvest 5 t, the golden data, less 3,2 t sold; gate BG3 G-26).
  await type(/^Miqdar/, '2000');
  await user.click(await lotSwitch(drawer));
  await type(new RegExp(`^${f('lineQty', { n: 1 })}`), '100');
  // 1 900 kq outside the lots against the 1 800 kq remainder.
  await waitFor(() =>
    expect(text()).toContain(
      plain(
        t('finance.incomeForm.stockOverNonLot', {
          quantity: formatKg(1_900_000),
          over: formatKg(100_000),
        }),
      ),
    ),
  );
  await type(/^Miqdar/, '1900');
  await user.selectOptions(lotSelect(drawer, 1), 'lot-002');
  await type(new RegExp(`^${f('lineQty', { n: 1 })}`), '1500');
  // 400 kq outside the lots is within the remainder; with the own lot's 1 500 kq the sale is 100 kq over the 1 800 kq.
  await waitFor(() =>
    expect(text()).toContain(
      plain(
        t('finance.incomeForm.stockOverWithLots', {
          over: formatKg(100_000),
          left: formatKg(1_800_000),
        }),
      ),
    ),
  );
  expect(text()).not.toContain('Yazdığın');
});

test('I-18: another sort or orchard clears the lot block', async () => {
  const { user, drawer, pick } = await openDrawer();
  await pick(/^Məhsul & sort/, 'Golden', /^Golden — Alma/);
  await user.click(await lotSwitch(drawer));
  expect(lotSelect(drawer, 1)).toBeVisible();
  await user.clear(drawer.getByRole('combobox', { name: /^Məhsul & sort/ }));
  await pick(/^Məhsul & sort/, 'Fuji', /^Fuji — Alma/);
  await pick(/^Məhsul & sort/, 'Golden', /^Golden — Alma/);
  expect(await drawer.findByRole('switch', { name: f('switch') })).not.toBeChecked();
});

test('I-20: the backend refuses a take over the remainder, of a closed lot, twice the same lot (R-43)', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const party = db.parties.find((item) => item.name === 'Bakı Marketləri ASC')!;
  const sale = (lotTake: { lotId: string; quantityGram: number }[]) =>
    financeApi
      .createIncome({
        clientUuid: crypto.randomUUID(),
        farmId: 'f1',
        businessDate: todayIso(),
        payment: 'RETRO',
        varietyId: 'var-f1-golden',
        quantityGram: 100_000,
        price: 100,
        saleType: 'LOCAL',
        partyId: party.id,
        // Golden on Quba Bağı has a PHI batch: its reason is asked first (AN-98).
        phiReason: 'Yalnız şirəyə gedir',
        lotTakes: lotTake,
      })
      .catch((caught: unknown) => caught);
  const rule = (error: unknown) => isApiError(error) && [error.field, error.rule];
  expect(rule(await sale([{ lotId: 'lot-001', quantityGram: 301_000 }]))).toEqual([
    'lotTakes',
    'R-43',
  ]);
  expect(
    rule(
      await sale([
        { lotId: 'lot-001', quantityGram: 10_000 },
        { lotId: 'lot-001', quantityGram: 10_000 },
      ]),
    ),
  ).toEqual(['lotTakes', 'R-43']);
  expect(
    rule(
      await sale([
        { lotId: 'lot-001', quantityGram: 200_000 },
        { lotId: 'lot-002', quantityGram: 1_000 },
      ]),
    ),
  ).toEqual(['lotTakes', 'R-43']);
  db.storageLots[0]!.status = 'CLOSED';
  expect(rule(await sale([{ lotId: 'lot-001', quantityGram: 10_000 }]))).toEqual([
    'lotTakes',
    'R-43',
  ]);
});

// ---- B8a-2: a sort only in a purchase lot ----

test('I-13, I-14: a sort not grown, in an open purchase lot: offered, forced to the lot, short blocks the save', async () => {
  purchaseLot('Aport', 50_000);
  const sales = recordRequests('POST', /\/finance\/sales$/);
  const { user, drawer, pick, type, text } = await openDrawer();
  await pick(/^Məhsul & sort/, 'Aport', /^Aport — Alma · alış lotu \(bağda əkilmir\)$/);
  expect(await drawer.findByText(f('forced', { variety: 'Aport' }))).toBeVisible();
  expect(drawer.queryByRole('switch', { name: f('switch') })).toBeNull();
  expect(drawer.queryByText(/^Bu sezon: yığılıb/)).toBeNull();
  expect(lotSelect(drawer, 1)).toHaveValue('lot-buy');
  expect(lotQty(drawer, 1)).toHaveValue('');
  await type(/^Miqdar/, '50');
  await waitFor(() => expect(lotQty(drawer, 1)).toHaveValue('50'));
  await type(/^Qiymət/, '1');
  await pick(/^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
  await pick(/^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
  await type(new RegExp(`^${f('lineQty', { n: 1 })}`), '20');
  await waitFor(() =>
    expect(text()).toContain(plain(f('short', { sum: formatKg(20_000), qty: formatKg(50_000) }))),
  );
  const save = drawer.getByRole('button', { name: t('finance.incomeForm.save') });
  expect(save).toBeDisabled();
  await type(new RegExp(`^${f('lineQty', { n: 1 })}`), '50');
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  await waitFor(() => expect(sales.length).toBe(1));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  const record = db.financeEvents.find((item) => item.lotTake?.[0]?.lotId === 'lot-buy');
  expect(record).toMatchObject({
    product: 'Alma — Aport',
    quantityGram: 50_000,
    lotTake: [{ lotId: 'lot-buy', varietyName: 'Aport', quantityGram: 50_000 }],
  });
});

test('I-14, I-20: the backend refuses a lot-only sale whose lots do not cover it (R-43)', async () => {
  purchaseLot('Aport', 50_000);
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const party = db.parties.find((item) => item.name === 'Bakı Marketləri ASC')!;
  const error = await financeApi
    .createIncome({
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      businessDate: todayIso(),
      payment: 'RETRO',
      varietyId: 'var-f1-aport',
      quantityGram: 50_000,
      price: 100,
      saleType: 'LOCAL',
      partyId: party.id,
      lotTakes: [{ lotId: 'lot-buy', quantityGram: 20_000 }],
    })
    .catch((caught: unknown) => caught);
  expect(isApiError(error) && [error.field, error.rule]).toEqual(['lotTakes', 'R-43']);
});

// ---- gate round 1 ----

test('G-1, G-7: the switch prefills the newest lot with min(sale, rest); off keeps the lines, on shows them again', async () => {
  const { user, drawer, pick, type } = await openDrawer();
  await pick(/^Məhsul & sort/, 'Golden', /^Golden — Alma/);
  // The newest-created lot first (userLots order, P:12283): LT-002, then LT-001.
  expect(
    await drawer.findByText(plain(f('hint', { count: 2, ids: 'LT-002, LT-001' }))),
  ).toBeVisible();
  await type(/^Miqdar/, '50');
  const toggle = await lotSwitch(drawer);
  await user.click(toggle);
  expect(lotSelect(drawer, 1)).toHaveValue('lot-002');
  expect(lotQty(drawer, 1)).toHaveValue('50');
  await type(new RegExp(`^${f('lineQty', { n: 1 })}`), '20');
  await user.click(toggle);
  await user.click(toggle);
  expect(lotQty(drawer, 1)).toHaveValue('20');
});

test('G-2: a lot rest with decimals stays exact in the options, «qalıq:» and the stock line', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const party = db.parties.find((item) => item.name === 'Bakı Marketləri ASC')!;
  await financeApi.createIncome({
    clientUuid: crypto.randomUUID(),
    farmId: 'f1',
    businessDate: todayIso(),
    payment: 'RETRO',
    varietyId: 'var-f1-golden',
    quantityGram: 2_500,
    price: 100,
    saleType: 'LOCAL',
    partyId: party.id,
    phiReason: 'Yalnız şirəyə gedir',
    lotTakes: [{ lotId: 'lot-002', quantityGram: 2_500 }],
  });
  const { user, drawer, pick, text } = await openDrawer();
  await pick(/^Məhsul & sort/, 'Golden', /^Golden — Alma/);
  await user.click(await lotSwitch(drawer));
  expect(text()).toContain('qalıq: 1 497,5 kq');
  expect(text()).toContain('bunun 1 797,5 kq-ı');
});

test('G-3: a lot-only sort puts the first purchase lot back when its last line is removed', async () => {
  purchaseLot('Aport', 50_000);
  const { user, drawer, pick, type } = await openDrawer();
  await pick(/^Məhsul & sort/, 'Aport', /^Aport — Alma · alış lotu \(bağda əkilmir\)$/);
  await type(/^Miqdar/, '30');
  await waitFor(() => expect(lotQty(drawer, 1)).toHaveValue('30'));
  await type(new RegExp(`^${f('lineQty', { n: 1 })}`), '10');
  await user.click(drawer.getByRole('button', { name: f('remove', { n: 1 }) }));
  expect(lotSelect(drawer, 1)).toHaveValue('lot-buy');
  expect(lotQty(drawer, 1)).toHaveValue('30');
});

test('G-12, G-13, G-14: a line without a lot but with kq is over; kq 0 refills on a pick; three decimals count', async () => {
  const { user, drawer, pick, type, text } = await openDrawer();
  await pick(/^Məhsul & sort/, 'Golden', /^Golden — Alma/);
  await type(/^Miqdar/, '50');
  await user.click(await lotSwitch(drawer));
  await type(new RegExp(`^${f('lineQty', { n: 1 })}`), '20');
  await user.click(drawer.getByRole('button', { name: f('add') }));
  await type(new RegExp(`^${f('lineQty', { n: 2 })}`), '5');
  expect(text()).toContain(plain(f('lineOver')));
  await type(new RegExp(`^${f('lineQty', { n: 2 })}`), '0');
  await user.selectOptions(lotSelect(drawer, 2), 'lot-001');
  expect(lotQty(drawer, 2)).toHaveValue('30');
  await user.click(drawer.getByRole('button', { name: f('remove', { n: 2 }) }));
  await type(new RegExp(`^${f('lineQty', { n: 1 })}`), '2.555');
  await waitFor(() =>
    expect(text()).toContain(plain(f('split', { sum: '2,555 kq', rest: '47,445 kq' }))),
  );
});

test('G-11: the record detail names the lots the sale took', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const party = db.parties.find((item) => item.name === 'Bakı Marketləri ASC')!;
  const sale = await financeApi.createIncome({
    clientUuid: crypto.randomUUID(),
    farmId: 'f1',
    businessDate: todayIso(),
    payment: 'RETRO',
    varietyId: 'var-f1-golden',
    quantityGram: 50_000,
    price: 100,
    saleType: 'LOCAL',
    partyId: party.id,
    phiReason: 'Yalnız şirəyə gedir',
    lotTakes: [{ lotId: 'lot-001', quantityGram: 20_000 }],
  });
  const detail = await financeApi.expenseDetail(sale.id, 'f1');
  expect(detail.lotTakes).toEqual([{ docNo: 'LT-001', sortName: 'Golden', quantityGram: 20_000 }]);
});

// ---- gate round 2 ----

test('G-18: the lot list and the lot card keep a decimal remainder (P:12396, P:12426, P:12435)', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const party = db.parties.find((item) => item.name === 'Bakı Marketləri ASC')!;
  await financeApi.createIncome({
    clientUuid: crypto.randomUUID(),
    farmId: 'f1',
    businessDate: todayIso(),
    payment: 'RETRO',
    varietyId: 'var-f1-golden',
    quantityGram: 2_500,
    price: 100,
    saleType: 'LOCAL',
    partyId: party.id,
    phiReason: 'Yalnız şirəyə gedir',
    // LT-001 (300 kq) keeps the rest below 1 000 kq, where the cells keep two kq decimals (S3 FC4).
    lotTakes: [{ lotId: 'lot-001', quantityGram: 2_500 }],
  });
  const view = renderApp(`${MODULE_PATHS.finance}?tab=storage-lots`);
  const row = (await screen.findByText('LT-001')).closest('tr')!;
  expect(plain(row.textContent)).toContain('297,5 kq');
  await view.user.click(
    within(row).getByRole('button', { name: t('finance.lots.openOf', { docNo: 'LT-001' }) }),
  );
  const card = await screen.findByRole('dialog', { name: /^LT-001 · / });
  expect(plain(card.textContent)).toContain('297,5 kq');
  expect(plain(card.textContent)).toContain(
    plain(t('finance.lots.leftDetail', { sold: '2,5 kq', all: formatKg(300_000) })),
  );
});
