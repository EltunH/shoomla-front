// Group BW8h, sub-slice BW8h1 (docs/inventory/drafts/bw8h-materials-tara.md «BW8h1», rows H1-1 .. H1-18): the stock
// reads move to the backend contract (api/openapi.json at 82533ed). A stock row parses exactly `StockLineResponseDTO`
// (a base material by its label, the unit's short from `unitId`, the category from the catalogue row, `hasBatches` /
// `farmName` the mock's BR-56 / BR-05 extras); the batch read sends no `state` (D-h5, both callers) and the readers keep
// the lines with stock; a batch parses exactly `BatchResponseDTO` (its label by `source`); a disposal parses exactly
// `DisposalResponseDTO`; the summary, the field state and the orphan moves stay called on their pending routes and a
// failed one leaves «—» while the tab still renders.
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { createSessionBridge } from '@/features/auth';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { materialsApi } from '@/features/materials/api/materialsApi';
import { contractDrift } from '@/mocks/contractDrift';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { configureApiAuth } from '@/shared/api';
import type { ApiSchemas } from '@/shared/api/contract';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDate, formatMoney, formatQuantity } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';
import { BASE_TERMS } from './terms';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const plain = (text: string | null | undefined) =>
  (text ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();

type StockDto = ApiSchemas['StockLineResponseDTO'];
type BatchDto = ApiSchemas['BatchResponseDTO'];
type DisposalDto = ApiSchemas['DisposalResponseDTO'];

/** Every request of this method whose path matches, from now to the end of the test. */
function requestsOf(method: string, path: RegExp) {
  const seen: URL[] = [];
  const on = ({ request }: { request: Request }) => {
    const url = new URL(request.url);
    if (request.method === method && path.test(url.pathname)) seen.push(url);
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}
const queryOf = (url: URL) => Object.fromEntries(url.searchParams.entries());

const userId = (email: string) => USERS.find((item) => item.email === email)!.id;
/** The mock backend called straight, as the given user. */
async function get(email: string, path: string) {
  const response = await fetch(`${v1}${path}`, {
    headers: { Authorization: `Bearer ${issueSession(userId(email)).accessToken}` },
  });
  const json = (await response.json()) as { data?: Record<string, unknown>[] };
  return { status: response.status, rows: json.data ?? [] };
}

const pageOf = (data: unknown[]) =>
  HttpResponse.json({
    data,
    meta: { page: 1, limit: 100, total: data.length, totalCapped: false },
  });
const serve = (path: string, rows: unknown[]) =>
  server.use(http.get(`${v1}${path}`, () => pageOf(rows)));
const notFound = (method: 'get' | 'post', path: string) =>
  server.use(
    http[method](`${v1}${path}`, () =>
      HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Cannot GET', requestId: 'r' } },
        { status: 404 },
      ),
    ),
  );

/** Stock lines exactly as the backend sends them (no category, hasBatches, farmName, joined names or unit text). */
const stockDto = (patch: Partial<StockDto>): StockDto => ({
  materialId: 'mat-f1-topaz',
  name: 'Topaz 100 EC',
  systemKey: null,
  unitId: 'unit-litre',
  active: true,
  inStockMilli: 7_500,
  unusableMilli: 0,
  minQuantityMilli: null,
  belowMinimum: false,
  unpricedBatchCount: 0,
  valueInStock: 38_000,
  ...patch,
});
const POST_LINE = stockDto({
  materialId: 'mat-f1-post',
  name: 'Trellis post',
  systemKey: 'TRELLIS_POST',
  unitId: 'unit-piece',
  inStockMilli: 1_465_000,
  unusableMilli: 35_000,
  unpricedBatchCount: 1,
  valueInStock: 0,
});
const batchDto = (patch: Partial<BatchDto>): BatchDto => ({
  id: 'b-topaz-1',
  materialId: 'mat-f1-topaz',
  receivedOn: '2026-09-12',
  source: 'PURCHASE',
  purchaseId: 'pu-x',
  docNo: 'MA-012',
  inStockMilli: 7_500,
  unusableMilli: 0,
  unpriced: false,
  unitPrice: 4_800,
  valueInStock: 36_000,
  ...patch,
});
const disposalDto = (patch: Partial<DisposalDto> = {}): DisposalDto => ({
  id: 'dsp-dto-1',
  farmId: 'f1',
  businessDate: '2026-04-20',
  materialId: 'mat-f1-post',
  quantityMilli: 35_000,
  reason: 'Yolda qırıldı',
  unpricedBatchCount: 1,
  createdAt: '2026-04-20T08:00:00.000Z',
  ...patch,
});

async function openStock(email = 'sahib@shoomla.az', selection = 'f1') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  const view = renderApp(MODULE_PATHS.materials);
  await screen.findByRole('textbox', { name: t('materials.stock.searchLabel') });
  await screen.findByRole('heading', { name: t('materials.stock.states.IN_STOCK.label') });
  return view;
}
const groupOf = (state: 'IN_FIELD' | 'IN_STOCK' | 'UNUSABLE') =>
  within(
    screen
      .getByRole('heading', { name: t(`materials.stock.states.${state}.label`) })
      .closest('section')!,
  );
/** The material row's button and its row text. */
const rowOf = (state: 'IN_FIELD' | 'IN_STOCK' | 'UNUSABLE', name: RegExp) => {
  const button = groupOf(state).getByRole('button', { name });
  return { button, text: plain(button.parentElement!.textContent) };
};
/** The opened lines of a material row: label, price, quantity per line. */
async function linesOf(
  user: ReturnType<typeof renderApp>['user'],
  state: 'IN_FIELD' | 'IN_STOCK' | 'UNUSABLE',
  name: RegExp,
) {
  const { button } = rowOf(state, name);
  await user.click(button);
  const row = button.parentElement!.parentElement!;
  return [...row.children].slice(1).map((line) => plain(line.textContent));
}

describe('H1-1 .. H1-3: the stock read', () => {
  test('H1-1: every page with farmId; DTO rows show a base material by its label and the unit short', async () => {
    const stock = requestsOf('GET', /\/v1\/materials\/stock$/);
    serve('/materials/stock', [POST_LINE, stockDto({})]);
    serve('/materials/batches', [
      batchDto({
        id: 'b-post',
        materialId: 'mat-f1-post',
        inStockMilli: 1_465_000,
        unpriced: true,
        unitPrice: null,
      }),
      batchDto({}),
    ]);
    await openStock();
    expect(rowOf('IN_STOCK', /^Parsinka \(stolba\)/).text).toContain(
      plain(formatQuantity(1_465_000, 'əd')),
    );
    expect(rowOf('IN_STOCK', /^Topaz 100 EC/).text).toContain(plain(formatQuantity(7_500, 'L')));
    expect(queryOf(stock[0]!)).toEqual({ farmId: 'f1', page: '1', limit: '100' });
    await act(() => i18n.changeLanguage('en'));
    onTestFinished(async () => {
      await i18n.changeLanguage('az');
    });
    expect(
      await groupOf('IN_STOCK').findByRole('button', { name: /^Trellis post/ }),
    ).toBeInTheDocument();
    expect(rowOf('IN_STOCK', /^Trellis post/).text).toContain(
      plain(formatQuantity(1_465_000, 'pcs')),
    );
  });

  test('H1-2: «Bütün bağlar» sends farmId=all on stock, batches and disposals; rows under their farm', async () => {
    const stock = requestsOf('GET', /\/v1\/materials\/stock$/);
    const batches = requestsOf('GET', /\/v1\/materials\/batches$/);
    const disposals = requestsOf('GET', /\/v1\/stock-disposals$/);
    await openStock('sahib@shoomla.az', ALL_FARMS);
    await waitFor(() => expect(batches.length).toBeGreaterThan(0));
    for (const url of [...stock, ...batches, ...disposals]) {
      expect(queryOf(url)).toEqual({ farmId: 'all', page: '1', limit: '100' });
    }
    expect(rowOf('IN_STOCK', /^Topaz 100 EC Şamaxı Bağı/).text).toContain('Şamaxı Bağı');
  });

  test('H1-2: without the farmName extra a row names its farm by the catalogue join', async () => {
    serve('/materials/stock', [stockDto({ materialId: 'mat-f2-topaz', inStockMilli: 1_000 })]);
    serve('/materials/batches', [
      batchDto({ id: 'b-f2', materialId: 'mat-f2-topaz', inStockMilli: 1_000, docNo: 'MA-009' }),
    ]);
    await openStock('sahib@shoomla.az', ALL_FARMS);
    expect(rowOf('IN_STOCK', /^Topaz 100 EC/).text).toContain('Şamaxı Bağı');
  });

  test('H1-2: a refused stock read shows the error state with a retry', async () => {
    server.use(
      http.get(`${v1}/materials/stock`, () =>
        HttpResponse.json(
          { error: { code: 'VALIDATION', message: 'farmId must be a UUID', requestId: 'r' } },
          { status: 422 },
        ),
      ),
    );
    useFarmScopeStore.setState({ selection: ALL_FARMS });
    signInAs('sahib@shoomla.az');
    renderApp(MODULE_PATHS.materials);
    expect(await screen.findByRole('button', { name: t('common.actions.retry') })).toBeVisible();
  });

  test('H1-3: the direct reads send farmId=all; the rows are the DTO (name, unitId); drift #4 gone', async () => {
    const sezon = await get('teskilat@shoomla.az', '/materials/stock?farmId=all&limit=100');
    expect(sezon.status).toBe(200);
    // Gate BG1a G-18: both season orchards hold the base materials (seeded on every farm).
    expect([...new Set(sezon.rows.map((row) => row.farmName))].toSorted()).toEqual([
      'Böyük Bağ',
      'Sezon Bağı',
    ]);
    expect(sezon.rows.find((row) => row.inStockMilli === 50_000)).toMatchObject({
      name: 'Karbamid',
      systemKey: null,
      unitId: 'unit-kilogram',
    });
    const sahib = await get('sahib@shoomla.az', '/materials/stock?farmId=all&limit=100');
    expect([...new Set(sahib.rows.map((row) => row.farmName))]).toEqual([
      'Quba Bağı',
      'Şamaxı Bağı',
    ]);
    expect(
      contractDrift.some(
        (entry) => entry.op === 'GET /v1/materials/stock' && entry.kind === 'required',
      ),
    ).toBe(false);
  });
});

describe('H1-4 .. H1-5: «Anbarda» rows and categories', () => {
  test('H1-4: without hasBatches a material at 0 is listed when the batch read has its spent batch; a never-received one is not', async () => {
    serve('/materials/stock', [
      stockDto({
        materialId: 'mat-f1-anchor',
        name: 'Anchor',
        systemKey: 'ANCHOR',
        unitId: 'unit-piece',
        inStockMilli: 0,
        valueInStock: 0,
      }),
      stockDto({
        materialId: 'mat-f1-glove',
        name: 'Əlcək',
        unitId: 'unit-piece',
        inStockMilli: 0,
        valueInStock: 0,
      }),
    ]);
    serve('/materials/batches', [
      batchDto({
        id: 'b-anchor',
        materialId: 'mat-f1-anchor',
        inStockMilli: 0,
        source: 'STOCKTAKE',
        docNo: null,
        purchaseId: null,
      }),
    ]);
    const { user } = await openStock();
    expect(rowOf('IN_STOCK', /^Anker/).text).toContain(plain(formatQuantity(0, 'əd')));
    expect(groupOf('IN_STOCK').queryByRole('button', { name: /^Əlcək/ })).toBeNull();
    // No spent batch under it (Q399 a).
    expect(await linesOf(user, 'IN_STOCK', /^Anker/)).toEqual([]);
  });

  test('H1-4: the mock sends hasBatches (Şamaxı «Anker» at 0) and it decides', async () => {
    const { rows } = await get('sahib@shoomla.az', '/materials/stock?farmId=f2&limit=100');
    expect(rows.find((row) => row.systemKey === 'ANCHOR')).toMatchObject({
      inStockMilli: 0,
      hasBatches: true,
    });
    expect(rows.find((row) => row.systemKey === 'GRIPPLE')).toMatchObject({ hasBatches: false });
    await openStock('sahib@shoomla.az', 'f2');
    expect(rowOf('IN_STOCK', /^Anker/).text).toContain(plain(formatQuantity(0, 'əd')));
    expect(groupOf('IN_STOCK').queryByRole('button', { name: /^Gripler/ })).toBeNull();
  });

  test('H1-5: the category comes from the catalogue row; a material the catalogue lacks shows under «Hamısı» only', async () => {
    serve('/materials/stock', [
      POST_LINE,
      stockDto({}),
      stockDto({ materialId: 'mat-gone', name: 'Köhnə məhlul', inStockMilli: 3_000 }),
    ]);
    serve('/materials/batches', [
      batchDto({ id: 'b-post', materialId: 'mat-f1-post', inStockMilli: 1_465_000 }),
      batchDto({}),
      batchDto({ id: 'b-gone', materialId: 'mat-gone', inStockMilli: 3_000 }),
    ]);
    const { user } = await openStock();
    expect(groupOf('IN_STOCK').getByRole('button', { name: /^Köhnə məhlul/ })).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', {
        name: new RegExp(t('materials.stock.categories.AGROCHEMICAL.label')),
      }),
    );
    expect(groupOf('IN_STOCK').getByRole('button', { name: /^Topaz 100 EC/ })).toBeInTheDocument();
    expect(groupOf('IN_STOCK').queryByRole('button', { name: /^Parsinka/ })).toBeNull();
    expect(groupOf('IN_STOCK').queryByRole('button', { name: /^Köhnə məhlul/ })).toBeNull();
    await user.click(
      screen.getByRole('button', {
        name: new RegExp(t('materials.stock.categories.INVENTORY.label')),
      }),
    );
    expect(groupOf('IN_STOCK').getByRole('button', { name: /^Parsinka/ })).toBeInTheDocument();
    expect(groupOf('IN_STOCK').queryByRole('button', { name: /^Köhnə məhlul/ })).toBeNull();
  });
});

describe('H1-6 .. H1-9: batch and disposal lines', () => {
  test('H1-6: the batches read has no state; the lines are the batches with stock', async () => {
    const batches = requestsOf('GET', /\/v1\/materials\/batches$/);
    serve('/materials/stock', [stockDto({})]);
    serve('/materials/batches', [
      batchDto({ id: 'b-spent', docNo: 'MA-010', receivedOn: '2026-08-01', inStockMilli: 0 }),
      batchDto({}),
    ]);
    const { user } = await openStock();
    expect(queryOf(batches[0]!)).toEqual({ farmId: 'f1', page: '1', limit: '100' });
    const lines = await linesOf(user, 'IN_STOCK', /^Topaz 100 EC/);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain(`MA-012 · ${formatDate('2026-09-12')}`);
  });

  test('H1-7: the labels by source: PURCHASE «MA-012 · date», OPENING «Quba Bağı anbarı», STOCKTAKE «Sayım · date»', async () => {
    serve('/materials/stock', [stockDto({ inStockMilli: 9_500 })]);
    serve('/materials/batches', [
      batchDto({
        id: 'b-open',
        source: 'OPENING',
        docNo: null,
        purchaseId: null,
        receivedOn: '2026-11-01',
        inStockMilli: 1_000,
      }),
      batchDto({}),
      batchDto({
        id: 'b-count',
        source: 'STOCKTAKE',
        docNo: null,
        purchaseId: null,
        receivedOn: '2026-11-03',
        inStockMilli: 1_000,
      }),
    ]);
    const { user } = await openStock();
    const lines = await linesOf(user, 'IN_STOCK', /^Topaz 100 EC/);
    expect(lines[0]).toMatch(/^Quba Bağı anbarı/);
    expect(lines[0]).not.toContain(formatDate('2026-11-01'));
    expect(lines[1]).toMatch(new RegExp(`^MA-012 · ${formatDate('2026-09-12')}`));
    expect(lines[2]).toMatch(
      new RegExp(`^${t('materials.stock.stocktakeLine', { date: formatDate('2026-11-03') })}`),
    );
    expect(t('materials.stock.stocktakeLine', { date: '03.11.2026' })).toBe('Sayım · 03.11.2026');
  });

  test('H1-8: the price is the effectivePrice extra, else unitPrice, «—» unpriced; the Operator gets no price and no error', async () => {
    serve('/materials/stock', [stockDto({ inStockMilli: 3_000 })]);
    const rows = [
      batchDto({ id: 'b-1', docNo: 'MA-020', inStockMilli: 1_000 }),
      { ...batchDto({ id: 'b-2', docNo: 'MA-021', inStockMilli: 1_000 }), effectivePrice: 5_000 },
      batchDto({
        id: 'b-3',
        docNo: 'MA-022',
        inStockMilli: 1_000,
        unpriced: true,
        unitPrice: null,
      }),
    ];
    serve('/materials/batches', rows);
    const { user } = await openStock();
    const lines = await linesOf(user, 'IN_STOCK', /^Topaz 100 EC/);
    expect(lines[0]).toContain(plain(`${formatMoney(4_800)}/L`));
    expect(lines[1]).toContain(plain(`${formatMoney(5_000)}/L`));
    expect(lines[2]).toContain('—');
  });

  test('H1-8: the Operator reads batches without price keys', async () => {
    serve('/materials/stock', [stockDto({ inStockMilli: 1_000, valueInStock: undefined })]);
    const {
      unitPrice: _price,
      valueInStock: _value,
      ...noMoney
    } = batchDto({ inStockMilli: 1_000 });
    serve('/materials/batches', [noMoney]);
    const { user } = await openStock('operator@shoomla.az');
    const lines = await linesOf(user, 'IN_STOCK', /^Topaz 100 EC/);
    expect(lines[0]).toContain('MA-012');
    expect(lines[0]).not.toContain('₼');
    expect(lines[0]).not.toContain('—');
  });

  test('H1-9: the disposal read; a DTO line shows its reason and no unit price', async () => {
    const disposals = requestsOf('GET', /\/v1\/stock-disposals$/);
    serve('/materials/stock', [POST_LINE]);
    serve('/stock-disposals', [disposalDto()]);
    const { user } = await openStock();
    expect(queryOf(disposals[0]!)).toEqual({ farmId: 'f1', page: '1', limit: '100' });
    const lines = await linesOf(user, 'UNUSABLE', /^Parsinka/);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain('Yolda qırıldı');
    expect(lines[0]).not.toContain('₼');
  });

  test('H1-9: the mock disposal is the DTO plus the AN-166 extras; the Operator gets no value keys', async () => {
    const owner = await get('sahib@shoomla.az', '/stock-disposals?farmId=f1&limit=100');
    expect(Object.keys(owner.rows[0]!).sort()).toEqual(
      [
        'id',
        'farmId',
        'businessDate',
        'materialId',
        'quantityMilli',
        'reason',
        'unpricedBatchCount',
        'valueOverride',
        'createdAt',
        'origin',
        'parcelName',
        'unitPrice',
      ].sort(),
    );
    const operator = await get('operator@shoomla.az', '/stock-disposals?farmId=f1&limit=100');
    for (const key of ['derivedValue', 'valueOverride', 'unitPrice'])
      expect(operator.rows[0]).not.toHaveProperty(key);
  });
});

describe('H1-10 .. H1-13: the pending routes', () => {
  test('H1-10: the summary is still read; its drift entry is pending (BR-56)', async () => {
    const summary = requestsOf('GET', /\/v1\/materials\/stock-summary$/);
    await openStock();
    expect(queryOf(summary[0]!)).toEqual({ farmId: 'f1' });
    const entry = contractDrift.find((item) => item.op === 'GET /v1/materials/stock-summary');
    expect(entry).toMatchObject({ slice: 'pending' });
    expect(entry!.note).toContain('BR-56');
  });

  test('H1-11: a 404 on the summary leaves the cards «—» and hidden figures; the groups render', async () => {
    notFound('get', '/materials/stock-summary');
    await openStock();
    expect(rowOf('IN_STOCK', /^Topaz 100 EC/).text).toBeTruthy();
    expect(screen.queryByRole('button', { name: t('common.actions.retry') })).toBeNull();
    expect(screen.queryByText(t('materials.stock.value'))).toBeNull();
    expect(screen.queryByRole('button', { name: t('materials.stock.bulkPriceButton') })).toBeNull();
    const card = screen.getByRole('button', {
      name: new RegExp(t('materials.stock.states.IN_STOCK.description')),
    });
    expect(plain(card.textContent)).toMatch(/—$/);
  });

  test('H1-12: the field read is still sent (pending BR-41); its 404 leaves the card «—», the stock groups render', async () => {
    const field = requestsOf('GET', /\/v1\/materials\/field$/);
    notFound('get', '/materials/field');
    await openStock();
    expect(queryOf(field[0]!)).toEqual({ farmId: 'f1', page: '1', limit: '100' });
    const card = screen.getByRole('button', {
      name: new RegExp(t('materials.stock.states.IN_FIELD.description')),
    });
    expect(plain(card.textContent)).toMatch(/—$/);
    expect(groupOf('IN_FIELD').queryAllByRole('button')).toEqual([]);
    expect(rowOf('UNUSABLE', /^Parsinka/).text).toBeTruthy();
    const entry = contractDrift.find((item) => item.op === 'GET /v1/materials/field');
    expect(entry).toMatchObject({ slice: 'pending' });
    expect(entry!.note).toContain('BR-41');
  });

  test('H1-13: an orphan return answered 404 toasts, moves nothing and keeps the dialog usable', async () => {
    for (const action of ['return', 'write-off']) {
      const entry = contractDrift.find(
        (item) => item.op === `POST /v1/materials/field/{id}/${action}`,
      );
      expect(entry).toMatchObject({ slice: 'pending' });
      expect(entry!.note).toContain('BR-41');
    }
    notFound('post', '/materials/field/:id/:action');
    const before = db.fieldMaterials.find((item) => item.id === 'fm-4')!.quantityMilli;
    signInAs('sahib@shoomla.az');
    useFarmScopeStore.setState({ selection: 'f1' });
    const { user } = renderApp(MODULE_PATHS.materials);
    await screen.findByText(t('materials.stock.footNote', BASE_TERMS));
    const anker = groupOf('IN_FIELD').getByRole('button', { name: /^Anker/ });
    await user.click(anker);
    await user.click(
      groupOf('IN_FIELD').getByRole('button', { name: t('materials.stock.orphan.returnPill') }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: t('materials.stock.orphan.returnTitle') }),
    );
    const confirm = dialog.getByRole('button', { name: t('materials.stock.orphan.returnConfirm') });
    await user.click(confirm);
    expect(await screen.findByText(t('common.errors.notFound'))).toBeVisible();
    expect(db.fieldMaterials.find((item) => item.id === 'fm-4')!.quantityMilli).toBe(before);
    await waitFor(() => expect(confirm).toBeEnabled());
  });
});

describe('H1-14 .. H1-18: roles, other readers, figures, search', () => {
  test('H1-14: Operator, Viewer and Mühasib read with no write controls; the Operator sees no money', async () => {
    for (const email of ['operator@shoomla.az', 'baxis@shoomla.az', 'muhasib@shoomla.az']) {
      const view = await openStock(email);
      expect(rowOf('IN_STOCK', /^Topaz 100 EC/).text).toBeTruthy();
      for (const name of [
        t('materials.purchase'),
        t('materials.import.label'),
        t('materials.stock.bulkPriceButton'),
        t('materials.stock.count'),
        t('materials.stock.transfer'),
      ])
        expect(screen.queryByRole('button', { name })).toBeNull();
      if (email === 'operator@shoomla.az') {
        const lines = await linesOf(view.user, 'IN_STOCK', /^Topaz 100 EC/);
        expect(lines.join(' ')).not.toContain('₼');
      }
      cleanup();
    }
  });

  test('H1-14: the Aqronom has no Materiallar', async () => {
    signInAs('aqronom@shoomla.az');
    renderApp(MODULE_PATHS.materials);
    await waitFor(() =>
      expect(screen.queryByRole('textbox', { name: t('materials.stock.searchLabel') })).toBeNull(),
    );
    expect(screen.queryByRole('link', { name: t('shell.nav.materials') })).toBeNull();
  });

  test('H1-15: the finance Ziyan «Material» picker lists the stock with stock, by label and unit short', async () => {
    serve('/materials/stock', [
      POST_LINE,
      stockDto({}),
      stockDto({
        materialId: 'mat-f1-glove',
        name: 'Əlcək',
        unitId: 'unit-piece',
        inStockMilli: 0,
      }),
    ]);
    signInAs('sahib@shoomla.az');
    useFarmScopeStore.setState({ selection: 'f1' });
    const view = renderApp(`${MODULE_PATHS.finance}?tab=write-offs`);
    await screen.findByText(t('finance.writeOffs.note'));
    await view.user.click(
      screen.getByRole('button', { name: t('finance.tabs.write-offs.action') }),
    );
    const dialog = within(await screen.findByRole('dialog', { name: 'Ziyan qeydi' }));
    fireEvent.change(dialog.getByRole('combobox', { name: 'Kateqoriya' }), {
      target: { value: 'MATERIAL' },
    });
    const material = dialog.getByRole('combobox', { name: /^Material/ });
    await view.user.click(material);
    const options = (await within(material.parentElement!).findAllByRole('option')).map((item) =>
      plain(item.textContent),
    );
    expect(options).toEqual([
      plain(
        t('finance.writeOffForm.materialOption', {
          name: 'Parsinka (stolba)',
          quantity: formatQuantity(1_465_000, 'əd'),
        }),
      ),
      plain(
        t('finance.writeOffForm.materialOption', {
          name: 'Topaz 100 EC',
          quantity: formatQuantity(7_500, 'L'),
        }),
      ),
    ]);
  });

  test('H1-16: the field-work «Tamamla» batch read has no state; the picker lists the batches with stock', async () => {
    const batches = requestsOf('GET', /\/v1\/materials\/batches$/);
    const spent = db.stockBatches.find((batch) => batch.materialId === 'mat-f1-bordo')!;
    db.stockBatches = [
      ...db.stockBatches,
      { ...spent, id: 'bt-bordo-spent', docNo: 'MA-030', inStockMilli: 0 },
    ];
    signInAs('sahib@shoomla.az');
    useFarmScopeStore.setState({ selection: 'f1' });
    const { user } = renderApp(MODULE_PATHS.fieldWork);
    await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
    const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
    if (clear) await user.click(clear);
    await screen.findByText('Sİ-014');
    await user.click(
      within(screen.getByText('Sİ-014').closest('tr')!).getByRole('button', {
        name: t('fieldWork.journal.complete'),
      }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: t('fieldWork.complete.title') }),
    );
    await waitFor(() => expect(batches.length).toBeGreaterThan(0));
    expect(queryOf(batches[0]!)).toEqual({ farmId: 'f1', page: '1', limit: '100' });
    await user.type(dialog.getByLabelText(t('fieldWork.complete.actual')), '10');
    const picker = await dialog.findByLabelText(t('fieldWork.complete.materialPick'));
    await user.click(picker);
    const options = await within(picker.parentElement!).findAllByRole('option');
    const expected = db.stockBatches.filter(
      (batch) => batch.farmId === 'f1' && batch.inStockMilli > 0 && !batch.isSeedling,
    );
    expect(options).toHaveLength(expected.length);
    expect(
      options.some((option) =>
        plain(option.textContent).includes(`— ${plain(formatQuantity(0, 'kq'))}`),
      ),
    ).toBe(false);
  });

  test('H1-17: a stock row carries belowMinimum and unpricedBatchCount from the DTO', async () => {
    signInAs('sahib@shoomla.az');
    configureApiAuth(createSessionBridge(() => undefined));
    const rows = await materialsApi.stock('f2');
    expect(rows.find((row) => row.materialId === 'mat-f2-topaz')).toMatchObject({
      name: 'Topaz 100 EC',
      belowMinimum: true,
      minQuantityMilli: 2_000,
      unpricedBatchCount: 0,
    });
    const quba = await materialsApi.stock('f1');
    expect(quba.find((row) => row.materialId === 'mat-f1-post')).toMatchObject({
      systemKey: 'TRELLIS_POST',
      unpricedBatchCount: 1,
    });
  });

  test('H1-18: «anbarı» matches the place extra; without it the OPENING label still matches', async () => {
    serve('/materials/stock', [stockDto({ inStockMilli: 8_500 })]);
    serve('/materials/batches', [
      batchDto({
        id: 'b-open',
        source: 'OPENING',
        docNo: null,
        purchaseId: null,
        inStockMilli: 1_000,
      }),
      batchDto({}),
    ]);
    const { user } = await openStock();
    await user.type(
      screen.getByRole('textbox', { name: t('materials.stock.searchLabel') }),
      'anbarı',
    );
    // Q398 b (gate BG5 G-1): no chip; the match shows by the row itself.
    await waitFor(() =>
      expect(
        groupOf('IN_STOCK').getByRole('button', { name: /^Topaz 100 EC/ }),
      ).toBeInTheDocument(),
    );
    expect(document.querySelector('[data-testid="stock-search-count"]')).toBeNull();
  });

  test('H1-18: with the mock place extra a purchase batch matches «anbarı» too', async () => {
    const { user } = await openStock();
    await user.type(
      screen.getByRole('textbox', { name: t('materials.stock.searchLabel') }),
      'anbarı',
    );
    await waitFor(() =>
      expect(
        groupOf('IN_STOCK').getByRole('button', { name: /^Topaz 100 EC/ }),
      ).toBeInTheDocument(),
    );
  });
});

describe('BW8h1 mock and drift', () => {
  // OA6 (owner Q585 b): the mock row carries the material's own `category` too (BR-56).
  test('the mock stock row is the DTO plus hasBatches and category; the Operator gets no valueInStock key', async () => {
    const owner = await get('sahib@shoomla.az', '/materials/stock?farmId=f1&limit=100');
    expect(Object.keys(owner.rows[0]!).sort()).toEqual(
      [
        'materialId',
        'name',
        'systemKey',
        'unitId',
        'active',
        'inStockMilli',
        'unusableMilli',
        'minQuantityMilli',
        'belowMinimum',
        'unpricedBatchCount',
        'valueInStock',
        'hasBatches',
        'category',
      ].sort(),
    );
    const operator = await get('operator@shoomla.az', '/materials/stock?farmId=f1&limit=100');
    expect(operator.rows[0]).not.toHaveProperty('valueInStock');
  });

  test('the mock batches: no state filter (spent batches listed), the DTO keys plus the BR-56 extras', async () => {
    const { rows } = await get('sahib@shoomla.az', '/materials/batches?farmId=f2&limit=100');
    const anchor = rows.find((row) => row.id === 'bt-f2-anchor')!;
    expect(anchor).toMatchObject({ inStockMilli: 0, source: 'STOCKTAKE', docNo: null });
    for (const key of [
      'id',
      'materialId',
      'receivedOn',
      'source',
      'purchaseId',
      'docNo',
      'inStockMilli',
      'unusableMilli',
      'unpriced',
      'unitPrice',
      'valueInStock',
    ])
      expect(anchor).toHaveProperty(key);
    const operator = await get('operator@shoomla.az', '/materials/batches?farmId=f1&limit=100');
    expect(operator.rows[0]).not.toHaveProperty('unitPrice');
    expect(operator.rows[0]).not.toHaveProperty('valueInStock');
    expect(operator.rows[0]).toMatchObject({ effectivePrice: null });
  });

  test('drift: #2 state and #4 farmId removed; #3, #5, #14, #15 pending', () => {
    const at = (op: string, key?: string) =>
      contractDrift.find((entry) => entry.op === op && entry.key === key);
    expect(at('GET /v1/materials/batches', 'state')).toBeUndefined();
    expect(at('GET /v1/materials/stock', 'farmId')).toBeUndefined();
    for (const op of [
      'GET /v1/materials/field',
      'GET /v1/materials/stock-summary',
      'POST /v1/materials/field/{id}/return',
      'POST /v1/materials/field/{id}/write-off',
    ])
      expect(at(op)).toMatchObject({ slice: 'pending' });
  });
});
