import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { createSessionBridge } from '@/features/auth';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { financeApi } from '@/features/finance/api/financeApi';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { event } from '@/mocks/finance';
import { configureApiAuth } from '@/shared/api';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatKg, formatPerKg } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';

// S3 B8b (audit F2-01, plan 17r-4): the production rows of a lot sale on the load card (inventory
// docs/inventory/drafts/finance-shipment-lot-rows.md, map wiki/prototype/Finance Shipments Logic.md §1.1, §3.1).
// Mock seed, Quba Bağı: own lots of Golden LT-001 300 kq and LT-002 500 kq; Golden maya 0,2845 ₼/kq
// (142 228 ÷ 5 000 kq, gate BG3 G-26).
const t = i18n.t.bind(i18n);
const c = (key: string, options: Record<string, unknown> = {}) =>
  t(`finance.shipments.card.${key}` as never, options as never) as unknown as string;
const plain = (text: string | null | undefined) => (text ?? '').replace(/[\u00a0\u202f]/g, ' ');

async function sell(lotTake: { lotId: string; quantityGram: number }[], quantityGram = 50_000) {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const party = db.parties.find((item) => item.name === 'Bakı Marketləri ASC')!;
  return financeApi.createIncome({
    clientUuid: crypto.randomUUID(),
    farmId: 'f1',
    businessDate: todayIso(),
    payment: 'RETRO',
    varietyId: 'var-f1-golden',
    quantityGram,
    price: 100,
    saleType: 'LOCAL',
    partyId: party.id,
    phiReason: 'Yalnız şirəyə gedir',
    lotTakes: lotTake,
  });
}

async function openLoad(docNo: string) {
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  const view = renderApp(`${MODULE_PATHS.finance}?tab=shipments`);
  await view.user.click(
    await screen.findByRole('button', { name: t('finance.shipments.openOf', { docNo }) }),
  );
  const box = await screen.findByRole('dialog', { name: new RegExp(`^${docNo} · `) });
  await within(box).findByText(t('finance.shipments.card.title'));
  return { ...view, box, text: () => plain(box.textContent) };
}

test('I-1, I-4, I-5: a mixed sale → «Lotdan — LT» at the lot maya and «İstehsal — anbardan» for the rest', async () => {
  const sale = await sell([{ lotId: 'lot-002', quantityGram: 20_000 }]);
  const card = await financeApi.shipmentCard(sale.id, 'f1');
  const [lot, rest] = card.lines;
  expect(lot).toMatchObject({ kind: 'LOT', lotDocNo: 'LT-002', quantityGram: 20_000 });
  expect(rest).toMatchObject({
    kind: 'PRODUCTION',
    isRest: true,
    quantityGram: 30_000,
    rateE4: 2_845,
  });
  if (lot?.kind !== 'LOT' || rest?.kind !== 'PRODUCTION') throw new Error('rows');
  expect(lot.rateE4).not.toBeNull();
  expect(card.fullCost).toBe((lot.amount ?? 0) + (rest.amount ?? 0));

  const { text } = await openLoad(sale.docNo);
  expect(text()).toContain(c('lotName', { docNo: 'LT-002' }));
  expect(text()).toContain(
    plain(c('lotDetail', { kg: formatKg(20_000), rate: formatPerKg(lot.rateE4!) })),
  );
  expect(text()).toContain(c('productionRest'));
  expect(text()).toContain(
    plain(c('productionRestDetail', { kg: formatKg(30_000), rate: formatPerKg(2_845) })),
  );
});

test('I-1: a sale wholly from a lot has only its lot row', async () => {
  const sale = await sell([{ lotId: 'lot-002', quantityGram: 50_000 }]);
  const card = await financeApi.shipmentCard(sale.id, 'f1');
  expect(card.lines.map((line) => line.kind)).toEqual(['LOT']);
});

test('I-2, I-5: a lot sort without maya → «lot mayası natamamdır …», the card is half', async () => {
  // A purchase lot line without a price has no lot maya (P:12483-12504).
  const own = db.storageLots[0]!;
  db.storageLots.push({
    ...structuredClone(own),
    id: 'lot-buy',
    docNo: 'LT-009',
    isPurchase: true,
    location: { kind: 'OWN' },
    lines: [{ varietyName: 'Golden', quantityGram: 50_000, unitPrice: null }],
  });
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const party = db.parties.find((item) => item.name === 'Bakı Marketləri ASC')!;
  const sale = await financeApi.createIncome({
    clientUuid: crypto.randomUUID(),
    farmId: 'f1',
    businessDate: todayIso(),
    payment: 'RETRO',
    varietyId: 'var-f1-golden',
    quantityGram: 10_000,
    price: 100,
    saleType: 'LOCAL',
    partyId: party.id,
    phiReason: 'Yalnız şirəyə gedir',
    lotTakes: [{ lotId: 'lot-buy', quantityGram: 10_000 }],
  });
  const card = await financeApi.shipmentCard(sale.id, 'f1');
  expect(card.lines[0]).toMatchObject({ kind: 'LOT', rateE4: null, amount: null });
  expect(card.net).toBeNull();
  const { text } = await openLoad(sale.docNo);
  expect(text()).toContain(c('lotMissing'));
});

test('I-3: a deleted lot → «Lotdan — silinmiş lot», a miss', async () => {
  const sale = await sell([{ lotId: 'lot-002', quantityGram: 50_000 }]);
  db.storageLots = db.storageLots.filter((lot) => lot.id !== 'lot-002');
  const card = await financeApi.shipmentCard(sale.id, 'f1');
  expect(card.lines[0]).toMatchObject({ kind: 'LOT', lotDocNo: null, amount: null });
  expect(card.net).toBeNull();
  const { text } = await openLoad(sale.docNo);
  expect(text()).toContain(c('lotDeleted'));
});

test('I-6, I-7: the list row reads the same production; a closed load keeps its lot rows', async () => {
  const sale = await sell([{ lotId: 'lot-002', quantityGram: 20_000 }]);
  const card = await financeApi.shipmentCard(sale.id, 'f1');
  const list = await financeApi.shipments('f1', { status: 'ALL', season: '', q: '' }, 50);
  expect(list.rows.find((row) => row.id === sale.id)).toMatchObject({
    fullCost: card.fullCost,
    net: card.net,
  });
  await financeApi.closeShipment(sale.id, 'f1');
  db.storageLots = db.storageLots.filter((lot) => lot.id !== 'lot-002');
  const frozen = await financeApi.shipmentCard(sale.id, 'f1');
  expect(frozen.lines[0]).toMatchObject({
    kind: 'LOT',
    lotDocNo: 'LT-002',
    amount: card.lines[0]?.amount,
  });
});

test('I-8: the season of a lot sale is the year of its earliest lot (P:12511)', async () => {
  db.storageLots.find((lot) => lot.id === 'lot-002')!.businessDate = '2025-11-01';
  const sale = await sell([{ lotId: 'lot-002', quantityGram: 20_000 }]);
  const of = async (season: string) =>
    (await financeApi.shipments('f1', { status: 'ALL', season, q: '' }, 50)).rows.some(
      (row) => row.id === sale.id,
    );
  expect(await of('2025')).toBe(true);
  expect(await of('2026')).toBe(false);
});

// ---- gate round 1 ----

test('G-1: a lot row or the rest row without a maya still shows PAY «100%» (P:16214)', async () => {
  const sale = await sell([{ lotId: 'lot-002', quantityGram: 50_000 }]);
  db.storageLots = db.storageLots.filter((lot) => lot.id !== 'lot-002');
  const { box } = await openLoad(sale.docNo);
  const row = within(box).getByText(c('lotDeleted')).parentElement!;
  expect(within(row).getByText('100%')).toBeVisible();
});

test('G-2: a lot dated outside every season leaves the load in the sale year (P:12511)', async () => {
  db.storageLots.find((lot) => lot.id === 'lot-002')!.businessDate = '2024-09-01';
  const sale = await sell([{ lotId: 'lot-002', quantityGram: 20_000 }]);
  const list = await financeApi.shipments('f1', { status: 'ALL', season: '2026', q: '' }, 50);
  expect(list.rows.some((row) => row.id === sale.id)).toBe(true);
  expect(list.seasons).not.toContain('2024');
});

test('G-5: a lot row is valued at the unrounded lot maya (P:12487)', async () => {
  // A lot cost of 10,01 ₼ over 500 kq makes the lot maya a fraction.
  db.financeEvents.push(
    event({
      farmId: 'f1',
      docNo: 'MS-T90',
      kind: 'EXPENSE',
      categoryId: 'fc-f1-logistics',
      amount: 1_001,
      payment: 'RETRO',
      lotIds: ['lot-002'],
    }),
  );
  const sale = await sell([{ lotId: 'lot-002', quantityGram: 499_000 }], 499_000);
  const card = await financeApi.shipmentCard(sale.id, 'f1');
  const lots = await financeApi.storageLot('lot-002', 'f1');
  const golden = lots.varietyRows.find((row) => row.varietyName === 'Golden')!;
  const exact = Math.round((499_000 * golden.amount!) / golden.quantityGram);
  expect(Math.round((499_000 * golden.costPerKgE4!) / 100_000)).not.toBe(exact);
  expect(card.lines[0]).toMatchObject({ amount: exact });
});

// ---- gate round 2 ----

test('R2-1: a load without a live lot takes the crop season holding its sale date (P:12511, P:7265)', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  // Quba Alma: the open season starts on 01.12.2025, so GS-002 (25.09.2026) is the 2025 season's load.
  db.seasons.find((item) => item.id === 'sz-f1-alma-2025')!.endOn = '2025-11-30';
  db.seasons.find((item) => item.id === 'sz-f1-alma')!.startOn = '2025-12-01';
  const of = async (season: string) =>
    (await financeApi.shipments('f1', { status: 'ALL', season, q: '' }, 50)).rows.some(
      (row) => row.docNo === 'GS-002',
    );
  expect(await of('2025')).toBe(true);
  expect(await of('2026')).toBe(false);
});
