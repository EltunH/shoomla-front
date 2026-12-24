// Group BW8f, sub-slice BW8f2 (docs/inventory/drafts/bw8f-plantings.md «BW8f2», rows F2-1 .. F2-18): the planting
// create, edit and delete move to the backend contract (api/openapi.json at 82533ed: `CreatePlantingRequestDTO`,
// `UpdatePlantingRequestDTO`, `PlantingGroupRangeDTO`, `DELETE /v1/plantings/{id}` 200 with the row). A create sends no
// optional key as null (the DTO's optional keys are not nullable); an edit sends `sectionIndex: null` for whole rows; the
// R-15 refusal is read from its spans (`same`, `needCount`, `carveRefused`); refusals by rule (`3.5.5-rows`,
// `3.5.5-section`, `3.5.5-loss-rows`, `3.5.5-loss-qty`, `3.5.5-move`, R-52); the preview and the delete check stay
// called (BR-08 / BR-36) and a missing delete check keeps «Sil» «tezliklə» (owner Q530 b).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { FARM_SETTINGS } from '@/mocks/fixtures';
import { apiError } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import type { ApiSchemas } from '@/shared/api/contract';
import { env } from '@/shared/config/env';
import { formatDate } from '@/shared/lib/format';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';
import { BASE_TERMS, PARSEL_TERMS } from './terms';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const d = (key: string, options: Record<string, string | number> = {}) =>
  i18n.t(
    `plantings.drawer.${key}` as never,
    { ...BASE_TERMS, ...options } as never,
  ) as unknown as string;
const del = (key: string, options: Record<string, string | number> = {}) =>
  i18n.t(`plantings.deleteDialog.${key}` as never, options as never) as unknown as string;
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const field = (drawer: HTMLElement, label: string) =>
  within(drawer).getByLabelText(new RegExp(`^${escape(label)}\\s*\\*?$`));
const lifespan = (drawer: HTMLElement) =>
  within(drawer).getByLabelText(new RegExp(`^${escape(d('lifespan'))}`));
type User = ReturnType<typeof renderApp>['user'];

type CreateKey = keyof ApiSchemas['CreatePlantingRequestDTO'];
type UpdateKey = keyof ApiSchemas['UpdatePlantingRequestDTO'];
type RangeKey = keyof ApiSchemas['PlantingGroupRangeDTO'];

/** Every JSON body of this method whose path matches, from now to the end of the test. */
function bodies(method: string, path: RegExp) {
  const seen: Record<string, unknown>[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method !== method || !path.test(new URL(request.url).pathname)) return;
    void request
      .clone()
      .json()
      .then((body: Record<string, unknown>) => seen.push(body));
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}
function urls(method: string, path: RegExp) {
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
const keysOf = (body: object | undefined) => Object.keys(body ?? {}).toSorted();
const rangesOf = (body: Record<string, unknown> | undefined) =>
  (body?.rowRanges ?? []) as Record<string, unknown>[];

/** The mock backend called straight, as the Sahib. */
async function send(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${issueSession('u-owner').accessToken}`);
  if (init.body !== undefined) headers.set('Content-Type', 'application/json');
  const response = await fetch(`${v1}${path}`, { ...init, headers });
  const text = await response.text();
  return {
    status: response.status,
    body: (text ? JSON.parse(text) : null) as Record<string, never>,
  };
}
const post = (path: string, body: object) =>
  send(path, { method: 'POST', body: JSON.stringify(body) });
const createBody = (patch: object) => ({
  clientUuid: crypto.randomUUID(),
  farmId: 'f1',
  parcelId: 'f1k3',
  varietyId: 'var-f1-golden',
  rowRanges: [{ fromRow: 4, toRow: 5 }],
  plantDate: '2024-03-15',
  treeAge: 1,
  ...patch,
});

/** A refusal answered for the next planting write. */
const refuse = (method: 'post' | 'patch' | 'delete', path: string, error: Response) =>
  server.use(http[method](`${v1}${path}`, () => error));

async function openHeader() {
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(MODULE_PATHS.plantings);
  await screen.findByRole('heading', { name: t('plantings.list.title', BASE_TERMS) });
  await rendered.user.click(screen.getByRole('button', { name: t('plantings.add') }));
  const drawer = await screen.findByRole('dialog', { name: d('newTitle') });
  return { ...rendered, drawer };
}
async function pick(user: User, drawer: HTMLElement, label: string, option: string) {
  await user.click(field(drawer, label));
  await user.click(await within(drawer).findByRole('option', { name: option }));
}
async function type(user: User, input: HTMLElement, value: string) {
  await user.clear(input);
  if (value) await user.type(input, value);
}
async function rows(user: User, drawer: HTMLElement, from: string, to: string, perRow = '') {
  await type(user, within(drawer).getAllByLabelText(d('fromRow'))[0]!, from);
  await type(user, within(drawer).getAllByLabelText(d('toRow'))[0]!, to);
  await type(user, within(drawer).getAllByLabelText(d('treesPerRow'))[0]!, perRow);
}
const saveButton = (drawer: HTMLElement, name = d('create')) =>
  within(drawer).getByRole('button', { name });
async function save(user: User, drawer: HTMLElement, name = d('create')) {
  await waitFor(() => expect(saveButton(drawer, name)).toBeEnabled(), { timeout: 8000 });
  await user.click(saveButton(drawer, name));
}
/** Şamaxı «Alma bağı · 2-ci parsel» (f2k4): free rows 1-20, two blocks. */
async function openFree() {
  const opened = await openHeader();
  const { user, drawer } = opened;
  await user.selectOptions(field(drawer, d('farm')), 'Şamaxı Bağı');
  await pick(
    user,
    drawer,
    i18n.t('plantings.drawer.parcel', PARSEL_TERMS),
    'Alma bağı · 2-ci parsel',
  );
  return opened;
}
/** Quba f1k1 (first kvartal of the header drawer): Gala rows 1-1 with 2 a row is an «add» the save takes. */
async function openSaveable() {
  const opened = await openHeader();
  await pick(opened.user, opened.drawer, d('variety'), 'Gala');
  await rows(opened.user, opened.drawer, '1', '1', '2');
  return opened;
}
const toastText = (drawer: HTMLElement, text: string) =>
  waitFor(() =>
    expect(
      screen.getAllByText(text).filter((node) => !drawer.contains(node)).length,
    ).toBeGreaterThan(0),
  );

async function openEdit(parcel: string, name: string, variety: RegExp, farm = 'f1') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(`${MODULE_PATHS.plantings}?parcel=${parcel}`);
  const panel = await screen.findByRole('region', { name });
  await rendered.user.click(within(panel).getAllByRole('button', { name: variety })[0]!);
  await rendered.user.click(within(panel).getByRole('button', { name: t('plantings.card.edit') }));
  const drawer = await screen.findByRole('dialog', { name: d('editTitle') });
  return { ...rendered, panel, drawer };
}
async function openDelete(parcel: string, name: string, variety: RegExp, farm = 'f1') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(`${MODULE_PATHS.plantings}?parcel=${parcel}`);
  const panel = await screen.findByRole('region', { name });
  await rendered.user.click(within(panel).getAllByRole('button', { name: variety })[0]!);
  await rendered.user.click(
    within(panel).getByRole('button', { name: t('plantings.card.delete') }),
  );
  const dialog = await screen.findByRole('dialog', { name: del('title') });
  return { ...rendered, panel, dialog };
}
const confirm = (dialog: HTMLElement) =>
  within(dialog).getByRole('button', { name: del('confirm') });

// --- create -----------------------------------------------------------------------------------------------------------

test('F2-1: a whole-row create sends the openapi keys only, no optional key as null; 201 parses', async () => {
  const sent = bodies('POST', /\/v1\/plantings$/);
  const { user, drawer } = await openFree();
  await rows(user, drawer, '1', '10');
  await save(user, drawer);
  expect(await screen.findByText(d('saved'))).toBeInTheDocument();
  await waitFor(() => expect(sent).toHaveLength(1));
  const expected: CreateKey[] = [
    'clientUuid',
    'farmId',
    'parcelId',
    'varietyId',
    'rowRanges',
    'plantDate',
    'treeAge',
    'mode',
  ];
  expect(keysOf(sent[0])).toEqual(expected.toSorted());
  expect(sent[0]?.rowRanges).toEqual([{ fromRow: 1, toRow: 10 }]);
  expect(sent[0]).toMatchObject({
    farmId: 'f2',
    parcelId: 'f2k4',
    mode: 'RETROSPECTIVE',
    treeAge: 1,
  });
});

test('F2-2: a section with a count and a lifespan sends `sectionIndex`, `treesPerRow` and `lifespanYears`', async () => {
  const sent = bodies('POST', /\/v1\/plantings$/);
  const { user, drawer } = await openFree();
  await user.selectOptions(field(drawer, d('scope')), '2');
  await rows(user, drawer, '1', '2', '70');
  await type(user, lifespan(drawer), '20');
  await save(user, drawer);
  expect(await screen.findByText(d('saved'))).toBeInTheDocument();
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(sent[0]).toMatchObject({ sectionIndex: 2, lifespanYears: 20 });
  expect(sent[0]?.rowRanges).toEqual([{ fromRow: 1, toRow: 2, treesPerRow: 70 }]);
  const rangeKeys: RangeKey[] = ['fromRow', 'toRow', 'treesPerRow'];
  expect(keysOf(rangesOf(sent[0])[0])).toEqual(rangeKeys.toSorted());
});

test('F2-3: a save retried after a lost answer sends the same `clientUuid`; one planting', async () => {
  let failed = false;
  server.use(
    http.post(`${v1}/plantings`, () => {
      if (failed) return undefined;
      failed = true;
      return HttpResponse.error();
    }),
  );
  const sent = bodies('POST', /\/v1\/plantings$/);
  const before = db.plantings.length;
  const { user, drawer } = await openFree();
  await rows(user, drawer, '1', '2');
  await save(user, drawer);
  await waitFor(() => expect(sent).toHaveLength(1));
  await toastText(drawer, t('common.errors.network'));
  // Past the drawer's 400 ms double-click lock (P:14786).
  await new Promise((resolve) => setTimeout(resolve, 450));
  await save(user, drawer);
  expect(await screen.findByText(d('saved'))).toBeInTheDocument();
  await waitFor(() => expect(sent).toHaveLength(2));
  expect(sent[1]?.clientUuid).toBe(sent[0]?.clientUuid);
  expect(db.plantings).toHaveLength(before + 1);
});

test('F2-4: a refused range (422 on `rowRanges`) names the rows, with an override too', async () => {
  refuse(
    'post',
    '/plantings',
    apiError(422, 'VALIDATION', 'Validation failed', {
      details: [{ field: 'rowRanges', constraints: ['property varietyId should not exist'] }],
    }),
  );
  const sent = bodies('POST', /\/v1\/plantings$/);
  const { user, drawer } = await openSaveable();
  await user.click(within(drawer).getByRole('button', { name: d('diffOn') }));
  await user.type(within(drawer).getByLabelText(d('rangeAge')), '3');
  await save(user, drawer);
  expect(await within(drawer).findByText(d('errors.rows'))).toBeInTheDocument();
  // Q529 c: the body as before, the range carries its own age (AN-137).
  expect(rangesOf(sent[0])[0]).toMatchObject({ fromRow: 1, toRow: 1, treesPerRow: 2, treeAge: 3 });
});

test.each([
  ['3.5.5-move', { field: 'rowRanges' }, 'errors.movedSplit'],
  ['3.5.5-replant', { field: 'rowRanges' }, 'errors.replantSplit'],
  ['3.5.5-loss-date', { field: 'plantDate', lossDate: '2026-07-22' }, 'errors.lossDate'],
  ['3.5.5-replant-date', { field: 'plantDate', lossDate: '2026-07-22' }, 'errors.replantDate'],
  ['3.10.5-fk', { field: 'rowRanges[0].varietyId' }, 'errors.varietyOff'],
  ['3.10.5-fk', { field: 'varietyId' }, 'errors.varietyOff'],
  ['3.10.5-fk', { field: 'parcelId' }, 'errors.archived'],
  ['R-15-mix', { rows: [4, 5], rowsCapped: true }, 'errors.mix'],
])('B2 F-4: 422 %s %o has its own text', async (rule, details, key) => {
  refuse('post', '/plantings', apiError(422, 'VALIDATION', rule, { rule, details }));
  const { user, drawer } = await openSaveable();
  await save(user, drawer);
  const text = d(key, { date: '22.07.2026', rows: '4–5 …' });
  expect(await within(drawer).findByText(text)).toBeInTheDocument();
});

test('F2-4: without the toggle no range carries a sort, date or age key', async () => {
  const sent = bodies('POST', /\/v1\/plantings$/);
  const { user, drawer } = await openSaveable();
  await save(user, drawer);
  expect(await screen.findByText(d('saved'))).toBeInTheDocument();
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(keysOf(rangesOf(sent[0])[0])).toEqual(['fromRow', 'toRow', 'treesPerRow']);
});

test('F2-5: the preview is called (BR-08, AN-26)', async () => {
  const previews = urls('POST', /\/v1\/plantings\/preview$/);
  const { drawer } = await openSaveable();
  await waitFor(() => expect(previews.length).toBeGreaterThan(0));
  await waitFor(() => expect(saveButton(drawer)).toBeEnabled());
});

test('F2-6: a failed preview shows its error, every figure «—» and holds the save until a retry answers (B2 F-6)', async () => {
  server.use(http.post(`${v1}/plantings/preview`, () => apiError(404, 'NOT_FOUND', 'Gone')));
  const { user, drawer } = await openSaveable();
  const calc = within(drawer).getByRole('region', { name: d('calcTitle') });
  const retry = await within(drawer).findByRole('button', { name: t('common.actions.retry') });
  expect(within(calc).getByText(d('calcTrees')).nextElementSibling).toHaveTextContent('—');
  expect(within(calc).getByText(d('calcArea')).nextElementSibling).toHaveTextContent('—');
  expect(saveButton(drawer)).toBeDisabled();
  server.resetHandlers();
  await user.click(retry);
  await save(user, drawer);
  expect(await screen.findByText(d('saved'))).toBeInTheDocument();
});

test('F2-7: 409 R-15 `details.same` spans read «4–5» in the «same» text; the mock answers the spans', async () => {
  const answer = await post('/plantings', createBody({}));
  expect(answer.status).toBe(409);
  expect(answer.body.error).toMatchObject({
    code: 'OVERLAP_CONFLICT',
    rule: 'R-15',
    details: { same: [{ fromRow: 4, toRow: 5 }], needCount: [], carve: [] },
  });
  refuse(
    'post',
    '/plantings',
    apiError(409, 'OVERLAP_CONFLICT', 'rows', {
      rule: 'R-15',
      details: { same: [{ fromRow: 4, toRow: 5 }], needCount: [], carve: [] },
    }),
  );
  const { user, drawer } = await openSaveable();
  await save(user, drawer);
  expect(await within(drawer).findByText(d('errors.same', { rows: '4–5' }))).toBeInTheDocument();
});

test('F2-8: 409 R-15 `details.needCount` spans read «6–9» in the count text', async () => {
  const answer = await post(
    '/plantings',
    createBody({ varietyId: 'var-f1-gala', rowRanges: [{ fromRow: 6, toRow: 9 }] }),
  );
  expect(answer.status).toBe(409);
  expect(answer.body.error).toMatchObject({
    details: { same: [], needCount: [{ fromRow: 6, toRow: 9 }], carve: [] },
  });
  refuse(
    'post',
    '/plantings',
    apiError(409, 'OVERLAP_CONFLICT', 'rows', {
      rule: 'R-15',
      details: { same: [], needCount: [{ fromRow: 6, toRow: 9 }], carve: [] },
    }),
  );
  const { user, drawer } = await openSaveable();
  await save(user, drawer);
  expect(
    await within(drawer).findByText(d('errors.needCount', { rows: '6–9' })),
  ).toBeInTheDocument();
});

test('F2-9: a section over a whole-row record that cannot be split: 409 `carveRefused` names its rows', async () => {
  // Fuji (e2) stands whole-row on f1k1 rows 60-75 with a loss on 60-62: the split is refused there (planCarve).
  const answer = await post(
    '/plantings',
    createBody({
      parcelId: 'f1k1',
      varietyId: 'var-f1-rozblov',
      sectionIndex: 2,
      rowRanges: [{ fromRow: 60, toRow: 62 }],
    }),
  );
  expect(answer.status).toBe(409);
  expect(answer.body.error).toMatchObject({
    rule: 'R-15',
    details: { carveRefused: [{ fromRow: 60, toRow: 62 }] },
  });
  refuse(
    'post',
    '/plantings',
    apiError(409, 'OVERLAP_CONFLICT', 'split', {
      rule: 'R-15',
      details: {
        same: [],
        needCount: [],
        carve: [{ fromRow: 60, toRow: 62 }],
        carveRefused: [{ fromRow: 60, toRow: 62 }],
      },
    }),
  );
  const { user, drawer } = await openSaveable();
  await save(user, drawer);
  expect(
    await within(drawer).findByText(d('errors.carveRefused', { rows: '60–62' })),
  ).toBeInTheDocument();
});

test('F2-10: 422 `3.5.5-rows` shows the rows text; the mock answers the rule with `rowCount`', async () => {
  const answer = await post('/plantings', createBody({ rowRanges: [{ fromRow: 40, toRow: 50 }] }));
  expect(answer.status).toBe(422);
  expect(answer.body.error).toMatchObject({ rule: '3.5.5-rows', details: { rowCount: 44 } });
  refuse(
    'post',
    '/plantings',
    apiError(422, 'VALIDATION', 'rows', { rule: '3.5.5-rows', details: { rowCount: 84 } }),
  );
  const { user, drawer } = await openSaveable();
  await save(user, drawer);
  expect(await within(drawer).findByText(d('errors.rows'))).toBeInTheDocument();
});

test('F2-10: 422 `3.5.5-section` marks «Hara əkilib»; the mock answers `sectionCount`', async () => {
  const answer = await post('/plantings', createBody({ sectionIndex: 3 }));
  expect(answer.status).toBe(422);
  expect(answer.body.error).toMatchObject({ rule: '3.5.5-section', details: { sectionCount: 2 } });
  refuse(
    'post',
    '/plantings',
    apiError(422, 'VALIDATION', 'section', { rule: '3.5.5-section', details: { sectionCount: 2 } }),
  );
  const { user, drawer } = await openSaveable();
  await user.selectOptions(field(drawer, d('scope')), '1');
  await save(user, drawer);
  await waitFor(() =>
    expect(field(drawer, d('scope'))).toHaveAccessibleDescription(
      expect.stringContaining(d('errors.section')) as string,
    ),
  );
});

test('F2-10: 422 `R-15-clip` shows the clip text as before', async () => {
  refuse(
    'post',
    '/plantings',
    apiError(422, 'VALIDATION', 'clip', {
      rule: 'R-15-clip',
      details: { rows: [{ fromRow: 1, toRow: 1 }] },
    }),
  );
  const { user, drawer } = await openSaveable();
  await save(user, drawer);
  expect(await within(drawer).findByText(d('errors.clip'))).toBeInTheDocument();
});

test('F2-11: 422 R-17 (plant date tomorrow) gives the future-date toast', async () => {
  const { user, drawer } = await openSaveable();
  await type(user, field(drawer, d('plantDate')), '2099-01-01');
  await save(user, drawer);
  await toastText(drawer, d('errors.futureDate'));
});

test('F2-12: 409 STOCK_INSUFFICIENT without `shortage` says it is short without a number; with it «N ting»', async () => {
  const short = await post(
    '/plantings',
    createBody({
      parcelId: 'f1k1',
      varietyId: 'var-f1-gala',
      mode: 'NEW',
      rowRanges: [{ fromRow: 1, toRow: 9, treesPerRow: 70 }],
    }),
  );
  expect(short.status).toBe(409);
  expect(short.body.error).toMatchObject({
    code: 'STOCK_INSUFFICIENT',
    details: {
      productId: 'prd-f1-alma',
      requestedMilli: expect.any(Number) as number,
      availableMilli: 200_000,
      shortage: expect.any(Number) as number,
    },
  });
  refuse(
    'post',
    '/plantings',
    apiError(409, 'STOCK_INSUFFICIENT', 'short', {
      details: { productId: 'prd-f1-alma', requestedMilli: 300_000, availableMilli: 120_000 },
    }),
  );
  const { user, drawer } = await openSaveable();
  await save(user, drawer);
  expect(await within(drawer).findByText(d('errors.saplingShortUnknown'))).toBeInTheDocument();
  server.resetHandlers();
  refuse(
    'post',
    '/plantings',
    apiError(409, 'STOCK_INSUFFICIENT', 'short', {
      details: {
        productId: 'prd-f1-alma',
        requestedMilli: 300_000,
        availableMilli: 120_000,
        shortage: 180,
      },
    }),
  );
  await type(user, within(drawer).getAllByLabelText(d('treesPerRow'))[0]!, '3');
  await save(user, drawer);
  expect(
    await within(drawer).findByText(d('errors.saplingShort', { count: '180' })),
  ).toBeInTheDocument();
});

test('F2-13: a NEW planting on a locked day: 423 R-52 gives the lock text with the orchard and the date', async () => {
  FARM_SETTINGS.f1!.lockDate = '2026-01-31';
  const locked = await post(
    '/plantings',
    createBody({
      parcelId: 'f1k1',
      varietyId: 'var-f1-gala',
      mode: 'NEW',
      rowRanges: [{ fromRow: 1, toRow: 1, treesPerRow: 1 }],
      plantDate: '2026-01-15',
    }),
  );
  expect(locked.status).toBe(423);
  expect(locked.body.error).toMatchObject({
    code: 'LOCKED',
    rule: 'R-52',
    details: { farmId: 'f1', lockDate: '2026-01-31' },
  });
  const { user, drawer } = await openSaveable();
  await user.click(
    within(drawer).getByRole('button', { name: new RegExp(`^${escape(d('modeNew'))}`) }),
  );
  await type(user, field(drawer, d('plantDate')), '2026-01-15');
  await save(user, drawer);
  await toastText(
    drawer,
    t('common.errors.periodLocked', { farm: 'Quba Bağı', date: formatDate('2026-01-31') }),
  );
});

// --- edit -------------------------------------------------------------------------------------------------------------

test('F2-14: an edit PATCH sends `sectionIndex: null` for whole rows and no `parcelId` / `mode`; a cleared lifespan is left out (P:13481)', async () => {
  const sent = bodies('PATCH', /\/v1\/plantings\/e5$/);
  const { user, drawer } = await openEdit('f1k2', 'Alma · 2-ci kvartal', /Gala/);
  await pick(user, drawer, d('variety'), 'Fuji');
  await rows(user, drawer, '45', '58');
  await type(user, lifespan(drawer), '');
  await save(user, drawer, d('save'));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await waitFor(() => expect(sent).toHaveLength(1));
  const expected: UpdateKey[] = [
    'farmId',
    'updatedAt',
    'varietyId',
    'sectionIndex',
    'rowRanges',
    'plantDate',
    'treeAge',
  ];
  expect(keysOf(sent[0])).toEqual(expected.toSorted());
  expect(sent[0]).toMatchObject({ sectionIndex: null, varietyId: 'var-f1-fuji' });
  expect(sent[0]?.rowRanges).toEqual([{ fromRow: 45, toRow: 58 }]);
  // The prototype keeps the planting's own lifespan when the field is cleared on edit (P:13481).
  expect(db.plantings.find((item) => item.id === 'e5')?.lifespanYears).toBe(22);
});

test('F2-14: a typed lifespan on edit is sent as `lifespanYears`', async () => {
  const sent = bodies('PATCH', /\/v1\/plantings\/e5$/);
  const { user, drawer } = await openEdit('f1k2', 'Alma · 2-ci kvartal', /Gala/);
  await type(user, lifespan(drawer), '30');
  await save(user, drawer, d('save'));
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(sent[0]).toMatchObject({ lifespanYears: 30, sectionIndex: null });
  expect(keysOf(sent[0])).not.toContain('parcelId');
  expect(keysOf(sent[0])).not.toContain('mode');
});

test('F2-15: 409 STALE_UPDATE gives the stale toast and the planting is read again', async () => {
  refuse('patch', '/plantings/:id', apiError(409, 'STALE_UPDATE', 'stale'));
  const cards = urls('GET', /\/v1\/plantings$/);
  const { user, drawer } = await openEdit('f1k2', 'Alma · 2-ci kvartal', /Gala/);
  const before = cards.length;
  await save(user, drawer, d('save'));
  await toastText(drawer, t('common.errors.stale'));
  await waitFor(() => expect(cards.length).toBeGreaterThan(before));
});

test('F2-15: an edit that leaves the rows a loss stands on: 422 `3.5.5-loss-rows` names them; the mock refuses', async () => {
  const { user, drawer } = await openEdit('f1k1', 'Alma · 1-ci kvartal', /^Fuji/);
  await rows(user, drawer, '63', '75');
  await save(user, drawer, d('save'));
  await toastText(drawer, d('errors.lossRows', { rows: '60–62' }));
  expect(db.plantings.find((item) => item.id === 'e2')?.rowRanges).toEqual([
    { fromRow: 60, toRow: 75 },
  ]);
});

test('F2-15: 422 `3.5.5-loss-qty` names the lost trees and the trees left', async () => {
  refuse(
    'patch',
    '/plantings/:id',
    apiError(422, 'VALIDATION', 'qty', {
      rule: '3.5.5-loss-qty',
      details: { lostCount: 150, treeCount: 70 },
    }),
  );
  const { user, drawer } = await openEdit('f1k1', 'Alma · 1-ci kvartal', /^Fuji/);
  await save(user, drawer, d('save'));
  await toastText(drawer, d('errors.lossQty', { lost: '150', trees: '70' }));
});

// --- delete -----------------------------------------------------------------------------------------------------------

test('F2-16: «Sil» still reads the delete check (BR-36) and shows the seasons note', async () => {
  const checks = urls('GET', /\/v1\/plantings\/e9\/delete-check$/);
  const { dialog } = await openDelete('f2k2', 'Üzüm · 2-ci parsel', /Bayanşirə/, 'f2');
  expect(await within(dialog).findByText(del('seasons', { count: 3 }))).toBeInTheDocument();
  expect(checks[0]?.searchParams.get('farmId')).toBe('f2');
});

test('F2-17: a 404 delete check (the planting is gone) shows its error; «Sil» sends no DELETE', async () => {
  server.use(
    http.get(`${v1}/plantings/:id/delete-check`, () => apiError(404, 'NOT_FOUND', 'Gone')),
  );
  const deletes = urls('DELETE', /\/v1\/plantings\/e9$/);
  const { user, dialog } = await openDelete('f2k2', 'Üzüm · 2-ci parsel', /Bayanşirə/, 'f2');
  expect(await within(dialog).findByText(t('common.errors.notFound'))).toBeInTheDocument();
  expect(confirm(dialog)).toHaveAttribute('aria-disabled', 'true');
  await user.click(confirm(dialog));
  expect(deletes).toHaveLength(0);
  expect(screen.getByRole('dialog', { name: del('title') })).toBeInTheDocument();
});

// FINAL-2026-12 FF-c-3 (docs/inventory/drafts/ff-frontend-fixes.md FF-c3): only a 404 is «no route yet»; a 422 of the
// route (a bad `farmId`) is a real refusal and says so.
test('FF-c-3: a 422 delete check shows its error, not the «tezliklə» hint; «Sil» stays off', async () => {
  server.use(
    http.get(`${v1}/plantings/:id/delete-check`, () =>
      apiError(422, 'VALIDATION', 'farmId must be a UUID'),
    ),
  );
  const { dialog } = await openDelete('f2k2', 'Üzüm · 2-ci parsel', /Bayanşirə/, 'f2');
  expect(await within(dialog).findByText(t('common.errors.generic'))).toBeInTheDocument();
  // Grey and blocked (aria-disabled, P:13565), not the «tezliklə» button.
  expect(confirm(dialog)).toHaveAttribute('aria-disabled', 'true');
  expect(confirm(dialog).closest('[title]')).toBeNull();
});

test('F2-18: a confirmed delete sends `?farmId` and the mock answers 200 with the row; the planting goes', async () => {
  const direct = await send('/plantings/e10?farmId=f1', { method: 'DELETE' });
  expect(direct.status).toBe(422); // Cresthaven has work entries: the mock keeps its AN-39 guard (extra).
  const deleted = await send('/plantings/e9?farmId=f2', { method: 'DELETE' });
  expect(deleted.status).toBe(200);
  expect(deleted.body.data).toMatchObject({ id: 'e9', farmId: 'f2', parcelId: 'f2k2' });
});

test('F2-18: the delete from the dialog: `DELETE ?farmId=f2`, toast, the planting leaves the panel', async () => {
  const deletes = urls('DELETE', /\/v1\/plantings\/e9$/);
  const checks = urls('GET', /\/v1\/plantings\/e9\/delete-check$/);
  const { user, dialog, panel } = await openDelete('f2k2', 'Üzüm · 2-ci parsel', /Bayanşirə/, 'f2');
  await waitFor(() => expect(confirm(dialog)).not.toHaveAttribute('aria-disabled', 'true'));
  await user.click(confirm(dialog));
  expect(await screen.findByText(del('done'))).toBeInTheDocument();
  // The refresh after the delete does not read the deleted planting's check again (a 404, live run 2026-11-21).
  expect(checks).toHaveLength(1);
  expect(deletes).toHaveLength(1);
  expect([...deletes[0]!.searchParams.keys()]).toEqual(['farmId']);
  expect(deletes[0]?.searchParams.get('farmId')).toBe('f2');
  await waitFor(() =>
    expect(within(panel).queryAllByRole('button', { name: /Bayanşirə/ })).toHaveLength(0),
  );
});

test('F2-18: 422 `3.5.5-move` and 423 R-52 on the delete give their texts', async () => {
  refuse(
    'delete',
    '/plantings/:id',
    apiError(422, 'VALIDATION', 'move', {
      rule: '3.5.5-move',
      details: { lossIds: ['x'], row: 3, free: 0, need: 5 },
    }),
  );
  const { user, dialog } = await openDelete('f2k2', 'Üzüm · 2-ci parsel', /Bayanşirə/, 'f2');
  await waitFor(() => expect(confirm(dialog)).not.toHaveAttribute('aria-disabled', 'true'));
  await user.click(confirm(dialog));
  await toastText(dialog, del('moveBlocked'));
  server.resetHandlers();
  // Past the dialog's 400 ms double-click lock (gate G-1).
  await new Promise((resolve) => setTimeout(resolve, 450));
  refuse(
    'delete',
    '/plantings/:id',
    apiError(423, 'LOCKED', 'locked', {
      rule: 'R-52',
      details: { farmId: 'f2', lockDate: '2026-10-31' },
    }),
  );
  await user.click(confirm(dialog));
  await toastText(
    dialog,
    t('common.errors.periodLocked', { farm: 'Şamaxı Bağı', date: formatDate('2026-10-31') }),
  );
});

test('code review A2: a lost answer, then corrected rows: another clientUuid', async () => {
  server.use(http.post(`${v1}/plantings`, () => HttpResponse.error()));
  const sent = bodies('POST', /\/v1\/plantings$/);
  const { user, drawer } = await openFree();
  await rows(user, drawer, '1', '2');
  for (const count of [1, 2, 3]) {
    if (count === 3) await rows(user, drawer, '1', '3');
    // Past the drawer's 400 ms double-click lock (P:14786).
    await new Promise((resolve) => setTimeout(resolve, 450));
    await save(user, drawer);
    await waitFor(() => expect(sent).toHaveLength(count));
  }
  const keys = sent.map((body) => body.clientUuid);
  expect(keys[1]).toBe(keys[0]);
  expect(keys[2]).not.toBe(keys[0]);
});
