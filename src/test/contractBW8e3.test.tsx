// Group BW8e, sub-slice BW8e3 (docs/inventory/drafts/bw8e-land-tenure.md «BW8e3», rows E3-1 .. E3-19): the kvartal
// writes move to the backend contract (api/openapi.json at 82533ed: `CreateParcelRequestDTO`, `UpdateParcelRequestDTO`,
// DELETE /v1/parcels/{id}). The create sends no empty optional key (none is nullable) and one `clientUuid` per open
// wizard; step 4 is its own write `POST /parcels/{id}/trellis` (owner Q526 a, BR-41); the edit's impact is the backend's
// 423 `{blocks, clips}` confirmed with `applyImpact: true` (Q525 a, owner §12 B7); «Sil» offers the hard delete only with
// the backend's zero counts (Q524 a, §46); the archive reason stays sent (Q523 a, BR-37).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n, { type ParseKeys } from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { toCreateFields, toFormValues } from '@/features/land/parcelFields';
import { wizardErrorOf } from '@/features/land/wizardErrors';
import { contractDrift } from '@/mocks/contractDrift';
import { db } from '@/mocks/db';
import { writeMove } from '@/mocks/fuel';
import { LAKES, USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { ApiError } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { VALIDATION_KEYS } from '@/shared/i18n';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';
import { BASE_TERMS, PARSEL_TERMS } from './terms';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;

/** `CreateParcelRequestDTO` keys. */
const CREATE_KEYS = [
  'clientUuid',
  'farmId',
  'irrigation',
  'lakeId',
  'materialNote',
  'position',
  'productId',
  'rowGroups',
  'rowSpacingCm',
  'sectionGapCm',
  'sectionLengthsCm',
  'startPoint',
  'tenure',
  'treeSpacingCm',
];

type Seen = { url: URL; body: Promise<Record<string, unknown> | null> };
/** Every request of `method` whose path ends with `suffix`, from now to the end of the test. */
function requests(method: string, suffix: string | RegExp) {
  const seen: Seen[] = [];
  const on = ({ request }: { request: Request }) => {
    const url = new URL(request.url);
    const hit =
      typeof suffix === 'string' ? url.pathname.endsWith(suffix) : suffix.test(url.pathname);
    if (request.method !== method || !hit) return;
    seen.push({
      url,
      body:
        method === 'GET' || method === 'DELETE'
          ? Promise.resolve(null)
          : (request.clone().json() as Promise<Record<string, unknown>>),
    });
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}
/** The status of every mocked answer of `method` whose path ends with `suffix`. */
function answers(method: string, suffix: string) {
  const seen: { status: number; json: Promise<unknown> }[] = [];
  const on = ({ request, response }: { request: Request; response: Response }) => {
    if (request.method !== method || !new URL(request.url).pathname.endsWith(suffix)) return;
    seen.push({
      status: response.status,
      json: response
        .clone()
        .json()
        .catch(() => null),
    });
  };
  server.events.on('response:mocked', on);
  onTestFinished(() => {
    server.events.removeListener('response:mocked', on);
  });
  return seen;
}
const keysOf = (body: unknown) => Object.keys(body as object).toSorted();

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
    error?: { code: string; rule?: string; details?: unknown };
  } | null;
  return { status: response.status, json };
}

type User = ReturnType<typeof renderApp>['user'];
/** The wizard's primary waits for the backend preview and its 400 ms click lock (land.test.tsx). */
async function clickPrimary(user: User, drawer: HTMLElement, name: string) {
  const button = within(drawer).getByRole('button', { name });
  await waitFor(() => expect(button).toBeEnabled());
  await new Promise((resolve) => setTimeout(resolve, 450));
  await user.click(button);
}
const next = (user: User, drawer: HTMLElement) => clickPrimary(user, drawer, t('land.wizard.next'));
const field = (drawer: HTMLElement, key: ParseKeys) =>
  within(drawer).getByLabelText(t(key), { exact: false });
const CREATE = () => t('land.wizard.create', BASE_TERMS);
const SAVE = () => t('common.actions.save');

/** The create wizard of Quba with «Alma» picked, `fill` on step 1, then one row group typed on step 2. */
async function startCreate(
  rows = '10',
  length = '100',
  fill?: (user: User, drawer: HTMLElement) => Promise<void>,
) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const view = renderApp(MODULE_PATHS.orchards);
  await screen.findByRole('table');
  await view.user.click(screen.getByRole('button', { name: t('land.add', { term: 'Kvartal' }) }));
  const drawer = await screen.findByRole('dialog');
  await view.user.click(field(drawer, 'land.wizard.product'));
  await view.user.click(await within(drawer).findByRole('option', { name: 'Alma' }));
  await fill?.(view.user, drawer);
  await next(view.user, drawer);
  await view.user.type(field(drawer, 'land.wizard.rowCount'), rows);
  if (length) await view.user.type(field(drawer, 'land.wizard.length'), length);
  return { ...view, drawer };
}
/** Steps 3 and 4 unchanged, then «Kvartal yarat». */
async function finishCreate(user: User, drawer: HTMLElement) {
  await next(user, drawer);
  await next(user, drawer);
  await clickPrimary(user, drawer, CREATE());
}

function openParcel(id: string, selection = 'f1', email = 'sahib@shoomla.az') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  return renderApp(ROUTES.parcel(id));
}
/** The edit wizard of a kvartal, on step 2 «Cərgələr» with the first group's row count set to `rows`. */
async function editRows(id: string, rows: string, selection = 'f1') {
  const view = openParcel(id, selection);
  await view.user.click(await screen.findByRole('button', { name: t('land.detail.edit') }));
  const drawer = await screen.findByRole('dialog');
  await next(view.user, drawer);
  const input = field(drawer, 'land.wizard.rowCount');
  await view.user.clear(input);
  await view.user.type(input, rows);
  await next(view.user, drawer);
  await next(view.user, drawer);
  await clickPrimary(view.user, drawer, SAVE());
  return { ...view, drawer };
}
const impactDialog = () => screen.findByRole('dialog', { name: t('land.impact.title') });
const blockedDialog = () => screen.findByRole('dialog', { name: t('land.impact.blockedTitle') });
const plain = (text: string | null | undefined) =>
  (text ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const locked = (details: unknown) =>
  HttpResponse.json(
    { error: { code: 'LOCKED', message: 'impact', rule: 'R-19', details } },
    { status: 423 },
  );

describe('E3-1 .. E3-7 the create', () => {
  test('E3-1 body keys from the openapi set; a retry after a lost answer sends the same clientUuid; one kvartal', async () => {
    const posts = requests('POST', '/v1/parcels');
    // The first answer is lost after the mock wrote the kvartal (the retry key returns it).
    server.use(
      http.post(
        `${v1}/parcels`,
        async ({ request }) => {
          await fetch(request.clone());
          return HttpResponse.json(
            { error: { code: 'UNAVAILABLE', message: 'lost' } },
            { status: 503 },
          );
        },
        { once: true },
      ),
    );
    const before = db.parcels.filter((parcel) => parcel.farmId === 'f1').length;
    const { user, drawer } = await startCreate('20', '150');
    await finishCreate(user, drawer);
    await waitFor(() => expect(posts.length).toBeGreaterThanOrEqual(2));
    await clickPrimary(user, drawer, CREATE());
    expect(await screen.findByRole('heading', { name: /4-cü kvartal · Alma/ })).toBeInTheDocument();
    const bodies = await Promise.all(posts.map((item) => item.body));
    for (const body of bodies) expect(CREATE_KEYS).toEqual(expect.arrayContaining(keysOf(body)));
    expect(new Set(bodies.map((body) => body?.clientUuid)).size).toBe(1);
    expect(db.parcels.filter((parcel) => parcel.farmId === 'f1')).toHaveLength(before + 1);
  });

  test('E3-2 no lake, no sections, no note: those keys left out, never null; an empty group key left out', async () => {
    const posts = requests('POST', '/v1/parcels');
    const { user, drawer } = await startCreate('10', '100');
    await finishCreate(user, drawer);
    await waitFor(() => expect(posts).toHaveLength(1));
    const body = (await posts[0]!.body)!;
    expect(keysOf(body)).toEqual(
      [
        'clientUuid',
        'farmId',
        'irrigation',
        'productId',
        'rowGroups',
        'rowSpacingCm',
        'sectionGapCm',
        'startPoint',
        'treeSpacingCm',
      ].toSorted(),
    );
    expect(Object.values(body)).not.toContain(null);
    expect(body.rowGroups).toEqual([{ rowCount: 10, lengthCm: 10_000 }]);
  });

  test('E3-2 an empty irrigation is left out of the create too', () => {
    const values = {
      ...toFormValues(null, null, { farmId: 'f1', rowSpacingCm: 400, startPoint: 'Kənd tərəfi' }),
      productId: 'prd-f1-alma',
      irrigation: '' as const,
      rowGroups: [{ rowCount: '5', treesPerRow: '', length: '50' }],
    };
    const fields = toCreateFields(values);
    expect(fields).not.toHaveProperty('irrigation');
    expect(fields).not.toHaveProperty('lakeId');
    expect(fields).not.toHaveProperty('sectionLengthsCm');
    expect(fields).not.toHaveProperty('materialNote');
  });

  test('E3-3 trees per row and no length: `lengthCm: null` still sent (BR-40), the mock derives it', async () => {
    const posts = requests('POST', '/v1/parcels');
    const { user, drawer } = await startCreate('10', '');
    await user.type(field(drawer, 'land.wizard.treesPerRow'), '50');
    await finishCreate(user, drawer);
    await waitFor(() => expect(posts).toHaveLength(1));
    expect((await posts[0]!.body)!.rowGroups).toEqual([
      { rowCount: 10, lengthCm: null, treesPerRow: 50 },
    ]);
    expect(await screen.findByRole('heading', { name: /4-cü kvartal · Alma/ })).toBeInTheDocument();
  });

  test('E3-3 the backend refusing the empty length (a DTO refusal on `rowGroups`) is said on step 2', () => {
    const refusal = new ApiError({
      status: 422,
      code: 'VALIDATION',
      message: 'Validation failed',
      details: [{ field: 'rowGroups', constraints: [] }],
    });
    expect(wizardErrorOf(refusal)).toEqual({
      kind: 'step',
      step: 1,
      messageKey: 'land.errors.rowLengthRequired',
    });
  });

  test('E3-4 the create carries no `trellis`; step 4 is the second write and its records appear', async () => {
    const posts = requests('POST', '/v1/parcels');
    const trellis = requests('POST', /^\/v1\/parcels\/[^/]+\/trellis$/);
    const { user, drawer } = await startCreate('20', '150');
    await finishCreate(user, drawer);
    expect(await screen.findByRole('heading', { name: /4-cü kvartal · Alma/ })).toBeInTheDocument();
    expect(await posts[0]!.body).not.toHaveProperty('trellis');
    await waitFor(() => expect(trellis).toHaveLength(1));
    const created = db.parcels.find((parcel) => parcel.farmId === 'f1' && parcel.position === 4)!;
    expect(trellis[0]!.url.pathname).toBe(`/v1/parcels/${created.id}/trellis`);
    expect(keysOf(await trellis[0]!.body)).toEqual([
      'cablesPerRow',
      'clientUuid',
      'custom',
      'farmId',
      'lines',
      'wireRows',
    ]);
    await waitFor(() =>
      expect(db.fieldMaterials.filter((item) => item.parcelId === created.id)).toHaveLength(6),
    );
  });

  // FINAL-2026-12 FF-e-2 (docs/inventory/drafts/ff-frontend-fixes.md FF-e2): one trellis retry key per open wizard.
  test('FF-e-2: the trellis write carries its own uuid `clientUuid`', async () => {
    const posts = requests('POST', '/v1/parcels');
    const trellis = requests('POST', /^\/v1\/parcels\/[^/]+\/trellis$/);
    const { user, drawer } = await startCreate('20', '150');
    await finishCreate(user, drawer);
    await waitFor(() => expect(trellis).toHaveLength(1));
    const first = (await trellis[0]!.body) as { clientUuid?: unknown };
    expect(first.clientUuid).toMatch(/^[0-9a-f-]{36}$/);
    expect(first.clientUuid).not.toBe(
      ((await posts[0]!.body) as { clientUuid: string }).clientUuid,
    );
  });

  test('E3-4 a refused trellis write: the kvartal is created, a toast says the material was not written', async () => {
    server.use(
      http.post(`${v1}/parcels/:id/trellis`, () =>
        HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'no route' } }, { status: 404 }),
      ),
    );
    const { user, drawer } = await startCreate('20', '150');
    await finishCreate(user, drawer);
    expect(await screen.findByRole('heading', { name: /4-cü kvartal · Alma/ })).toBeInTheDocument();
    expect(
      await screen.findByText(t('land.wizard.trellisPartial', BASE_TERMS)),
    ).toBeInTheDocument();
  });

  test('E3-5 the preview answers 404: the figures «—», the wizard still goes on and «Kvartal yarat» saves', async () => {
    server.use(
      http.post(`${v1}/parcels/preview`, () =>
        HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'no route' } }, { status: 404 }),
      ),
    );
    const posts = requests('POST', '/v1/parcels');
    const { user, drawer } = await startCreate('10', '100');
    const rows = await within(drawer).findByText(t('land.wizard.summaryRows'));
    await waitFor(() => expect(rows.nextElementSibling).toHaveTextContent(/^—$/));
    await finishCreate(user, drawer);
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(await screen.findByRole('heading', { name: /kvartal · Alma/ })).toBeInTheDocument();
  });

  test('E3-6 the rule refusals land on their step and field', () => {
    const refusal = (rule: string, details?: unknown) =>
      wizardErrorOf(
        new ApiError({ status: 422, code: 'VALIDATION', message: rule, rule, details }),
      );
    expect(refusal('3.3.5-position', { maxPosition: 4 })).toEqual({
      kind: 'field',
      step: 0,
      field: 'position',
      messageKey: 'land.errors.position',
    });
    expect(refusal('R-29')).toEqual({ kind: 'step', step: 1, messageKey: 'land.errors.rowLength' });
    expect(refusal('3.3.5-sections')).toEqual({
      kind: 'step',
      step: 2,
      messageKey: 'land.errors.sections',
    });
  });

  test('E3-7 a lake switched off meanwhile: 422 3.10.5-fk on `lakeId` → the field error on step 1', async () => {
    const lake = LAKES.find((item) => item.id === 'lake-f1-2')!;
    onTestFinished(() => {
      delete lake.archived;
    });
    const { user, drawer } = await startCreate('10', '100', async (u, d) => {
      await u.selectOptions(field(d, 'land.wizard.lake'), 'lake-f1-2');
    });
    lake.archived = true;
    const created = answers('POST', '/v1/parcels');
    await finishCreate(user, drawer);
    expect(await within(drawer).findByText(t('land.errors.lake'))).toBeInTheDocument();
    expect(created.map((item) => item.status)).toEqual([422]);
    expect((await created[0]!.json) as object).toMatchObject({
      error: { rule: '3.10.5-fk', details: { field: 'lakeId' } },
    });
  });
});

describe('E3-8 .. E3-13 the edit', () => {
  test('E3-8 note cleared, sections off: `materialNote: ""`, `sectionLengthsCm: null`; an unchanged switched-off lake is kept', async () => {
    db.parcels.find((parcel) => parcel.id === 'f1k1')!.materialNote = 'Damcı xətti';
    const lake = LAKES.find((item) => item.id === 'lake-f1-1')!;
    lake.archived = true;
    onTestFinished(() => {
      delete lake.archived;
    });
    const patches = requests('PATCH', '/v1/parcels/f1k1');
    const saved = answers('PATCH', '/v1/parcels/f1k1');
    const { user } = openParcel('f1k1');
    await user.click(await screen.findByRole('button', { name: t('land.detail.edit') }));
    const drawer = await screen.findByRole('dialog');
    await next(user, drawer);
    await next(user, drawer);
    await user.click(within(drawer).getByRole('checkbox'));
    await next(user, drawer);
    await user.clear(field(drawer, 'land.wizard.materialNote'));
    await clickPrimary(user, drawer, SAVE());
    await waitFor(() => expect(saved.map((item) => item.status)).toEqual([200]));
    const body = (await patches[0]!.body)!;
    expect(keysOf(body)).toEqual(
      [
        'farmId',
        'irrigation',
        'lakeId',
        'materialNote',
        'rowGroups',
        'rowSpacingCm',
        'sectionGapCm',
        'sectionLengthsCm',
        'startPoint',
        'treeSpacingCm',
        'updatedAt',
      ].toSorted(),
    );
    expect(body).toMatchObject({ materialNote: '', sectionLengthsCm: null, lakeId: 'lake-f1-1' });
    expect(body.rowGroups).toEqual([{ rowCount: 84, lengthCm: 21_000 }]);
    const parcel = db.parcels.find((item) => item.id === 'f1k1')!;
    expect(parcel.sectionLengthsCm).toBeNull();
    expect(parcel.materialNote).toBeNull();
  });

  test('E3-9 fewer rows cut a planting: 423 `{blocks: [], clips}`, the dialog names it; «Razıyam» sends `applyImpact: true`', async () => {
    const patches = requests('PATCH', '/v1/parcels/f1k3');
    const refusals = answers('PATCH', '/v1/parcels/f1k3');
    const { user } = await editRows('f1k3', '35');
    const modal = await impactDialog();
    expect(await refusals[0]!.json).toMatchObject({
      error: {
        code: 'LOCKED',
        rule: 'R-19',
        details: {
          blocks: [],
          clips: [
            {
              plantingId: 'e7',
              cut: [{ fromRow: 36, toRow: 44 }],
              keep: [{ fromRow: 30, toRow: 35 }],
            },
          ],
        },
      },
    });
    const line = within(modal).getByRole('listitem');
    expect(plain(line.textContent)).toBe(
      t('land.impact.clip', {
        variety: 'Fuji',
        cut: t('land.impact.rows', { from: 36, to: 44 }),
        keep: t('land.impact.rows', { from: 30, to: 35 }),
        ...BASE_TERMS,
      }),
    );
    expect(within(modal).queryByRole('combobox')).not.toBeInTheDocument();
    await user.click(within(modal).getByRole('button', { name: t('land.impact.apply') }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(patches).toHaveLength(2);
    const first = (await patches[0]!.body)!;
    const second = (await patches[1]!.body)!;
    expect(first).not.toHaveProperty('applyImpact');
    expect(second).toMatchObject({ applyImpact: true });
    expect(second).not.toHaveProperty('impactResolution');
    expect(db.plantings.find((item) => item.id === 'e7')!.rowRanges).toEqual([
      expect.objectContaining({ fromRow: 30, toRow: 35 }),
    ]);
  });

  test('E3-10 a clip that keeps nothing: the planting goes (the delete text); the other one is clipped', async () => {
    const { user } = await editRows('f1k3', '25');
    const modal = await impactDialog();
    const lines = within(modal)
      .getAllByRole('listitem')
      .map((item) => plain(item.textContent));
    expect(lines).toContain(
      t('land.impact.delete', {
        variety: 'Fuji',
        cut: t('land.impact.rows', { from: 30, to: 44 }),
        ...BASE_TERMS,
      }),
    );
    expect(lines.some((line) => line.includes(t('land.impact.rows', { from: 26, to: 29 })))).toBe(
      true,
    );
    await user.click(within(modal).getByRole('button', { name: t('land.impact.apply') }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(db.plantings.some((item) => item.id === 'e7')).toBe(false);
  });

  test('E3-11 a clip on a planting with a loss is blocked: the reasons, no «Razıyam», nothing saved', async () => {
    const patches = requests('PATCH', '/v1/parcels/f1k1');
    await editRows('f1k1', '50');
    const modal = await blockedDialog();
    expect(
      within(modal).getByText(
        t('land.impact.blockAnchored', {
          variety: 'Fuji',
          rows: t('land.impact.rows', { from: 60, to: 75 }),
          ...BASE_TERMS,
        }),
      ),
    ).toBeInTheDocument();
    expect(
      within(modal).queryByRole('button', { name: t('land.impact.apply') }),
    ).not.toBeInTheDocument();
    expect(patches).toHaveLength(1);
    expect(db.parcels.find((parcel) => parcel.id === 'f1k1')!.rowCount).toBe(84);
  });

  test('E3-11 a section planting whose section goes is blocked (the SECTION select is gone)', async () => {
    const view = openParcel('f2k3', 'f2');
    await view.user.click(await screen.findByRole('button', { name: t('land.detail.edit') }));
    const drawer = await screen.findByRole('dialog');
    await next(view.user, drawer);
    await next(view.user, drawer);
    await view.user.click(within(drawer).getByRole('checkbox'));
    await next(view.user, drawer);
    await clickPrimary(view.user, drawer, SAVE());
    const modal = await blockedDialog();
    const lines = within(modal)
      .getAllByRole('listitem')
      .map((item) => plain(item.textContent));
    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe(
      t('land.impact.blockSection', {
        variety: 'Golden',
        rows: t('land.impact.rows', { from: 1, to: 30 }),
        ...PARSEL_TERMS,
      }),
    );
    expect(within(modal).queryByRole('combobox')).not.toBeInTheDocument();
    expect(db.parcels.find((parcel) => parcel.id === 'f2k3')!.sectionLengthsCm).toEqual([
      6_000, 6_000,
    ]);
  });

  test('E3-11 another fruit while plantings stand: the PRODUCT block', async () => {
    server.use(
      http.patch(`${v1}/parcels/:id`, () =>
        locked({ blocks: [{ kind: 'PRODUCT', plantingCount: 2 }], clips: [] }),
      ),
    );
    await editRows('f1k3', '44');
    const modal = await blockedDialog();
    expect(
      within(modal).getByText(t('land.impact.blockProduct', { count: 2, ...BASE_TERMS })),
    ).toBeInTheDocument();
  });

  test('E3-12 «Razıyam» double click: one confirming PATCH', async () => {
    const patches = requests('PATCH', '/v1/parcels/f1k3');
    await editRows('f1k3', '35');
    const modal = await impactDialog();
    const apply = within(modal).getByRole('button', { name: t('land.impact.apply') });
    fireEvent.click(apply);
    fireEvent.click(apply);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(patches).toHaveLength(2);
  });

  test('E3-13 another user saved meanwhile: 409 STALE_UPDATE → toast, the detail refetched', async () => {
    const reads = requests('GET', '/v1/parcels/f1k3');
    const { user } = openParcel('f1k3');
    await user.click(await screen.findByRole('button', { name: t('land.detail.edit') }));
    const drawer = await screen.findByRole('dialog');
    db.parcels.find((parcel) => parcel.id === 'f1k3')!.updatedAt = '2026-11-21T10:00:00.000Z';
    const before = reads.length;
    await next(user, drawer);
    await next(user, drawer);
    await next(user, drawer);
    await clickPrimary(user, drawer, SAVE());
    expect(await screen.findByText(t('common.errors.stale'))).toBeInTheDocument();
    await waitFor(() => expect(reads.length).toBeGreaterThan(before));
  });
});

describe('E3-14 .. E3-19 delete, archive, restore, rights', () => {
  test('E3-14 no records: the links read, the confirm, DELETE ?farmId → 200 with the row; to the list', async () => {
    const linkReads = requests('GET', '/v1/parcels/f2k4/links');
    const deletes = requests('DELETE', '/v1/parcels/f2k4');
    const deleted = answers('DELETE', '/v1/parcels/f2k4');
    const { user, router } = openParcel('f2k4', 'f2');
    await user.click(await screen.findByRole('button', { name: t('land.detail.delete') }));
    const dialog = await screen.findByRole('dialog', {
      name: t('land.delete.title', PARSEL_TERMS),
    });
    expect([...linkReads[0]!.url.searchParams.keys()]).toEqual(['farmId']);
    expect(linkReads[0]!.url.searchParams.get('farmId')).toBe('f2');
    await user.click(within(dialog).getByRole('button', { name: t('land.delete.confirm') }));
    await waitFor(() => expect(router.state.location.pathname).toBe(MODULE_PATHS.orchards));
    expect(deletes[0]!.url.search).toBe('?farmId=f2');
    expect(deleted[0]!.status).toBe(200);
    expect(await deleted[0]!.json).toMatchObject({ data: { id: 'f2k4', farmId: 'f2' } });
    expect(db.parcels.some((parcel) => parcel.id === 'f2k4')).toBe(false);
  });

  test('E3-15 the links read fails: the archive form opens; no hard delete without the counts', async () => {
    server.use(
      http.get(`${v1}/parcels/:id/links`, () =>
        HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'no route' } }, { status: 404 }),
      ),
    );
    const deletes = requests('DELETE', '/v1/parcels/f2k4');
    const { user } = openParcel('f2k4', 'f2');
    await user.click(await screen.findByRole('button', { name: t('land.detail.delete') }));
    const dialog = await screen.findByRole('dialog', {
      name: t('land.archive.title', PARSEL_TERMS),
    });
    expect(plain(within(dialog).getByTestId('archive-links').textContent)).toBe(
      plain(t('land.archive.noLinks', PARSEL_TERMS)),
    );
    expect(
      within(dialog).queryByRole('button', { name: t('land.delete.confirm') }),
    ).not.toBeInTheDocument();
    await user.type(within(dialog).getByRole('textbox'), 'ağaclar çıxarıldı');
    await user.click(within(dialog).getByRole('button', { name: t('land.archive.confirm') }));
    await waitFor(() =>
      expect(db.parcels.find((parcel) => parcel.id === 'f2k4')!.status).toBe('ARCHIVED'),
    );
    expect(deletes).toHaveLength(0);
  });

  test('E3-16 a pending fuel-issued work row: 422 3.3.5-fuel → a toast with the document numbers; the kvartal stays', async () => {
    const pending = db.workEntries.find((entry) => entry.status === 'PENDING')!;
    db.workEntries.push({ ...pending, id: 'we-fuel', farmId: 'f2', parcelId: 'f2k4' });
    const issue = writeMove(db, {
      farmId: 'f1',
      tankId: 'tk-f1-reserve',
      kind: 'ISSUE',
      businessDate: '2026-11-20',
      litresMilli: 5_000,
      target: 'MACHINE',
      machineId: 'mc-f1-mtz82',
      workEntryId: 'we-fuel',
      createdByName: '',
    })!;
    server.use(
      http.get(`${v1}/parcels/:id/links`, () =>
        HttpResponse.json({
          data: { plantings: 0, workEntries: 0, materials: 0, financeRecords: 0 },
        }),
      ),
    );
    const refused = answers('DELETE', '/v1/parcels/f2k4');
    const { user } = openParcel('f2k4', 'f2');
    await user.click(await screen.findByRole('button', { name: t('land.detail.delete') }));
    const dialog = await screen.findByRole('dialog', {
      name: t('land.delete.title', PARSEL_TERMS),
    });
    await user.click(within(dialog).getByRole('button', { name: t('land.delete.confirm') }));
    expect(
      await screen.findByText(t('land.delete.fuel', { docs: issue.docNo, ...PARSEL_TERMS })),
    ).toBeInTheDocument();
    expect(await refused[0]!.json).toMatchObject({
      error: {
        rule: '3.3.5-fuel',
        details: { workEntryIds: ['we-fuel'], fuelDocNos: [issue.docNo] },
      },
    });
    expect(db.parcels.some((parcel) => parcel.id === 'f2k4')).toBe(true);
  });

  test('E3-17 archive: PATCH `{farmId, updatedAt, status, archiveReason}`; «ab» sends nothing', async () => {
    const patches = requests('PATCH', '/v1/parcels/f1k2');
    const { user } = openParcel('f1k2');
    await user.click(await screen.findByRole('button', { name: t('land.detail.delete') }));
    const dialog = await screen.findByRole('dialog', {
      name: t('land.archive.title', BASE_TERMS),
    });
    await user.type(within(dialog).getByRole('textbox'), 'ab');
    await user.click(within(dialog).getByRole('button', { name: t('land.archive.confirm') }));
    expect(await screen.findByText(t('land.archive.reasonShort'))).toBeInTheDocument();
    expect(patches).toHaveLength(0);
    await user.clear(within(dialog).getByRole('textbox'));
    await user.type(within(dialog).getByRole('textbox'), 'ağaclar çıxarıldı');
    await user.click(within(dialog).getByRole('button', { name: t('land.archive.confirm') }));
    await waitFor(() => expect(patches).toHaveLength(1));
    const body = (await patches[0]!.body)!;
    expect(keysOf(body)).toEqual(['archiveReason', 'farmId', 'status', 'updatedAt']);
    expect(body).toMatchObject({
      farmId: 'f1',
      status: 'ARCHIVED',
      archiveReason: 'ağaclar çıxarıldı',
    });
    expect(
      await screen.findByText(t('land.archive.done', { name: 'Alma bağı · 2-ci kvartal' })),
    ).toBeInTheDocument();
  });

  // FINAL-2026-12 FF-c-1 (docs/inventory/drafts/ff-frontend-fixes.md FF-c1): `archiveReason` is 3 .. 200 (BR-37, the
  // lake archive's rule); the field stops at 200, so a longer reason never reaches the backend.
  test('FF-c-1: the archive reason takes at most 200 characters', async () => {
    const patches = requests('PATCH', '/v1/parcels/f1k2');
    const { user } = openParcel('f1k2');
    await user.click(await screen.findByRole('button', { name: t('land.detail.delete') }));
    const dialog = await screen.findByRole('dialog', {
      name: t('land.archive.title', BASE_TERMS),
    });
    const field = within(dialog).getByRole<HTMLTextAreaElement>('textbox');
    await user.click(field);
    await user.paste('a'.repeat(250));
    expect(field.maxLength).toBe(200);
    expect(field.value).toHaveLength(200);
    await user.click(within(dialog).getByRole('button', { name: t('land.archive.confirm') }));
    await waitFor(() => expect(patches).toHaveLength(1));
    expect(
      ((await patches[0]!.body) as { archiveReason: string }).archiveReason.length,
    ).toBeLessThanOrEqual(200);
  });

  test('E3-17 a real refusal of the archive: the error toast, nothing archived', async () => {
    server.use(
      http.patch(`${v1}/parcels/:id`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'VALIDATION',
              message: 'Validation failed',
              details: [
                {
                  field: 'archiveReason',
                  constraints: ['property archiveReason should not exist'],
                },
              ],
            },
          },
          { status: 422 },
        ),
      ),
    );
    const { user } = openParcel('f1k2');
    await user.click(await screen.findByRole('button', { name: t('land.detail.delete') }));
    const dialog = await screen.findByRole('dialog', {
      name: t('land.archive.title', BASE_TERMS),
    });
    await user.type(within(dialog).getByRole('textbox'), 'ağaclar çıxarıldı');
    await user.click(within(dialog).getByRole('button', { name: t('land.archive.confirm') }));
    expect(await screen.findByText(t('common.errors.generic'))).toBeInTheDocument();
    expect(db.parcels.find((parcel) => parcel.id === 'f1k2')!.status).toBe('ACTIVE');
  });

  test.each(['sahib@shoomla.az', 'menecer@shoomla.az'])(
    'E3-18 %s restores: PATCH `{farmId, updatedAt, status}`; the archive row without stamps «—»',
    async (email) => {
      Object.assign(
        db.parcels.find((parcel) => parcel.id === 'f1k2')!,
        {
          status: 'ARCHIVED',
          archivedAt: undefined,
          archivedBy: undefined,
          archiveReason: undefined,
        },
      );
      const patches = requests('PATCH', '/v1/parcels/f1k2');
      useFarmScopeStore.setState({ selection: 'f1' });
      signInAs(email);
      const { user } = renderApp(MODULE_PATHS.orchards);
      await user.click(
        await screen.findByText(t('land.archived.title', { count: 1, term: 'kvartal' })),
      );
      expect(
        await screen.findByText(t('land.archived.reason', { reason: '—' })),
      ).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: t('land.archived.restore') }));
      const confirm = await screen.findByRole('dialog', {
        name: t('land.archived.restoreTitle', { label: '2-ci kvartal' }),
      });
      await user.click(within(confirm).getByRole('button', { name: t('land.archived.restore') }));
      await waitFor(() => expect(patches).toHaveLength(1));
      const body = (await patches[0]!.body)!;
      expect(keysOf(body)).toEqual(['farmId', 'status', 'updatedAt']);
      expect(body).toMatchObject({ farmId: 'f1', status: 'ACTIVE' });
      await waitFor(() =>
        expect(db.parcels.find((parcel) => parcel.id === 'f1k2')!.status).toBe('ACTIVE'),
      );
    },
  );

  test('E3-19 a query `farmId` on the writes is the guard 422; in the body the Aqronom still gets 403', async () => {
    const post = await call('sahib@shoomla.az', 'POST', '/parcels?farmId=f1', {});
    expect(post.status).toBe(422);
    expect(post.json?.error?.details).toEqual([expect.objectContaining({ field: 'farmId' })]);
    const patch = await call('sahib@shoomla.az', 'PATCH', '/parcels/f1k1?farmId=f1', {});
    expect(patch.status).toBe(422);
    expect(patch.json?.error?.details).toEqual([expect.objectContaining({ field: 'farmId' })]);
    expect((await call('aqronom@shoomla.az', 'POST', '/parcels', { farmId: 'f1' })).status).toBe(
      403,
    );
    expect(
      (await call('aqronom@shoomla.az', 'PATCH', '/parcels/f1k1', { farmId: 'f1' })).status,
    ).toBe(403);
    expect((await call('aqronom@shoomla.az', 'DELETE', '/parcels/f1k1?farmId=f1')).status).toBe(
      403,
    );
  });

  test('E3-19 the pai and the owner refusals keep their texts (tenure on the create, BW8e2)', () => {
    expect(
      wizardErrorOf(
        new ApiError({
          status: 422,
          code: 'VALIDATION',
          message: 'x',
          rule: '3.4.5-owner',
          details: { field: 'ownerPartyId' },
        }),
      ),
    ).toMatchObject({ field: 'ownerPartyId', messageKey: VALIDATION_KEYS.required });
  });
});

describe('BW8e3 drift', () => {
  test('no BW8e entry is left; the links, the preview, the archive reason and the trellis write are pending', () => {
    expect(contractDrift.filter((entry) => entry.slice === 'BW8e')).toEqual([]);
    const pending = (op: string, key?: string) =>
      contractDrift.find((entry) => entry.op === op && entry.key === key)?.slice;
    expect(pending('GET /v1/parcels/{id}/links')).toBe('pending');
    expect(pending('POST /v1/parcels/preview')).toBe('pending');
    expect(pending('PATCH /v1/parcels/{id}', 'archiveReason')).toBe('pending');
    expect(pending('POST /v1/parcels/{id}/trellis')).toBe('pending');
    for (const [op, key] of [
      ['PATCH /v1/parcels/{id}', 'farmId'],
      ['PATCH /v1/parcels/{id}', 'impactResolution'],
      ['POST /v1/parcels', 'farmId'],
      ['POST /v1/parcels', 'trellis'],
    ] as const)
      expect(pending(op, key)).toBeUndefined();
  });
});
