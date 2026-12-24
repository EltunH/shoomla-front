// Group BW8b, sub-slice BW8b4 (docs/inventory/drafts/bw8b-registry-catalogues.md «BW8b4», rows B4-1 .. B4-20): the task
// types (with the field-work readers) and the day-labour categories read and write the backend's DTOs (api/openapi.json
// at 82533ed). Owner questions on their «Tövsiyəm»: Q449 a (base task types by `systemKey` through the label map), Q493 a
// (= Q-BW8b-1: FERTIGATION is a real switch, Q239 c), Q494 a (= Q-BW8b-2: the hand norm, the median and the counts the
// backend lacks show «—»; the delete impact keeps being called), Q495 a (= Q-BW8b-3: «+ Yeni vahid» writes the unit
// first, then the task; hidden for a caller who cannot write units), Q498 a (a typed base label is refused by the app).
// AU-fix: a write never depends on the UI language (the unit goes by id), a reader shows the unit row's label.
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { formatRate } from '@/features/field-work/format';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { TASK_TYPES, WORKER_CATEGORIES } from '@/mocks/fieldWork';
import { FARMS, USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { ACCOUNTS } from '@/mocks/users';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const tasksPath = ROUTES.registryTab('tasks');
const workersPath = ROUTES.registryTab('workers');

type Sent = { url: string; body: Record<string, unknown> | null };

/** Every request of this method to a path under /v1 that ends with `path` (or contains it), with its JSON body. */
function recordBodies(method: string, path: string | RegExp) {
  const seen: Sent[] = [];
  const on = ({ request }: { request: Request }) => {
    const { pathname } = new URL(request.url);
    const matches = typeof path === 'string' ? pathname.endsWith(path) : path.test(pathname);
    if (request.method !== method || !matches) return;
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
function recordAnswers(method: string, path: string | RegExp) {
  const seen: { url: string; status: number; json: unknown }[] = [];
  const on = ({ request, response }: { request: Request; response: Response }) => {
    const { pathname } = new URL(request.url);
    const matches = typeof path === 'string' ? pathname.endsWith(path) : path.test(pathname);
    if (request.method !== method || !matches) return;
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

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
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
    error?: { code: string; rule?: string; details?: { field?: string } };
  };
  return { status: response.status, ...json };
}

const inEnglish = async () => {
  await i18n.changeLanguage('en');
  onTestFinished(async () => {
    await i18n.changeLanguage('az');
  });
};

const cellTexts = (row: HTMLElement, cells: number) =>
  within(row)
    .getAllByRole('cell')
    .slice(0, cells)
    .map((cell) => cell.textContent.trim());
const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => within(tr).queryAllByRole('cell')[0]?.textContent.trim() === name) as HTMLElement;
const errorsOf = (dialog: HTMLElement) =>
  [...dialog.querySelectorAll('[id$="-error"]')].map((item) => item.textContent);
const saveOf = (dialog: HTMLElement) =>
  within(dialog).getByRole('button', {
    name: new RegExp(`^(${t('common.actions.add')}|${t('common.actions.save')})$`),
  });
const task = (farmId: string, name: string) =>
  TASK_TYPES.find((item) => item.farmId === farmId && item.name === name);

async function openTasks(email = 'sahib@shoomla.az', farm = 'f1', first = 'Budama') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(email);
  const rendered = renderApp(tasksPath);
  const table = await screen.findByRole('table');
  await waitFor(() => expect(rowOf(table, first)).toBeTruthy());
  return { ...rendered, table };
}

function taskForm(dialog: HTMLElement) {
  return {
    name: within(dialog).getByLabelText(/^(Ad|Name)/),
    unit: within(dialog).getByLabelText<HTMLSelectElement>(/^(Vahid|Unit)/),
    group: within(dialog).getByLabelText<HTMLSelectElement>(
      new RegExp(`^${t('registry.catalog.tasks.form.group')}`),
    ),
    material: within(dialog).getByLabelText<HTMLSelectElement>(
      new RegExp(`^${t('registry.catalog.tasks.form.material')}`),
    ),
    save: saveOf(dialog),
  };
}

async function openTaskCreate(email?: string, first?: string) {
  const rendered = await openTasks(email, 'f1', first);
  await rendered.user.click(
    screen.getByRole('button', { name: t('registry.catalog.primary.tasks') }),
  );
  const dialog = await screen.findByRole('dialog', {
    name: t('registry.catalog.newTitle.tasks'),
  });
  const form = taskForm(dialog);
  await waitFor(() => expect(form.unit).toBeEnabled());
  return { ...rendered, dialog, ...form };
}

async function openTaskEdit(name: string, farm = 'f1') {
  const rendered = await openTasks('sahib@shoomla.az', farm);
  await rendered.user.click(
    within(rowOf(rendered.table, name)).getByRole('button', {
      name: `${t('common.actions.edit')}: ${name}`,
    }),
  );
  const dialog = await screen.findByRole('dialog', {
    name: t('registry.catalog.editTitle.tasks'),
  });
  return { ...rendered, dialog, ...taskForm(dialog) };
}

/** A writer of one orchard only: units are written by a caller who covers every farm (D20). */
function managerOfOneFarm() {
  const manager = USERS.find((user) => user.email === 'menecer@shoomla.az')!;
  USERS.push({
    ...manager,
    id: 'u-man-f1',
    email: 'menecer-f1@shoomla.az',
    farmIds: ['f1'],
    farms: FARMS.filter((farm) => farm.id === 'f1'),
  });
  ACCOUNTS['u-man-f1'] = { ...ACCOUNTS['u-man']! };
  return 'menecer-f1@shoomla.az';
}

describe('BW8b4 task types', () => {
  test('B4-1: Quba «Əməliyyatlar»: one paged read; base rows by label, group by workGroup, the unit short label; HARVEST locked', async () => {
    const reads = recordBodies('GET', '/v1/task-types');
    const { table } = await openTasks();
    expect(queryOf(reads[0]!.url)).toEqual({ farmId: 'f1', page: '1', limit: '100' });
    const g = (key: 'GENERAL' | 'WATER' | 'CHEMICAL') => t(`registry.catalog.tasks.group.${key}`);
    const obs = t('registry.catalog.tasks.observation');
    expect(
      within(table)
        .getAllByRole('row')
        .slice(1)
        .map((row) => cellTexts(row, 3).join(' ¦ ')),
    ).toEqual([
      `Dərmanlama ¦ ${g('CHEMICAL')} ¦ cərgə`,
      `Suvarma ¦ ${g('WATER')} ¦ cərgə`,
      `Fertiqasiya ¦ ${g('WATER')} ¦ cərgə`,
      `Budama ¦ ${g('GENERAL')} ¦ cərgə`,
      `Gübrələmə ¦ ${g('CHEMICAL')} ¦ cərgə`,
      `Parsinka basdırma ¦ ${g('GENERAL')} ¦ əd`,
      `İplə bağlama ¦ ${g('GENERAL')} ¦ metr`,
      `Ot biçini ¦ ${g('GENERAL')} ¦ cərgə`,
      `Məhsul yığımı ¦ ${g('GENERAL')} ¦ kq`,
      `Scouting ¦ ${g('GENERAL')} ¦ ${obs}`,
      `Kölgələmə toru ¦ ${g('CHEMICAL')} ¦ metr`,
      `Baxış işi ¦ ${g('GENERAL')} ¦ ${obs}`,
    ]);
    const harvest = rowOf(table, 'Məhsul yığımı');
    expect(within(harvest).getByText(t('registry.catalog.tasks.systemRow'))).toBeInTheDocument();
    expect(within(harvest).queryByRole('switch')).toBeNull();
  });

  test('B4-1 (AU-fix, en): base rows and units by their English labels; the API answers English names', async () => {
    await inEnglish();
    const { table } = await openTasks('sahib@shoomla.az', 'f1', 'Pruning');
    expect(cellTexts(rowOf(table, 'Spraying'), 3)).toEqual([
      'Spraying',
      t('registry.catalog.tasks.group.CHEMICAL'),
      'row',
    ]);
    expect(cellTexts(rowOf(table, 'Post setting'), 3)[2]).toBe('pcs');
    expect(cellTexts(rowOf(table, 'Harvest'), 3)[2]).toBe('kg');
    const rows = (await send('sahib@shoomla.az', 'GET', '/task-types?farmId=f1&limit=100'))
      .data as { systemKey: string | null; name: string; unitId: string | null }[];
    expect(rows.find((row) => row.systemKey === 'SPRAYING')).toMatchObject({
      name: 'Spraying',
      unitId: 'unit-row',
    });
  });

  // FX3b: owner decision 3a (2026-11-30) replaces Q493 a: FERTIGATION is locked (no switch, fx3bP1Fixes FX3b-2); a base
  // row that is not locked keeps the switch and its body.
  test('B4-2 (3a, Q239 c): a base row switch off sends {farmId, updatedAt, active}; FERTIGATION has none', async () => {
    const patches = recordBodies('PATCH', /\/v1\/task-types\/[^/]+$/);
    const { user, table } = await openTasks();
    expect(within(rowOf(table, 'Fertiqasiya')).queryByRole('switch')).toBeNull();
    await user.click(within(rowOf(table, 'Ot biçini')).getByRole('switch'));
    const confirm = await screen.findByRole('dialog', {
      name: t('registry.deactivate.title', { name: 'Ot biçini' }),
    });
    await user.click(
      within(confirm).getByRole('button', { name: t('registry.deactivate.confirm') }),
    );
    await waitFor(() => expect(task('f1', 'Ot biçini')?.active).toBe(false));
    expect(keysOf(patches[0]!.body)).toEqual(['active', 'farmId', 'updatedAt']);
    expect(patches[0]!.body).toMatchObject({ farmId: 'f1', active: false });
    const rows = (await send('sahib@shoomla.az', 'GET', '/task-types?farmId=f1&limit=100'))
      .data as { systemKey: string | null; active: boolean }[];
    expect(rows.find((row) => row.systemKey === 'MOWING')?.active).toBe(false);
  });

  test('B4-3: «Kölgə toru» (metr, Dərman-gübrə) and an observation task send the openapi keys, the unit by id', async () => {
    const posts = recordBodies('POST', '/v1/task-types');
    const { user, dialog, name, unit, group, material, save } = await openTaskCreate();
    await user.type(name, 'Kölgə toru');
    await user.selectOptions(unit, 'metr');
    await user.selectOptions(group, t('registry.catalog.tasks.group.CHEMICAL'));
    expect(material).toBeDisabled();
    await user.click(save);
    await waitFor(() => expect(task('f1', 'Kölgə toru')).toBeDefined());
    expect(keysOf(posts[0]!.body)).toEqual([
      'clientUuid',
      'farmId',
      'name',
      'needsMaterial',
      'unitId',
      'workGroup',
    ]);
    expect(posts[0]!.body).toMatchObject({
      farmId: 'f1',
      name: 'Kölgə toru',
      unitId: 'unit-metre',
      needsMaterial: true,
      workGroup: 'CHEMICAL',
    });
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: t('registry.catalog.primary.tasks') }));
    const second = taskForm(
      await screen.findByRole('dialog', { name: t('registry.catalog.newTitle.tasks') }),
    );
    await user.type(second.name, 'Baxış-2');
    await user.selectOptions(second.unit, t('registry.catalog.tasks.form.unitObservation'));
    await user.click(second.save);
    await waitFor(() => expect(posts).toHaveLength(2));
    await waitFor(() => expect(posts[1]!.body).not.toBeNull());
    expect(posts[1]!.body).toMatchObject({
      name: 'Baxış-2',
      unitId: null,
      workGroup: 'GENERAL',
      needsMaterial: false,
    });
    expect(posts[1]!.body!.clientUuid).not.toBe(posts[0]!.body!.clientUuid);
  });

  test('B4-3 (AU-fix): the same pick in en sends the same unit id', async () => {
    await inEnglish();
    const posts = recordBodies('POST', '/v1/task-types');
    const { user, name, unit, save } = await openTaskCreate(undefined, 'Pruning');
    expect(unit).toHaveDisplayValue('row');
    await user.type(name, 'QA-AU en');
    await user.selectOptions(unit, 'pcs');
    await user.click(save);
    await waitFor(() => expect(task('f1', 'QA-AU en')).toBeDefined());
    expect(posts[0]!.body).toMatchObject({ unitId: 'unit-piece' });
    // The record keeps the language-independent text the other mocks read (AU-fix).
    expect(task('f1', 'QA-AU en')?.unit).toBe('ədəd');
  });

  test('B4-4: a CHEMICAL row refuses needsMaterial false (422 3.10.5-work-group); the form never offers it', async () => {
    const refused = await send('sahib@shoomla.az', 'PATCH', '/task-types/tt-f1-spray', {
      farmId: 'f1',
      updatedAt: task('f1', 'Dərmanlama')!.updatedAt,
      needsMaterial: false,
    });
    expect([refused.status, refused.error?.rule, refused.error?.details?.field]).toEqual([
      422,
      '3.10.5-work-group',
      'needsMaterial',
    ]);
    const { user, table } = await openTasks();
    // The row has no toggle: «həmişə (dərman-gübrə)» (P:7631).
    expect(within(rowOf(table, 'Dərmanlama')).getAllByRole('cell')[3]).toHaveTextContent(
      t('registry.catalog.tasks.material.always'),
    );
    await user.click(screen.getByRole('button', { name: t('registry.catalog.primary.tasks') }));
    const { group, material } = taskForm(
      await screen.findByRole('dialog', { name: t('registry.catalog.newTitle.tasks') }),
    );
    await user.selectOptions(group, t('registry.catalog.tasks.group.CHEMICAL'));
    expect([...material.options].map((option) => option.text)).toEqual([
      t('registry.catalog.tasks.material.toggleOn'),
    ]);
    expect(material).toBeDisabled();
  });

  test('B4-5 (Q495 a): «+ Yeni vahid» posts the unit first, then the task with its id; a refused task leaves the unit', async () => {
    const units = recordBodies('POST', '/v1/units');
    const posts = recordBodies('POST', '/v1/task-types');
    const { user, dialog, name, unit, save } = await openTaskCreate();
    await user.type(name, 'Dəstə bağlama');
    await user.selectOptions(unit, t('registry.catalog.tasks.form.unitNew'));
    await user.type(within(dialog).getByRole('textbox', { name: 'Yeni vahid adı' }), 'dəstə');
    await user.type(within(dialog).getByRole('textbox', { name: 'Qısaltma' }), 'dst');
    await user.click(save);
    await waitFor(() => expect(task('f1', 'Dəstə bağlama')).toBeDefined());
    expect(keysOf(units[0]!.body)).toEqual(['clientUuid', 'name', 'shortName']);
    const created = db.units.find((item) => item.name === 'dəstə')!;
    expect(created).toMatchObject({ shortName: 'dst', systemKey: null });
    expect(posts[0]!.body).toMatchObject({ unitId: created.id });
    expect(await screen.findByText('Vahid əlavə olundu: dəstə (dst)')).toBeInTheDocument();
  });

  test('B4-5 (Q495 a): a task the backend refuses keeps its new unit; the select holds it', async () => {
    const posts = recordBodies('POST', '/v1/task-types');
    const { user, dialog, name, unit, save } = await openTaskCreate();
    await user.type(name, 'baxış işi');
    await user.selectOptions(unit, t('registry.catalog.tasks.form.unitNew'));
    await user.type(within(dialog).getByRole('textbox', { name: 'Yeni vahid adı' }), 'kisə');
    await user.type(within(dialog).getByRole('textbox', { name: 'Qısaltma' }), 'ks');
    await user.click(save);
    expect(
      await within(dialog).findByText(t('registry.catalog.tasks.duplicate', { name: 'Baxış işi' })),
    ).toBeInTheDocument();
    const created = db.units.find((item) => item.name === 'kisə');
    expect(created).toBeDefined();
    expect(unit).toHaveValue(created!.id);
    expect(within(dialog).queryByRole('textbox', { name: 'Yeni vahid adı' })).toBeNull();
    expect(posts).toHaveLength(1);
  });

  test('B4-6 (Q495 a): a writer of one orchard sees no «+ Yeni vahid»; a refused unit write posts no task', async () => {
    const email = managerOfOneFarm();
    const { unit } = await openTaskCreate(email);
    expect([...unit.options].map((option) => option.text)).not.toContain(
      t('registry.catalog.tasks.form.unitNew'),
    );
    const refused = await send(email, 'POST', '/units', {
      clientUuid: crypto.randomUUID(),
      name: 'Qutu',
      shortName: 'qt',
    });
    expect([refused.status, refused.error?.code]).toEqual([403, 'FORBIDDEN_SCOPE']);
  });

  test('B4-6: the Owner whose unit write is refused gets the error toast and no task POST', async () => {
    server.use(
      http.post(`${v1}/units`, () =>
        HttpResponse.json(
          { error: { code: 'FORBIDDEN_SCOPE', message: 'units' } },
          { status: 403 },
        ),
      ),
    );
    const posts = recordBodies('POST', '/v1/task-types');
    const { user, dialog, name, unit, save } = await openTaskCreate();
    await user.type(name, 'Qutu işi');
    await user.selectOptions(unit, t('registry.catalog.tasks.form.unitNew'));
    await user.type(within(dialog).getByRole('textbox', { name: 'Yeni vahid adı' }), 'qutu');
    await user.type(within(dialog).getByRole('textbox', { name: 'Qısaltma' }), 'qt');
    await user.click(save);
    expect(await screen.findByText(t('common.errors.forbidden'))).toBeInTheDocument();
    expect(posts).toHaveLength(0);
    expect(dialog).toBeInTheDocument();
  });

  // OA8 (owner Q494 re-decided, BR-29): the hand norm is a live input again; its rows are oa8HandNorm.test.tsx.
  test('B4-7 (OA8, Q494 re-decided): the norm cell is a live input for a writer, no coming-soon note; the form field is live', async () => {
    const { user, table } = await openTasks();
    const budama = rowOf(table, 'Budama');
    expect(within(budama).getByRole('textbox')).toBeEnabled();
    const cell = within(budama).getAllByRole('cell')[4]!;
    expect(cell.querySelector(`[title="${t('common.soon')}"]`)).toBeNull();
    expect(cellTexts(rowOf(table, 'Scouting'), 5)[4]).toBe(
      t('registry.catalog.tasks.norm.observation'),
    );
    await user.click(screen.getByRole('button', { name: t('registry.catalog.primary.tasks') }));
    const dialog = await screen.findByRole('dialog', {
      name: t('registry.catalog.newTitle.tasks'),
    });
    expect(
      within(dialog).getByLabelText(
        new RegExp(`^${escape(t('registry.catalog.tasks.form.norm'))}`),
      ),
    ).toBeEnabled();
  });

  // Gate BG1a G-16: no hand norm reads «yazılmayıb — son 10 qeydin medianı işləyir» (P:9885), a frontend text.
  test('B4-8 (Q494 a): the detail median and «İş qeydləri» are «—»; no norm is the prototype text', async () => {
    const { user, table } = await openTasks();
    await user.click(within(rowOf(table, 'Budama')).getByRole('button', { name: 'Budama' }));
    const dialog = await screen.findByRole('dialog', { name: 'Budama' });
    const rows = [...dialog.querySelectorAll('dl > div')].map((row) =>
      [...row.children].map((part) => part.textContent).join(' | '),
    );
    expect(rows).toContain(
      `${t('registry.catalog.tasks.detail.norm')} | yazılmayıb — son 10 qeydin medianı işləyir`,
    );
    expect(rows).toContain(`${t('registry.catalog.tasks.detail.median')} | —`);
    expect(rows).toContain(`${t('registry.catalog.tasks.detail.entries')} | —`);
    expect(rows).toContain(`${t('registry.catalog.tasks.columns.unit')} | cərgə`);
  });

  test('B4-9: a unit change on «Tor çəkmə» (completed work) sends unitId; 422 3.10.5-unit is the field error under «Vahid»', async () => {
    const patches = recordBodies('PATCH', /\/v1\/task-types\/[^/]+$/);
    const { user, dialog, unit, save } = await openTaskEdit('Tor çəkmə', 'f2');
    expect(unit).toBeEnabled();
    expect(unit).toHaveDisplayValue('metr');
    await user.selectOptions(unit, 'ha');
    await user.click(save);
    expect(
      await within(dialog).findByText(t('registry.catalog.tasks.form.unitLocked')),
    ).toBeInTheDocument();
    expect(keysOf(patches[0]!.body)).toEqual([
      'farmId',
      'name',
      'needsMaterial',
      'unitId',
      'updatedAt',
      'workGroup',
    ]);
    expect(patches[0]!.body).toMatchObject({ farmId: 'f2', unitId: 'unit-hectare' });
    expect(task('f2', 'Tor çəkmə')?.unit).toBe('metr');
  });

  test('B4-10: delete «Baxış işi» sends ?farmId and gets 200 with the row; the impact route is still read', async () => {
    const impact = recordBodies('GET', /\/delete-impact$/);
    const answers = recordAnswers('DELETE', /\/v1\/task-types\/[^/]+$/);
    const { user, dialog } = await openTaskEdit('Baxış işi');
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.delete') }));
    const confirm = await screen.findByRole('dialog', { name: 'Silinsin?' });
    await user.click(within(confirm).getByRole('button', { name: t('common.actions.delete') }));
    expect(await screen.findByText('Baxış işi silindi')).toBeInTheDocument();
    await waitFor(() => expect(answers[0]?.json).not.toBeNull());
    expect(queryOf(answers[0]!.url)).toEqual({ farmId: 'f1' });
    expect(answers[0]!.status).toBe(200);
    expect((answers[0]!.json as { data: unknown }).data).toMatchObject({
      name: 'Baxış işi',
      unitId: null,
    });
    expect(impact).toHaveLength(1);
  });

  test('Q498 a: a typed base label («budama») is the field error naming the base row; nothing is sent', async () => {
    const posts = recordBodies('POST', '/v1/task-types');
    const { user, dialog, name, save } = await openTaskCreate();
    await user.type(name, 'budama');
    await user.click(save);
    expect(
      await within(dialog).findByText(t('registry.catalog.tasks.duplicate', { name: 'Budama' })),
    ).toBeInTheDocument();
    expect(posts).toHaveLength(0);
  });
});

describe('BW8b4 field-work readers', () => {
  async function openPlan(email = 'sahib@shoomla.az') {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(email);
    const rendered = renderApp(MODULE_PATHS.fieldWork);
    await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
    await rendered.user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
    const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
    const picker = within(drawer).getByRole('combobox', { name: t('fieldWork.plan.task') });
    return { ...rendered, drawer, picker };
  }
  const optionsOf = async (
    user: ReturnType<typeof renderApp>['user'],
    drawer: HTMLElement,
    picker: HTMLElement,
  ) => {
    await user.click(picker);
    return within(drawer)
      .getAllByRole('option')
      .map((option) => option.textContent);
  };

  test('B4-11: the plan drawer reads the DTO (paged, by farm); a base task by its label; az and en', async () => {
    const reads = recordBodies('GET', '/v1/task-types');
    const { user, drawer, picker } = await openPlan();
    expect(queryOf(reads[0]!.url)).toMatchObject({ farmId: 'f1', limit: '100' });
    const options = await optionsOf(user, drawer, picker);
    expect(options).toContain('Dərmanlama');
    expect(options).not.toContain('Spraying');
  });

  test('B4-11 (en): the picker shows the English labels', async () => {
    await inEnglish();
    const { user, drawer, picker } = await openPlan();
    const options = await optionsOf(user, drawer, picker);
    expect(options).toContain('Spraying');
    expect(options).not.toContain('Dərmanlama');
  });

  test('B4-11, B4-12: piece pay: the unit label from the units list; a remembered pieceRateE4 15000 prefills 1,5 ₼ (150 qəpik)', async () => {
    db.taskPieceRates.set('tt-f1-mow', { rate: 150, unit: 'WORK' });
    const { user, drawer, picker } = await openPlan();
    await user.click(within(drawer).getByRole('button', { name: t('fieldWork.plan.payPiece') }));
    await user.click(picker);
    await user.click(await within(drawer).findByRole('option', { name: 'Ot biçini' }));
    const rate = within(drawer).getByRole('textbox', {
      name: t('fieldWork.plan.pieceRate', { task: 'Ot biçini' }),
    });
    expect(rate).toHaveValue(formatRate(150));
    // A row measured in rows offers «per row» and «per tree» (P:13802): the stored text decides, the label shows.
    const unit = within(drawer).getByRole('combobox', {
      name: t('fieldWork.plan.pieceUnit', { task: 'Ot biçini' }),
    });
    expect([...(unit as HTMLSelectElement).options].map((option) => option.text)[0]).toBe(
      t('fieldWork.plan.perUnit', { unit: 'cərgə' }),
    );
  });

  test('B4-12: a row without pieceRateE4 (a role without the finance read) parses; no prefill', async () => {
    const rows = (await send('aqronom@shoomla.az', 'GET', '/task-types?farmId=f1&limit=100'))
      .data as Record<string, unknown>[];
    expect(rows.every((row) => !('pieceRateE4' in row))).toBe(true);
    const { user, drawer, picker } = await openPlan();
    await user.click(within(drawer).getByRole('button', { name: t('fieldWork.plan.payPiece') }));
    await user.click(picker);
    await user.click(await within(drawer).findByRole('option', { name: 'Ot biçini' }));
    expect(
      within(drawer).getByRole('textbox', {
        name: t('fieldWork.plan.pieceRate', { task: 'Ot biçini' }),
      }),
    ).toHaveValue('');
  });

  test('B4-12 (AU-fix, en): the «per row» choice still shows for a rows task, labelled in English', async () => {
    await inEnglish();
    const { user, drawer, picker } = await openPlan();
    await user.click(within(drawer).getByRole('button', { name: t('fieldWork.plan.payPiece') }));
    await user.click(picker);
    await user.click(await within(drawer).findByRole('option', { name: 'Mowing' }));
    const unit = within(drawer).getByRole('combobox', {
      name: t('fieldWork.plan.pieceUnit', { task: 'Mowing' }),
    });
    expect([...(unit as HTMLSelectElement).options].map((option) => option.text)[0]).toBe(
      t('fieldWork.plan.perUnit', { unit: 'row' }),
    );
  });
});

describe('BW8b4 day-labour categories', () => {
  async function openWorkers(email = 'sahib@shoomla.az') {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(email);
    const rendered = renderApp(workersPath);
    const table = await screen.findByRole('table');
    await waitFor(() => expect(rowOf(table, 'Göylərdən')).toBeTruthy());
    return { ...rendered, table };
  }
  function workerForm(dialog: HTMLElement) {
    const field = (label: RegExp) => within(dialog).queryByLabelText<HTMLInputElement>(label);
    return {
      name: () => field(/^Kateqoriya adı/)!,
      rate: () => field(/^Günəmuzd qiyməti — kişi/)!,
      rateFemale: () => field(/^Günəmuzd qiyməti — qadın/)!,
      schedule: () => field(/^Ödəniş qrafiki/) as unknown as HTMLSelectElement,
      everyDays: () => field(/^Neçə gündən bir/)!,
      startDate: () => field(/^İlk ödəniş günü/)!,
      save: () => saveOf(dialog),
    };
  }
  async function openWorkerCreate() {
    const rendered = await openWorkers();
    await rendered.user.click(screen.getByRole('button', { name: 'Yeni kateqoriya' }));
    const dialog = await screen.findByRole('dialog', { name: 'Yeni işçi kateqoriyası' });
    return { ...rendered, dialog, ...workerForm(dialog) };
  }
  async function openWorkerEdit(name: string, email?: string) {
    const rendered = await openWorkers(email);
    await rendered.user.click(
      within(rowOf(rendered.table, name)).getByRole('button', { name: `Redaktə et: ${name}` }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Redaktə — işçi kateqoriyası' });
    return { ...rendered, dialog, ...workerForm(dialog) };
  }

  test('B4-13: «Günəmuzd kateqoriyaları», Quba: one paged read; «Növ» from payType; the form names the session farm', async () => {
    const reads = recordBodies('GET', '/v1/worker-categories');
    const { user, table } = await openWorkers();
    expect(queryOf(reads[0]!.url)).toEqual({ farmId: 'f1', page: '1', limit: '100' });
    expect(cellTexts(rowOf(table, 'Qonaqkənddən'), 2)).toEqual([
      'Qonaqkənddən',
      t('registry.catalog.workers.kind.DAILY'),
    ]);
    await user.click(
      within(rowOf(table, 'Qonaqkənddən')).getByRole('button', {
        name: 'Redaktə et: Qonaqkənddən',
      }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Redaktə — işçi kateqoriyası' });
    expect(
      within(dialog).getByText(t('registry.catalog.staff.form.farmNote', { farm: 'Quba Bağı' })),
    ).toBeInTheDocument();
  });

  test('B4-14 (Q494 a): rows without rates and relations parse; the rate cells and the detail relations show «—»', async () => {
    server.use(
      http.get(`${v1}/worker-categories`, () =>
        HttpResponse.json({
          data: [
            {
              id: 'wc-dto-1',
              createdAt: '2026-10-01T08:00:00.000Z',
              updatedAt: '2026-10-01T08:00:00.000Z',
              farmId: 'f1',
              name: 'Göylərdən',
              payType: 'DAILY',
              active: true,
              paySchedule: null,
              payPeriod: null,
            },
          ],
          meta: { page: 1, limit: 100, total: 1, totalCapped: false },
        }),
      ),
    );
    const { user, table } = await openWorkers();
    expect(cellTexts(rowOf(table, 'Göylərdən'), 4).slice(2)).toEqual(['—', '—']);
    await user.click(within(rowOf(table, 'Göylərdən')).getByRole('button', { name: 'Göylərdən' }));
    const dialog = await screen.findByRole('dialog', { name: 'Göylərdən' });
    const rows = [...dialog.querySelectorAll('dl > div')].map((row) =>
      [...row.children].map((part) => part.textContent).join(' | '),
    );
    expect(rows).toContain(`${t('registry.catalog.staff.detail.entries')} | —`);
    expect(rows).toContain(`${t('registry.catalog.staff.detail.balance')} | —`);
  });

  test('B4-15: «Yığımçı-2», 25 / 20 ₼, every 7 days from the prefilled day: the openapi keys and values', async () => {
    const posts = recordBodies('POST', '/v1/worker-categories');
    const { user, name, rate, rateFemale, schedule, everyDays, startDate, save } =
      await openWorkerCreate();
    await user.type(name(), 'Yığımçı-2');
    await user.type(rate(), '25');
    await user.type(rateFemale(), '20');
    await user.selectOptions(schedule(), 'Hər N gündən bir');
    expect(startDate()).toHaveValue(todayIso());
    await user.type(everyDays(), '7');
    await user.click(save());
    await waitFor(() =>
      expect(WORKER_CATEGORIES.some((row) => row.name === 'Yığımçı-2')).toBe(true),
    );
    expect(keysOf(posts[0]!.body)).toEqual([
      'clientUuid',
      'farmId',
      'name',
      'paySchedule',
      'payType',
      'rate',
      'rateFemale',
    ]);
    expect(posts[0]!.body).toMatchObject({
      farmId: 'f1',
      payType: 'DAILY',
      rate: 2500,
      rateFemale: 2000,
      paySchedule: { everyDays: 7, startOn: todayIso() },
    });
  });

  test('B4-16 (Q315 a corrected): «Hər N gündən bir» with the first day emptied: the field error, no request', async () => {
    const posts = recordBodies('POST', '/v1/worker-categories');
    const { user, dialog, name, rate, schedule, everyDays, startDate, save } =
      await openWorkerCreate();
    await user.type(name(), 'Boş gün');
    await user.type(rate(), '25');
    await user.selectOptions(schedule(), 'Hər N gündən bir');
    await user.type(everyDays(), '7');
    await user.clear(startDate());
    expect(errorsOf(dialog)).toContain(t('registry.catalog.workers.form.startDateRequired'));
    expect(save()).toBeDisabled();
    await user.click(save());
    expect(posts).toHaveLength(0);
  });

  test('B4-17: weekdays Mon + Fri, then «Ümumi qrafik»: paySchedule {weekdays: [1, 5]}, then null', async () => {
    const patches = recordBodies('PATCH', /\/v1\/worker-categories\/[^/]+$/);
    const { user, dialog, schedule, save } = await openWorkerEdit('Həmyəlidən gələnlər');
    await user.selectOptions(schedule(), 'Həftə günləri');
    await user.click(within(dialog).getByRole('button', { name: 'Cümə' }));
    await user.click(within(dialog).getByRole('button', { name: 'Bazar ertəsi' }));
    await user.click(save());
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(keysOf(patches[0]!.body)).toEqual([
      'farmId',
      'name',
      'paySchedule',
      'rate',
      'rateFemale',
      'updatedAt',
    ]);
    expect(patches[0]!.body).toMatchObject({ farmId: 'f1', paySchedule: { weekdays: [1, 5] } });
    const table = screen.getByRole('table');
    await user.click(
      within(rowOf(table, 'Həmyəlidən gələnlər')).getByRole('button', {
        name: 'Redaktə et: Həmyəlidən gələnlər',
      }),
    );
    const again = workerForm(
      await screen.findByRole('dialog', { name: 'Redaktə — işçi kateqoriyası' }),
    );
    await user.selectOptions(again.schedule(), 'Ümumi qrafik (Tənzimləmələr)');
    await user.click(again.save());
    await waitFor(() => expect(patches).toHaveLength(2));
    await waitFor(() => expect(patches[1]!.body).not.toBeNull());
    expect(patches[1]!.body).toMatchObject({ paySchedule: null });
  });

  test('B4-18: a Manager changing the schedule gets 403 3.10.5-pay-schedule as the field error; the stored one back saves', async () => {
    const answers = recordAnswers('PATCH', /\/v1\/worker-categories\/[^/]+$/);
    const { user, dialog, schedule, name, save } = await openWorkerEdit(
      'Göylərdən',
      'menecer@shoomla.az',
    );
    await user.selectOptions(schedule(), 'Ümumi qrafik (Tənzimləmələr)');
    await user.click(save());
    expect(
      await within(dialog).findByText(t('registry.catalog.workers.form.scheduleForbidden')),
    ).toBeInTheDocument();
    await waitFor(() => expect(answers[0]?.json).not.toBeNull());
    expect(answers[0]!.status).toBe(403);
    expect((answers[0]!.json as { error: { code: string; rule: string } }).error).toMatchObject({
      code: 'FORBIDDEN_SCOPE',
      rule: '3.10.5-pay-schedule',
    });
    await user.selectOptions(schedule(), 'Hər N gündən bir');
    await user.clear(name());
    await user.type(name(), 'Göylərdən 2');
    await user.click(save());
    expect(
      await screen.findByText(t('registry.toast.updated', { name: 'Göylərdən 2' })),
    ).toBeInTheDocument();
    expect(answers.at(-1)!.status).toBe(200);
  });

  test('B4-19: a first day 400 days ago is 422 rule 3.10.5-pay-schedule: the field error under the first day', async () => {
    const { user, dialog, name, rate, schedule, everyDays, startDate, save } =
      await openWorkerCreate();
    const old = new Date(Date.parse(`${todayIso()}T00:00:00Z`) - 400 * 86_400_000)
      .toISOString()
      .slice(0, 10);
    await user.type(name(), 'Köhnə gün');
    await user.type(rate(), '25');
    await user.selectOptions(schedule(), 'Hər N gündən bir');
    await user.type(everyDays(), '7');
    await user.clear(startDate());
    await user.type(startDate(), old);
    await user.click(save());
    expect(
      await within(dialog).findByText(t('registry.catalog.workers.form.startDateRange')),
    ).toBeInTheDocument();
    expect(WORKER_CATEGORIES.some((row) => row.name === 'Köhnə gün')).toBe(false);
  });

  test('B4-20: DELETE sends ?farmId; an open wage balance is still 422 3.10.5-balance; a free category answers 200 with the row', async () => {
    const rows = (await send('sahib@shoomla.az', 'GET', '/worker-categories?farmId=f1&limit=100'))
      .data as { id: string; balance?: number | null }[];
    const owed = rows.find((row) => (row.balance ?? 0) !== 0)!;
    const refused = await send(
      'sahib@shoomla.az',
      'DELETE',
      `/worker-categories/${owed.id}?farmId=f1`,
    );
    expect([refused.status, refused.error?.rule]).toEqual([422, '3.10.5-balance']);
    const answers = recordAnswers('DELETE', /\/v1\/worker-categories\/[^/]+$/);
    const { user, table } = await openWorkers();
    await user.click(
      within(rowOf(table, 'Yığım fəhləsi')).getByRole('button', { name: 'Yığım fəhləsi' }),
    );
    const detail = await screen.findByRole('dialog', { name: 'Yığım fəhləsi' });
    await user.click(within(detail).getByRole('button', { name: 'Sil' }));
    const confirm = await screen.findByRole('dialog', { name: 'Silinsin?' });
    await user.click(within(confirm).getByRole('button', { name: t('common.actions.delete') }));
    expect(await screen.findByText('Yığım fəhləsi silindi')).toBeInTheDocument();
    await waitFor(() => expect(answers[0]?.json).not.toBeNull());
    expect(queryOf(answers[0]!.url)).toEqual({ farmId: 'f1' });
    expect([
      answers[0]!.status,
      (answers[0]!.json as { data: { payType: string } }).data.payType,
    ]).toEqual([200, 'DAILY']);
  });
});
