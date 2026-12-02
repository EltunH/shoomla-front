// Group BW8j, sub-slice BW8j8 (docs/inventory/drafts/bw8j-finance-exports.md «BW8j8», rows J8-1 .. J8-17): the Ziyan
// journal on the backend contract (api/openapi.json at cdf4568). The journal is `GET /v1/finance/damage-journal` every page
// (`DamageJournalRowResponseDTO`, ids only: the screen names them from the catalogues, D-j3) and its chips
// `GET /v1/finance/damage-journal/summary` (one row per category × source: a chip shows its own row's count, the cards and
// the month sums «—», owner Q569 a; Q455 a: no frontend sum). A record by hand is `POST /v1/finance/damage-entries`, a
// material from the store `POST /v1/stock-disposals`, a × `POST /v1/finance/damage-entries/{id}/cancel {farmId, reason}`
// (a settlement: an archived farm takes it, F09-1). Owner rule «frontend logic first»: the search stays live and sends
// `q` (Q569 re-decided, BR-66); the value written later, the form figures and the field-material loss stay on their
// pending routes (BR-66, BR-08, BR-41); a loss always names its reason (owner 2026-11-30).
import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
  type BoundFunctions,
  type queries,
} from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { addDaysIso } from '@/features/field-work/format';
import { manualWriteOffCategorySchema, writeOffCategorySchema } from '@/features/finance';
import { todayIso } from '@/features/plantings';
import { contractDrift } from '@/mocks/contractDrift';
import { db } from '@/mocks/db';
import { FARMS } from '@/mocks/fixtures';
import en from '@/shared/i18n/locales/en.json';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { formatMoney, formatQuantity } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const plain = (text: string | null | undefined) => (text ?? '').replace(/[\u00a0\u202f]/g, ' ');
const keysOf = (value: unknown) => Object.keys(value as object).toSorted();
const driftOf = (op: string, key?: string) =>
  contractDrift.find((entry) => entry.op === op && entry.key === key);
function expectPending(note: RegExp, op: string, key?: string) {
  const entry = driftOf(op, key);
  expect(entry?.slice).toBe('pending');
  expect(entry?.note).toMatch(note);
}
const refuse = (status: number, code: string, extra: Record<string, unknown> = {}) =>
  HttpResponse.json({ error: { code, message: code, requestId: 'r', ...extra } }, { status });
const pageOf = (rows: unknown[]) =>
  HttpResponse.json({
    data: rows,
    meta: { requestId: 'r', page: 1, limit: 100, total: rows.length, totalCapped: false },
  });

type Call = { url: URL; body: Promise<unknown> };
/** Every request of this method and path from now to the end of the test (url and JSON body). */
function sent(method: string, path: RegExp) {
  const seen: Call[] = [];
  const on = ({ request }: { request: Request }) => {
    const url = new URL(request.url);
    if (request.method !== method || !path.test(url.pathname)) return;
    seen.push({ url, body: method === 'GET' ? Promise.resolve(null) : request.clone().json() });
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}
const queryOf = (url: URL) => Object.fromEntries(url.searchParams);
const JOURNAL = /\/v1\/finance\/damage-journal$/;
const SUMMARY = /\/v1\/finance\/damage-journal\/summary$/;

/** openapi `CreateDamageEntryRequestDTO` / `CreateDisposalRequestDTO` keys. */
const DAMAGE_KEYS = [
  'businessDate',
  'category',
  'clientUuid',
  'description',
  'farmId',
  'machineId',
  'parcelId',
  'quantityMilli',
  'reason',
  'unitId',
  'value',
];
const DISPOSAL_KEYS = [
  'businessDate',
  'clientUuid',
  'farmId',
  'materialId',
  'quantityMilli',
  'reason',
  'valueOverride',
];

/** A `DamageJournalRowResponseDTO` (the real backend's row: ids, no names, no farm). */
const row = (over: Record<string, unknown> = {}) => ({
  source: 'MANUAL',
  category: 'MACHINERY',
  id: '7b0c5c2e-0000-4000-8000-000000000001',
  businessDate: '2026-10-05',
  createdAt: '2026-10-05T10:15:00.000Z',
  writtenBy: 'Sahib Əliyev',
  parcelId: null,
  plantingId: null,
  varietyId: null,
  fromRow: null,
  toRow: null,
  trees: null,
  materialId: null,
  quantityMilli: 2_000,
  unitId: 'unit-piece',
  machineId: 'mc-f1-mtz82',
  seasonId: null,
  productId: null,
  value: null,
  unpriced: true,
  description: 'Şin partladı',
  reason: 'yolda',
  lossReasonId: null,
  lossReasonSystemKey: null,
  taraTypeId: null,
  ...over,
});
const summaryRow = (category: string, source: string, count: number) => ({
  category,
  source,
  count,
  valuedCount: 0,
  valueTotal: 0,
  trees: 0,
});

/** A record by hand of Quba Bağı in the mock store (the seed has none, like the prototype). */
function manualRecord(over: Partial<(typeof db.writeOffs)[number]> = {}) {
  db.writeOffs.push({
    id: 'wo-j8',
    farmId: 'f1',
    businessDate: '2026-10-05',
    category: 'PRODUCT',
    parcelId: null,
    description: 'Dolu vurdu',
    quantityMilli: null,
    unit: null,
    value: null,
    reason: 'dolu',
    materialId: null,
    machineId: null,
    createdByName: 'Sahib',
    createdAt: '2026-10-05T10:00:00.000Z',
    ...over,
  });
}

async function openJournal(email = 'sahib@shoomla.az', farm: string = 'f1') {
  signInAs(email);
  useFarmScopeStore.setState({ selection: farm });
  const view = renderApp(`${MODULE_PATHS.finance}?tab=write-offs`);
  await screen.findByText(t('finance.writeOffs.note'));
  return view;
}
async function openRecord() {
  const view = await openJournal();
  await view.user.click(screen.getByRole('button', { name: t('finance.tabs.write-offs.action') }));
  const dialog = within(
    await screen.findByRole('dialog', { name: t('finance.writeOffForm.title') }),
  );
  return { ...view, dialog };
}
const choose = async (
  user: ReturnType<typeof renderApp>['user'],
  combobox: HTMLElement,
  option: RegExp,
) => {
  await user.click(combobox);
  await user.click(await within(combobox.parentElement!).findByRole('option', { name: option }));
};
const pickCategory = (dialog: BoundFunctions<typeof queries>, value: string) =>
  fireEvent.change(dialog.getByRole('combobox', { name: t('finance.writeOffForm.category') }), {
    target: { value },
  });

describe('BW8j8 Ziyan journal', () => {
  test('J8-1', async () => {
    const journal = sent('GET', JOURNAL);
    const summary = sent('GET', SUMMARY);
    const old = sent('GET', /\/v1\/finance\/write-offs$/);
    const { user } = await openJournal();
    await screen.findAllByText(t('registry.system.losses.DRIED_OUT'));
    expect(old).toHaveLength(0);
    expect(queryOf(journal[0]!.url)).toEqual({ farmId: 'f1', page: '1', limit: '100' });
    expect(queryOf(summary[0]!.url)).toEqual({ farmId: 'f1' });
    expect(driftOf('GET /v1/finance/write-offs')).toBeUndefined();
    await user.click(
      screen.getByRole('button', {
        name: new RegExp(`^${t('finance.writeOffs.categories.TREE_LOSS')}`),
      }),
    );
    await waitFor(() => expect(journal.at(-1)?.url.searchParams.get('category')).toBe('TREE_LOSS'));
    fireEvent.change(screen.getByLabelText(t('finance.writeOffs.from')), {
      target: { value: '2026-07-01' },
    });
    await waitFor(() => expect(journal.at(-1)?.url.searchParams.get('from')).toBe('2026-07-01'));
    // The chips count every row of the farm: the summary is not asked again per chip or date.
    expect(summary.every((call) => queryOf(call.url).farmId === 'f1')).toBe(true);
    expect(summary.some((call) => call.url.searchParams.has('from'))).toBe(false);
  });

  test('J8-2', async () => {
    expect(writeOffCategorySchema.options).toEqual([
      'TREE_LOSS',
      'PRODUCT',
      'MATERIAL',
      'STOCKTAKE',
      'MACHINERY',
      'INFRASTRUCTURE',
      'OTHER',
    ]);
    expect(manualWriteOffCategorySchema.options).toEqual([
      'PRODUCT',
      'MATERIAL',
      'MACHINERY',
      'INFRASTRUCTURE',
      'OTHER',
    ]);
    expect(t('finance.writeOffs.categories.PRODUCT')).toBe('Məhsul');
    expect(t('finance.writeOffs.categories.STOCKTAKE')).toBe('Sayım fərqi');
    const sources = en.finance.writeOffs.sources as Record<string, string>;
    for (const source of ['STOCKTAKE', 'SEASON_NO_HARVEST', 'TARA_LOSS', 'TARA_COUNT'] as const) {
      expect(t(`finance.writeOffs.sources.${source}`)).not.toBe(
        `finance.writeOffs.sources.${source}`,
      );
      expect(sources[source]).toBeTruthy();
    }
    const tara = db.taraTypes.find((item) => item.farmId === 'f1')!;
    server.use(
      http.get(`${v1}/finance/damage-journal`, () =>
        pageOf([
          row({
            source: 'TARA_LOSS',
            category: 'OTHER',
            machineId: null,
            description: null,
            taraTypeId: tara.id,
            quantityMilli: 3_000,
          }),
        ]),
      ),
    );
    const { user } = await openJournal();
    const open = await screen.findByRole('button', {
      name: t('finance.writeOffs.openDetailOf', {
        object: t('finance.writeOffs.taraObject.TARA_LOSS', { type: tara.name }),
      }),
    });
    // A tara row is not a record by hand: no ×.
    expect(screen.queryAllByRole('button', { name: /— sil$/ })).toHaveLength(0);
    await user.click(open);
    const detail = within(
      await screen.findByRole('dialog', { name: t('finance.writeOffs.detail.title') }),
    );
    expect(detail.getByText(t('finance.writeOffs.sources.TARA_LOSS'))).toBeVisible();
  });

  test('J8-3', async () => {
    server.use(
      http.get(`${v1}/finance/damage-journal/summary`, () =>
        HttpResponse.json({
          data: [
            summaryRow('TREE_LOSS', 'TREE_LOSS', 2),
            summaryRow('OTHER', 'MANUAL', 1),
            summaryRow('OTHER', 'TARA_LOSS', 3),
          ],
          meta: { requestId: 'r' },
        }),
      ),
    );
    await openJournal();
    const chip = (label: string) =>
      screen
        .getAllByRole('button')
        .find((item) => item.hasAttribute('aria-pressed') && item.textContent.startsWith(label));
    await waitFor(() =>
      expect(plain(chip(t('finance.writeOffs.categories.TREE_LOSS'))?.textContent)).toBe(
        `${t('finance.writeOffs.categories.TREE_LOSS')} · 2`,
      ),
    );
    // Two summary rows: adding them is a frontend sum (Q455 a), so the chip has no count; «Hamısı» neither.
    expect(chip(t('finance.writeOffs.categories.OTHER'))?.textContent).toBe(
      t('finance.writeOffs.categories.OTHER'),
    );
    expect(chip(t('finance.writeOffs.all'))?.textContent).toBe(t('finance.writeOffs.all'));
    for (const label of ['value', 'trees', 'records'] as const) {
      const tile = screen.getByText(t(`finance.writeOffs.${label}`)).parentElement!;
      expect(within(tile).getByText('—')).toBeVisible();
    }
  });

  test('J8-4', async () => {
    server.use(
      http.get(`${v1}/finance/damage-journal`, () =>
        pageOf([
          row({ id: 'a', businessDate: '2026-10-05' }),
          row({ id: 'b', businessDate: '2026-09-12', description: 'Fara sındı' }),
        ]),
      ),
    );
    await openJournal();
    const october = (
      await screen.findByRole('heading', {
        name: t('finance.writeOffs.month', { month: t('finance.salary.months.m10'), year: '2026' }),
      })
    ).parentElement!;
    expect(within(october).getByText('—')).toBeVisible();
    expect(
      screen.getByRole('heading', {
        name: t('finance.writeOffs.month', { month: t('finance.salary.months.m09'), year: '2026' }),
      }),
    ).toBeVisible();
  });

  test('J8-5', async () => {
    expectPending(/BR-66/, 'GET /v1/finance/damage-journal', 'q');
    const journal = sent('GET', JOURNAL);
    const { user } = await openJournal();
    await user.type(screen.getByRole('textbox', { name: t('finance.writeOffs.search') }), 'quru');
    await waitFor(() => expect(journal.at(-1)?.url.searchParams.get('q')).toBe('quru'));
    expect(journal[0]?.url.searchParams.has('q')).toBe(false);
  });

  test('J8-6', async () => {
    const loss = db.losses.find((item) => item.id === 'ls-e2-1')!;
    const planting = db.plantings.find((item) => item.id === loss.plantingId)!;
    server.use(
      http.get(`${v1}/finance/damage-journal`, () =>
        pageOf([
          row(),
          row({
            source: 'TREE_LOSS',
            category: 'TREE_LOSS',
            id: 'tree',
            machineId: null,
            unitId: null,
            quantityMilli: null,
            description: null,
            writtenBy: null,
            unpriced: false,
            parcelId: planting.parcelId,
            plantingId: planting.id,
            varietyId: planting.varietyId,
            fromRow: 60,
            toRow: 62,
            trees: 150,
            reason: 'Dried out',
            lossReasonId: 'lr-f1-dried_out',
            lossReasonSystemKey: 'DRIED_OUT',
          }),
        ]),
      ),
    );
    await openJournal();
    // The machine by its id, the typed description, the writer, the unit by its id, «qiymətsiz».
    const machine = (
      await screen.findByRole('button', {
        name: t('finance.writeOffs.openDetailOf', { object: 'Belarus MTZ-82' }),
      })
    ).parentElement!;
    expect(within(machine).getByText(/Şin partladı/)).toBeVisible();
    expect(within(machine).getByText(/Sahib Əliyev/)).toBeVisible();
    expect(
      within(machine).getByText(
        plain(formatQuantity(2_000, t('registry.system.units.PIECE.short'))),
        { normalizer: plain },
      ),
    ).toBeVisible();
    expect(within(machine).getByText(t('finance.writeOffs.unpriced'))).toBeVisible();
    // A tree loss: the sort, its kvartal and rows; the system reason by its key, not the stored English name.
    const tree = screen.getByRole('button', { name: /cərgə 60–62 — ətraflı$/ }).parentElement!;
    expect(within(tree).getByText(t('registry.system.losses.DRIED_OUT'))).toBeVisible();
    expect(within(tree).queryByText(/Dried out/)).toBeNull();
    expect(
      within(tree).getByText(t('finance.writeOffs.treeCount', { count: 150, n: '150' })),
    ).toBeVisible();
  });
});

describe('BW8j8 Ziyan writes', () => {
  test('J8-7', async () => {
    expect(driftOf('POST /v1/finance/write-offs')?.slice).toBe('pending');
    const posts = sent('POST', /\/v1\/finance\/damage-entries$/);
    const { user, dialog } = await openRecord();
    pickCategory(dialog, 'MACHINERY');
    fireEvent.change(await dialog.findByRole('combobox', { name: /^Texnika/ }), {
      target: { value: 'mc-f1-mtz82' },
    });
    await user.type(dialog.getByRole('textbox', { name: /^Miqdar/ }), '2');
    fireEvent.change(dialog.getByRole('combobox', { name: /^Vahid/ }), {
      target: { value: 'unit-piece' },
    });
    await user.type(dialog.getByRole('textbox', { name: /^Dəyər/ }), '1200');
    const save = dialog.getByRole('button', { name: t('finance.writeOffForm.save') });
    // A loss always names its reason (owner 2026-11-30).
    expect(save).toBeDisabled();
    await user.type(dialog.getByRole('textbox', { name: /^Səbəb/ }), 'şin partladı');
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    expect(await screen.findByText(t('finance.writeOffForm.done'))).toBeVisible();
    expect(posts).toHaveLength(1);
    const body = (await posts[0]!.body) as Record<string, unknown>;
    expect(keysOf(body).every((key) => DAMAGE_KEYS.includes(key))).toBe(true);
    expect(body).toMatchObject({
      farmId: 'f1',
      businessDate: todayIso(),
      category: 'MACHINERY',
      machineId: 'mc-f1-mtz82',
      quantityMilli: 2_000,
      unitId: 'unit-piece',
      value: 120_000,
      reason: 'şin partladı',
    });
    expect(String(body.description)).toMatch(/^Belarus MTZ-82/);
    expect(driftOf('DELETE /v1/finance/write-offs/{id}')).toBeUndefined();
  });

  test('J8-7 cap: a value over 1 000 000 000 ₼ is refused before the save', async () => {
    const { user, dialog } = await openRecord();
    await user.type(dialog.getByRole('textbox', { name: /^Nə zərər gördü/ }), 'Anbar damı');
    await user.type(dialog.getByRole('textbox', { name: /^Səbəb/ }), 'külək');
    const value = dialog.getByRole('textbox', { name: /^Dəyər/ });
    await user.type(value, '1000000001');
    expect(dialog.getByText(t('finance.writeOffForm.numberInvalid'))).toBeVisible();
    expect(dialog.getByRole('button', { name: t('finance.writeOffForm.save') })).toBeDisabled();
    await user.clear(value);
    await user.type(value, '1000000000');
    await waitFor(() =>
      expect(dialog.getByRole('button', { name: t('finance.writeOffForm.save') })).toBeEnabled(),
    );
  });

  test('J8-8', async () => {
    const batch = db.stockBatches.find(
      (item) =>
        item.farmId === 'f1' &&
        item.inStockMilli > 5_000 &&
        item.unitPrice !== null &&
        !item.isSeedling,
    )!;
    const disposals = sent('POST', /\/v1\/stock-disposals$/);
    const old = sent('POST', /\/v1\/finance\/write-offs$/);
    const { user, dialog } = await openRecord();
    pickCategory(dialog, 'MATERIAL');
    await choose(
      user,
      await dialog.findByRole('combobox', { name: /^Material/ }),
      new RegExp(`^${batch.materialName}`),
    );
    await user.type(dialog.getByRole('textbox', { name: /^Miqdar/ }), '5');
    await user.type(dialog.getByRole('textbox', { name: /^Səbəb/ }), 'yağış islatdı');
    const save = dialog.getByRole('button', { name: t('finance.writeOffForm.save') });
    await waitFor(() => expect(save).toBeEnabled());
    const before = db.disposals.length;
    await user.click(save);
    expect(await screen.findByText(t('finance.writeOffForm.doneStock'))).toBeVisible();
    expect(old).toHaveLength(0);
    expect(disposals).toHaveLength(1);
    const body = (await disposals[0]!.body) as Record<string, unknown>;
    expect(keysOf(body).every((key) => DISPOSAL_KEYS.includes(key))).toBe(true);
    expect(body).toMatchObject({
      farmId: 'f1',
      materialId: batch.materialId,
      quantityMilli: 5_000,
      businessDate: todayIso(),
      reason: 'yağış islatdı',
    });
    expect(db.disposals).toHaveLength(before + 1);
    // The journal shows it as a disposal (from the store).
    expect(
      await screen.findByRole('button', {
        name: t('finance.writeOffs.openDetailOf', { object: batch.materialName }),
      }),
    ).toBeVisible();
  });

  test('J8-8 refusal: 409 STOCK_INSUFFICIENT says the store is short', async () => {
    server.use(
      http.post(`${v1}/stock-disposals`, () =>
        refuse(409, 'STOCK_INSUFFICIENT', { details: { availableMilli: 1 } }),
      ),
    );
    const batch = db.stockBatches.find(
      (item) => item.farmId === 'f1' && item.inStockMilli > 0 && !item.isSeedling,
    )!;
    const { user, dialog } = await openRecord();
    pickCategory(dialog, 'MATERIAL');
    await choose(
      user,
      await dialog.findByRole('combobox', { name: /^Material/ }),
      new RegExp(`^${batch.materialName}`),
    );
    await user.type(dialog.getByRole('textbox', { name: /^Miqdar/ }), '0,001');
    await user.type(dialog.getByRole('textbox', { name: /^Səbəb/ }), 'qırıldı');
    const save = dialog.getByRole('button', { name: t('finance.writeOffForm.save') });
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    expect(await screen.findByText(t('finance.writeOffForm.stockShort'))).toBeVisible();
  });

  test('J8-9', async () => {
    server.use(
      http.post(`${v1}/finance/damage-entries`, () =>
        refuse(422, 'VALIDATION', { rule: '3.8.5-damage', details: { field: 'machineId' } }),
      ),
    );
    const { user, dialog } = await openRecord();
    pickCategory(dialog, 'MACHINERY');
    fireEvent.change(await dialog.findByRole('combobox', { name: /^Texnika/ }), {
      target: { value: 'mc-f1-mtz82' },
    });
    await user.type(dialog.getByRole('textbox', { name: /^Səbəb/ }), 'şin partladı');
    const save = dialog.getByRole('button', { name: t('finance.writeOffForm.save') });
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    expect(await dialog.findByText(t('finance.writeOffForm.machineNeeded'))).toBeVisible();
    expect(screen.getByRole('dialog', { name: t('finance.writeOffForm.title') })).toBeVisible();
  });

  test('J8-10', async () => {
    expectPending(/BR-08/, 'POST /v1/finance/write-offs/preview');
    server.use(http.post(`${v1}/finance/write-offs/preview`, () => refuse(404, 'NOT_FOUND')));
    const batch = db.stockBatches.find(
      (item) => item.farmId === 'f1' && item.inStockMilli > 1_000 && !item.isSeedling,
    )!;
    const previews = sent('POST', /\/v1\/finance\/write-offs\/preview$/);
    const { user, dialog } = await openRecord();
    pickCategory(dialog, 'MATERIAL');
    await choose(
      user,
      await dialog.findByRole('combobox', { name: /^Material/ }),
      new RegExp(`^${batch.materialName}`),
    );
    await user.type(dialog.getByRole('textbox', { name: /^Miqdar/ }), '1');
    await user.type(dialog.getByRole('textbox', { name: /^Səbəb/ }), 'qırıldı');
    const save = dialog.getByRole('button', { name: t('finance.writeOffForm.save') });
    // The preview is still asked (pending BR-08); its 404 shows no figure and no error, and the save goes (D-j1).
    await waitFor(() =>
      expect(previews.some((call) => call.url.pathname.endsWith('/preview'))).toBe(true),
    );
    await waitFor(() => expect(save).toBeEnabled());
    expect(dialog.queryByText(/^Dəyər partiya qiymətindən/)).toBeNull();
    expect(dialog.queryByText(t('common.errors.notFound'))).toBeNull();
    // A kvartal on a record by hand: no recent works without the preview.
    pickCategory(dialog, 'PRODUCT');
    const asked = previews.length;
    await choose(user, dialog.getByRole('combobox', { name: /^Kvartal/ }), /^Şaftalı bağı · 1-ci/);
    await waitFor(() => expect(previews.length).toBeGreaterThan(asked));
    expect(dialog.queryByText(/son 14 günün işləri$/)).toBeNull();
  });

  test('J8-11', async () => {
    expectPending(/BR-66/, 'PUT /v1/finance/write-offs/{id}/value');
    const puts = sent('PUT', /\/v1\/finance\/write-offs\/[^/]+\/value$/);
    server.use(http.put(`${v1}/finance/write-offs/:id/value`, () => refuse(404, 'NOT_FOUND')));
    const { user } = await openJournal();
    await screen.findAllByText(t('registry.system.losses.DRIED_OUT'));
    await user.click(screen.getAllByRole('button', { name: t('finance.writeOffs.addValue') })[0]!);
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.writeOffs.valueTitle') }),
    );
    await user.type(dialog.getByRole('textbox'), '45');
    await user.click(dialog.getByRole('button', { name: t('finance.writeOffs.save') }));
    await waitFor(() => expect(puts).toHaveLength(1));
    expect(await screen.findByText(t('common.errors.notFound'))).toBeVisible();
    expect(screen.getByRole('dialog', { name: t('finance.writeOffs.valueTitle') })).toBeVisible();
  });

  test('J8-12', async () => {
    manualRecord();
    const cancels = sent('POST', /\/v1\/finance\/damage-entries\/[^/]+\/cancel$/);
    const { user } = await openJournal();
    await user.click(
      await screen.findByRole('button', {
        name: t('finance.writeOffs.deleteOf', { object: 'Dolu vurdu' }),
      }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.writeOffs.deleteTitle') }),
    );
    const confirm = dialog.getByRole('button', { name: t('finance.writeOffs.delete') });
    expect(confirm).toBeDisabled();
    await user.type(
      dialog.getByRole('textbox', { name: t('finance.writeOffs.cancelReason') }),
      'səhv yazılıb',
    );
    await waitFor(() => expect(confirm).toBeEnabled());
    await user.click(confirm);
    expect(await screen.findByText(t('finance.writeOffs.deleted'))).toBeVisible();
    expect(cancels).toHaveLength(1);
    expect(cancels[0]!.url.pathname).toBe(
      `${new URL(v1).pathname}/finance/damage-entries/wo-j8/cancel`,
    );
    expect(await cancels[0]!.body).toEqual({ farmId: 'f1', reason: 'səhv yazılıb' });
    await waitFor(() =>
      expect(
        screen.queryByRole('button', {
          name: t('finance.writeOffs.openDetailOf', { object: 'Dolu vurdu' }),
        }),
      ).toBeNull(),
    );
  });

  test('J8-12 refusals: 409 already void, 423 the closed period', async () => {
    manualRecord();
    server.use(
      http.post(`${v1}/finance/damage-entries/:id/cancel`, () => refuse(409, 'STALE_UPDATE')),
    );
    const { user } = await openJournal();
    const cancelOnce = async () => {
      await user.click(
        await screen.findByRole('button', {
          name: t('finance.writeOffs.deleteOf', { object: 'Dolu vurdu' }),
        }),
      );
      const dialog = within(
        await screen.findByRole('dialog', { name: t('finance.writeOffs.deleteTitle') }),
      );
      await user.type(
        dialog.getByRole('textbox', { name: t('finance.writeOffs.cancelReason') }),
        'səhv yazılıb',
      );
      await user.click(dialog.getByRole('button', { name: t('finance.writeOffs.delete') }));
    };
    await cancelOnce();
    expect(await screen.findByText(t('finance.writeOffs.alreadyVoid'))).toBeVisible();
    server.use(
      http.post(`${v1}/finance/damage-entries/:id/cancel`, () =>
        refuse(423, 'LOCKED', { rule: 'R-52', details: { farmId: 'f1', lockDate: '2026-10-31' } }),
      ),
    );
    await cancelOnce();
    expect(
      await screen.findByText(
        t('common.errors.periodLocked', { farm: 'Quba Bağı', date: '31.10.2026' }),
      ),
    ).toBeVisible();
  });

  // FF gate round 1 leftover: the cancel reason is 3 .. 200 (mock `damage-entries/:id/cancel`); the field stops at 200.
  test('J8-12 FF: a pasted 250-character cancel reason stops at 200 and the cancel goes through', async () => {
    manualRecord();
    const cancels = sent('POST', /\/v1\/finance\/damage-entries\/[^/]+\/cancel$/);
    const { user } = await openJournal();
    await user.click(
      await screen.findByRole('button', {
        name: t('finance.writeOffs.deleteOf', { object: 'Dolu vurdu' }),
      }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.writeOffs.deleteTitle') }),
    );
    const field = dialog.getByRole<HTMLTextAreaElement>('textbox', {
      name: t('finance.writeOffs.cancelReason'),
    });
    await user.click(field);
    await user.paste('a'.repeat(250));
    expect(field.maxLength).toBe(200);
    expect(field.value).toHaveLength(200);
    await user.click(dialog.getByRole('button', { name: t('finance.writeOffs.delete') }));
    expect(await screen.findByText(t('finance.writeOffs.deleted'))).toBeVisible();
    expect(cancels).toHaveLength(1);
  });

  test('J8-12 archived: the × stays on an archived farm (a settlement write, F09-1)', async () => {
    const farm = FARMS.find((item) => item.id === 'f2')!;
    farm.status = 'ARCHIVED';
    onTestFinished(() => {
      farm.status = 'ACTIVE';
    });
    manualRecord({ id: 'wo-j8-f2', farmId: 'f2', description: 'Hasar yıxıldı' });
    const cancels = sent('POST', /\/v1\/finance\/damage-entries\/[^/]+\/cancel$/);
    const { user } = await openJournal('sahib@shoomla.az', 'f2');
    expect(screen.queryByRole('button', { name: t('finance.tabs.write-offs.action') })).toBeNull();
    await user.click(
      await screen.findByRole('button', {
        name: t('finance.writeOffs.deleteOf', { object: 'Hasar yıxıldı' }),
      }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.writeOffs.deleteTitle') }),
    );
    await user.type(
      dialog.getByRole('textbox', { name: t('finance.writeOffs.cancelReason') }),
      'səhv bağ',
    );
    await user.click(dialog.getByRole('button', { name: t('finance.writeOffs.delete') }));
    expect(await screen.findByText(t('finance.writeOffs.deleted'))).toBeVisible();
    expect(await cancels[0]!.body).toEqual({ farmId: 'f2', reason: 'səhv bağ' });
  });

  test('J8-13', async () => {
    manualRecord();
    await openJournal();
    await screen.findAllByText(t('registry.system.losses.DRIED_OUT'));
    // One × only: the record by hand; tree losses and store disposals have none.
    expect(await screen.findAllByRole('button', { name: /— sil$/ })).toHaveLength(1);
    expect(db.disposals.some((item) => item.farmId === 'f1')).toBe(true);
  });

  test('J8-14', async () => {
    const journal = sent('GET', JOURNAL);
    const summary = sent('GET', SUMMARY);
    manualRecord();
    await openJournal('sahib@shoomla.az', ALL_FARMS);
    await screen.findAllByText(t('registry.system.losses.DRIED_OUT'));
    expect(queryOf(journal[0]!.url)).toMatchObject({ farmId: 'all' });
    expect(queryOf(summary[0]!.url)).toEqual({ farmId: 'all' });
    expect(screen.queryAllByRole('button', { name: /— sil$/ })).toHaveLength(0);
    expect(screen.queryByRole('button', { name: t('finance.writeOffs.addValue') })).toBeNull();
  });

  test('J8-15', async () => {
    const { user, dialog } = await openRecord();
    fireEvent.change(dialog.getByLabelText(/^Tarix/), {
      target: { value: addDaysIso(todayIso(), 1) },
    });
    await user.type(dialog.getByRole('textbox', { name: /^Nə zərər gördü/ }), 'Anbar damı');
    await user.type(dialog.getByRole('textbox', { name: /^Səbəb/ }), 'külək');
    const save = dialog.getByRole('button', { name: t('finance.writeOffForm.save') });
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    expect(await dialog.findByText(t('finance.payment.errors.futureDate'))).toBeVisible();
  });

  test('J8-16', async () => {
    const loss = db.losses.find((item) => item.id === 'ls-e2-1')!;
    const planting = db.plantings.find((item) => item.id === loss.plantingId)!;
    const { user, router } = await openJournal();
    await user.click(await screen.findByRole('button', { name: /cərgə 60–62 — ətraflı$/ }));
    const detail = within(
      await screen.findByRole('dialog', { name: t('finance.writeOffs.detail.title') }),
    );
    await user.click(detail.getByRole('button', { name: /detalına keç$/ }));
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(ROUTES.parcel(planting.parcelId)),
    );
  });

  test('J8-17', async () => {
    manualRecord({ value: 4_550 });
    for (const email of ['baxis@shoomla.az', 'menecer@shoomla.az']) {
      await openJournal(email);
      expect(
        await screen.findAllByText(plain(formatMoney(4_550)), { normalizer: plain }),
      ).not.toHaveLength(0);
      expect(screen.queryByRole('button', { name: t('finance.writeOffs.addValue') })).toBeNull();
      expect(screen.queryAllByRole('button', { name: /— sil$/ })).toHaveLength(0);
      expect(
        screen.queryByRole('button', { name: t('finance.tabs.write-offs.action') }),
      ).toBeNull();
      cleanup();
    }
  });
});
