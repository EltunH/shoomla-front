import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { createSessionBridge } from '@/features/auth';
import { useMayaSeasonViewStore } from '@/features/finance';
import { financeApi } from '@/features/finance/api/financeApi';
import { configureApiAuth } from '@/shared/api';
import { db } from '@/mocks/db';
import { event } from '@/mocks/finance';
import { setHarvestDone } from '@/mocks/plantings';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';

// S3 B7 behaviour table (docs/inventory/drafts/finance-maya-carry-archive.md, map wiki/prototype/Finance Maya Logic.md
// §1-§3, §6): the R-07g carry-out of a kvartal · sort (Y-1) and the archived-season Maya view (Y-3). Mock: Quba Bağı
// «Alma» open since 01.01.2026 (Golden «yığım bitdi» 25.09.2026), its 2025 season closed; kvartal 1 harvest Golden 3 000
// kq + Fuji 1 000 kq on 20.10.2026; kvartal 2 without harvest.
const t = i18n.t.bind(i18n);
const OPEN = 'sz-f1-alma';
const CLOSED = 'sz-f1-alma-2025';

function asSahib() {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
}
const cost = (
  docNo: string,
  businessDate: string,
  line: { parcelId: string; varietyId: string | null; amount: number },
  categoryId = 'fc-f1-operations',
) =>
  db.financeEvents.push(
    event({
      farmId: 'f1',
      docNo,
      kind: 'EXPENSE',
      categoryId,
      amount: line.amount,
      payment: 'RETRO',
      businessDate,
      lines: [{ ...line, rowRanges: null }],
    }),
  );
/** A completed 2025 harvest of 2 000 kq Golden on kvartal 1, no wage: a fact of the closed season. */
function harvest2025() {
  const seed = db.workEntries.find((entry) => entry.id === 'we-2');
  if (!seed) throw new Error('no we-2');
  db.workEntries.push({
    ...structuredClone(seed),
    id: 'we-2025',
    docNo: 'Sİ-990',
    businessDate: '2025-09-20',
    harvest: [{ varietyId: 'var-f1-golden', quantityGram: 2_000_000 }],
    crew: [],
    wageTotal: null,
    wageShare: null,
    wageStatus: null,
    driverPay: null,
  });
}
const parcel = async (id: string, seasons: string[] = []) => {
  const row = (await financeApi.mayaOverview('f1', seasons)).parcels.find(
    (item) => item.name.endsWith(`Kvartal ${id.slice(-1)}`) && item.name.startsWith('Alma'),
  );
  if (!row) throw new Error(`no maya row ${id}`);
  return row;
};
const sort = (row: Awaited<ReturnType<typeof parcel>>, name: string) => {
  const found = row.varieties.find((item) => item.name === name);
  if (!found) throw new Error(`no sort ${name}`);
  return found;
};

test('I-2, I-3, I-4, I-10: a sort carries its field cost after «yığım bitdi» out, packaging stays', async () => {
  asSahib();
  cost('MS-T01', '2026-09-01', { parcelId: 'f1k2', varietyId: 'var-f1-fuji', amount: 5_000 });
  cost('MS-T02', '2026-10-01', { parcelId: 'f1k2', varietyId: 'var-f1-fuji', amount: 12_100 });
  cost(
    'MS-T03',
    '2026-10-02',
    { parcelId: 'f1k2', varietyId: 'var-f1-fuji', amount: 3_000 },
    'fc-f1-packaging',
  );
  // No «yığım bitdi» for Fuji: nothing is carried (I-10).
  const unmarked = await parcel('f1k2');
  expect(sort(unmarked, 'Fuji').deferred).toBe(0);

  setHarvestDone(db.seasonMarks, OPEN, 'var-f1-fuji', '2026-09-25');
  const row = await parcel('f1k2');
  const fuji = sort(row, 'Fuji');
  expect(fuji).toMatchObject({ harvestGram: 0, direct: 20_100, share: 0, deferred: 12_100 });
  expect(fuji.total).toBe(8_000);
  // The kvartal cost is net of it (P:12179).
  expect(row.cost).toBe(unmarked.cost - 12_100);
});

test('I-2: the field pool after the date goes in by harvest weight; a harvest wage does not', async () => {
  asSahib();
  const before = sort(await parcel('f1k1'), 'Golden');
  expect(before.deferred).toBeGreaterThan(0);
  expect(before.total).toBe(before.direct + before.share - before.deferred);

  // A kvartal line without a sort after 25.09: Golden takes 3 000 / 4 000 of it.
  cost('MS-T04', '2026-10-01', { parcelId: 'f1k1', varietyId: null, amount: 40_000 });
  const pooled = sort(await parcel('f1k1'), 'Golden');
  expect(pooled.deferred - before.deferred).toBe(30_000);

  // The harvest of 20.10 (Sİ-007) has a crew wage and a driver's pay on the kvartal: harvest work is not field cost
  // (P:12120). As any other work they would be.
  const harvest = db.workEntries.find((entry) => entry.id === 'we-2');
  if (!harvest) throw new Error('no we-2');
  harvest.taskTypeId = 'tt-f1-prune';
  const asField = sort(await parcel('f1k1'), 'Golden');
  const wages = (harvest.wageShare ?? 0) + (harvest.driverPay?.amount ?? 0);
  expect(wages).toBe(25_200);
  expect(asField.deferred - pooled.deferred).toBe(Math.round(wages * 0.75));
});

test('I-6, I-7: the fruit and its sorts are net of the carry-out', async () => {
  asSahib();
  const overview = await financeApi.mayaOverview('f1');
  const alma = overview.fruits.find((item) => item.productName === 'Alma');
  const rows = overview.parcels.filter((item) => item.name.startsWith('Alma'));
  const net = rows.flatMap((item) => item.varieties).reduce((sum, item) => sum + item.total, 0);
  expect(rows.flatMap((item) => item.varieties).some((item) => item.deferred > 0)).toBe(true);
  expect(alma?.cost).toBe(net);
});

test('I-1: the sort table shows «{total} · −{carry} növbəti sezona»', async () => {
  cost('MS-T02', '2026-10-01', { parcelId: 'f1k2', varietyId: 'var-f1-fuji', amount: 12_100 });
  setHarvestDone(db.seasonMarks, OPEN, 'var-f1-fuji', '2026-09-25');
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=cost-price`);
  await user.click(await screen.findByRole('button', { name: /Alma bağı · Kvartal 2/ }));
  expect(await screen.findByText(/^0\s₼ · −121\s₼ növbəti sezona$/)).toBeVisible();
});

test('I-15, I-16, I-18, I-22: the backend answers the views in scope; a viewed row counts its closed season', async () => {
  asSahib();
  const current = await financeApi.mayaOverview('f1');
  expect(current.archive).toEqual([]);
  expect(current.seasonCount).toBe(2);

  harvest2025();
  const viewed = await financeApi.mayaOverview('f1', [CLOSED]);
  expect(viewed.archive).toEqual([
    {
      seasonId: CLOSED,
      farmName: 'Quba Bağı',
      productName: 'Alma',
      startOn: '2025-01-01',
      endOn: '2025-12-31',
    },
  ]);
  expect(viewed.seasonCount).toBe(1);
  // The 2025 Alma facts only: the 20.10.2026 harvest is out, the 2025 one in.
  const alma = viewed.fruits.find((item) => item.productName === 'Alma');
  expect(alma?.harvestGram).toBe(2_000_000);
  // The peach row stays current.
  expect(viewed.fruits.map((item) => item.productName)).toEqual(
    current.fruits.map((item) => item.productName),
  );

  // Another orchard in scope: no chip, nothing changes; «Bütün bağlar» keeps it.
  expect((await financeApi.mayaOverview('f2', [CLOSED])).archive).toEqual([]);
  const all = await financeApi.mayaOverview(null, [CLOSED]);
  expect(all.archive).toHaveLength(1);
  expect(all.seasonCount).toBe((await financeApi.mayaOverview(null)).seasonCount - 1);
  // An open season is not an archive view.
  expect((await financeApi.mayaOverview('f1', [OPEN])).archive).toEqual([]);
});

test('I-12, I-14, I-16, I-17: «Mayaya bax» opens the closed season; «Cari sezona qayıt» brings the current one back', async () => {
  harvest2025();
  signInAs('sahib@shoomla.az');
  const { user, router } = renderApp(MODULE_PATHS.plantings);
  await user.click(await screen.findByRole('button', { name: t('plantings.season.manage') }));
  const panel = await screen.findByRole('region', { name: t('plantings.season.panelTitle') });
  await user.click(
    await within(panel).findByRole('button', {
      name: `▸ ${t('plantings.season.archive', { count: 1 })}`,
    }),
  );
  await user.click(within(panel).getByRole('link', { name: t('plantings.season.viewMaya') }));
  await waitFor(() => expect(router.state.location.pathname).toBe(MODULE_PATHS.finance));

  const chip = await screen.findByRole('group', { name: /Quba Bağı · Alma/ });
  expect(chip).toHaveTextContent('Quba Bağı · Alma01.01.2025 → 31.12.2025ARXİV');
  expect(screen.getByText(t('finance.maya.seasonsLeft', { count: 1 }))).toBeVisible();
  expect(screen.queryByText(t('finance.maya.seasonsCurrent', { count: 2 }))).toBeNull();
  expect(await screen.findByRole('button', { name: /^Alma.*2\s000\skq/ })).toBeVisible();

  await user.click(within(chip).getByRole('button', { name: t('finance.maya.backToCurrent') }));
  expect(await screen.findByText(t('finance.maya.seasonsCurrent', { count: 2 }))).toBeVisible();
  expect(screen.queryByRole('group', { name: /Quba Bağı · Alma/ })).toBeNull();
});

test('I-13, I-16, I-19: views per orchard · product; every row viewed hides the summary; Xərc-izahat follows', async () => {
  db.seasons.push({
    ...structuredClone(db.seasons.find((item) => item.id === CLOSED)!),
    id: 'sz-f1-saftali-2025',
    productId: 'prd-f1-saftali',
  });
  useMayaSeasonViewStore.getState().view('f1|prd-f1-alma', OPEN);
  useMayaSeasonViewStore.getState().view('f1|prd-f1-alma', CLOSED);
  useMayaSeasonViewStore.getState().view('f1|prd-f1-saftali', 'sz-f1-saftali-2025');
  expect(useMayaSeasonViewStore.getState().views).toEqual({
    'f1|prd-f1-alma': CLOSED,
    'f1|prd-f1-saftali': 'sz-f1-saftali-2025',
  });
  const explained = recordRequests('GET', '/finance/maya/explain');
  signInAs('sahib@shoomla.az');
  renderApp(`${MODULE_PATHS.finance}?tab=cost-price`);
  expect(await screen.findByRole('group', { name: /Quba Bağı · Şaftalı/ })).toBeVisible();
  expect(screen.getByRole('group', { name: /Quba Bağı · Alma/ })).toBeVisible();
  expect(screen.queryByText(/sezon(lar)? cari/)).toBeNull();
  await waitFor(() => expect(explained.length).toBeGreaterThan(0));
  // BW8j5: Xərc-izahat explains one viewed season's figure (`seasonId`, the first block), no `season` list.
  const query = new URL(explained.at(-1)!).searchParams;
  expect(query.get('seasonId')).toBe(CLOSED);
  expect(query.has('season')).toBe(false);
});

test('I-20, I-21: a reopen, a sign-out clear the views; a close clears its orchard · product', async () => {
  const store = useMayaSeasonViewStore;
  store.getState().view('f1|prd-f1-alma', CLOSED);
  store.getState().clearKey('f1|prd-f1-alma');
  expect(store.getState().views).toEqual({});

  signInAs('sahib@shoomla.az');
  store.getState().view('f1|prd-f1-alma', CLOSED);
  const { user } = renderApp(MODULE_PATHS.plantings);
  await user.click(await screen.findByRole('button', { name: t('plantings.season.manage') }));
  const panel = await screen.findByRole('region', { name: t('plantings.season.panelTitle') });
  await user.click(
    await within(panel).findByRole('button', {
      name: `▸ ${t('plantings.season.archive', { count: 1 })}`,
    }),
  );
  await user.click(within(panel).getByRole('button', { name: t('plantings.season.reopen') }));
  const dialog = await screen.findByRole('dialog');
  await user.type(within(dialog).getByRole('textbox'), 'səhv bağlanıb');
  await user.click(
    within(dialog).getByRole('button', { name: t('plantings.reopenDialog.submit') }),
  );
  await waitFor(() => expect(store.getState().views).toEqual({}));

  store.getState().view('f1|prd-f1-alma', CLOSED);
  const { useSessionStore } = await import('@/features/auth');
  useSessionStore.getState().endSession();
  expect(store.getState().views).toEqual({});
});

test('I-21: closing a season clears the view of its orchard · product only (P:7313)', async () => {
  const store = useMayaSeasonViewStore;
  store.getState().view('f1|prd-f1-alma', CLOSED);
  store.getState().view('f1|prd-f1-saftali', 'sz-other');
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.plantings);
  await user.click(await screen.findByRole('button', { name: t('plantings.season.manage') }));
  const panel = await screen.findByRole('region', { name: t('plantings.season.panelTitle') });
  const [close] = await within(panel).findAllByRole('button', {
    name: t('plantings.season.close'),
  });
  await user.click(close!);
  const dialog = await screen.findByRole('dialog', {
    name: t('plantings.closeDialog.title', { name: 'Quba Bağı · Alma' }),
  });
  await user.type(within(dialog).getByLabelText(t('plantings.closeDialog.reason')), 'sezon bitdi');
  const save = within(dialog).getByRole('button', { name: t('plantings.closeDialog.submit') });
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  await waitFor(() => expect(store.getState().views).toEqual({ 'f1|prd-f1-saftali': 'sz-other' }));
});

// ---- gate round 1 ----

test('G-1: while the Maya shows its archive, the Sezonlar block says so and its sort rows show «—» (P:14445, P:14472)', async () => {
  useMayaSeasonViewStore.getState().view('f1|prd-f1-alma', CLOSED);
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.plantings);
  await user.click(await screen.findByRole('button', { name: t('plantings.season.manage') }));
  const panel = await screen.findByRole('region', { name: t('plantings.season.panelTitle') });
  expect(await within(panel).findByText(t('plantings.season.archiveViewed'))).toBeVisible();
  const golden = await within(panel).findByRole('button', { name: /^Golden/ });
  expect(golden).not.toHaveTextContent(/kq|₼/);
  // The peach block of the same orchard stays on its open season.
  expect(within(panel).getAllByText(/^mayaya: /)).toHaveLength(1);
});

test('G-1: the sort modal of such a row shows «—» too (P:14482)', async () => {
  useMayaSeasonViewStore.getState().view('f1|prd-f1-alma', CLOSED);
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.plantings);
  await user.click(await screen.findByRole('button', { name: t('plantings.season.manage') }));
  const panel = await screen.findByRole('region', { name: t('plantings.season.panelTitle') });
  await user.click(await within(panel).findByRole('button', { name: /^Golden/ }));
  const dialog = await screen.findByRole('dialog', { name: /Golden/ });
  expect(dialog).not.toHaveTextContent(/\d\s?kq|\d\s?₼/);
});

test('G-4: «Məxrəc» compares the harvest and the sales of the season each row shows (P:14392-14398)', async () => {
  asSahib();
  const before = (await financeApi.mayaOverview('f1')).attention.denominator;
  harvest2025();
  const sale = db.financeEvents.find((item) => item.docNo === 'GS-002');
  if (!sale) throw new Error('no GS-002');
  db.financeEvents.push({
    ...structuredClone(sale),
    id: 'ev-gs-2025',
    docNo: 'GS-990',
    businessDate: '2025-10-01',
    quantityGram: 18_000_000,
  });
  // The open season: the 2025 sale and harvest are out.
  expect((await financeApi.mayaOverview('f1')).attention.denominator).toEqual(before);
  // The 2025 apple view beside the open peach season: 18 t sold over 2 t (apple 2025) + 4 t (the seeded Redhaven,
  // gate BG3 G-26) harvested.
  expect((await financeApi.mayaOverview('f1', [CLOSED])).attention.denominator).toEqual({
    harvestedGram: 6_000_000,
    soldGram: 18_000_000,
    ratio: 3,
  });
});

test('G-5: an archived kvartal stays in the Maya with its facts (P:7884, P:12106)', async () => {
  asSahib();
  const before = await parcel('f1k3');
  const archived = db.parcels.find((item) => item.id === 'f1k3');
  if (!archived) throw new Error('no f1k3');
  archived.status = 'ARCHIVED';
  const after = await parcel('f1k3');
  expect(after.harvestGram).toBe(before.harvestGram);
  expect(after.cost).toBe(before.cost);
});

// ---- gate round 2 ----

test('G-9: a view that is not a closed season of the block (reopened meanwhile) keeps its figures (P:7277-7278, P:14422)', async () => {
  useMayaSeasonViewStore.getState().view('f1|prd-f1-alma', OPEN);
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.plantings);
  await user.click(await screen.findByRole('button', { name: t('plantings.season.manage') }));
  const panel = await screen.findByRole('region', { name: t('plantings.season.panelTitle') });
  expect(await within(panel).findAllByText(/^mayaya: /)).toHaveLength(2);
  expect(within(panel).queryByText(t('plantings.season.archiveViewed'))).toBeNull();
});
