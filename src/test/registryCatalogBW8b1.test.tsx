// Group BW8b, sub-slice BW8b1 (docs/inventory/drafts/bw8b-registry-catalogues.md «BW8b1», rows B1-1 .. B1-19): the
// shared catalogue layer moves to the backend contract (api/openapi.json at 82533ed) and «Vahidlər» reads and writes
// the backend's unit DTOs. Owner questions on their «Tövsiyəm»: Q494 a (= Q-BW8b-2: a route the backend lacks shows «—»,
// the delete asks the plain confirm), Q496 b (= Q-BW8b-4: «dəst» is no system unit), Q346 b (long names in the tab,
// short ones in the pickers), Q449 a (system rows by `systemKey` through the label map).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { FARMS, STAMP, USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { ACCOUNTS } from '@/mocks/users';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const unitsPath = ROUTES.registryTab('units');
const lossesPath = ROUTES.registryTab('losses');
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

type Sent = { method: string; url: string; body: Record<string, unknown> | null };

/** Every request of this method to a path under /v1 that contains `path`, with its JSON body. */
function recordBodies(method: string, path: string) {
  const seen: Sent[] = [];
  const on = ({ request }: { request: Request }) => {
    const { pathname } = new URL(request.url);
    if (request.method !== method || !pathname.includes(path)) return;
    const entry: Sent = { method, url: request.url, body: null };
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

/** The text of every cell of every body row of the table. */
const tableRows = (table: HTMLElement) =>
  within(table)
    .getAllByRole('row')
    .slice(1)
    .map((tr) =>
      within(tr)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    );

const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => within(tr).queryAllByRole('cell')[0]?.textContent === name) as HTMLElement;

async function openUnits(email = 'sahib@shoomla.az') {
  signInAs(email);
  const rendered = renderApp(unitsPath);
  const table = await screen.findByRole('table');
  await within(table).findByRole('button', { name: 'test' });
  return { ...rendered, table };
}

async function openUnitCreate(email?: string) {
  const rendered = await openUnits(email);
  await rendered.user.click(screen.getByRole('button', { name: 'Yeni vahid' }));
  const dialog = await screen.findByRole('dialog', { name: 'Yeni vahid' });
  return {
    ...rendered,
    dialog,
    name: within(dialog).getByLabelText(/Vahid adı/),
    short: within(dialog).getByLabelText(/Qısaltma/),
    add: within(dialog).getByRole('button', { name: t('common.actions.add') }),
  };
}

async function openUnitEdit(name: string) {
  const rendered = await openUnits();
  await rendered.user.click(
    within(rowOf(rendered.table, name)).getByRole('button', { name: /Redaktə et/ }),
  );
  const form = await screen.findByRole('dialog', { name: t('registry.catalog.editTitle.units') });
  return {
    ...rendered,
    form,
    name: within(form).getByLabelText(/Vahid adı/),
    short: within(form).getByLabelText(/Qısaltma/),
    save: within(form).getByRole('button', { name: t('common.actions.save') }),
  };
}

let next = 0;
const userLossReason = (farmId: string, name: string) => ({
  id: `lr-bw8b1-${String((next += 1))}`,
  createdAt: STAMP,
  farmId,
  name,
  systemKey: null,
  active: true,
  updatedAt: STAMP,
});

async function openLosses() {
  db.lossReasons = [...db.lossReasons, userLossReason('f1', 'Külək')];
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(lossesPath);
  const table = await screen.findByRole('table');
  await within(table).findByText('Külək');
  return { ...rendered, table };
}

/** A unit row exactly as openapi `UnitResponseDTO` declares it. */
const unitDto = (
  id: string,
  systemKey: string | null,
  name: string,
  shortName: string,
  createdAt = STAMP,
) => ({ id, createdAt, updatedAt: STAMP, systemKey, name, shortName, active: true });

describe('BW8b1 units: writes', () => {
  test('B1-1: «Qutu» / «qt» sends exactly clientUuid, name, shortName; 201; the list shows it', async () => {
    const posts = recordBodies('POST', '/v1/units');
    const answers = recordAnswers('POST', '/v1/units');
    const { user, name, short, add } = await openUnitCreate();
    await user.type(name, 'Qutu');
    await user.type(short, 'qt');
    await user.click(add);
    expect(await screen.findByText(t('registry.catalog.saved'))).toBeInTheDocument();
    await waitFor(() => expect(posts[0]?.body).not.toBeNull());
    expect(posts).toHaveLength(1);
    expect(keysOf(posts[0]!.body)).toEqual(['clientUuid', 'name', 'shortName']);
    expect(posts[0]!.body).toMatchObject({ name: 'Qutu', shortName: 'qt' });
    expect(posts[0]!.body!.clientUuid).toMatch(UUID_V4);
    expect(answers[0]?.status).toBe(201);
    const table = screen.getByRole('table');
    await waitFor(() => expect(rowOf(table, 'Qutu')).toBeDefined());
    expect(
      tableRows(table)
        .find((row) => row[0] === 'Qutu')
        ?.slice(0, 3),
    ).toEqual(['Qutu', 'İstifadəçi əlavəsi', 'qt']);
  });

  test('B1-2: a POST that failed after the mock wrote it is sent again with the same clientUuid; one row', async () => {
    server.use(
      http.post(
        `${v1}/units`,
        async ({ request }) => {
          // The backend wrote the row, the answer was lost on the way.
          await fetch(request.clone());
          return HttpResponse.error();
        },
        { once: true },
      ),
    );
    const posts = recordBodies('POST', '/v1/units');
    const { user, dialog, name, short, add } = await openUnitCreate();
    await user.type(name, 'Qutu');
    await user.type(short, 'qt');
    await user.click(add);
    await waitFor(() => expect(add).toBeEnabled());
    expect(dialog).toBeInTheDocument();
    await user.click(add);
    expect(await screen.findByText(t('registry.catalog.saved'))).toBeInTheDocument();
    // The first POST, the mock's own write inside the failed answer, then the retry.
    await waitFor(() => expect(posts.every((post) => post.body !== null)).toBe(true));
    const uuids = new Set(posts.map((post) => post.body!.clientUuid));
    expect(uuids.size).toBe(1);
    expect(db.units.filter((unit) => unit.name === 'Qutu')).toHaveLength(1);
    const table = screen.getByRole('table');
    await waitFor(() =>
      expect(tableRows(table).filter((row) => row[0] === 'Qutu')).toHaveLength(1),
    );
  });

  test('B1-3: a new open of the form is a new clientUuid', async () => {
    const posts = recordBodies('POST', '/v1/units');
    const first = await openUnitCreate();
    await first.user.type(first.name, 'Qutu1');
    await first.user.type(first.short, 'q1');
    await first.user.click(first.add);
    await screen.findByText(t('registry.catalog.saved'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await first.user.click(screen.getByRole('button', { name: 'Yeni vahid' }));
    const dialog = await screen.findByRole('dialog', { name: 'Yeni vahid' });
    await first.user.type(within(dialog).getByLabelText(/Vahid adı/), 'Qutu2');
    await first.user.type(within(dialog).getByLabelText(/Qısaltma/), 'q2');
    await first.user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));
    await waitFor(() => expect(posts).toHaveLength(2));
    await waitFor(() => expect(posts[1]?.body).not.toBeNull());
    expect(posts[0]!.body!.clientUuid).toMatch(UUID_V4);
    expect(posts[1]!.body!.clientUuid).toMatch(UUID_V4);
    expect(posts[1]!.body!.clientUuid).not.toBe(posts[0]!.body!.clientUuid);
  });

  test('B1-4: a per-farm create through the shared frame carries a clientUuid too', async () => {
    const posts = recordBodies('POST', '/v1/loss-reasons');
    const { user } = await openLosses();
    await user.click(screen.getByRole('button', { name: 'Yeni səbəb' }));
    const dialog = await screen.findByRole('dialog', { name: 'Yeni itki səbəbi' });
    await user.type(within(dialog).getByLabelText(/Səbəb/), 'Dolu-2');
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));
    await screen.findByText(t('registry.catalog.saved'));
    await waitFor(() => expect(posts[0]?.body).not.toBeNull());
    expect(keysOf(posts[0]!.body)).toEqual(['clientUuid', 'farmId', 'name']);
    expect(posts[0]!.body!.clientUuid).toMatch(UUID_V4);
  });

  test('B1-5: a rename sends updatedAt, name, shortName (no farmId); 200', async () => {
    const patches = recordBodies('PATCH', '/v1/units/');
    const answers = recordAnswers('PATCH', '/v1/units/');
    const { user, name, short, save } = await openUnitEdit('QA-Qutu');
    await user.clear(name);
    await user.type(name, 'Qutu böyük');
    await user.clear(short);
    await user.type(short, 'qtb');
    await user.click(save);
    expect(
      await screen.findByText(t('registry.toast.updated', { name: 'Qutu böyük' })),
    ).toBeInTheDocument();
    await waitFor(() => expect(patches[0]?.body).not.toBeNull());
    expect(keysOf(patches[0]!.body)).toEqual(['name', 'shortName', 'updatedAt']);
    expect(patches[0]!.body).toMatchObject({ name: 'Qutu böyük', shortName: 'qtb' });
    expect(answers[0]?.status).toBe(200);
  });

  test('B1-6: the shared switch of a per-farm row sends farmId, updatedAt, active', async () => {
    const patches = recordBodies('PATCH', '/v1/loss-reasons/');
    const { user, table } = await openLosses();
    await user.click(within(rowOf(table, 'Külək')).getByRole('switch'));
    const confirm = await screen.findByRole('dialog', {
      name: t('registry.deactivate.title', { name: 'Külək' }),
    });
    await user.click(
      within(confirm).getByRole('button', { name: t('registry.deactivate.confirm') }),
    );
    await waitFor(() => expect(patches[0]?.body).not.toBeNull());
    expect(patches[0]!.body).toEqual({ farmId: 'f1', updatedAt: STAMP, active: false });
  });

  test('B1-7: the Owner deletes a user unit: DELETE without a query, 200 with the row, toast, gone', async () => {
    const deletes = recordAnswers('DELETE', '/v1/units/');
    const impacts = recordRequests('GET', '/delete-impact');
    const { user, table } = await openUnits();
    await user.click(within(table).getByRole('button', { name: 'test' }));
    const detail = await screen.findByRole('dialog', { name: 'test' });
    await user.click(within(detail).getByRole('button', { name: t('common.actions.delete') }));
    const dialog = await screen.findByRole('dialog', { name: t('registry.delete.title') });
    const confirm = within(dialog).getByRole('button', { name: t('common.actions.delete') });
    await waitFor(() => expect(confirm).toBeEnabled());
    await user.click(confirm);
    expect(
      await screen.findByText(t('registry.toast.deleted', { name: 'test' })),
    ).toBeInTheDocument();
    await waitFor(() => expect(deletes[0]?.json).not.toBeNull());
    expect(new URL(deletes[0]!.url).search).toBe('');
    expect(deletes[0]!.status).toBe(200);
    expect(deletes[0]!.json).toMatchObject({ data: { id: 'unit-test', name: 'test' } });
    await waitFor(() => expect(rowOf(table, 'test')).toBeUndefined());
    // The open dialog's impact read is not asked again for the gone row (no 404 after the tab refresh).
    expect(impacts).toHaveLength(1);
  });

  test('B1-8: a per-farm delete sends ?farmId; the same call without it is the guard 422', async () => {
    const deletes = recordRequests('DELETE', '/v1/loss-reasons/');
    const { user, table } = await openLosses();
    await user.click(within(rowOf(table, 'Külək')).getByRole('button', { name: /Redaktə et/ }));
    const form = await screen.findByRole('dialog', { name: 'Redaktə — itki səbəbi' });
    await user.click(within(form).getByRole('button', { name: t('common.actions.delete') }));
    const dialog = await screen.findByRole('dialog', { name: t('registry.delete.title') });
    const confirm = within(dialog).getByRole('button', { name: t('common.actions.delete') });
    await waitFor(() => expect(confirm).toBeEnabled());
    await user.click(confirm);
    await screen.findByText(t('registry.toast.deleted', { name: 'Külək' }));
    expect(deletes).toHaveLength(1);
    expect(new URL(deletes[0]!).searchParams.get('farmId')).toBe('f1');
    const reason = userLossReason('f1', 'Sel');
    db.lossReasons = [...db.lossReasons, reason];
    const bare = await send('sahib@shoomla.az', 'DELETE', `/loss-reasons/${reason.id}`);
    expect(bare.status).toBe(422);
    expect(bare.error?.details).toEqual([
      { field: 'farmId', constraints: ['farmId should not be empty'] },
    ]);
  });
});

describe('BW8b1 units: the list', () => {
  test('B1-9: 101 units are read in two pages of 100, every request with a limit', async () => {
    const extra = Array.from({ length: 86 }, (_, index) => ({
      ...unitDto(`unit-bulk-${String(index)}`, null, `Toplu ${String(index)}`, `t${String(index)}`),
      createdAt: new Date(Date.parse('2026-11-01T00:00:00.000Z') + index * 1000).toISOString(),
    }));
    db.units = [...db.units, ...extra];
    const gets = recordRequests('GET', '/v1/units');
    const { table } = await openUnits();
    await waitFor(() => expect(tableRows(table)).toHaveLength(101));
    expect(screen.getByText(t('registry.subtitle', { count: 101 }))).toBeInTheDocument();
    const lists = gets.map((url) => new URL(url).searchParams);
    expect(lists.every((query) => query.get('limit') === '100')).toBe(true);
    expect(lists.map((query) => query.get('page'))).toEqual(['1', '2']);
  });

  test('B1-10: an openapi-shaped page parses and renders', async () => {
    server.use(
      http.get(`${v1}/units`, () =>
        HttpResponse.json({
          data: [unitDto('u-1', 'KILOGRAM', 'Kilogram', 'kg'), unitDto('u-2', null, 'test', 'tst')],
          meta: { page: 1, limit: 100, total: 2, totalCapped: false },
        }),
      ),
    );
    const { table } = await openUnits();
    expect(tableRows(table).map((row) => row.slice(0, 3))).toEqual([
      ['Kiloqram', 'Çəki', 'kq'],
      ['test', 'İstifadəçi əlavəsi', 'tst'],
    ]);
  });

  test('B1-11: a system unit reads by its key: long name in the tab, the short in pickers; English too', async () => {
    const { table } = await openUnits();
    expect(rowOf(table, 'Kiloqram')).toBeDefined();
    expect(within(rowOf(table, 'Kiloqram')).getAllByRole('cell')[2]).toHaveTextContent('kq');
    await i18n.changeLanguage('en');
    try {
      await waitFor(() => expect(rowOf(table, 'Kilogram')).toBeDefined());
      expect(within(rowOf(table, 'Kilogram')).getAllByRole('cell')[2]).toHaveTextContent('kg');
    } finally {
      await i18n.changeLanguage('az');
    }
  });

  test('B1-11: the task form unit picker shows the short of a system unit', async () => {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(ROUTES.registryTab('tasks'));
    await screen.findByRole('table');
    await user.click(screen.getByRole('button', { name: 'Yeni əməliyyat' }));
    const dialog = await screen.findByRole('dialog');
    const unit = within(dialog).getByRole('combobox', { name: /Vahid/ });
    await waitFor(() =>
      expect([...(unit as HTMLSelectElement).options].map((option) => option.text)).toContain('kq'),
    );
    const texts = [...(unit as HTMLSelectElement).options].map((option) => option.text);
    expect(texts).not.toContain('Kilogram');
    expect(texts).not.toContain('Kiloqram');
  });

  test('B1-12: a system key the map lacks shows the backend name, no key text', async () => {
    server.use(
      http.get(`${v1}/units`, () =>
        HttpResponse.json({
          data: [unitDto('u-foo', 'FOO', 'Foo', 'fo'), unitDto('u-2', null, 'test', 'tst')],
          meta: { page: 1, limit: 100, total: 2, totalCapped: false },
        }),
      ),
    );
    const { table } = await openUnits();
    expect(tableRows(table)[0]?.slice(0, 3)).toEqual(['Foo', '—', 'fo']);
    expect(screen.queryByText(/registry\.system/)).toBeNull();
  });

  test('B1-13, B1-14: «Tip» by key; system rows in the map order, then user rows by creation', async () => {
    const { table } = await openUnits();
    expect(tableRows(table).map((row) => row.slice(0, 3))).toEqual([
      ['Ədəd', 'Say', 'əd'],
      ['metr', '—', 'metr'],
      ['Kiloqram', 'Çəki', 'kq'],
      ['litr', '—', 'L'],
      ['cərgə', '—', 'cərgə'],
      ['Hektar', 'Sahə', 'ha'],
      ['Ton', 'Çəki', 't'],
      ['Manat', 'Pul', '₼'],
      // OA9 (owner Q496 a): «dəst» is the ninth system unit, «Tip» «—».
      ['dəst', '—', 'dəst'],
      ['test', 'İstifadəçi əlavəsi', 'tst'],
      ['QA-Qutu', 'İstifadəçi əlavəsi', 'qut'],
      ['QA-S Ağac', 'İstifadəçi əlavəsi', 'ağ'],
      ['QA-S Yeşik', 'İstifadəçi əlavəsi', 'yşk'],
      ['cüt', 'İstifadəçi əlavəsi', 'cüt'],
      ['Bağlama', 'İstifadəçi əlavəsi', 'bğl'],
    ]);
  });

  test('B1-15: «Kilo gram» asks ?similarTo without farmId and names the system row by its label', async () => {
    const gets = recordRequests('GET', '/v1/units');
    const { user, dialog, name } = await openUnitCreate();
    await user.type(name, 'Kilo gram');
    expect(
      await within(dialog).findByText(t('registry.catalog.similarName', { names: '«Kiloqram»' })),
    ).toBeInTheDocument();
    const similar = gets
      .map((url) => new URL(url).searchParams)
      .find((query) => query.has('similarTo'));
    expect(similar?.get('similarTo')).toBe('Kilo gram');
    expect(similar?.has('farmId')).toBe(false);
  });

  test('B1-16: a rename onto a taken name: 422 3.10.5-unique without details, field error with the typed name', async () => {
    const answers = recordAnswers('PATCH', '/v1/units/');
    const { user, form, name, save } = await openUnitEdit('QA-Qutu');
    await user.clear(name);
    await user.type(name, 'TEST');
    await user.click(save);
    expect(
      await within(form).findByText(t('registry.catalog.renameDuplicate', { name: 'TEST' })),
    ).toBeInTheDocument();
    expect(form).toBeInTheDocument();
    await waitFor(() => expect(answers[0]?.json).not.toBeNull());
    expect(answers[0]!.status).toBe(422);
    const { error } = answers[0]!.json as { error: { rule?: string; details?: unknown } };
    expect(error.rule).toBe('3.10.5-unique');
    expect(error.details).toBeUndefined();
  });
});

describe('BW8b1 units: rules and gaps', () => {
  test('B1-17 (Q206 b): a system unit has no switch and no pencil; the mock refuses its name, takes its switch', async () => {
    const { table } = await openUnits();
    expect(within(rowOf(table, 'Kiloqram')).queryByRole('switch')).toBeNull();
    expect(
      within(rowOf(table, 'Kiloqram')).queryByRole('button', { name: /Redaktə et/ }),
    ).toBeNull();
    const kg = db.units.find((unit) => unit.systemKey === 'KILOGRAM')!;
    const renamed = await send('sahib@shoomla.az', 'PATCH', `/units/${kg.id}`, {
      updatedAt: kg.updatedAt,
      name: 'Kq',
    });
    expect(renamed.status).toBe(422);
    expect(renamed.error?.rule).toBe('3.10.5-system');
    const off = await send('sahib@shoomla.az', 'PATCH', `/units/${kg.id}`, {
      updatedAt: kg.updatedAt,
      active: false,
    });
    expect(off.status).toBe(200);
    expect(off.data).toMatchObject({ systemKey: 'KILOGRAM', active: false });
  });

  test('B1-18: a writer who does not cover every farm is refused (403 FORBIDDEN_SCOPE); nothing written', async () => {
    const manager = USERS.find((user) => user.email === 'menecer@shoomla.az')!;
    USERS.push({
      ...manager,
      id: 'u-man-f1',
      email: 'menecer-f1@shoomla.az',
      farmIds: ['f1'],
      farms: FARMS.filter((farm) => farm.id === 'f1'),
    });
    ACCOUNTS['u-man-f1'] = { ...ACCOUNTS['u-man']! };
    // Gate BG1a G-3 (Q495 a): such a writer sees no «Yeni vahid»; the backend refuses the write itself.
    const { table } = await openUnits('menecer-f1@shoomla.az');
    expect(screen.queryByRole('button', { name: 'Yeni vahid' })).toBeNull();
    expect(within(table).queryAllByRole('switch')).toHaveLength(0);
    const refused = await send('menecer-f1@shoomla.az', 'POST', '/units', {
      clientUuid: crypto.randomUUID(),
      name: 'Qutu',
      shortName: 'qt',
    });
    expect([refused.status, refused.error?.code]).toEqual([403, 'FORBIDDEN_SCOPE']);
    expect(db.units.some((unit) => unit.name === 'Qutu')).toBe(false);
  });

  test('B1-19 (Q494 a): usage and impact the backend lacks: detail «—», the delete asks the plain confirm', async () => {
    server.use(
      http.get(`${v1}/units/:id/usage`, () =>
        HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'no route' } }, { status: 404 }),
      ),
      http.get(`${v1}/units/:id/delete-impact`, () =>
        HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'no route' } }, { status: 404 }),
      ),
    );
    const { user, table } = await openUnits();
    await user.click(within(table).getByRole('button', { name: 'test' }));
    const detail = await screen.findByRole('dialog', { name: 'test' });
    const stock = await within(detail).findByText(t('registry.catalog.units.related.stock'));
    await waitFor(() => expect(stock.parentElement).toHaveTextContent(/—$/));
    expect(within(detail).queryByRole('button', { name: t('common.actions.retry') })).toBeNull();
    await user.click(within(detail).getByRole('button', { name: t('common.actions.delete') }));
    const dialog = await screen.findByRole('dialog', { name: t('registry.delete.title') });
    const confirm = within(dialog).getByRole('button', { name: t('common.actions.delete') });
    await waitFor(() => expect(confirm).toBeEnabled());
    expect(within(dialog).queryByRole('button', { name: t('common.actions.retry') })).toBeNull();
    expect(within(dialog).queryByText(/tarixçə köhnə adla qalır/)).toBeNull();
    await user.click(confirm);
    expect(
      await screen.findByText(t('registry.toast.deleted', { name: 'test' })),
    ).toBeInTheDocument();
  });
});
