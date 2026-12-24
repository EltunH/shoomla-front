// Group BW8b, sub-slice BW8b3 (docs/inventory/drafts/bw8b-registry-catalogues.md «BW8b3», rows B3-1 .. B3-18): the
// varieties (with the planting drawer readers) and the finance categories read and write the backend's DTOs
// (api/openapi.json at 82533ed). Owner questions on their «Tövsiyəm»: Q449 a (system rows by `systemKey` through the
// label map; a base sort has a registry and a chip text, Q225 a), Q493 a (= Q-BW8b-1: no «(məhsul)» suffix, Q232 b;
// ripening as the backend's season and storage as two whole months, resolved Q234 b), Q494 a (= Q-BW8b-2: a route the
// backend lacks keeps being called; its 404 is the error toast), Q498 a (a typed system label is refused by
// the app), Q499 a (= Q-BW8b-7: no «bağ üzrə dəyişdirilib» marker; re-decided b in OA10: the marker by the backend flag).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { FINANCE_CATEGORIES } from '@/mocks/finance';
import { STAMP, USERS } from '@/mocks/fixtures';
import { VARIETIES } from '@/mocks/plantings';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';
import { BASE_TERMS } from './terms';

const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const varietiesPath = ROUTES.registryTab('varieties');
const categoriesPath = ROUTES.registryTab('categories');
const notFound = () =>
  HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'no route' } }, { status: 404 });
const d = (key: string) =>
  t(`plantings.drawer.${key}` as never, BASE_TERMS as never) as unknown as string;
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

type Sent = { url: string; body: Record<string, unknown> | null };

/** Every request of this method to a path under /v1 that contains `path`, with its JSON body. */
function recordBodies(method: string, path: string) {
  const seen: Sent[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method !== method || !new URL(request.url).pathname.includes(path)) return;
    const entry: Sent = { url: request.url, body: null };
    seen.push(entry);
    void request
      .clone()
      .text()
      .then((text) => {
        entry.body = text ? (JSON.parse(text) as Record<string, unknown>) : null;
      });
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}

/** Every mocked answer to this method and path, with its status and JSON. */
function recordAnswers(method: string, path: string) {
  const seen: { url: string; status: number; json: unknown }[] = [];
  const on = ({ request, response }: { request: Request; response: Response }) => {
    if (request.method !== method || !new URL(request.url).pathname.includes(path)) return;
    const entry = { url: request.url, status: response.status, json: null as unknown };
    seen.push(entry);
    void response
      .clone()
      .text()
      .then((text) => {
        entry.json = text ? JSON.parse(text) : null;
      });
  };
  server.events.on('response:mocked', on);
  onTestFinished(() => {
    server.events.removeListener('response:mocked', on);
  });
  return seen;
}

const keysOf = (body: Record<string, unknown> | null) => Object.keys(body ?? {}).toSorted();
const queryOf = (url: string) => Object.fromEntries(new URL(url).searchParams);

async function send(email: string, method: string, path: string, body?: unknown) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  const json = (text ? JSON.parse(text) : {}) as {
    data?: unknown;
    error?: { code: string; rule?: string; details?: unknown };
  };
  return { status: response.status, ...json };
}

const tableRows = (table: HTMLElement, cells: number) =>
  within(table)
    .getAllByRole('row')
    .slice(1)
    .map((tr) =>
      within(tr)
        .getAllByRole('cell')
        .slice(0, cells)
        .map((cell) => cell.textContent),
    );
const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => within(tr).queryAllByRole('cell')[0]?.textContent === name) as HTMLElement;

/** A user sort of f1 in the mock (the registry tab reads it). */
function userSort(name: string, productId = 'prd-f1-alma') {
  const row = {
    id: `var-bw8b3-${name}`,
    farmId: 'f1',
    productId,
    name,
    active: true,
    color: null,
    systemKey: null,
    createdAt: STAMP,
    updatedAt: STAMP,
    ripening: null,
    storageMonthsMin: null,
    storageMonthsMax: null,
  };
  VARIETIES.push(row);
  return row;
}

async function openVarieties() {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(varietiesPath);
  const table = await screen.findByRole('table');
  await waitFor(() => expect(rowOf(table, 'Fuji')).toBeTruthy());
  return { ...rendered, table };
}

async function openVarietyCreate() {
  const rendered = await openVarieties();
  await rendered.user.click(screen.getByRole('button', { name: 'Yeni sort' }));
  const dialog = await screen.findByRole('dialog', { name: 'Yeni sort' });
  const form = within(dialog);
  return {
    ...rendered,
    dialog,
    name: form.getByLabelText(/^Sort adı/),
    product: form.getByLabelText<HTMLSelectElement>(/^Məhsul/),
    ripening: form.getByLabelText<HTMLSelectElement>(/^Yetişmə/),
    min: form.getByLabelText(
      new RegExp(`^${escape(t('registry.catalog.varieties.form.storageMin'))}`),
    ),
    max: form.getByLabelText(
      new RegExp(`^${escape(t('registry.catalog.varieties.form.storageMax'))}`),
    ),
    add: form.getByRole('button', { name: t('common.actions.add') }),
  };
}

const field = (drawer: HTMLElement, label: string) =>
  within(drawer).getByLabelText(new RegExp(`^${escape(label)}\\s*\\*?$`));

async function pick(
  user: ReturnType<typeof renderApp>['user'],
  drawer: HTMLElement,
  label: string,
  option: string,
) {
  await user.click(field(drawer, label));
  await user.click(await within(drawer).findByRole('option', { name: option }));
}

/** The planting drawer on Alma bağı · 3-cü kvartal, product Alma, «Digər sort…» typed, rows 43-44 × 5. */
async function drawerWithTypedSort(typed: string) {
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(MODULE_PATHS.plantings);
  await screen.findByRole('heading', { name: t('plantings.list.title', BASE_TERMS) });
  await rendered.user.click(screen.getByRole('button', { name: t('plantings.add') }));
  const drawer = await screen.findByRole('dialog', { name: d('newTitle') });
  const { user } = rendered;
  await pick(user, drawer, d('parcel'), 'Alma bağı · 3-cü kvartal');
  await pick(user, drawer, d('product'), 'Alma');
  await pick(user, drawer, d('variety'), d('otherVariety'));
  await user.type(within(drawer).getByPlaceholderText(d('customVarietyPlaceholder')), typed);
  await user.type(within(drawer).getByLabelText(d('fromRow')), '43');
  await user.type(within(drawer).getByLabelText(d('toRow')), '44');
  await user.type(within(drawer).getByLabelText(d('treesPerRow')), '5');
  const save = within(drawer).getByRole('button', { name: d('create') });
  await waitFor(() => expect(save).toBeEnabled());
  return { ...rendered, drawer, save };
}

describe('BW8b3 varieties', () => {
  test('B3-1: Quba asks farmId, page 1, limit 100; «Məhsul» by productId, «Yetişmə» and «Saxlama» from the enum and the two months', async () => {
    const dto = (
      id: string,
      systemKey: string | null,
      name: string,
      productId: string,
      ripening: string | null,
      low: number | null,
      high: number | null,
      createdAt = STAMP,
    ) => ({
      id,
      createdAt,
      updatedAt: STAMP,
      farmId: 'f1',
      systemKey,
      name,
      productId,
      ripening,
      storageMonthsMin: low,
      storageMonthsMax: high,
      active: true,
      color: null,
      overridesBase: false,
    });
    // The backend orders by the stored (English) name.
    server.use(
      http.get(`${v1}/varieties`, () =>
        HttpResponse.json({
          data: [
            dto('v3', null, 'Aport', 'prd-f1-alma', 'LATE_SUMMER', 3, 5),
            dto('v1', 'FUJI', 'Fuji', 'prd-f1-alma', null, null, null),
            dto('v0', 'GOLDEN_DELICIOUS', 'Golden Delicious', 'prd-f1-alma', 'AUTUMN', 6, 8),
            dto('v2', 'REDHAVEN', 'Redhaven', 'prd-f1-saftali', 'SUMMER', null, null),
          ],
          meta: { page: 1, limit: 100, total: 4, totalCapped: false },
        }),
      ),
    );
    const gets = recordRequests('GET', '/v1/varieties');
    const { table } = await openVarieties();
    expect(tableRows(table, 4)).toEqual([
      ['Golden Delicious', 'Alma', 'Payız', '6-8'],
      ['Fuji', 'Alma', '—', '—'],
      ['Redhaven', 'Şaftalı', 'Yay', '—'],
      ['Aport', 'Alma', 'Yay sonu', '3-5'],
    ]);
    expect(queryOf(gets[0]!)).toEqual({ farmId: 'f1', page: '1', limit: '100' });
  });

  test('B3-1: the mock answers the openapi variety row (backend key, English name, enum, two months)', async () => {
    const answer = await send('sahib@shoomla.az', 'GET', '/varieties?farmId=f1&page=1&limit=100');
    const rows = answer.data as Record<string, unknown>[];
    const golden = rows.find((row) => row.systemKey === 'GOLDEN_DELICIOUS')!;
    expect(Object.keys(golden).toSorted()).toEqual(
      [
        'active',
        'color',
        'createdAt',
        'farmId',
        'id',
        'name',
        // OA10 (owner Q499 b): the BR-75 extra.
        'overridesBase',
        'productId',
        'ripening',
        'storageMonthsMax',
        'storageMonthsMin',
        'systemKey',
        'updatedAt',
      ].toSorted(),
    );
    expect(golden).toMatchObject({
      name: 'Golden Delicious',
      overridesBase: false,
      productId: 'prd-f1-alma',
      ripening: 'AUTUMN',
      storageMonthsMin: 6,
      storageMonthsMax: 8,
    });
    expect(rows.find((row) => row.systemKey === 'CONFERENCE')?.name).toBe('Conference');
  });

  test('B3-2 (Q225 a): GOLDEN_DELICIOUS reads «Golden Delicious» in the registry and «Golden» in the planting picker', async () => {
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(MODULE_PATHS.plantings);
    await screen.findByRole('heading', { name: t('plantings.list.title', BASE_TERMS) });
    await user.click(screen.getByRole('button', { name: t('plantings.add') }));
    const drawer = await screen.findByRole('dialog', { name: d('newTitle') });
    await pick(user, drawer, d('parcel'), 'Alma bağı · 3-cü kvartal');
    await user.click(field(drawer, d('variety')));
    expect(await within(drawer).findByRole('option', { name: 'Golden' })).toBeInTheDocument();
    expect(within(drawer).queryByRole('option', { name: 'Golden Delicious' })).toBeNull();
  });

  test('B3-3: «Aport», Alma, Payız, 3 .. 5 posts clientUuid, farmId, name, productId, ripening and the two months', async () => {
    const posts = recordBodies('POST', '/v1/varieties');
    const { user, dialog, name, ripening, min, max, add } = await openVarietyCreate();
    await user.type(name, 'Aport');
    await user.selectOptions(ripening, 'AUTUMN');
    await user.type(min, '3');
    await user.type(max, '5');
    await user.click(add);
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await waitFor(() => expect(posts[0]?.body).not.toBeNull());
    expect(keysOf(posts[0]!.body)).toEqual([
      'clientUuid',
      'farmId',
      'name',
      'productId',
      'ripening',
      'storageMonthsMax',
      'storageMonthsMin',
    ]);
    expect(posts[0]!.body).toMatchObject({
      farmId: 'f1',
      name: 'Aport',
      productId: 'prd-f1-alma',
      ripening: 'AUTUMN',
      storageMonthsMin: 3,
      storageMonthsMax: 5,
    });
  });

  test('B3-4: one storage end only is the field error; no request', async () => {
    const posts = recordRequests('POST', '/v1/varieties');
    const { user, dialog, name, min, add } = await openVarietyCreate();
    await user.type(name, 'Aport');
    await user.type(min, '3');
    await user.click(add);
    expect(
      await within(dialog).findByText('İki dəyəri yazın və ya ikisini də boş saxlayın'),
    ).toBeInTheDocument();
    expect(posts).toHaveLength(0);
  });

  test('B3-5: storage 5 .. 3 is the field error; no request', async () => {
    const posts = recordRequests('POST', '/v1/varieties');
    const { user, dialog, name, min, max, add } = await openVarietyCreate();
    await user.type(name, 'Aport');
    await user.type(min, '5');
    await user.type(max, '3');
    await user.click(add);
    expect(
      await within(dialog).findByText(t('registry.catalog.varieties.form.storageOrder')),
    ).toBeInTheDocument();
    expect(posts).toHaveLength(0);
  });

  test('B3-6: storage «2,5» or «-1» is the whole-months field error; no request', async () => {
    const posts = recordRequests('POST', '/v1/varieties');
    const { user, dialog, name, min, max, add } = await openVarietyCreate();
    await user.type(name, 'Aport');
    await user.type(min, '2,5');
    await user.type(max, '4');
    await user.click(add);
    expect(
      await within(dialog).findByText(t('registry.catalog.varieties.form.storageWhole')),
    ).toBeInTheDocument();
    await user.clear(min);
    await user.type(min, '-1');
    await user.click(add);
    expect(
      await within(dialog).findByText(t('registry.catalog.varieties.form.storageWhole')),
    ).toBeInTheDocument();
    expect(posts).toHaveLength(0);
  });

  test('B3-7 (Q232 b): «Fuji» under Armud is saved as typed; no suffix, no rename toast', async () => {
    const posts = recordBodies('POST', '/v1/varieties');
    const { user, dialog, name, product, add } = await openVarietyCreate();
    await user.type(name, 'Fuji');
    await user.selectOptions(product, 'prd-f1-armud');
    await user.click(add);
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await waitFor(() => expect(posts[0]?.body).not.toBeNull());
    expect(posts[0]!.body).toMatchObject({ name: 'Fuji', productId: 'prd-f1-armud' });
    expect(
      VARIETIES.find((item) => item.productId === 'prd-f1-armud' && item.name === 'Fuji'),
    ).toBeTruthy();
    expect(screen.queryByText(/başqa məhsulda var/)).toBeNull();
  });

  test('B3-8: a user sort name of the product in another case is the 422 3.10.5-unique field error with the typed name', async () => {
    userSort('Aport');
    const answers = recordAnswers('POST', '/v1/varieties');
    const { user, dialog, name, add } = await openVarietyCreate();
    await user.type(name, 'aport');
    await user.click(add);
    expect(
      await within(dialog).findByText(t('registry.catalog.varieties.duplicate', { name: 'aport' })),
    ).toBeInTheDocument();
    expect(answers[0]?.status).toBe(422);
  });

  test("Q498 a: a typed label of the product's system sort («fuji») is the field error, no request", async () => {
    const posts = recordRequests('POST', '/v1/varieties');
    const { user, dialog, name, add } = await openVarietyCreate();
    await user.type(name, 'fuji');
    await user.click(add);
    expect(
      await within(dialog).findByText(t('registry.catalog.varieties.duplicate', { name: 'fuji' })),
    ).toBeInTheDocument();
    expect(posts).toHaveLength(0);
  });

  test('B3-9: system «Golden Delicious» → Yay sonu, storage cleared: PATCH farmId, updatedAt, ripening, the two months null', async () => {
    const patches = recordBodies('PATCH', '/v1/varieties/');
    const { user, table } = await openVarieties();
    await user.click(
      within(rowOf(table, 'Golden Delicious')).getByRole('button', {
        name: 'Redaktə et: Golden Delicious',
      }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Redaktə — sort' });
    const form = within(dialog);
    const min = form.getByLabelText(
      new RegExp(`^${escape(t('registry.catalog.varieties.form.storageMin'))}`),
    );
    const max = form.getByLabelText(
      new RegExp(`^${escape(t('registry.catalog.varieties.form.storageMax'))}`),
    );
    expect(min).toHaveValue('6');
    expect(max).toHaveValue('8');
    await user.selectOptions(form.getByLabelText(/^Yetişmə/), 'LATE_SUMMER');
    await user.clear(min);
    await user.clear(max);
    await user.click(form.getByRole('button', { name: t('common.actions.save') }));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await waitFor(() => expect(patches[0]?.body).not.toBeNull());
    expect(keysOf(patches[0]!.body)).toEqual([
      'farmId',
      'ripening',
      'storageMonthsMax',
      'storageMonthsMin',
      'updatedAt',
    ]);
    expect(patches[0]!.body).toMatchObject({
      farmId: 'f1',
      ripening: 'LATE_SUMMER',
      storageMonthsMin: null,
      storageMonthsMax: null,
    });
    await waitFor(() =>
      expect(tableRows(table, 4)[0]).toEqual(['Golden Delicious', 'Alma', 'Yay sonu', '—']),
    );
  });

  // OA10 (owner Q499 re-decided b, Q229 a): the marker is back, fed by the backend flag `overridesBase` (BR-75; the
  // mock sends it). The rows are oa10VarietyOverride.test.tsx.
  test('Q499 b: a system sort with its own values reads «Mənbə» with the override marker', async () => {
    const golden = VARIETIES.find(
      (item) => item.farmId === 'f1' && item.systemKey === 'GOLDEN_DELICIOUS',
    )!;
    golden.ripening = 'SUMMER';
    const { user, table } = await openVarieties();
    await user.click(within(rowOf(table, 'Golden Delicious')).getByText('Golden Delicious'));
    const detail = await screen.findByRole('dialog', { name: 'Golden Delicious' });
    expect(
      within(detail).getByText(t('registry.catalog.varieties.source.overridden')),
    ).toBeInTheDocument();
  });

  test('B3-10: a colour of a sort that is gone (404) toasts the error; the colour stays', async () => {
    server.use(http.put(`${v1}/varieties/:id/color`, notFound));
    const { user, table } = await openVarieties();
    const palette = within(rowOf(table, 'Fuji')).getByRole('group', { name: 'Rəng: Fuji' });
    const before = within(palette)
      .getAllByRole('button')
      .find((button) => button.getAttribute('aria-pressed') === 'true')
      ?.getAttribute('title');
    await user.click(within(palette).getByRole('button', { name: '#475569' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    const after = within(palette)
      .getAllByRole('button')
      .find((button) => button.getAttribute('aria-pressed') === 'true')
      ?.getAttribute('title');
    expect(after).toBe(before);
  });

  test('B3-11 (Q275 a): the drawer «golden» under Alma takes the listed GOLDEN_DELICIOUS sort; no POST', async () => {
    const posts = recordRequests('POST', '/v1/varieties');
    const golden = VARIETIES.find(
      (item) => item.farmId === 'f1' && item.systemKey === 'GOLDEN_DELICIOUS',
    )!;
    const planted = db.plantings.length;
    const { user, save } = await drawerWithTypedSort('golden delicious');
    await user.click(save);
    expect(await screen.findByText(d('saved'))).toBeInTheDocument();
    expect(posts).toHaveLength(0);
    expect(db.plantings).toHaveLength(planted + 1);
    expect(db.plantings.at(-1)?.varietyId).toBe(golden.id);
  });

  test('B3-12: the drawer «Aport-2» posts clientUuid, farmId, name, productId; 201; the planting takes it', async () => {
    const posts = recordBodies('POST', '/v1/varieties');
    const answers = recordAnswers('POST', '/v1/varieties');
    const { user, save } = await drawerWithTypedSort('Aport-2');
    await user.click(save);
    expect(await screen.findByText(d('saved'))).toBeInTheDocument();
    await waitFor(() => expect(posts[0]?.body).not.toBeNull());
    expect(keysOf(posts[0]!.body)).toEqual(['clientUuid', 'farmId', 'name', 'productId']);
    expect(answers[0]?.status).toBe(201);
    const created = VARIETIES.find((item) => item.name === 'Aport-2')!;
    expect(db.plantings.at(-1)?.varietyId).toBe(created.id);
  });

  test("RCV-3 (Q498 a): the drawer typing a switched-off system sort's label is the field error; nothing saved", async () => {
    const golden = VARIETIES.find(
      (item) => item.farmId === 'f1' && item.systemKey === 'GOLDEN_DELICIOUS',
    )!;
    golden.active = false;
    const posts = recordRequests('POST', '/v1/varieties');
    const planted = db.plantings.length;
    const { user, drawer, save } = await drawerWithTypedSort('Golden');
    await user.click(save);
    expect(await within(drawer).findByText(d('errors.varietyExists'))).toBeInTheDocument();
    expect(posts).toHaveLength(0);
    expect(db.plantings).toHaveLength(planted);
  });

  test('B3-13: delete the user «Aport» with ?farmId=f1 → 200 with the row; a system sort is 422 R-33', async () => {
    userSort('Aport');
    const answers = recordAnswers('DELETE', '/v1/varieties/');
    const { user, table } = await openVarieties();
    await waitFor(() => expect(rowOf(table, 'Aport')).toBeTruthy());
    await user.click(
      within(rowOf(table, 'Aport')).getByRole('button', { name: 'Redaktə et: Aport' }),
    );
    const form = await screen.findByRole('dialog', { name: 'Redaktə — sort' });
    await user.click(within(form).getByRole('button', { name: t('common.actions.delete') }));
    const dialog = await screen.findByRole('dialog', { name: t('registry.delete.title') });
    const confirm = within(dialog).getByRole('button', { name: t('common.actions.delete') });
    await waitFor(() => expect(confirm).toBeEnabled());
    await user.click(confirm);
    await screen.findByText(t('registry.toast.deleted', { name: 'Aport' }));
    await waitFor(() => expect(answers[0]?.json).not.toBeNull());
    expect(queryOf(answers[0]!.url)).toEqual({ farmId: 'f1' });
    expect(answers[0]!.status).toBe(200);
    expect(answers[0]!.json).toMatchObject({ data: { name: 'Aport', farmId: 'f1' } });
    const golden = VARIETIES.find(
      (item) => item.farmId === 'f1' && item.systemKey === 'GOLDEN_DELICIOUS',
    )!;
    const refused = await send('sahib@shoomla.az', 'DELETE', `/varieties/${golden.id}?farmId=f1`);
    expect(refused.status).toBe(422);
    expect(refused.error?.rule).toBe('R-33');
  });

  test('B3-13 (sync A3 F2): the detail «Əkmə qeydləri» on a usage 404 is the error with a retry', async () => {
    server.use(http.get(`${v1}/varieties/:id/usage`, notFound));
    const { user, table } = await openVarieties();
    await user.click(within(rowOf(table, 'Fuji')).getByText('Fuji'));
    const detail = await screen.findByRole('dialog', { name: 'Fuji' });
    expect(
      await within(detail).findByRole('button', { name: t('common.actions.retry') }),
    ).toBeInTheDocument();
    expect(
      within(detail).queryByText(t('registry.catalog.varieties.related.plantings')),
    ).toBeNull();
  });

  test('B2-13 (BW8b3): the products «Sortlar» join the sorts by productId and show a system sort by its chip label', async () => {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    renderApp(ROUTES.registryTab('products'));
    const table = await screen.findByRole('table');
    await waitFor(() => expect(rowOf(table, 'Alma')).toBeTruthy());
    expect(within(rowOf(table, 'Alma')).getAllByRole('cell')[3]?.textContent).toBe(
      'Golden, Fuji, Gala, Rozblov',
    );
  });
});

const lockedText = () => t('registry.catalog.categories.systemRow');

async function openCategories(selection: string | null = 'f1') {
  useFarmScopeStore.setState({ selection: selection ?? 'all' });
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(categoriesPath);
  const table = await screen.findByRole('table');
  await waitFor(() => expect(rowOf(table, 'Kommunal')).toBeTruthy());
  return { ...rendered, table };
}

describe('BW8b3 finance categories', () => {
  test('B3-14: an openapi row (type, locked, machineCostClass) parses; labels, «Tip» from type, locked text, user rows after', async () => {
    const dto = (
      id: string,
      systemKey: string | null,
      name: string,
      type: string,
      locked = false,
    ) => ({
      id,
      createdAt: STAMP,
      updatedAt: STAMP,
      farmId: 'f1',
      systemKey,
      name,
      type,
      active: true,
      locked,
      machineCostClass: null,
    });
    server.use(
      http.get(`${v1}/fin-categories`, () =>
        HttpResponse.json({
          data: [
            dto('c1', 'FUEL', 'Fuel', 'EXPENSE'),
            dto('c2', 'LABOUR', 'Labour', 'EXPENSE', true),
            dto('c5', null, 'QA-Sığorta', 'EXPENSE'),
            dto('c3', 'MONTHLY_SALARY', 'Monthly salary', 'EXPENSE', true),
            dto('c4', 'UTILITIES', 'Utilities', 'EXPENSE'),
          ],
          meta: { page: 1, limit: 100, total: 5, totalCapped: false },
        }),
      ),
    );
    const gets = recordRequests('GET', '/v1/fin-categories');
    const { table } = await openCategories();
    expect(tableRows(table, 2)).toEqual([
      ['Kommunal', 'Xərc'],
      ['Əmək', 'Xərc'],
      ['Yanacaq', 'Xərc'],
      ['Aylıq maaş', 'Xərc'],
      ['QA-Sığorta', 'Xərc'],
    ]);
    expect(queryOf(gets[0]!)).toEqual({ farmId: 'f1', page: '1', limit: '100' });
    expect(within(rowOf(table, 'Əmək')).getByText(lockedText())).toBeInTheDocument();
    expect(within(rowOf(table, 'Aylıq maaş')).getByText(lockedText())).toBeInTheDocument();
    expect(within(rowOf(table, 'Yanacaq')).getByRole('switch')).toBeInTheDocument();
  });

  test('B3-14: the mock answers English names, type, locked by the backend list; SYSTEM rows as EXPENSE; no CHANNEL row', async () => {
    const answer = await send(
      'sahib@shoomla.az',
      'GET',
      '/fin-categories?farmId=f1&page=1&limit=100',
    );
    const rows = answer.data as Record<string, unknown>[];
    const labour = rows.find((row) => row.systemKey === 'LABOUR')!;
    expect(Object.keys(labour).toSorted()).toEqual(
      [
        'active',
        'createdAt',
        'farmId',
        'id',
        'locked',
        'machineCostClass',
        'name',
        'systemKey',
        'type',
        'updatedAt',
      ].toSorted(),
    );
    expect(labour).toMatchObject({ name: 'Labour', type: 'EXPENSE', locked: true });
    expect(rows.find((row) => row.systemKey === 'MONTHLY_SALARY')).toMatchObject({
      type: 'EXPENSE',
      locked: true,
    });
    expect(rows.find((row) => row.systemKey === 'PURCHASED_GOODS')).toMatchObject({
      type: 'EXPENSE',
      locked: false,
    });
    expect(rows.some((row) => row.type === 'CHANNEL')).toBe(false);
    const channels = await send(
      'sahib@shoomla.az',
      'GET',
      '/fin-categories?farmId=f1&type=CHANNEL',
    );
    expect((channels.data as { type: string }[]).every((row) => row.type === 'CHANNEL')).toBe(true);
  });

  test('B3-15: «Bütün bağlar» asks farmId=all', async () => {
    const gets = recordRequests('GET', '/v1/fin-categories');
    await openCategories(null);
    expect(queryOf(gets[0]!)).toMatchObject({ farmId: 'all' });
  });

  test('B3-16: «Sığorta-2» Xərc in the tab posts clientUuid, farmId, name, type', async () => {
    const posts = recordBodies('POST', '/v1/fin-categories');
    const { user } = await openCategories();
    await user.click(screen.getByRole('button', { name: 'Yeni kateqoriya' }));
    const dialog = await screen.findByRole('dialog', { name: 'Yeni maliyyə kateqoriyası' });
    await user.type(within(dialog).getByLabelText(/^Ad/), 'Sığorta-2');
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await waitFor(() => expect(posts[0]?.body).not.toBeNull());
    expect(keysOf(posts[0]!.body)).toEqual(['clientUuid', 'farmId', 'name', 'type']);
    expect(posts[0]!.body).toMatchObject({ farmId: 'f1', name: 'Sığorta-2', type: 'EXPENSE' });
  });

  test('Q498 a: a typed system label («əmək») in the tab form is the field error naming its tip, no request', async () => {
    const posts = recordRequests('POST', '/v1/fin-categories');
    const { user } = await openCategories();
    await user.click(screen.getByRole('button', { name: 'Yeni kateqoriya' }));
    const dialog = await screen.findByRole('dialog', { name: 'Yeni maliyyə kateqoriyası' });
    await user.type(within(dialog).getByLabelText(/^Ad/), 'əmək');
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));
    expect(
      await within(dialog).findByText(
        t('registry.catalog.categories.duplicate', { name: 'əmək', kind: 'Xərc' }),
      ),
    ).toBeInTheDocument();
    expect(posts).toHaveLength(0);
  });

  async function openExpenseDrawer() {
    signInAs('sahib@shoomla.az');
    const view = renderApp(`${MODULE_PATHS.finance}?tab=opex`);
    await view.user.click(
      await screen.findByRole('button', { name: t('finance.tabs.opex.action') }),
    );
    const dialog = await screen.findByRole('dialog', { name: t('finance.expenseForm.title') });
    return { ...view, drawer: within(dialog) };
  }

  test('B3-16: the expense drawer quick add «Su-2» posts clientUuid, farmId, name, type EXPENSE', async () => {
    const posts = recordBodies('POST', '/v1/fin-categories');
    const { user, drawer } = await openExpenseDrawer();
    await user.type(drawer.getByRole('combobox', { name: /^Kateqoriya/ }), 'Su-2');
    await user.click(
      await drawer.findByRole('button', { name: '+ «Su-2» — yeni kateqoriya kimi əlavə et' }),
    );
    await waitFor(() => expect(posts[0]?.body).not.toBeNull());
    expect(keysOf(posts[0]!.body)).toEqual(['clientUuid', 'farmId', 'name', 'type']);
    expect(posts[0]!.body).toMatchObject({ name: 'Su-2', type: 'EXPENSE' });
  });

  test('B3-17 (BR-26): a quick add the backend refuses 3.10.5-unique without details toasts the typed name; nothing picked', async () => {
    server.use(
      http.post(`${v1}/fin-categories`, () =>
        HttpResponse.json(
          { error: { code: 'VALIDATION', message: 'taken', rule: '3.10.5-unique' } },
          { status: 422 },
        ),
      ),
    );
    const { user, drawer } = await openExpenseDrawer();
    const picker = drawer.getByRole<HTMLInputElement>('combobox', { name: /^Kateqoriya/ });
    const before = picker.value;
    await user.type(picker, 'qa-sığorta-x');
    await user.click(
      await drawer.findByRole('button', {
        name: '+ «qa-sığorta-x» — yeni kateqoriya kimi əlavə et',
      }),
    );
    expect(
      await screen.findByText(t('registry.catalog.categories.taken', { name: 'qa-sığorta-x' })),
    ).toBeInTheDocument();
    // Nothing is picked: the picker goes back to what it held.
    await waitFor(() => expect(picker).toHaveValue(before));
  });

  test('B3-18: delete «QA-Sığorta» with ?farmId=f1 → 200 with the row; a system category is 422 R-33', async () => {
    const answers = recordAnswers('DELETE', '/v1/fin-categories/');
    const { user, table } = await openCategories();
    await user.click(
      within(rowOf(table, 'QA-Sığorta')).getByRole('button', { name: 'Redaktə et: QA-Sığorta' }),
    );
    const form = await screen.findByRole('dialog', { name: 'Redaktə — xərc kateqoriyası' });
    await user.click(within(form).getByRole('button', { name: t('common.actions.delete') }));
    const dialog = await screen.findByRole('dialog', { name: t('registry.delete.title') });
    const confirm = within(dialog).getByRole('button', { name: t('common.actions.delete') });
    await waitFor(() => expect(confirm).toBeEnabled());
    await user.click(confirm);
    await screen.findByText(t('registry.toast.deleted', { name: 'QA-Sığorta' }));
    await waitFor(() => expect(answers[0]?.json).not.toBeNull());
    expect(queryOf(answers[0]!.url)).toEqual({ farmId: 'f1' });
    expect(answers[0]!.status).toBe(200);
    expect(answers[0]!.json).toMatchObject({ data: { name: 'QA-Sığorta', farmId: 'f1' } });
    const labour = FINANCE_CATEGORIES.find(
      (row) => row.farmId === 'f1' && row.systemKey === 'LABOUR',
    )!;
    const refused = await send(
      'sahib@shoomla.az',
      'DELETE',
      `/fin-categories/${labour.id}?farmId=f1`,
    );
    expect(refused.status).toBe(422);
    expect(refused.error?.rule).toBe('R-33');
  });

  test('B3-18 (sync A3 F2): the detail «Qeydlər» on a usage 404 is the error with a retry', async () => {
    server.use(http.get(`${v1}/fin-categories/:id/usage`, notFound));
    const { user, table } = await openCategories();
    await user.click(within(rowOf(table, 'QA-Sığorta')).getByText('QA-Sığorta'));
    const detail = await screen.findByRole('dialog', { name: 'QA-Sığorta' });
    expect(
      await within(detail).findByRole('button', { name: t('common.actions.retry') }),
    ).toBeInTheDocument();
    expect(within(detail).queryByText(t('registry.catalog.categories.related.records'))).toBeNull();
  });
});
