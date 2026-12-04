// Group BW8e, sub-slice BW8e4 (docs/inventory/drafts/bw8e-land-tenure.md «BW8e4», rows E4-1 .. E4-11): the lakes move to
// the backend contract (api/openapi.json at 82533ed: `GET /v1/lakes`, `LakeResponseDTO`). The wizard offers only the
// active lakes (`active=true`, R-25, every page); the edit reads every lake so a switched-off lake the kvartal holds
// keeps its name. The rights rows check the land writes of each role on the mock; the other modules' routes stay
// called (`pending`, owner Q527 a) and the group ends with no `BW8e` drift entry.
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n, { type ParseKeys } from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import type { z } from 'zod';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { lakeSchema } from '@/features/land/schemas';
import { contractDrift } from '@/mocks/contractDrift';
import { db } from '@/mocks/db';
import { LAKES, USERS } from '@/mocks/fixtures';
import { page } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import type { ApiSchemas } from '@/shared/api/contract';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;

type LakeDto = ApiSchemas['LakeResponseDTO'];

// The backend's lake row parses: every key it sends fits the schema, none the schema requires is missing.
expectTypeOf<LakeDto>().toExtend<z.input<typeof lakeSchema>>();

// FX2: the six W12 lake-card keys of backend cdf4568 (C 2.10).
const LAKE_KEYS = [
  'active',
  'archiveReason',
  'archivedAt',
  'archivedById',
  'capacity',
  'createdAt',
  'dimensions',
  'farmId',
  'id',
  'name',
  'note',
  'source',
  'status',
  'updatedAt',
  'volumeMilli',
];
const lakeDto = (id: string, name: string, active = true): LakeDto => ({
  id,
  createdAt: '2026-09-24T08:00:00.000Z',
  updatedAt: '2026-09-24T08:00:00.000Z',
  farmId: 'f1',
  name,
  capacity: '10 ha səth',
  source: null,
  status: 'ACTIVE',
  active,
  volumeMilli: null,
  dimensions: null,
  note: null,
  archiveReason: null,
  archivedAt: null,
  archivedById: null,
});

/** Switches a seed lake off for this test (`LAKES[].archived` is the mock's switched-off lake). */
function switchOff(id: string) {
  const lake = LAKES.find((item) => item.id === id)!;
  lake.archived = true;
  onTestFinished(() => {
    delete lake.archived;
  });
}

async function call(email: string, method: string, path: string, body?: object) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      'Content-Type': 'application/json',
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const json = (await response.json().catch(() => null)) as {
    data?: Record<string, unknown>;
    error?: { code: string; rule?: string };
  } | null;
  return { status: response.status, json };
}

const field = (drawer: HTMLElement, key: ParseKeys) =>
  within(drawer).getByLabelText(t(key), { exact: false });
const optionValues = (select: HTMLElement) =>
  within(select)
    .getAllByRole('option')
    .map((option) => (option as HTMLOptionElement).value);

function openList(email = 'sahib@shoomla.az', selection = 'f1') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  return renderApp(MODULE_PATHS.orchards);
}
function openParcel(id: string, email = 'sahib@shoomla.az', selection = 'f1') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  return renderApp(ROUTES.parcel(id));
}
/** The create wizard of Quba on step 1. */
async function openCreate() {
  const view = openList();
  await screen.findByRole('table');
  await view.user.click(screen.getByRole('button', { name: t('land.add', { term: 'Kvartal' }) }));
  return { ...view, drawer: await screen.findByRole('dialog') };
}
/** The edit wizard of a kvartal on step 1. */
async function openEdit(id: string) {
  const view = openParcel(id);
  await view.user.click(await screen.findByRole('button', { name: t('land.detail.edit') }));
  return { ...view, drawer: await screen.findByRole('dialog') };
}
const cell = async (label: string) => {
  const term = await screen.findByText(label, { selector: 'dt' });
  const value = term.nextElementSibling;
  if (!(value instanceof HTMLElement)) throw new Error(`no value for ${label}`);
  return value;
};

describe('E4-1 .. E4-3 lakes', () => {
  test('E4-1 the wizard reads `active=true`, every page; a switched-off lake is not offered', async () => {
    switchOff('lake-f1-2');
    const reads = recordRequests('GET', /\/v1\/lakes$/);
    const { drawer } = await openCreate();
    const lake = field(drawer, 'land.wizard.lake');
    await waitFor(() => expect(optionValues(lake)).toContain('lake-f1-1'));
    expect(optionValues(lake)).toEqual(['', 'lake-f1-1']);
    const wizardReads = reads
      .map((url) => new URL(url).searchParams)
      .filter((query) => query.get('active') === 'true');
    expect(wizardReads.map((query) => Object.fromEntries(query))).toEqual([
      { farmId: 'f1', active: 'true', page: '1', limit: '100' },
    ]);
  });

  test('E4-1 a second page of lakes is read and offered', async () => {
    server.use(
      http.get(`${v1}/lakes`, ({ request }) => {
        const query = new URL(request.url).searchParams;
        const pageNumber = Number(query.get('page'));
        const rows =
          pageNumber === 1 ? [lakeDto('lake-p1', 'Göl A')] : [lakeDto('lake-p2', 'Göl B')];
        return page(rows, { page: pageNumber, limit: 100, total: 101 });
      }),
    );
    const reads = recordRequests('GET', /\/v1\/lakes$/);
    const { drawer } = await openCreate();
    const lake = field(drawer, 'land.wizard.lake');
    await waitFor(() => expect(optionValues(lake)).toEqual(['', 'lake-p1', 'lake-p2']));
    const pages = reads
      .map((url) => new URL(url).searchParams)
      .filter((query) => query.get('active') === 'true')
      .map((query) => query.get('page'));
    expect(pages).toEqual(['1', '2']);
  });

  test('E4-2 the edit of a kvartal whose lake is switched off still names it; another switched-off lake is not offered', async () => {
    switchOff('lake-f1-1');
    const { drawer } = await openEdit('f1k1');
    const lake = field(drawer, 'land.wizard.lake') as HTMLSelectElement;
    await waitFor(() => expect(lake).toHaveValue('lake-f1-1'));
    expect(lake.selectedOptions[0]?.textContent).toBe('Göl №1 (Kanal / çay)');
    expect(optionValues(lake)).toEqual(['', 'lake-f1-1', 'lake-f1-2']);
    cleanup();
    switchOff('lake-f1-2');
    const reads = recordRequests('GET', /\/v1\/lakes$/);
    const second = await openEdit('f1k1');
    const select = field(second.drawer, 'land.wizard.lake');
    await waitFor(() => expect(select).toHaveValue('lake-f1-1'));
    expect(optionValues(select)).toEqual(['', 'lake-f1-1']);
    // The edit reads every lake (no `active`): the switched-off lake it holds is in that read.
    expect(reads.some((url) => !new URL(url).searchParams.has('active'))).toBe(true);
  });

  test('E4-3 a row exactly `LakeResponseDTO` parses with every key; the mock answers that shape', async () => {
    const dto = lakeDto('lake-x', 'Göl X', false);
    expect(lakeSchema.parse(dto)).toEqual(dto);
    const read = await call('sahib@shoomla.az', 'GET', '/lakes?farmId=f1&page=1&limit=100');
    const rows = read.json?.data as unknown as Record<string, unknown>[];
    // IR3: the mock also answers the pending `sources` (AN-320, BR-81); the schema takes it as optional.
    const rowKeys = [...LAKE_KEYS, 'sources'].toSorted();
    expect(rows.map((row) => Object.keys(row).toSorted())).toEqual([rowKeys, rowKeys]);
    expect(rows.map((row) => [row.name, row.active])).toEqual([
      ['Göl №1', true],
      ['Göl №2', true],
    ]);
  });

  test('E4-3 the mock`s `active` filter: true leaves a switched-off lake out, false lists only it', async () => {
    switchOff('lake-f1-2');
    const names = async (active: string) => {
      const read = await call('sahib@shoomla.az', 'GET', `/lakes?farmId=f1&active=${active}`);
      return (read.json!.data as unknown as LakeDto[]).map((row) => [row.name, row.active]);
    };
    expect(await names('true')).toEqual([['Göl №1', true]]);
    expect(await names('false')).toEqual([['Göl №2', false]]);
  });

  test('E4-3 the lakes card shows the chips of a DTO answer as today', async () => {
    server.use(
      http.get(`${v1}/lakes`, () =>
        page([lakeDto('lake-a', 'Göl A'), lakeDto('lake-b', 'Göl B', false)], {
          page: 1,
          limit: 100,
          total: 2,
        }),
      ),
    );
    openList();
    expect(await screen.findByText('Göl A')).toBeInTheDocument();
    // AM4 (B4-6, `LakesCard.tsx:54`): a switched-off lake has no tile.
    expect(screen.queryByText('Göl B')).toBeNull();
  });
});

// FX2 (backend cdf4568, C 2.1): tenure money is the finance read's; the Aqronom gets no fee and reads no schedule.
test('E4-4 the Aqronom reads the lakes, the detail and the tenure without its money; no schedule, no `/parties` read', async () => {
  const parties = recordRequests('GET', '/v1/parties');
  openList('aqronom@shoomla.az');
  expect(await screen.findByText('Göl №1')).toBeInTheDocument();
  expect(screen.getByText('Göl №2')).toBeInTheDocument();
  cleanup();
  const schedule = recordRequests('GET', '/v1/parcels/f1k2/lease-schedule');
  openParcel('f1k2', 'aqronom@shoomla.az');
  await waitFor(async () =>
    expect(await cell('Mülkiyyət')).toHaveTextContent('İcarə — Quba Bələdiyyəsi'),
  );
  expect(await cell('İcarə şərtləri')).toHaveTextContent(/^müqavilə: /);
  expect(schedule).toEqual([]);
  expect(parties).toEqual([]);
});

describe('E4-5 .. E4-8 other modules’ routes', () => {
  // FX2 (B §3.4, owner Q587 a): the options are the land read `GET /v1/lakes?active=true`; a failed read holds «Tamamla».
  test('E4-5 irrigation completion reads `GET /v1/lakes?active=true`; a 404 shows the error and holds «Tamamla» (Q587 a)', async () => {
    expect(contractDrift.find((entry) => entry.op === 'GET /v1/lakes/options')).toBeUndefined();
    expect((await call('operator@shoomla.az', 'GET', '/lakes?farmId=f1&active=true')).status).toBe(
      200,
    );
    server.use(
      http.get(`${v1}/lakes`, () =>
        HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'none' } }, { status: 404 }),
      ),
    );
    const reads = recordRequests('GET', /\/v1\/lakes$/);
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(MODULE_PATHS.fieldWork);
    await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
    const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
    if (clear) await user.click(clear);
    const row = (await screen.findByText('Sİ-016')).closest('tr')!;
    await user.click(within(row).getByRole('button', { name: t('fieldWork.journal.complete') }));
    const dialog = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
    await waitFor(() =>
      expect(reads.some((url) => new URL(url).searchParams.get('active') === 'true')).toBe(true),
    );
    expect(reads.every((url) => new URL(url).searchParams.get('farmId') === 'f1')).toBe(true);
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      t('common.states.errorTitle'),
    );
    expect(
      within(dialog).getByRole('combobox', { name: t('fieldWork.water.lake') }),
    ).toBeDisabled();
    // Owner Q587 a (replaces Q584 a): the lake is part of the fact, so «Tamamla» waits for the lakes.
    expect(
      within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }),
    ).toBeDisabled();
  });

  test('E4-6 the Ziyan «Material» picker of a kvartal still reads `/parcels/{id}/field-materials`', async () => {
    expect(
      contractDrift.find((entry) => entry.op === 'GET /v1/parcels/{id}/field-materials')?.slice,
    ).toBe('pending');
    const reads = recordRequests('GET', '/v1/parcels/f1k1/field-materials');
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(`${MODULE_PATHS.finance}?tab=write-offs`);
    await screen.findByText(t('finance.writeOffs.note'));
    await user.click(screen.getByRole('button', { name: t('finance.tabs.write-offs.action') }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Ziyan qeydi' }));
    fireEvent.change(dialog.getByRole('combobox', { name: 'Kateqoriya' }), {
      target: { value: 'MATERIAL' },
    });
    const parcel = dialog.getByRole('combobox', { name: /^Kvartal/ });
    await user.click(parcel);
    await user.click(
      await within(parcel.parentElement!).findByRole('option', { name: /^Alma bağı · 1-ci/ }),
    );
    await waitFor(() => expect(reads).toHaveLength(1));
    expect(await dialog.findByText('(sahədən — Alma bağı · 1-ci kvartal)')).toBeVisible();
  });

  test('E4-7 the field records and the row share still read; a 404 leaves the detail usable', async () => {
    for (const op of [
      'GET /v1/parcels/{id}/field-records',
      'GET /v1/parcels/{id}/rows/{id}/materials',
    ])
      expect(contractDrift.find((entry) => entry.op === op)?.slice).toBe('pending');
    const notFound = () =>
      HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'none' } }, { status: 404 });
    server.use(
      http.get(`${v1}/parcels/:id/field-records`, notFound),
      http.get(`${v1}/parcels/:id/rows/:n/materials`, notFound),
    );
    const records = recordRequests('GET', '/v1/parcels/f1k1/field-records');
    const rowShare = recordRequests('GET', '/v1/parcels/f1k1/rows/61/materials');
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    renderApp(`${ROUTES.parcel('f1k1')}?row=61`);
    const card = await screen.findByTestId('row-card');
    await waitFor(() => expect(rowShare.length).toBeGreaterThan(0));
    await waitFor(() => expect(records.length).toBeGreaterThan(0));
    // The row card keeps its loss history; the material part shows its error with a retry.
    expect(await within(card).findByText('İTKİ TARİXÇƏSİ')).toBeInTheDocument();
    await waitFor(() =>
      expect(within(card).getByRole('button', { name: t('common.actions.retry') })).toBeVisible(),
    );
    // The detail still reads and offers its edit.
    expect(await screen.findByText('Ölçü', { selector: 'dt' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: t('land.detail.edit') })).toBeEnabled();
  });

  test('E4-8 the bearing year writes `PATCH /seasons/{id}/parcels/{parcelId}` (entry #19 removed by BW8f4, D-e1, owner Q535 a)', async () => {
    expect(
      contractDrift.find((entry) => entry.op === 'PUT /v1/parcels/{id}/maturity'),
    ).toBeUndefined();
    const writes = recordRequests('PATCH', /\/v1\/seasons\/[^/]+\/parcels\/[^/]+$/);
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(MODULE_PATHS.plantings);
    await user.click(await screen.findByRole('button', { name: t('plantings.season.manage') }));
    const panel = await screen.findByRole('region', { name: t('plantings.season.panelTitle') });
    await user.click(await within(panel).findByRole('button', { name: /Kvartal: 3/ }));
    await user.clear(within(panel).getByDisplayValue('2027'));
    await user.tab();
    expect(await screen.findByText(t('plantings.season.parcels.saved'))).toBeInTheDocument();
    expect(writes).toHaveLength(1);
  });
});

describe('E4-9 .. E4-10 rights', () => {
  const createBody = () => ({
    clientUuid: crypto.randomUUID(),
    farmId: 'f1',
    productId: 'prd-f1-alma',
    rowSpacingCm: 220,
    treeSpacingCm: 300,
    rowGroups: [{ rowCount: 10, lengthCm: 10_000 }],
    startPoint: 'Kənd tərəfi',
  });
  async function writes(email: string) {
    const created = await call(email, 'POST', '/parcels', createBody());
    const card = await call('sahib@shoomla.az', 'GET', '/parcels/f1k1/tenure?farmId=f1');
    const tenure = await call(email, 'PATCH', '/parcels/f1k1/tenure', {
      farmId: 'f1',
      updatedAt: card.json?.data?.updatedAt ?? null,
      tenure: 'OWNED',
    });
    const archived = db.parcels.find((parcel) => parcel.id === 'f1k2')!;
    archived.status = 'ARCHIVED';
    const restored = await call(email, 'PATCH', '/parcels/f1k2', {
      farmId: 'f1',
      updatedAt: archived.updatedAt,
      status: 'ACTIVE',
    });
    return [created, tenure, restored];
  }

  test('E4-9 the Manager writes a kvartal, a tenure and a restore', async () => {
    const answers = await writes('menecer@shoomla.az');
    expect(answers.map((answer) => answer.status)).toEqual([201, 200, 200]);
  });

  test('E4-9 / E4-10 the Accountant and the Viewer: no write control; their writes 403 `FORBIDDEN_SCOPE`', async () => {
    for (const email of ['muhasib@shoomla.az', 'baxis@shoomla.az']) {
      const answers = await writes(email);
      expect(answers.map((answer) => [answer.status, answer.json?.error?.code])).toEqual([
        [403, 'FORBIDDEN_SCOPE'],
        [403, 'FORBIDDEN_SCOPE'],
        [403, 'FORBIDDEN_SCOPE'],
      ]);
      openList(email);
      await screen.findByRole('table');
      expect(
        screen.queryByRole('button', { name: t('land.add', { term: 'Kvartal' }) }),
      ).not.toBeInTheDocument();
      cleanup();
      openParcel('f1k1', email);
      expect(await screen.findByText('Ölçü', { selector: 'dt' })).toBeInTheDocument();
      for (const key of ['land.detail.edit', 'land.detail.delete'] as const)
        expect(screen.queryByRole('button', { name: t(key) })).not.toBeInTheDocument();
      cleanup();
    }
  });
});

test('E4-11 no drift entry is tagged BW8e; the land routes the backend lacks are `pending`', () => {
  expect(contractDrift.filter((entry) => entry.slice === 'BW8e')).toEqual([]);
  for (const op of [
    'GET /v1/parcels/{id}',
    'GET /v1/parcels/{id}/field-materials',
    'GET /v1/parcels/{id}/field-records',
    'GET /v1/parcels/{id}/links',
    'GET /v1/parcels/{id}/row-list',
    'GET /v1/parcels/{id}/rows/{id}',
    'GET /v1/parcels/{id}/rows/{id}/materials',
    'GET /v1/parcels/{id}/timeline',
    'PATCH /v1/parcels/{id}',
    'POST /v1/parcels/preview',
    'POST /v1/parcels/{id}/trellis',
  ])
    expect(
      contractDrift.filter((entry) => entry.op === op).map((entry) => entry.slice),
      op,
    ).toEqual(['pending']);
});
