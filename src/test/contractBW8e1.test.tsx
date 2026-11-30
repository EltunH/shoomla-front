// Group BW8e, sub-slice BW8e1 (docs/inventory/drafts/bw8e-land-tenure.md «BW8e1», rows E1-1 .. E1-18): the parcel and
// farm reads move to the backend contract (api/openapi.json at 82533ed: `ParcelResponseDTO`, `FarmResponseDTO`). The
// list is read once per orchard without `status` (the backend declares none) and split by the row's `status` (D-e3);
// the values the backend does not send yet (BR-39: `rowLengthCm`, the live trees, the farm KPI figures, the detail
// extras) stay mock extras and show «—» without them (owner Q494 a). The no-route reads stay called (`pending`), and
// the bearing-year route goes to BW8f (D-e1, owner Q527 a).
import type { ReactNode } from 'react';
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { cleanup, renderHook, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import type { z } from 'zod';
import { createSessionBridge } from '@/features/auth';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import type { Parcel } from '@/features/land';
import type { parcelSchema } from '@/features/land/schemas';
import { useActiveParcels, useArchivedParcels } from '@/features/plantings/hooks/useActiveParcels';
import { contractDrift } from '@/mocks/contractDrift';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { apiError, page } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import { configureApiAuth, createQueryClient } from '@/shared/api';
import type { ApiSchemas } from '@/shared/api/contract';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';
import { BASE_TERMS } from './terms';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;

type ParcelDto = ApiSchemas['ParcelResponseDTO'];
type FarmDto = ApiSchemas['FarmResponseDTO'];

// The backend's parcel row parses: every key it sends fits the schema, none the schema requires is missing.
expectTypeOf<ParcelDto>().toExtend<z.input<typeof parcelSchema>>();

/** A parcel exactly as `ParcelResponseDTO`: no mock extra. */
const dtoOf = (parcel: Parcel): ParcelDto => ({
  id: parcel.id,
  createdAt: parcel.createdAt,
  updatedAt: parcel.updatedAt,
  farmId: parcel.farmId,
  productId: parcel.productId,
  position: parcel.position ?? 1,
  rowSpacingCm: parcel.rowSpacingCm,
  treeSpacingCm: parcel.treeSpacingCm,
  rowGroups: parcel.rowGroups.map((group) => ({
    rowCount: group.rowCount,
    lengthCm: group.lengthCm,
    treesPerRow: group.treesPerRow ?? null,
  })),
  sectionLengthsCm: parcel.sectionLengthsCm,
  sectionGapCm: parcel.sectionGapCm,
  irrigation: parcel.irrigation,
  lakeId: parcel.lakeId,
  startPoint: parcel.startPoint,
  materialNote: parcel.materialNote,
  status: parcel.status,
  rowCount: parcel.rowCount,
  areaM2: parcel.areaM2,
  treeCount: parcel.treeCount,
});
const seed = (id: string) => db.parcels.find((parcel) => parcel.id === id)!;

/** Every parcel list read answers the orchard's parcels exactly as the backend (both statuses, no extras). */
function serveDtoList(change: (row: ParcelDto) => ParcelDto = (row) => row) {
  server.use(
    http.get(`${v1}/parcels`, ({ request }) => {
      const farmId = new URL(request.url).searchParams.get('farmId');
      const rows = db.parcels
        .filter((parcel) => parcel.farmId === farmId)
        .map(dtoOf)
        .map(change);
      return page(rows, { page: 1, limit: 100, total: rows.length });
    }),
  );
}

/** The single parcel read of `id` answers `body`; every other `/parcels/{x}` read falls through to the mock. */
function serveDetail(id: string, body: object) {
  server.use(
    http.get(`${v1}/parcels/:id`, ({ params }) =>
      params.id === id ? HttpResponse.json({ data: body }) : undefined,
    ),
  );
}

/** `GET /v1/farms/{id}` answers exactly `FarmResponseDTO`; «rollup» falls through to the mock. */
function serveFarmDto() {
  server.use(
    http.get(`${v1}/farms/:id`, ({ params }) => {
      if (params.id === 'rollup') return undefined;
      const farm = USERS.flatMap((user) => user.farms).find((item) => item.id === params.id)!;
      const active = db.parcels.filter((p) => p.farmId === farm.id && p.status === 'ACTIVE');
      const data: FarmDto = {
        id: farm.id,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        name: farm.name,
        location: null,
        status: 'ACTIVE',
        parcelCount: active.length,
        areaM2: active.reduce((sum, parcel) => sum + parcel.areaM2, 0),
        treeCount: active.reduce((sum, parcel) => sum + parcel.treeCount, 0),
      };
      return HttpResponse.json({ data });
    }),
  );
}

/** Every request whose path ends with `suffix` (any method), from now to the end of the test. */
function reads(suffix: string | RegExp) {
  const seen: URL[] = [];
  const on = ({ request }: { request: Request }) => {
    const url = new URL(request.url);
    const hit =
      typeof suffix === 'string' ? url.pathname.endsWith(suffix) : suffix.test(url.pathname);
    if (request.method === 'GET' && hit) seen.push(url);
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}
const keysOf = (url: URL) => [...new Set(url.searchParams.keys())].toSorted();

/** No query of this render failed its schema (a CONTRACT error). */
function expectNoContractError(queryClient: QueryClient) {
  const failed = queryClient
    .getQueryCache()
    .findAll()
    .map((query) => query.state.error as { code?: string } | null)
    .filter((error) => error?.code === 'CONTRACT');
  expect(failed).toEqual([]);
}

async function send(email: string, path: string) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  return response.status;
}

function openLand(selection: string = 'f1', email = 'sahib@shoomla.az') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  return renderApp(MODULE_PATHS.orchards);
}
function openParcel(id: string, selection: string = 'f1', email = 'sahib@shoomla.az') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  return renderApp(ROUTES.parcel(id));
}

const findTable = () => screen.findByRole('table');
const rowOf = (table: HTMLElement, label: string) => {
  const row = within(table).getAllByRole('link', { name: label })[0]?.closest('[role="row"]');
  if (!(row instanceof HTMLElement)) throw new Error(`no row ${label}`);
  return row;
};
/** The value under a KPI label (`KpiCard`). */
const kpiValue = async (label: string) => {
  const card = (
    await screen.findByText(label, { selector: 'span:not([role="columnheader"])' })
  ).closest('div')?.parentElement;
  if (!card) throw new Error(`no KPI card ${label}`);
  return within(card).getByText(/./, { selector: 'p' }).textContent;
};
/** The detail cell under a label (`Attribute`: dt + dd). */
const cell = async (label: string) =>
  (await screen.findByText(label, { selector: 'dt' })).nextElementSibling?.textContent;

describe('E1-1 .. E1-5 the parcel list', () => {
  test('E1-1 one read per orchard, every page, no `status`; rows exactly as ParcelResponseDTO parse', async () => {
    const list = reads('/v1/parcels');
    serveDtoList();
    const { queryClient } = openLand();
    const table = await findTable();
    expect(await within(table).findAllByRole('link', { name: '1-ci kvartal' })).toHaveLength(2);
    expect(within(table).getAllByRole('link', { name: /kvartal$/ })).toHaveLength(4);
    expect(list.length).toBeGreaterThan(0);
    for (const url of list) {
      expect(keysOf(url)).toEqual(['farmId', 'limit', 'page']);
      expect(url.searchParams.get('farmId')).toBe('f1');
      expect(url.searchParams.get('limit')).toBe('100');
    }
    expectNoContractError(queryClient);
    // Drift #2 is gone: the guard refuses a `status` on the list again.
    expect(
      contractDrift.some((entry) => entry.op === 'GET /v1/parcels' && entry.key === 'status'),
    ).toBe(false);
  });

  test('E1-2 three ACTIVE and one ARCHIVED: the list shows the three, the archive the one, from one read', async () => {
    seed('f1k3').status = 'ARCHIVED';
    const list = reads('/v1/parcels');
    openLand();
    const table = await findTable();
    await within(table).findAllByRole('link', { name: '1-ci kvartal' });
    expect(within(table).queryByRole('link', { name: '3-cü kvartal' })).not.toBeInTheDocument();
    expect(within(table).getAllByRole('link', { name: /kvartal$/ })).toHaveLength(3);
    const archived = await screen.findAllByTestId('archived-row');
    expect(archived).toHaveLength(1);
    expect(archived[0]).toHaveTextContent('Alma bağı · 3-cü kvartal');
    expect(list.filter((url) => url.searchParams.get('farmId') === 'f1')).toHaveLength(1);
  });

  test('E1-3 the pickers of other modules get ACTIVE only, the archive list ARCHIVED only, from the same read', async () => {
    seed('f1k3').status = 'ARCHIVED';
    const list = reads('/v1/parcels');
    signInAs('sahib@shoomla.az');
    configureApiAuth(createSessionBridge(() => undefined));
    const client = createQueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(
      () => ({ active: useActiveParcels('f1'), archived: useArchivedParcels('f1') }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.active.isPending).toBe(false));
    await waitFor(() => expect(result.current.archived.isPending).toBe(false));
    expect(result.current.active.parcels.map((parcel) => parcel.id)).toEqual([
      'f1k1',
      'f1k2',
      'f1k4',
    ]);
    expect(result.current.archived.parcels.map((parcel) => parcel.id)).toEqual(['f1k3']);
    expect(list).toHaveLength(1);
    expect(keysOf(list[0]!)).toEqual(['farmId', 'limit', 'page']);
  });

  test('E1-4 a row without the BR-39 extras: trees, tenure and sorts «—», no capacity, no band (ledger and card)', async () => {
    serveDtoList();
    openLand();
    const table = await findTable();
    const row = rowOf(table, '1-ci kvartal');
    const cells = within(row).getAllByRole('cell');
    expect(cells[1]).toHaveTextContent(/·\s*—$/);
    expect(cells[2]).toHaveTextContent(/^—$/);
    expect(cells[5]).toHaveTextContent(/^—$/);
    expect(row).not.toHaveTextContent('tutum');
    expect(screen.queryAllByTestId('variety-band')).toHaveLength(0);
    const card = screen
      .getAllByRole('link', { name: /1-ci kvartal/ })
      .find((link) => link.closest('[role="row"]') === null)!;
    expect(card).toHaveTextContent('— ağac');
    expect(card).not.toHaveTextContent('tutum');
    // The tenure badge «—» and the live sorts «Alma · —».
    expect(within(card).getByText('—')).toBeInTheDocument();
    expect(card).toHaveTextContent(/·\s*—/);
  });

  test('E1-5 the same row with the mock extras reads as before', async () => {
    openLand();
    const table = await findTable();
    await within(table).findAllByRole('link', { name: '1-ci kvartal' });
    const row = rowOf(table, '1-ci kvartal');
    const cells = within(row).getAllByRole('cell');
    expect(cells[1]).not.toHaveTextContent(/·\s*—$/);
    expect(cells[2]).not.toHaveTextContent(/^—$/);
    expect(cells[5]).toHaveTextContent(/^5\s710/);
    expect(row).toHaveTextContent('tutum');
    expect(screen.getAllByTestId('variety-band').length).toBeGreaterThan(0);
  });
});

describe('E1-6 .. E1-8 the parcel detail', () => {
  test('E1-6 without `rowLengthCm` the detail parses and the longest row is «—»; the planting drawer too, not «0 m»', async () => {
    serveDetail('f1k2', dtoOf(seed('f1k2')));
    const { queryClient } = openParcel('f1k2');
    expect(await cell('Seksiya')).toMatch(/· — m$/);
    expectNoContractError(queryClient);
  });

  test('E1-6 the planting drawer geometry without `rowLengthCm` reads «—», not «0 m»', async () => {
    serveDtoList();
    signInAs('sahib@shoomla.az');
    useFarmScopeStore.setState({ selection: 'f1' });
    const { user } = renderApp(MODULE_PATHS.plantings);
    await screen.findByRole('heading', { name: t('plantings.list.title', BASE_TERMS) });
    await user.click(screen.getByRole('button', { name: t('plantings.add') }));
    const drawer = await screen.findByRole('dialog', { name: t('plantings.drawer.newTitle') });
    await waitFor(() =>
      expect(
        within(drawer).getByText(/ qeydindən — həndəsə buradan gəlir, burada dəyişilmir$/)
          .nextElementSibling,
      ).toHaveTextContent(
        t('plantings.drawer.geometry', { length: '—', rowSpacing: '2,2', treeSpacing: '3' }),
      ),
    );
  });

  test('E1-7 without density and bearing year «— · bar ili: —»; with `matureFrom: null` «əkmə yoxdur»', async () => {
    serveDetail('f1k2', dtoOf(seed('f1k2')));
    openParcel('f1k2');
    const label = t('land.detail.density');
    expect(await cell(label)).toBe(`— · ${t('land.detail.bearingYear', { year: '—' })}`);
    server.resetHandlers();
    serveDetail('f1k1', { ...dtoOf(seed('f1k1')), matureFrom: null });
    openParcel('f1k1');
    await waitFor(async () =>
      expect(
        (await screen.findAllByText(label, { selector: 'dt' })).map(
          (dt) => dt.nextElementSibling?.textContent,
        ),
      ).toContain(`— · ${t('land.detail.bearingYear', { year: t('land.detail.noPlantingYear') })}`),
    );
  });

  test('E1-8 without water sources, season water and creator: the water cells hidden, «Yaradan» «—»', async () => {
    serveDetail('f1k2', dtoOf(seed('f1k2')));
    openParcel('f1k2');
    expect(await cell(t('land.detail.createdBy'))).toBe('—');
    expect(screen.queryByText(t('land.detail.waterSource'), { selector: 'dt' })).toBeNull();
    expect(screen.queryByText(t('land.detail.seasonWater'), { selector: 'dt' })).toBeNull();
  });
});

describe('E1-9 .. E1-12 the farm figures and the group totals', () => {
  test('E1-9 the KPI row from FarmResponseDTO only: kvartals and ha shown, «Bağ», trees and the tenure split «—»', async () => {
    serveFarmDto();
    const { queryClient } = openLand();
    expect(await kpiValue('Kvartal')).toBe('4');
    expect(await kpiValue(t('land.kpi.orchards'))).toBe('—');
    expect(await kpiValue(t('land.kpi.trees'))).toBe('—');
    expect(screen.getByText(t('land.kpi.hectares', { value: '11,1' }))).toBeInTheDocument();
    const tenure = screen.getByText(t('land.kpi.tenure')).parentElement!;
    expect(within(tenure).getByText('—')).toBeInTheDocument();
    expect(screen.queryByTestId('tenure-own')).not.toBeInTheDocument();
    expectNoContractError(queryClient);
  });

  test('E1-10 the orchard summary without `liveTreeCount` reads «— ağac»', async () => {
    serveFarmDto();
    openLand(ALL_FARMS);
    expect(
      await screen.findAllByText(
        t('land.orchardSummary', { count: 4, term: 'kvartal', area: '11,1', trees: '—' }),
      ),
    ).not.toHaveLength(0);
  });

  test('E1-11 «Bütün bağlar»: `/farms/rollup` still read; a 404 leaves the KPI cells «—» and the list renders', async () => {
    const rollup = reads('/v1/farms/rollup');
    server.use(
      http.get(`${v1}/farms/rollup`, () =>
        apiError(404, 'NOT_FOUND', 'Cannot GET /v1/farms/rollup'),
      ),
    );
    openLand(ALL_FARMS);
    expect(await within(await findTable()).findByText('Şamaxı Bağı')).toBeInTheDocument();
    expect(await kpiValue('Kvartal')).toBe('—');
    expect(await kpiValue(t('land.kpi.orchards'))).toBe('—');
    expect(await kpiValue(t('land.kpi.trees'))).toBe('—');
    expect(rollup.length).toBeGreaterThan(0);
  });

  test('E1-12 `/parcels/groups?farmId=f1` still read; on failure the group header totals read «—»', async () => {
    const groups = reads('/v1/parcels/groups');
    server.use(
      http.get(`${v1}/parcels/groups`, () => apiError(404, 'NOT_FOUND', 'Parcel not found')),
    );
    openLand();
    const table = await findTable();
    const header = await within(table).findByRole('columnheader', { name: /^Alma bağı/ });
    await waitFor(() => expect(within(header).getByText('—')).toBeInTheDocument());
    expect(groups.length).toBeGreaterThan(0);
    expect(keysOf(groups[0]!)).toEqual(['farmId']);
  });
});

describe('E1-13 .. E1-15 the no-route reads stay called (pending)', () => {
  test('E1-13 the sort finder still asks `variety-finder`; a 404 shows its error, the list stays', async () => {
    const finder = reads('/v1/parcels/variety-finder');
    const { user } = openLand();
    await user.click(await screen.findByRole('button', { name: 'Filtr' }));
    const root = await screen.findByRole('region', { name: 'Sort tapıcı' });
    await within(root).findByRole('button', { name: 'Golden' });
    server.use(
      http.get(`${v1}/parcels/variety-finder`, ({ request }) =>
        new URL(request.url).searchParams.has('variety')
          ? apiError(404, 'NOT_FOUND', 'Parcel not found')
          : undefined,
      ),
    );
    await user.click(within(root).getByRole('button', { name: 'Golden' }));
    expect(
      await within(root).findByRole('button', { name: t('common.actions.retry') }),
    ).toBeInTheDocument();
    expect(within(await findTable()).getAllByRole('link', { name: /kvartal$/ })).toHaveLength(4);
    const picked = finder.find((url) => url.searchParams.get('variety') === 'Golden');
    expect(picked && keysOf(picked)).toEqual(['farmId', 'variety']);
    expect(
      contractDrift.find((entry) => entry.op === 'GET /v1/parcels/{id}' && entry.key === 'variety')
        ?.slice,
    ).toBe('pending');
  });

  test('E1-14 the rows card and the row card still ask their routes; 404s show their errors, the detail stays usable', async () => {
    const rowList = reads('/v1/parcels/f1k2/row-list');
    const row = reads('/v1/parcels/f1k2/rows/3');
    server.use(
      http.get(`${v1}/parcels/:id/row-list`, () => apiError(404, 'NOT_FOUND', 'Cannot GET')),
      http.get(`${v1}/parcels/:id/rows/:n`, () => apiError(404, 'NOT_FOUND', 'Cannot GET')),
    );
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    renderApp(`${ROUTES.parcel('f1k2')}?row=3`);
    await waitFor(() =>
      expect(
        screen.getAllByRole('button', { name: t('common.actions.retry') }).length,
      ).toBeGreaterThanOrEqual(2),
    );
    expect(await cell(t('land.detail.startPoint'))).toBe('Kənd tərəfi');
    expect(rowList.length).toBeGreaterThan(0);
    expect(row.length).toBeGreaterThan(0);
    for (const op of ['GET /v1/parcels/{id}/row-list', 'GET /v1/parcels/{id}/rows/{id}'])
      expect(contractDrift.find((entry) => entry.op === op)?.slice).toBe('pending');
  });

  test('E1-15 the timeline still asks its route; a 404 shows its error, the rest of the detail renders', async () => {
    const timeline = reads('/v1/parcels/f1k1/timeline');
    server.use(
      http.get(`${v1}/parcels/:id/timeline`, () => apiError(404, 'NOT_FOUND', 'Cannot GET')),
    );
    openParcel('f1k1');
    expect(
      await screen.findByRole('button', { name: t('common.actions.retry') }),
    ).toBeInTheDocument();
    expect(await cell(t('land.detail.startPoint'))).toBe('Kənd tərəfi');
    expect(timeline.length).toBeGreaterThan(0);
    expect(contractDrift.find((entry) => entry.op === 'GET /v1/parcels/{id}/timeline')?.slice).toBe(
      'pending',
    );
  });
});

describe('E1-16 .. E1-18 scope, names and rights', () => {
  test('E1-16 a kvartal URL under «Bütün bağlar» reads `?farmId=all`; the mock serves any orchard of the user', async () => {
    const detail = reads('/v1/parcels/f2k1');
    openParcel('f2k1', ALL_FARMS);
    expect(await cell(t('land.detail.startPoint'))).toBe('Kənd tərəfi');
    expect(detail[0]?.searchParams.get('farmId')).toBe('all');
    expect(keysOf(detail[0]!)).toEqual(['farmId']);
  });

  test('E1-17 without `productName` the fruit comes from the products list; a deleted product «—»', async () => {
    serveDtoList((row) => (row.id === 'f1k4' ? { ...row, productId: 'prd-gone' } : row));
    openLand();
    const table = await findTable();
    expect(
      await within(table).findByRole('columnheader', { name: /^Alma bağı/ }),
    ).toBeInTheDocument();
    expect(within(table).getByRole('columnheader', { name: /^— bağı/ })).toBeInTheDocument();
  });

  test('E1-17 with the mock’s `productName` the fruit reads as before', async () => {
    openLand();
    const table = await findTable();
    expect(
      await within(table).findByRole('columnheader', { name: /^Şaftalı bağı/ }),
    ).toBeInTheDocument();
  });

  test('E1-18 the Operator reads the list; the Aqronom reads list and detail; a 403 on the detail shows its error', async () => {
    expect(await send('operator@shoomla.az', '/parcels?farmId=f1&page=1&limit=100')).toBe(200);
    openLand('f1', 'aqronom@shoomla.az');
    expect(
      await within(await findTable()).findByRole('link', { name: '2-ci kvartal' }),
    ).toBeInTheDocument();
    cleanup();
    openParcel('f1k2', 'f1', 'aqronom@shoomla.az');
    expect(await cell(t('land.detail.startPoint'))).toBe('Kənd tərəfi');
    cleanup();
    server.use(
      http.get(`${v1}/parcels/:id`, ({ params }) =>
        params.id === 'f1k2'
          ? apiError(403, 'FORBIDDEN_SCOPE', 'No access to this farm')
          : undefined,
      ),
    );
    openParcel('f1k2', 'f1', 'aqronom@shoomla.az');
    expect(
      await screen.findByText(t('common.errors.forbidden'), { exact: false }),
    ).toBeInTheDocument();
  });
});

test('D-e1 the bearing-year route went to BW8f (BW8f4 removed it, owner Q535 a); the other modules’ routes are pending (owner Q527 a)', () => {
  expect(
    contractDrift.find((entry) => entry.op === 'PUT /v1/parcels/{id}/maturity'),
  ).toBeUndefined();
  // FX2: `GET /v1/lakes/options` is gone (the field work reads `GET /v1/lakes?active=true`, backend cdf4568).
  for (const op of [
    'GET /v1/parcels/{id}/field-materials',
    'GET /v1/parcels/{id}/field-records',
    'GET /v1/parcels/{id}/rows/{id}/materials',
  ])
    expect(contractDrift.find((entry) => entry.op === op)?.slice).toBe('pending');
});
