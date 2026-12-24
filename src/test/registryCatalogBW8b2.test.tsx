// Group BW8b, sub-slice BW8b2 (docs/inventory/drafts/bw8b-registry-catalogues.md «BW8b2», rows B2-1 .. B2-20): loss
// reasons, product categories and products read and write the backend's DTOs (api/openapi.json at 82533ed). Owner
// questions on their «Tövsiyəm»: Q449 a (system rows by `systemKey` through the label map), Q494 a (= Q-BW8b-2: a route
// the backend lacks keeps being called; its 404 shows «—» / the plain confirm), Q497 a (= Q-BW8b-5: a loss reason name
// has 3 letters at least), Q498 a (= Q-BW8b-6: a typed name equal to a system row's label is refused by the app until
// AN-285), Q223 b (product categories per orchard), Q224 b (the product unit from «Vahidlər»), Q345 b (a known
// category name picks the existing one).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { STAMP, USERS } from '@/mocks/fixtures';
import { VARIETIES } from '@/mocks/plantings';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const lossesPath = ROUTES.registryTab('losses');
const productsPath = ROUTES.registryTab('products');
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const notFound = () =>
  HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'no route' } }, { status: 404 });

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

const tableRows = (table: HTMLElement, cells = 4) =>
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
const chipStrip = () => screen.getByRole('group', { name: 'Kateqoriyalar' });
/** The chips «name · count» (the pencil, × and «Yeni kateqoriya» left out). */
const chipNames = () =>
  within(chipStrip())
    .getAllByRole('button')
    .map((button) => button.textContent)
    .filter((text) => text.includes(' · '));

let next = 0;
const userLossReason = (farmId: string, name: string) => ({
  id: `lr-bw8b2-${String((next += 1))}`,
  createdAt: STAMP,
  updatedAt: STAMP,
  farmId,
  systemKey: null,
  name,
  active: true,
});

async function openLosses(email = 'sahib@shoomla.az') {
  db.lossReasons = [...db.lossReasons, userLossReason('f1', 'Külək')];
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  const rendered = renderApp(lossesPath);
  const table = await screen.findByRole('table');
  await within(table).findByText('Külək');
  return { ...rendered, table };
}

async function openLossCreate() {
  const rendered = await openLosses();
  await rendered.user.click(screen.getByRole('button', { name: 'Yeni səbəb' }));
  const dialog = await screen.findByRole('dialog', { name: 'Yeni itki səbəbi' });
  return {
    ...rendered,
    dialog,
    name: within(dialog).getByLabelText(/Səbəb/),
    add: within(dialog).getByRole('button', { name: t('common.actions.add') }),
  };
}

/** The tree-loss dialog of Quba › 1-ci kvartal › Fuji, its «Səbəb» options. */
async function lossDialogOptions(user: ReturnType<typeof renderApp>['user']) {
  const panel = await screen.findByRole('region', { name: 'Alma · 1-ci kvartal' });
  if (!within(panel).queryByRole('button', { name: t('plantings.card.loss') })) {
    await user.click(within(panel).getByRole('button', { name: /Fuji/ }));
  }
  await user.click(within(panel).getByRole('button', { name: t('plantings.card.loss') }));
  const dialog = await screen.findByRole('dialog', { name: t('plantings.lossDialog.title') });
  const select = within(dialog).getByLabelText(t('plantings.lossDialog.reason'));
  await waitFor(() => expect(select).toBeEnabled());
  return [...(select as HTMLSelectElement).options].map((option) => option.text);
}

async function openProducts(email = 'sahib@shoomla.az') {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  const rendered = renderApp(productsPath);
  const table = await screen.findByRole('table');
  await waitFor(() => expect(rowOf(table, 'Alma')).toBeTruthy());
  return { ...rendered, table };
}

async function openProductCreate() {
  const rendered = await openProducts();
  await rendered.user.click(screen.getByRole('button', { name: 'Yeni məhsul' }));
  const dialog = await screen.findByRole('dialog', { name: 'Yeni məhsul' });
  const category = within(dialog).getByLabelText<HTMLSelectElement>(/Kateqoriya/);
  await waitFor(() => expect(category).toBeEnabled());
  return {
    ...rendered,
    dialog,
    name: within(dialog).getByLabelText(/^Ad/),
    category,
    unit: within(dialog).getByLabelText<HTMLSelectElement>(/Vahid/),
    add: within(dialog).getByRole('button', { name: t('common.actions.add') }),
  };
}

async function openCategoryCreate() {
  const rendered = await openProducts();
  await rendered.user.click(within(chipStrip()).getByRole('button', { name: 'Yeni kateqoriya' }));
  const dialog = await screen.findByRole('dialog', {
    name: t('registry.catalog.newTitle.prodcat'),
  });
  return {
    ...rendered,
    dialog,
    name: within(dialog).getByLabelText(/Ad/),
    add: within(dialog).getByRole('button', { name: t('common.actions.add') }),
  };
}

describe('BW8b2 loss reasons', () => {
  test('B2-1: Quba asks farmId, page 1, limit 100; the five system rows by label in the map order, then user rows', async () => {
    const dto = (id: string, systemKey: string | null, name: string, createdAt = STAMP) => ({
      id,
      createdAt,
      updatedAt: STAMP,
      farmId: 'f1',
      systemKey,
      name,
      active: true,
    });
    // The backend orders by the stored (English) name.
    server.use(
      http.get(`${v1}/loss-reasons`, () =>
        HttpResponse.json({
          data: [
            dto('r1', 'DRIED_OUT', 'Dried out'),
            dto('r2', 'FROST_HAIL', 'Frost / hail'),
            dto('r7', null, 'Külək', '2026-11-02T00:00:00.000Z'),
            dto('r3', 'MECHANICAL_DAMAGE', 'Mechanical damage'),
            dto('r4', 'PEST_DISEASE', 'Pest / disease'),
            dto('r6', null, 'Dolu', '2026-11-01T00:00:00.000Z'),
            dto('r5', 'UNPRODUCTIVE_REMOVED', 'Unproductive — removed'),
          ],
          meta: { page: 1, limit: 100, total: 7, totalCapped: false },
        }),
      ),
    );
    const gets = recordRequests('GET', '/v1/loss-reasons');
    const { table } = await openLosses();
    expect(tableRows(table, 2)).toEqual([
      ['Quruma', 'baza'],
      ['Məhsuldar deyil — çıxarıldı', 'baza'],
      ['Zərərverici / xəstəlik', 'baza'],
      ['Mexaniki zədə', 'baza'],
      ['Şaxta / dolu', 'baza'],
      ['Dolu', 'istifadəçi əlavəsi'],
      ['Külək', 'istifadəçi əlavəsi'],
    ]);
    expect(queryOf(gets[0]!)).toEqual({ farmId: 'f1', page: '1', limit: '100' });
    await i18n.changeLanguage('en');
    try {
      await waitFor(() => expect(rowOf(table, 'Dried out')).toBeDefined());
      expect(rowOf(table, 'Frost / hail')).toBeDefined();
    } finally {
      await i18n.changeLanguage('az');
    }
  });

  test('B2-1: the mock answers the backend keys and English names, with farmId and createdAt', async () => {
    const list = await send('sahib@shoomla.az', 'GET', '/loss-reasons?farmId=f1&limit=100');
    expect(list.status).toBe(200);
    const rows = list.data as Record<string, unknown>[];
    expect(rows.slice(0, 5).map((row) => [row.systemKey, row.name])).toEqual([
      ['DRIED_OUT', 'Dried out'],
      ['UNPRODUCTIVE_REMOVED', 'Unproductive — removed'],
      ['PEST_DISEASE', 'Pest / disease'],
      ['MECHANICAL_DAMAGE', 'Mechanical damage'],
      ['FROST_HAIL', 'Frost / hail'],
    ]);
    expect(Object.keys(rows[0]!).toSorted()).toEqual([
      'active',
      'createdAt',
      'farmId',
      'id',
      'name',
      'systemKey',
      'updatedAt',
    ]);
  });

  test('B2-2: «Bütün bağlar» asks farmId=all; the merged rows by label as before', async () => {
    const gets = recordRequests('GET', '/v1/loss-reasons');
    useFarmScopeStore.setState({ selection: 'all' });
    signInAs('sahib@shoomla.az');
    renderApp(lossesPath);
    const table = await screen.findByRole('table');
    await waitFor(() => expect(rowOf(table, 'Quruma')).toBeDefined());
    expect(tableRows(table, 1).map(([name]) => name)).toEqual([
      'Quruma',
      'Məhsuldar deyil — çıxarıldı',
      'Zərərverici / xəstəlik',
      'Mexaniki zədə',
      'Şaxta / dolu',
    ]);
    expect(queryOf(gets[0]!).farmId).toBe('all');
  });

  test('B2-3 (Q497 a): «Qu» is a field error «Ən azı 3 simvol yazın»; no request', async () => {
    const posts = recordRequests('POST', '/v1/loss-reasons');
    const { user, dialog, name, add } = await openLossCreate();
    await user.type(name, 'Qu');
    expect(await within(dialog).findByText(t('validation.reasonTooShort'))).toBeInTheDocument();
    expect(add).toBeDisabled();
    await user.type(name, 'r');
    await waitFor(() =>
      expect(within(dialog).queryByText(t('validation.reasonTooShort'))).toBeNull(),
    );
    expect(add).toBeEnabled();
    expect(posts).toHaveLength(0);
  });

  test('B2-4: «Dolu» posts clientUuid, farmId, name; 201; the tree-loss dialog of f1 offers it', async () => {
    const posts = recordBodies('POST', '/v1/loss-reasons');
    const answers = recordAnswers('POST', '/v1/loss-reasons');
    const { user, name, add, router } = await openLossCreate();
    await user.type(name, 'Dolu');
    await user.click(add);
    await screen.findByText(t('registry.catalog.saved'));
    await waitFor(() => expect(posts[0]?.body).not.toBeNull());
    expect(keysOf(posts[0]!.body)).toEqual(['clientUuid', 'farmId', 'name']);
    expect(posts[0]!.body).toMatchObject({ farmId: 'f1', name: 'Dolu' });
    expect(posts[0]!.body!.clientUuid).toMatch(UUID_V4);
    expect(answers[0]?.status).toBe(201);
    await router.navigate(`${MODULE_PATHS.plantings}?parcel=f1k1`);
    expect(await lossDialogOptions(user)).toContain('Dolu');
  });

  test('B2-5: «Quruma» off in f1: PATCH farmId, updatedAt, active; the f1 tree-loss list leaves it, f2 keeps it on', async () => {
    const patches = recordBodies('PATCH', '/v1/loss-reasons/');
    const { user, table, router } = await openLosses();
    await user.click(within(rowOf(table, 'Quruma')).getByRole('switch'));
    const confirm = await screen.findByRole('dialog', {
      name: t('registry.deactivate.title', { name: 'Quruma' }),
    });
    await user.click(
      within(confirm).getByRole('button', { name: t('registry.deactivate.confirm') }),
    );
    expect(
      await screen.findByText(t('registry.toast.deactivated', { name: 'Quruma' })),
    ).toBeInTheDocument();
    await waitFor(() => expect(patches[0]?.body).not.toBeNull());
    expect(patches[0]!.body).toEqual({ farmId: 'f1', updatedAt: STAMP, active: false });
    const f2 = db.lossReasons.find(
      (reason) => reason.farmId === 'f2' && reason.systemKey === 'DRIED_OUT',
    );
    expect(f2?.active).toBe(true);
    await router.navigate(`${MODULE_PATHS.plantings}?parcel=f1k1`);
    const options = await lossDialogOptions(user);
    expect(options).not.toContain('Quruma');
    expect(options).toContain('Şaxta / dolu');
  });

  test('B2-5: the tree-loss picker shows the label and keeps the row id as its value in English too (BW8f3 D-f1)', async () => {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(`${MODULE_PATHS.plantings}?parcel=f1k1`);
    expect((await lossDialogOptions(user))[0]).toBe('Quruma');
    const select = screen.getByLabelText<HTMLSelectElement>(t('plantings.lossDialog.reason'));
    await i18n.changeLanguage('en');
    try {
      await waitFor(() => expect(select.options[0]?.text).toBe('Dried out'));
      expect(select.options[0]?.value).toBe('lr-f1-dried_out');
    } finally {
      await i18n.changeLanguage('az');
    }
  });

  test('B2-6: the user «Dolu» is deleted with ?farmId=f1 → 200 with the row; a system reason is 422 R-33', async () => {
    db.lossReasons = [...db.lossReasons, userLossReason('f1', 'Dolu')];
    const answers = recordAnswers('DELETE', '/v1/loss-reasons/');
    const { user, table } = await openLosses();
    await user.click(within(rowOf(table, 'Dolu')).getByRole('button', { name: /Redaktə et/ }));
    const form = await screen.findByRole('dialog', { name: 'Redaktə — itki səbəbi' });
    await user.click(within(form).getByRole('button', { name: t('common.actions.delete') }));
    const dialog = await screen.findByRole('dialog', { name: t('registry.delete.title') });
    const confirm = within(dialog).getByRole('button', { name: t('common.actions.delete') });
    await waitFor(() => expect(confirm).toBeEnabled());
    await user.click(confirm);
    await screen.findByText(t('registry.toast.deleted', { name: 'Dolu' }));
    await waitFor(() => expect(answers[0]?.json).not.toBeNull());
    expect(queryOf(answers[0]!.url)).toEqual({ farmId: 'f1' });
    expect(answers[0]!.status).toBe(200);
    expect(answers[0]!.json).toMatchObject({ data: { name: 'Dolu', farmId: 'f1' } });
    await waitFor(() => expect(rowOf(table, 'Dolu')).toBeUndefined());
    const system = db.lossReasons.find(
      (reason) => reason.farmId === 'f1' && reason.systemKey === 'DRIED_OUT',
    )!;
    const refused = await send(
      'sahib@shoomla.az',
      'DELETE',
      `/loss-reasons/${system.id}?farmId=f1`,
    );
    expect(refused.status).toBe(422);
    expect(refused.error?.rule).toBe('R-33');
  });

  test('Q498 a: a typed name equal to a system label («quruma») is the field error, no request', async () => {
    const posts = recordRequests('POST', '/v1/loss-reasons');
    const { user, dialog, name, add } = await openLossCreate();
    await user.type(name, 'quruma');
    await user.click(add);
    expect(
      await within(dialog).findByText(t('registry.catalog.losses.duplicate', { name: 'quruma' })),
    ).toBeInTheDocument();
    expect(posts).toHaveLength(0);
  });
});

describe('BW8b2 product categories', () => {
  test('B2-7: Quba asks the categories of f1; chips by label; «Bütün bağlar» asks farmId=all', async () => {
    const gets = recordRequests('GET', '/v1/product-categories');
    await openProducts();
    await waitFor(() =>
      expect(chipNames()).toEqual(['Hamısı · 6', 'Meyvə · 6', 'Sirf test ucun · 0']),
    );
    expect(queryOf(gets[0]!)).toEqual({ farmId: 'f1', page: '1', limit: '100' });
    useFarmScopeStore.setState({ selection: 'all' });
    await waitFor(() => expect(gets.some((url) => queryOf(url).farmId === 'all')).toBe(true));
  });

  test('B2-8: a category row exactly as openapi (no `active`) parses; the chips render', async () => {
    const dto = (id: string, systemKey: string | null, name: string) => ({
      id,
      createdAt: STAMP,
      updatedAt: STAMP,
      farmId: 'f1',
      systemKey,
      name,
    });
    server.use(
      http.get(`${v1}/product-categories`, () =>
        HttpResponse.json({
          data: [dto('pc-f1-fruit', 'FRUIT', 'Fruit'), dto('pc-f1-test', null, 'Sirf test ucun')],
          meta: { page: 1, limit: 100, total: 2, totalCapped: false },
        }),
      ),
    );
    await openProducts();
    await waitFor(() => expect(chipNames()).toContain('Meyvə · 6'));
    expect(chipNames()).toContain('Sirf test ucun · 0');
  });

  test('B2-9: «Ekzotik» posts clientUuid, farmId, name; 201; chip «Ekzotik · 0»', async () => {
    const posts = recordBodies('POST', '/v1/product-categories');
    const answers = recordAnswers('POST', '/v1/product-categories');
    const { user, name, add } = await openCategoryCreate();
    await user.type(name, 'Ekzotik');
    await user.click(add);
    await waitFor(() => expect(chipNames()).toContain('Ekzotik · 0'));
    await waitFor(() => expect(posts[0]?.body).not.toBeNull());
    expect(keysOf(posts[0]!.body)).toEqual(['clientUuid', 'farmId', 'name']);
    expect(posts[0]!.body).toMatchObject({ farmId: 'f1', name: 'Ekzotik' });
    expect(answers[0]?.status).toBe(201);
  });

  test('B2-10 (Q345 b): «SIRF test UCUN» returns the existing row: the modal closes, that chip is picked, «… artıq var — o seçildi»', async () => {
    const answers = recordAnswers('POST', '/v1/product-categories');
    const { user, name, add } = await openCategoryCreate();
    await user.type(name, 'SIRF test UCUN');
    await user.click(add);
    expect(
      await screen.findByText(
        t('registry.catalog.prodcat.existingPicked', { name: 'Sirf test ucun' }),
      ),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(within(chipStrip()).getByRole('button', { name: 'Sirf test ucun · 0' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await waitFor(() => expect(answers[0]?.json).not.toBeNull());
    expect(answers[0]!.json).toMatchObject({ data: { name: 'Sirf test ucun' } });
    expect(db.productCategories.filter((item) => item.name === 'SIRF test UCUN')).toHaveLength(0);
  });

  test('Q498 a: a typed category equal to a system label («meyvə») picks that chip, no request', async () => {
    const posts = recordRequests('POST', '/v1/product-categories');
    const { user, name, add } = await openCategoryCreate();
    await user.type(name, 'meyvə');
    await user.click(add);
    expect(
      await screen.findByText(t('registry.catalog.prodcat.existingPicked', { name: 'Meyvə' })),
    ).toBeInTheDocument();
    expect(within(chipStrip()).getByRole('button', { name: 'Meyvə · 6' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(posts).toHaveLength(0);
  });

  test('B2-11 (Q494 a): a rename the backend lacks (404) toasts the error and changes nothing; an impact 404 keeps «Sil» off (sync A2 F8)', async () => {
    server.use(
      http.patch(`${v1}/product-categories/:id`, notFound),
      http.get(`${v1}/product-categories/:id/delete-impact`, notFound),
    );
    const { user } = await openProducts();
    await user.click(
      within(chipStrip()).getByRole('button', {
        name: t('registry.catalog.products.chips.renameLabel', { name: 'Sirf test ucun' }),
      }),
    );
    const form = await screen.findByRole('dialog', {
      name: t('registry.catalog.editTitle.prodcat'),
    });
    const field = within(form).getByLabelText(/Ad/);
    await user.clear(field);
    await user.type(field, 'Tropik');
    await user.click(within(form).getByRole('button', { name: t('common.actions.save') }));
    expect(await screen.findByText(t('common.errors.notFound'))).toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: t('common.actions.cancel') }));
    // The changed name asks first (OB4, owner Q717 a / Q720 a).
    await user.click(await screen.findByRole('button', { name: 'Bəli, bağla' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(chipNames()).toContain('Sirf test ucun · 0');
    await user.click(
      within(chipStrip()).getByRole('button', {
        name: t('registry.catalog.products.chips.deleteLabel', { name: 'Sirf test ucun' }),
      }),
    );
    const dialog = await screen.findByRole('dialog', { name: t('registry.delete.title') });
    const confirm = within(dialog).getByRole('button', { name: t('common.actions.delete') });
    expect(
      await within(dialog).findByRole('button', { name: t('common.actions.retry') }),
    ).toBeInTheDocument();
    expect(confirm).toBeDisabled();
  });

  // FINAL-2026-12 FF-b-1 (docs/inventory/drafts/ff-frontend-fixes.md FF-b1): a category rename's name clash is the
  // catalogues' 422 `3.10.5-unique`, read under the field like every other catalogue.
  test('FF-b-1: a rename onto a taken name is 422 3.10.5-unique and shows under the field', async () => {
    const created = await send('sahib@shoomla.az', 'POST', '/product-categories', {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      name: 'Tropik',
    });
    expect(created.status).toBe(201);
    const { user } = await openProducts();
    await user.click(
      within(chipStrip()).getByRole('button', {
        name: t('registry.catalog.products.chips.renameLabel', { name: 'Sirf test ucun' }),
      }),
    );
    const form = await screen.findByRole('dialog', {
      name: t('registry.catalog.editTitle.prodcat'),
    });
    const answers = recordAnswers('PATCH', '/v1/product-categories/');
    const field = within(form).getByLabelText(/Ad/);
    await user.clear(field);
    await user.type(field, 'tropik');
    await user.click(within(form).getByRole('button', { name: t('common.actions.save') }));
    expect(
      await within(form).findByText(t('registry.catalog.renameDuplicate', { name: 'Tropik' })),
    ).toBeInTheDocument();
    await waitFor(() => expect(answers[0]?.json).not.toBeNull());
    const { error } = answers[0]!.json as { error: { code: string; rule?: string } };
    expect([answers[0]!.status, error.code, error.rule]).toEqual([
      422,
      'VALIDATION',
      '3.10.5-unique',
    ]);
  });
});

describe('BW8b2 products', () => {
  test('B2-12: Quba asks farmId, page 1, limit 100; «Kateqoriya» and «Vahid» by id and label; system rows first', async () => {
    const gets = recordRequests('GET', '/v1/products');
    const { table } = await openProducts();
    expect(tableRows(table)).toEqual([
      ['Alma', 'Meyvə', 'kq', 'Golden, Fuji, Gala, Rozblov'],
      ['Armud', 'Meyvə', '—', 'Konfrans'],
      ['Şaftalı', 'Meyvə', '—', 'Cresthaven, Redhaven, Elegant Lady'],
      ['Nar', 'Meyvə', 'kq', 'Gülöyşə'],
      ['Fındıq', 'Meyvə', 'kq', '—'],
      ['Heyva', 'Meyvə', '—', '—'],
    ]);
    expect(queryOf(gets[0]!)).toEqual({ farmId: 'f1', page: '1', limit: '100' });
    await i18n.changeLanguage('en');
    try {
      await waitFor(() => expect(rowOf(table, 'Apple')).toBeDefined());
      expect(tableRows(table)[0]?.slice(0, 3)).toEqual(['Apple', 'Fruit', 'kg']);
    } finally {
      await i18n.changeLanguage('az');
    }
  });

  test('B2-12: the mock answers the openapi product row (category and unit by id), the detail title is the label', async () => {
    const list = await send('sahib@shoomla.az', 'GET', '/products?farmId=f1&limit=100');
    const apple = (list.data as Record<string, unknown>[]).find(
      (row) => row.systemKey === 'APPLE',
    )!;
    expect(Object.keys(apple).toSorted()).toEqual([
      'active',
      'categoryId',
      'createdAt',
      'farmId',
      'id',
      'lifespanYears',
      'name',
      'systemKey',
      'unitId',
      'updatedAt',
    ]);
    expect(apple).toMatchObject({
      name: 'Apple',
      categoryId: 'pc-f1-fruit',
      unitId: 'unit-kilogram',
    });
    const { user, table } = await openProducts();
    await user.click(within(rowOf(table, 'Alma')).getAllByRole('button')[0]!);
    expect(await screen.findByRole('dialog', { name: 'Alma' })).toBeInTheDocument();
  });

  test('B2-13 (Q494 a): «Sortlar» are the active varieties of f1 joined by product id', async () => {
    const rozblov = VARIETIES.find((item) => item.id === 'var-f1-rozblov')!;
    rozblov.active = false;
    const gets = recordRequests('GET', '/v1/varieties');
    const { table } = await openProducts();
    await waitFor(() => expect(tableRows(table)[0]?.[3]).toBe('Golden, Fuji, Gala'));
    expect(gets.some((url) => queryOf(url).farmId === 'f1')).toBe(true);
  });

  test('B2-14, B2-17: «Heyva-2», Meyvə, kq posts clientUuid, farmId, name, categoryId, unitId; the unit is a select', async () => {
    const posts = recordBodies('POST', '/v1/products');
    const { user, name, category, unit, add } = await openProductCreate();
    expect(category).toHaveValue('pc-f1-fruit');
    await waitFor(() => expect(unit.options.length).toBeGreaterThan(1));
    const texts = [...unit.options].map((option) => option.text);
    expect(texts[0]).toBe('—');
    expect(texts.slice(1, 9)).toEqual(['əd', 'metr', 'kq', 'L', 'cərgə', 'ha', 't', '₼']);
    expect(texts).toContain('QA-Qutu');
    expect(texts).not.toContain('Bağlama');
    await user.type(name, 'Heyva-2');
    await user.selectOptions(unit, 'kq');
    await user.click(add);
    await screen.findByText(t('registry.catalog.saved'));
    await waitFor(() => expect(posts[0]?.body).not.toBeNull());
    expect(keysOf(posts[0]!.body)).toEqual([
      'categoryId',
      'clientUuid',
      'farmId',
      'name',
      'unitId',
    ]);
    expect(posts[0]!.body).toMatchObject({
      farmId: 'f1',
      name: 'Heyva-2',
      categoryId: 'pc-f1-fruit',
      unitId: 'unit-kilogram',
    });
  });

  test('B2-15: «Liçi» with a new category «Ekzotik»: the category POST first, then the product with its id; chip «Ekzotik · 1»', async () => {
    const categoryPosts = recordBodies('POST', '/v1/product-categories');
    const productPosts = recordBodies('POST', '/v1/products');
    const { user, dialog, name, category, add } = await openProductCreate();
    await user.type(name, 'Liçi');
    await user.selectOptions(category, t('registry.catalog.products.form.newCategoryOption'));
    await user.type(
      within(dialog).getByLabelText(t('registry.catalog.products.form.newCategoryPlaceholder')),
      'Ekzotik',
    );
    await user.click(add);
    expect(
      await screen.findByText(t('registry.catalog.products.categoryAdded', { name: 'Ekzotik' })),
    ).toBeInTheDocument();
    await screen.findByText(t('registry.catalog.saved'));
    await waitFor(() => expect(productPosts[0]?.body).not.toBeNull());
    expect(keysOf(categoryPosts[0]!.body)).toEqual(['clientUuid', 'farmId', 'name']);
    const created = db.productCategories.find((item) => item.name === 'Ekzotik')!;
    expect(productPosts[0]!.body).toMatchObject({ name: 'Liçi', categoryId: created.id });
    await waitFor(() => expect(chipNames()).toContain('Ekzotik · 1'));
  });

  test('B2-16: the product POST refused (name taken): the new category stays, the name field error, chip «Ekzotik · 0»', async () => {
    const { user, dialog, name, category, add } = await openProductCreate();
    await user.type(name, 'Fındıq');
    await user.selectOptions(category, t('registry.catalog.products.form.newCategoryOption'));
    await user.type(
      within(dialog).getByLabelText(t('registry.catalog.products.form.newCategoryPlaceholder')),
      'Ekzotik',
    );
    await user.click(add);
    expect(
      await within(dialog).findByText(t('registry.catalog.products.duplicate', { name: 'Fındıq' })),
    ).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.cancel') }));
    // The typed form asks first (OB4, owner Q717 a / Q720 a).
    await user.click(await screen.findByRole('button', { name: 'Bəli, bağla' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(chipNames()).toContain('Ekzotik · 0'));
    expect(db.productCategories.filter((item) => item.name === 'Ekzotik')).toHaveLength(1);
  });

  test('Q498 a: a typed product name equal to a system label («alma») is the field error, no request', async () => {
    const posts = recordRequests('POST', '/v1/products');
    const { user, dialog, name, add } = await openProductCreate();
    await user.type(name, 'alma');
    await user.click(add);
    expect(
      await within(dialog).findByText(t('registry.catalog.products.duplicate', { name: 'alma' })),
    ).toBeInTheDocument();
    expect(posts).toHaveLength(0);
  });

  test('B2-18: rename «Fındıq», unit «t»: PATCH farmId, updatedAt, name, unitId', async () => {
    const patches = recordBodies('PATCH', '/v1/products/');
    const { user, table } = await openProducts();
    await user.click(within(rowOf(table, 'Fındıq')).getByRole('button', { name: /Redaktə et/ }));
    const form = await screen.findByRole('dialog', { name: 'Redaktə — məhsul' });
    const name = within(form).getByLabelText(/^Ad/);
    await user.clear(name);
    await user.type(name, 'Fındıq-2');
    await user.selectOptions(within(form).getByLabelText(/Vahid/), 't');
    await user.click(within(form).getByRole('button', { name: t('common.actions.save') }));
    await screen.findByText(t('registry.toast.updated', { name: 'Fındıq-2' }));
    await waitFor(() => expect(patches[0]?.body).not.toBeNull());
    expect(keysOf(patches[0]!.body)).toEqual(['farmId', 'name', 'unitId', 'updatedAt']);
    expect(patches[0]!.body).toMatchObject({ farmId: 'f1', name: 'Fındıq-2', unitId: 'unit-ton' });
    await waitFor(() =>
      expect(tableRows(table).find((row) => row[0] === 'Fındıq-2')?.[2]).toBe('t'),
    );
  });

  test('B2-19: delete «Fındıq» with ?farmId=f1 → 200 with the row; the system APPLE is 422 R-33', async () => {
    const answers = recordAnswers('DELETE', '/v1/products/');
    const { user, table } = await openProducts();
    await user.click(within(rowOf(table, 'Fındıq')).getByRole('button', { name: /Redaktə et/ }));
    const form = await screen.findByRole('dialog', { name: 'Redaktə — məhsul' });
    await user.click(within(form).getByRole('button', { name: t('common.actions.delete') }));
    const dialog = await screen.findByRole('dialog', { name: t('registry.delete.title') });
    const confirm = within(dialog).getByRole('button', { name: t('common.actions.delete') });
    await waitFor(() => expect(confirm).toBeEnabled());
    await user.click(confirm);
    await screen.findByText(t('registry.toast.deleted', { name: 'Fındıq' }));
    await waitFor(() => expect(answers[0]?.json).not.toBeNull());
    expect(queryOf(answers[0]!.url)).toEqual({ farmId: 'f1' });
    expect(answers[0]!.status).toBe(200);
    expect(answers[0]!.json).toMatchObject({ data: { name: 'Fındıq', farmId: 'f1' } });
    const refused = await send('sahib@shoomla.az', 'DELETE', '/products/prd-f1-alma?farmId=f1');
    expect(refused.status).toBe(422);
    expect(refused.error?.rule).toBe('R-33');
  });

  test('B2-20: the kvartal wizard product picker parses openapi rows and shows a system product by its label', async () => {
    const dto = (id: string, systemKey: string | null, name: string) => ({
      id,
      createdAt: STAMP,
      updatedAt: STAMP,
      farmId: 'f1',
      systemKey,
      name,
      categoryId: 'pc-f1-fruit',
      unitId: null,
      lifespanYears: 25,
      active: true,
    });
    server.use(
      http.get(`${v1}/products`, () =>
        HttpResponse.json({
          data: [dto('prd-f1-alma', 'APPLE', 'Apple'), dto('prd-f1-findiq', null, 'Fındıq')],
          meta: { page: 1, limit: 100, total: 2, totalCapped: false },
        }),
      ),
    );
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(MODULE_PATHS.orchards);
    await user.click(
      await screen.findByRole('button', { name: t('land.add', { term: 'Kvartal' }) }),
    );
    const drawer = await screen.findByRole('dialog');
    await user.click(within(drawer).getByLabelText(t('land.wizard.product'), { exact: false }));
    await waitFor(() =>
      expect(
        within(within(drawer).getByRole('listbox'))
          .getAllByRole('option')
          .map((option) => option.textContent),
      ).toEqual(['Alma', 'Fındıq']),
    );
  });
});
