// Group RE (role editor, owner Q458 b, Müzakirə 2026-11-19 1a .. 1f), sub-slice RE4
// (docs/inventory/drafts/registry-role-editor-re.md «RE4 - per-farm matrix, «başqa bağdan köçür», role of a user per
// farm», rows RE4-1 .. RE4-18): a farm's matrix is its own (1b), «Başqa bağdan köçür» copies another farm's matrix
// (1e; `POST /v1/roles/copy` `{sourceFarmId, farmId}`, AN-311, pending BR-12), a user holds a role per farm (1b, owner
// Q486 a «Tövsiyəm»: «Bütün bağlar» one role, else a role per picked farm; `farmRoles` when they differ, AN-312, pending
// BR-11), the users table names the role of the header farm (Q487 a), the sign-in is refused only when the user's roles
// see no module on any of its farms, with the prototype text (P:16727-16732, Q490 a; AN-313). Not in the prototype
// (its matrix is organisation-wide and a user has one role, live L-4, P:16343): these rows follow the owner's answers.
// Row «RE3-toast»: the «Rolu sil» toast survives the refetch that unmounts the modal (RE3 live fix, no test then).
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useSessionStore } from '@/features/auth';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { contractDrift } from '@/mocks/contractDrift';
import { MOCK_PASSWORD, USERS } from '@/mocks/fixtures';
import { roleCopyAudit, roleMatrixOf, type MockRoleLevel } from '@/mocks/roles';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, MODULES, ROUTES, type ModuleId } from '@/shared/config/routes';
import az from '@/shared/i18n/locales/az.json';
import en from '@/shared/i18n/locales/en.json';
import { renderApp, signInAs } from './renderApp';
import { holdRequests, recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const usersPath = ROUTES.registryTab('users');
const MATRIX = 'Rol – icazə matrisi';
const EDIT = 'Rolun icazələrini redaktə et';
const COPY = 'Başqa bağdan köçür';
const COPY_PATH = /\/v1\/roles\/copy$/;
const ALL_FARMS = 'all';

type Json = { data?: unknown; error?: { code?: string; rule?: string; details?: unknown } };
type User = {
  id: string;
  name: string;
  updatedAt: string;
  role: string;
  farmRoles?: { farmId: string; role: string }[];
};

async function send(email: string, method: string, path: string, body?: unknown) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      'Content-Type': 'application/json',
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  const json = (text ? JSON.parse(text) : {}) as Json;
  return { status: response.status, data: json.data, error: json.error };
}

async function login(email: string) {
  const response = await fetch(`${v1}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: MOCK_PASSWORD }),
  });
  const json = (await response.json()) as Json & { data?: { accessToken?: string } };
  return { status: response.status, error: json.error, token: json.data?.accessToken };
}

/** FX3a: the answer is the role's row (`RoleResponseDTO`); the created role is its `customRole`. */
const createRole = async (name: string) =>
  (
    (
      await send('sahib@shoomla.az', 'POST', '/custom-roles', {
        clientUuid: crypto.randomUUID(),
        name,
      })
    ).data as { customRole: { id: string; name: string } }
  ).customRole;

async function userNamed(name: string) {
  const { data } = await send('sahib@shoomla.az', 'GET', '/users?page=1&limit=100');
  return (data as User[]).find((item) => item.name === name)!;
}

/**
 * The Sahib edits a user through the users API; a created role in `role` goes as its base `role` + `customRoleId` (FX2,
 * backend cdf4568; the mock's base is Q588's default). The farm roles still name it by id (pending BR-11).
 */
async function patchUser(name: string, body: Record<string, unknown>) {
  const user = await userNamed(name);
  const role = body.role;
  return send('sahib@shoomla.az', 'PATCH', `/users/${user.id}`, {
    updatedAt: user.updatedAt,
    ...body,
    ...(typeof role === 'string' && role.startsWith('role-')
      ? { role: 'VIEWER', customRoleId: role }
      : {}),
  });
}

/** Arranges a farm's matrix directly in the mock store (what the Sahib's picks would leave). */
function setLevels(farmId: string, role: string, level: MockRoleLevel, only?: ModuleId[]) {
  const row = roleMatrixOf(farmId).find((item) => item.role === role)!;
  row.modules = Object.fromEntries(
    MODULES.map((module) => [module, !only || only.includes(module) ? level : row.modules[module]]),
  ) as typeof row.modules;
}

/** Every body of a request with this method whose path matches, from now to the end of the test. */
function bodiesOf(method: string, path: RegExp) {
  const bodies: Record<string, unknown>[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === method && path.test(new URL(request.url).pathname))
      void request
        .clone()
        .json()
        .then((body: Record<string, unknown>) => bodies.push(body));
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return bodies;
}

function openUsers(farm = 'f1', email = 'sahib@shoomla.az') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(email);
  const app = renderApp(usersPath);
  return app;
}

async function openMatrix(farm = 'f1', email = 'sahib@shoomla.az') {
  const app = openUsers(farm, email);
  const table = await screen.findByRole('table', { name: MATRIX });
  const card = screen.getByRole('heading', { name: MATRIX }).closest('section')!;
  return { ...app, table, card };
}

/** The cell of a column (role label) in a module row of the matrix. */
function cell(table: HTMLElement, label: string, module: string) {
  const headers = within(table)
    .getAllByRole('columnheader', { hidden: true })
    .map((header) => header.textContent);
  const index = headers.findIndex((text) => text === label);
  const row = within(table)
    .getAllByRole('row', { hidden: true })
    .find((tr) => within(tr).queryByRole('rowheader', { name: module, hidden: true }))!;
  // The module is the row header: the role columns are the cells after it.
  return within(row).getAllByRole('cell', { hidden: true })[index - 1]!;
}

async function openCopy() {
  const app = await openMatrix();
  await app.user.click(within(app.card).getByRole('button', { name: COPY }));
  const dialog = await screen.findByRole('dialog', { name: COPY });
  const source = within(dialog).getByLabelText<HTMLSelectElement>(/^Hansı bağdan\?/);
  const confirm = within(dialog).getByRole<HTMLButtonElement>('button', { name: 'Köçür' });
  return { ...app, dialog, source, confirm };
}

describe('RE4 a matrix per farm and «Başqa bağdan köçür» (RE4-1 .. RE4-8)', () => {
  test('RE4-1: Operator · Texnika Tam on Quba leaves Şamaxı at «·»; back on Quba it is ✓', async () => {
    const { table, user } = await openMatrix();
    await user.click(within(table).getByRole('button', { name: `${EDIT}: Operator` }));
    const dialog = await screen.findByRole('dialog', { name: 'Rol icazələri — Operator' });
    await user.click(within(dialog).getByRole('button', { name: 'Texnika: Tam' }));
    await screen.findByText('Yadda saxlanıldı');
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.close') }));
    await waitFor(() => expect(cell(table, 'Operator', 'Texnika').textContent).toBe('✓'));
    act(() => {
      useFarmScopeStore.setState({ selection: 'f2' });
    });
    const card = screen.getByRole('heading', { name: MATRIX }).closest('section')!;
    await waitFor(() => expect(within(card).getByText('Şamaxı Bağı')).toBeTruthy());
    await waitFor(() =>
      expect(
        cell(screen.getByRole('table', { name: MATRIX }), 'Operator', 'Texnika').textContent,
      ).toBe('·'),
    );
    act(() => {
      useFarmScopeStore.setState({ selection: 'f1' });
    });
    await waitFor(() =>
      expect(
        cell(screen.getByRole('table', { name: MATRIX }), 'Operator', 'Texnika').textContent,
      ).toBe('✓'),
    );
  });

  test('RE4-2: «Bütün bağlar»: the note, no matrix; «Başqa bağdan köçür» shown disabled', async () => {
    openUsers(ALL_FARMS);
    expect(await screen.findByText(t('registry.roles.pickFarm'))).toBeTruthy();
    expect(screen.queryByRole('table', { name: MATRIX })).toBeNull();
    expect(screen.getByRole<HTMLButtonElement>('button', { name: COPY }).disabled).toBe(true);
  });

  test('RE4-3: the dialog: «Hansı bağdan?» lists the other active farms, «Köçür» waits for a pick, the text names both farms; «Ləğv et» sends nothing', async () => {
    const posts = recordRequests('POST', COPY_PATH);
    const { dialog, source, confirm, user } = await openCopy();
    expect([...source.options].map((option) => option.textContent)).toEqual([
      t('registry.roles.copyPick'),
      'Şamaxı Bağı',
    ]);
    expect(confirm.disabled).toBe(true);
    await user.selectOptions(source, 'f2');
    expect(confirm.disabled).toBe(false);
    expect(
      within(dialog).getByText(
        'Şamaxı Bağı bağının bütün rol icazələri Quba Bağı bağına köçürülür; Quba Bağı bağındakı indiki icazələr əvəz olunur.',
      ),
    ).toBeTruthy();
    await user.click(within(dialog).getByRole('button', { name: 'Ləğv et' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: COPY })).toBeNull());
    expect(posts).toEqual([]);
  });

  test('RE4-4: an organisation with one farm has no «Başqa bağdan köçür»', async () => {
    const { card } = await openMatrix('f3', 'yeni@shoomla.az');
    expect(within(card).queryByRole('button', { name: COPY })).toBeNull();
  });

  test('RE4-5: «Köçür» sends one POST {sourceFarmId, farmId}; busy; the matrix = the source farm’s; the toast; the audit', async () => {
    setLevels('f2', 'OPERATOR', 'FULL', ['machinery']);
    const source = roleMatrixOf('f2').find((row) => row.role === 'OPERATOR')!;
    source.toggles = source.toggles.map((toggle) =>
      toggle.key === 'SET_DAY_RATE' ? { ...toggle, on: true } : toggle,
    );
    const bodies = bodiesOf('POST', COPY_PATH);
    const { dialog, source: select, confirm, table, user } = await openCopy();
    expect(cell(table, 'Operator', 'Texnika').textContent).toBe('·');
    await user.selectOptions(select, 'f2');
    const release = holdRequests('post', '/v1/roles/copy');
    fireEvent.click(confirm);
    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0]).toEqual({ sourceFarmId: 'f2', farmId: 'f1' });
    expect(confirm.getAttribute('aria-busy')).toBe('true');
    expect(
      within(dialog).getByRole<HTMLButtonElement>('button', { name: 'Ləğv et' }).disabled,
    ).toBe(true);
    release();
    expect(await screen.findByText('Yadda saxlanıldı')).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('dialog', { name: COPY })).toBeNull());
    await waitFor(() => expect(cell(table, 'Operator', 'Texnika').textContent).toBe('✓'));
    const target = roleMatrixOf('f1');
    for (const row of roleMatrixOf('f2')) {
      const copied = target.find((item) => item.role === row.role)!;
      expect(copied.modules).toEqual(row.modules);
      expect(copied.toggles).toEqual(row.toggles);
    }
    expect(roleCopyAudit).toEqual([{ sourceFarmId: 'f2', farmId: 'f1' }]);
  });

  test('RE4-6: a double click on «Köçür» sends one request', async () => {
    const posts = recordRequests('POST', COPY_PATH);
    const { source, confirm, user } = await openCopy();
    await user.selectOptions(source, 'f2');
    await slowDoubleClick(confirm);
    await screen.findByText('Yadda saxlanıldı');
    expect(posts).toHaveLength(1);
  });

  test('RE4-7: a failed copy: the error toast, the dialog stays, the matrix unchanged', async () => {
    setLevels('f2', 'OPERATOR', 'FULL', ['machinery']);
    server.use(
      http.post(`${v1}/roles/copy`, () =>
        HttpResponse.json(
          { error: { code: 'INTERNAL', message: 'boom', requestId: 'r' } },
          { status: 500 },
        ),
      ),
    );
    const { source, confirm, table, user } = await openCopy();
    await user.selectOptions(source, 'f2');
    await user.click(confirm);
    expect(await screen.findByText(t('common.errors.generic'))).toBeTruthy();
    expect(screen.getByRole('dialog', { name: COPY })).toBeTruthy();
    await waitFor(() => expect(confirm.disabled).toBe(false));
    expect(cell(table, 'Operator', 'Texnika').textContent).toBe('·');
    expect(roleCopyAudit).toEqual([]);
  });

  test('RE4-8: a farm created in Bağlar & Torpaq starts with the default matrix and the created roles at «Görmür»', async () => {
    const role = await createRole('QA Rol');
    const farm = (
      await send('sahib@shoomla.az', 'POST', '/farms', {
        clientUuid: crypto.randomUUID(),
        name: 'QA Yeni Bağ',
      })
    ).data as { id: string };
    const { status, data } = await send('sahib@shoomla.az', 'GET', `/roles?farmId=${farm.id}`);
    expect(status).toBe(200);
    const rows = data as { role: string; modules: Record<string, string> }[];
    expect(rows.find((row) => row.role === 'OPERATOR')!.modules).toEqual(
      roleMatrixOf('f1').find((row) => row.role === 'OPERATOR')!.modules,
    );
    expect(
      Object.values(rows.find((row) => row.role === role.id)!.modules).every(
        (level) => level === 'NONE',
      ),
    ).toBe(true);
  });

  test('RE3-toast: «Rolu sil» keeps its toast when the role list answers after the matrix has dropped the modal', async () => {
    await createRole('QA Rol');
    const { table, user } = await openMatrix();
    await waitFor(() =>
      expect(within(table).getByRole('button', { name: `${EDIT}: QA Rol` })).toBeTruthy(),
    );
    await user.click(within(table).getByRole('button', { name: `${EDIT}: QA Rol` }));
    const dialog = await screen.findByRole('dialog', { name: 'Rol icazələri — QA Rol' });
    await user.click(within(dialog).getByRole('button', { name: 'Rolu sil' }));
    const confirm = await screen.findByRole('dialog', { name: '«QA Rol» rolu silinsin?' });
    // After the delete, the role list answers 400 ms late: the matrix refetch drops the role's row first and the
    // modal unmounts before the mutation settles (per-call `mutate` callbacks would never run). FX3a: the list is
    // `GET /v1/roles` without a farm.
    let deleted = false;
    server.use(
      http.delete(`${v1}/custom-roles/:id`, () => {
        deleted = true;
      }),
      http.get(`${v1}/roles`, async ({ request }) => {
        if (deleted && !new URL(request.url).searchParams.has('farmId'))
          await new Promise((resolve) => setTimeout(resolve, 400));
      }),
    );
    await user.click(within(confirm).getByRole('button', { name: 'Bəli, sil' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await screen.findByText('QA Rol rolu silindi')).toBeTruthy();
  });
});

describe('RE4 a role per farm in the user form and the users table (RE4-9 .. RE4-13)', () => {
  async function openNewUser() {
    const app = openUsers();
    await app.user.click(await screen.findByRole('button', { name: 'Yeni istifadəçi' }));
    const dialog = await screen.findByRole('dialog', { name: 'Yeni istifadəçi' });
    const save = within(dialog).getByRole<HTMLButtonElement>('button', { name: 'Əlavə et' });
    // The form opens with no orchard (BG1b G-19, Q354 b); these rows start from «Bütün bağlar» ticked by hand.
    await app.user.click(within(dialog).getByRole('checkbox', { name: 'Bütün bağlar' }));
    return { ...app, dialog, save };
  }
  const farmRole = (dialog: HTMLElement, farm: string) =>
    within(dialog).getByLabelText<HTMLSelectElement>(new RegExp(`^${farm} — rol`));

  test('RE4-9: «Bütün bağlar» one «Rol»; unticked a «Rol» per picked farm, each required; the body carries `farmRoles` when they differ', async () => {
    const bodies = bodiesOf('POST', /\/v1\/users$/);
    const { dialog, save, user } = await openNewUser();
    await user.type(within(dialog).getByLabelText(/^Ad Soyad/), 'QA Bağ Nəfər');
    await user.type(within(dialog).getByLabelText(/^E-poçt/), 'qa.bag@shoomla.az');
    expect(within(dialog).getAllByLabelText(/^Rol/)).toHaveLength(1);
    await user.click(within(dialog).getByRole('checkbox', { name: 'Bütün bağlar' }));
    expect(within(dialog).queryByLabelText(/^Rol/)).toBeNull();
    await user.click(within(dialog).getByRole('checkbox', { name: 'Quba Bağı' }));
    expect(farmRole(dialog, 'Quba Bağı').value).toBe('');
    expect(save.disabled).toBe(true);
    await user.selectOptions(farmRole(dialog, 'Quba Bağı'), 'MANAGER');
    expect(save.disabled).toBe(false);
    // A farm ticked later starts at the first farm's role (Q577 a); it can be changed.
    await user.click(within(dialog).getByRole('checkbox', { name: 'Şamaxı Bağı' }));
    expect(farmRole(dialog, 'Şamaxı Bağı').value).toBe('MANAGER');
    await user.selectOptions(farmRole(dialog, 'Şamaxı Bağı'), '');
    expect(save.disabled).toBe(true);
    await user.selectOptions(farmRole(dialog, 'Şamaxı Bağı'), 'VIEWER');
    expect(save.disabled).toBe(false);
    await user.click(save);
    await screen.findByText(/QA Bağ Nəfər/);
    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0]).toMatchObject({
      name: 'QA Bağ Nəfər',
      role: 'MANAGER',
      scope: { allFarms: false, farmIds: ['f1', 'f2'] },
      farmRoles: [
        { farmId: 'f1', role: 'MANAGER' },
        { farmId: 'f2', role: 'VIEWER' },
      ],
    });
    expect(Object.keys(bodies[0]!).sort()).toEqual([
      'clientUuid',
      'email',
      'farmRoles',
      'name',
      'role',
      'scope',
    ]);
  });

  test('RE4-9: a role picked before unticking goes to each farm ticked after; one role on every farm sends no `farmRoles`', async () => {
    const bodies = bodiesOf('POST', /\/v1\/users$/);
    const { dialog, save, user } = await openNewUser();
    await user.type(within(dialog).getByLabelText(/^Ad Soyad/), 'QA Bir Rol');
    await user.type(within(dialog).getByLabelText(/^E-poçt/), 'qa.bir@shoomla.az');
    await user.selectOptions(within(dialog).getByLabelText(/^Rol/), 'AGRONOMIST');
    await user.click(within(dialog).getByRole('checkbox', { name: 'Bütün bağlar' }));
    await user.click(within(dialog).getByRole('checkbox', { name: 'Şamaxı Bağı' }));
    expect(farmRole(dialog, 'Şamaxı Bağı').value).toBe('AGRONOMIST');
    await user.click(save);
    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(Object.keys(bodies[0]!).sort()).toEqual([
      'clientUuid',
      'email',
      'name',
      'role',
      'scope',
    ]);
    expect(bodies[0]).toMatchObject({
      role: 'AGRONOMIST',
      scope: { allFarms: false, farmIds: ['f2'] },
    });
  });

  test('RE4-10: «Sahib» picked for a farm makes the user organisation-wide: «Bütün bağlar» ticked and locked, one «Rol» = Sahib', async () => {
    const { dialog, user } = await openNewUser();
    await user.click(within(dialog).getByRole('checkbox', { name: 'Bütün bağlar' }));
    await user.click(within(dialog).getByRole('checkbox', { name: 'Quba Bağı' }));
    await user.selectOptions(farmRole(dialog, 'Quba Bağı'), 'OWNER');
    const all = within(dialog).getByRole<HTMLInputElement>('checkbox', { name: 'Bütün bağlar' });
    expect(all.checked).toBe(true);
    expect(all.disabled).toBe(true);
    expect(within(dialog).getByLabelText<HTMLSelectElement>(/^Rol/).value).toBe('OWNER');
    expect(within(dialog).queryByRole('checkbox', { name: 'Quba Bağı' })).toBeNull();
  });

  test('RE4-11: edit: Quba «Menecer», Şamaxı «Baxış» → one PATCH with the farm roles and `updatedAt`; the toast; the table and the role counts read again', async () => {
    const patches = bodiesOf('PATCH', /\/v1\/users\/[^/]+$/);
    const before = await userNamed('Nigar Həsənova');
    const { user } = openUsers();
    const users = await screen.findByRole('table', { name: 'İstifadəçilər' });
    await user.click(within(users).getByRole('button', { name: 'Redaktə et: Nigar Həsənova' }));
    const form = await screen.findByRole('dialog', { name: 'Redaktə — istifadəçi' });
    await user.click(within(form).getByRole('checkbox', { name: 'Bütün bağlar' }));
    await user.click(within(form).getByRole('checkbox', { name: 'Quba Bağı' }));
    await user.click(within(form).getByRole('checkbox', { name: 'Şamaxı Bağı' }));
    expect(farmRole(form, 'Quba Bağı').value).toBe('VIEWER');
    await user.selectOptions(farmRole(form, 'Quba Bağı'), 'MANAGER');
    const listReads = recordRequests('GET', /\/v1\/users$/);
    // FX3a: the role counts are the rows of `GET /v1/roles`.
    const countReads = recordRequests('GET', /\/v1\/roles$/);
    await user.click(within(form).getByRole('button', { name: 'Yadda saxla' }));
    expect(await screen.findByText('Nigar Həsənova yeniləndi')).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(patches).toEqual([
      {
        updatedAt: before.updatedAt,
        name: 'Nigar Həsənova',
        role: 'MANAGER',
        scope: { allFarms: false, farmIds: ['f1', 'f2'] },
        farmRoles: [
          { farmId: 'f1', role: 'MANAGER' },
          { farmId: 'f2', role: 'VIEWER' },
        ],
      },
    ]);
    await waitFor(() => expect(listReads.length).toBeGreaterThan(0));
    await waitFor(() => expect(countReads.length).toBeGreaterThan(0));
    // The edit opens again with the farm roles.
    await user.click(within(users).getByRole('button', { name: 'Redaktə et: Nigar Həsənova' }));
    const again = await screen.findByRole('dialog', { name: 'Redaktə — istifadəçi' });
    expect(farmRole(again, 'Quba Bağı').value).toBe('MANAGER');
    expect(farmRole(again, 'Şamaxı Bağı').value).toBe('VIEWER');
  });

  test('RE4-12: «Rol» shows the role on the header farm; «Bütün bağlar» the per-farm list, one pill when all share a role', async () => {
    const answer = await patchUser('Nigar Həsənova', {
      role: 'MANAGER',
      scope: { allFarms: false, farmIds: ['f1', 'f2'] },
      farmRoles: [
        { farmId: 'f1', role: 'MANAGER' },
        { farmId: 'f2', role: 'VIEWER' },
      ],
    });
    expect(answer.status).toBe(200);
    const roleCell = (name: string) => {
      const users = screen.getByRole('table', { name: 'İstifadəçilər' });
      const row = within(users)
        .getAllByRole('row')
        .find((tr) => tr.textContent.includes(name))!;
      return within(row).getAllByRole('cell')[1]!;
    };
    openUsers('f1');
    await screen.findByRole('table', { name: 'İstifadəçilər' });
    await waitFor(() => expect(roleCell('Nigar Həsənova').textContent).toBe('Menecer'));
    act(() => {
      useFarmScopeStore.setState({ selection: 'f2' });
    });
    await waitFor(() => expect(roleCell('Nigar Həsənova').textContent).toBe('Baxış'));
    // Rəşad works on Quba only: no role on Şamaxı.
    expect(roleCell('Rəşad Hüseynov').textContent).toBe('—');
    act(() => {
      useFarmScopeStore.setState({ selection: ALL_FARMS });
    });
    await waitFor(() =>
      expect(
        within(roleCell('Nigar Həsənova'))
          .getAllByText(/·/)
          .map((pill) => pill.textContent),
      ).toEqual(['Menecer · Quba Bağı', 'Baxış · Şamaxı Bağı']),
    );
    expect(roleCell('Leyla Məmmədova').textContent).toBe('Mühasib');
    expect(roleCell('Rəşad Hüseynov').textContent).toBe('Operator');
  });

  test('RE4-13: a created role held on two farms by two users: the API total in the used note', async () => {
    const role = await createRole('QA Rol');
    expect(
      (
        await patchUser('Nigar Həsənova', {
          role: role.id,
          scope: { allFarms: false, farmIds: ['f1', 'f2'] },
          farmRoles: [
            { farmId: 'f1', role: role.id },
            { farmId: 'f2', role: 'VIEWER' },
          ],
        })
      ).status,
    ).toBe(200);
    expect(
      (
        await patchUser('Leyla Məmmədova', {
          role: 'ACCOUNTANT',
          scope: { allFarms: false, farmIds: ['f1', 'f2'] },
          farmRoles: [
            { farmId: 'f1', role: 'ACCOUNTANT' },
            { farmId: 'f2', role: role.id },
          ],
        })
      ).status,
    ).toBe(200);
    // FX3a: the count is on the role's per-farm row (Müzakirə 1d).
    const farm = await send('sahib@shoomla.az', 'GET', '/roles?farmId=f1');
    expect((farm.data as { role: string; userCount?: number }[]).at(-1)).toMatchObject({
      role: role.id,
      userCount: 2,
    });
    const { table, user } = await openMatrix();
    await waitFor(() =>
      expect(within(table).getByRole('button', { name: `${EDIT}: QA Rol` })).toBeTruthy(),
    );
    await user.click(within(table).getByRole('button', { name: `${EDIT}: QA Rol` }));
    const dialog = await screen.findByRole('dialog', { name: 'Rol icazələri — QA Rol' });
    expect(
      within(dialog).getByText(
        'Bu rolda 2 istifadəçi var — rol silinə bilməz (əvvəl istifadəçilərin rolunu dəyişin).',
      ),
    ).toBeTruthy();
    // Deleting is refused while a farm role holds it.
    const refused = await send('sahib@shoomla.az', 'DELETE', `/custom-roles/${role.id}`);
    expect([refused.status, refused.error?.rule]).toEqual([422, '3.2.5-role-used']);
  });
});

describe('RE4 sign-in by the farm roles (RE4-14, RE4-15)', () => {
  async function signInThroughForm(email: string) {
    const app = renderApp(ROUTES.login);
    const { user } = app;
    await user.type(await screen.findByLabelText(t('auth.email')), email);
    await user.type(screen.getByLabelText(t('auth.password')), MOCK_PASSWORD);
    await user.click(screen.getByRole('button', { name: t('auth.submit') }));
    return app;
  }

  test('RE4-14: the roles see no module on any farm: 403 rule role-no-module; the login shows the prototype text; no session', async () => {
    setLevels('f1', 'OPERATOR', 'NONE');
    const refused = await login('operator@shoomla.az');
    expect([refused.status, refused.error?.rule]).toEqual([403, 'role-no-module']);
    expect(refused.error?.details).toEqual({ roles: [{ role: 'OPERATOR', name: null }] });
    await signInThroughForm('operator@shoomla.az');
    const toast = await screen.findByText(
      '«Operator» roluna hələ heç bir modul icazəsi verilməyib — Sahib matrisdə açmalıdır.',
    );
    // P:7538 `_toastKind`: the prototype shows this text in a green toast (as AR-28).
    expect(toast.closest('[role="status"]')).not.toBeNull();
    expect(screen.queryByText(t('common.errors.generic'))).toBeNull();
    expect(useSessionStore.getState().accessToken).toBeNull();
  });

  test('RE4-14: a created role that sees nothing is refused with its name', async () => {
    const role = await createRole('QA Rol');
    await patchUser('Nigar Həsənova', { role: role.id });
    const refused = await login('baxis@shoomla.az');
    expect(refused.status).toBe(403);
    expect(refused.error?.details).toEqual({ roles: [{ role: role.id, name: 'QA Rol' }] });
    await signInThroughForm('baxis@shoomla.az');
    expect(
      await screen.findByText(
        '«QA Rol» roluna hələ heç bir modul icazəsi verilməyib — Sahib matrisdə açmalıdır.',
      ),
    ).toBeTruthy();
  });

  test('RE4-15: the role sees modules on Quba only: signed in; `/me` offers only Quba', async () => {
    setLevels('f2', 'AGRONOMIST', 'NONE');
    const answer = await login('aqronom@shoomla.az');
    expect(answer.status).toBe(200);
    const me = await send('aqronom@shoomla.az', 'GET', '/auth/me');
    expect((me.data as { farms: { name: string }[] }).farms.map((farm) => farm.name)).toEqual([
      'Quba Bağı',
    ]);
  });

  test('RE4-15: a created role with a module on Quba signs in; `/me` names the role (AN-313)', async () => {
    const role = await createRole('QA Rol');
    setLevels('f1', role.id, 'VIEW', ['fieldWork']);
    await patchUser('Nigar Həsənova', { role: role.id });
    expect((await login('baxis@shoomla.az')).status).toBe(200);
    const me = await send('baxis@shoomla.az', 'GET', '/auth/me');
    expect(me.status).toBe(200);
    expect(me.data).toMatchObject({ role: role.id, roleName: 'QA Rol' });
    expect((me.data as { farms: { id: string }[] }).farms.map((farm) => farm.id)).toEqual(['f1']);
    // RE5 (AN-314): its data calls follow its levels: the matrix stays the Sahib's (403), its field work reads pass.
    expect((await send('baxis@shoomla.az', 'GET', '/roles?farmId=f1')).status).toBe(403);
    expect(
      (await send('baxis@shoomla.az', 'GET', '/work-entries?farmId=f1&page=1&limit=20')).status,
    ).toBe(200);
    // RE5-6 replaces the app's own refusal: the role lands on its first visible module of Quba.
    const { router } = await signInThroughForm('baxis@shoomla.az');
    await waitFor(() => expect(router.state.location.pathname).toBe(MODULE_PATHS.fieldWork));
    expect(useSessionStore.getState().accessToken).not.toBeNull();
  });
});

describe('RE4 mock rules and contract (AN-311 .. AN-313; pending BR-11, BR-12)', () => {
  test('copy: the Sahib only; both farms held; not the same farm; levels and toggles of every role but the Sahib', async () => {
    const menecer = await send('menecer@shoomla.az', 'POST', '/roles/copy', {
      sourceFarmId: 'f2',
      farmId: 'f1',
    });
    expect(menecer.status).toBe(403);
    const same = await send('sahib@shoomla.az', 'POST', '/roles/copy', {
      sourceFarmId: 'f1',
      farmId: 'f1',
    });
    expect(same.status).toBe(422);
    const foreign = await send('sahib@shoomla.az', 'POST', '/roles/copy', {
      sourceFarmId: 'f4',
      farmId: 'f1',
    });
    expect(foreign.status).toBe(403);
    setLevels('f2', 'VIEWER', 'NONE');
    const before = roleMatrixOf('f1').find((row) => row.role === 'VIEWER')!.updatedAt;
    const done = await send('sahib@shoomla.az', 'POST', '/roles/copy', {
      sourceFarmId: 'f2',
      farmId: 'f1',
    });
    expect(done.status).toBe(200);
    const viewer = (done.data as { role: string; updatedAt: string; modules: object }[]).find(
      (row) => row.role === 'VIEWER',
    )!;
    expect(Object.values(viewer.modules).every((level) => level === 'NONE')).toBe(true);
    expect(viewer.updatedAt).not.toBe(before);
  });

  test('users: a farm role names a scope farm; never the Sahib per farm; an unknown role refused', async () => {
    const outside = await patchUser('Nigar Həsənova', {
      role: 'VIEWER',
      scope: { allFarms: false, farmIds: ['f1'] },
      farmRoles: [
        { farmId: 'f1', role: 'VIEWER' },
        { farmId: 'f2', role: 'MANAGER' },
      ],
    });
    expect(outside.status).toBe(422);
    const owner = await patchUser('Nigar Həsənova', {
      role: 'VIEWER',
      scope: { allFarms: false, farmIds: ['f1', 'f2'] },
      farmRoles: [
        { farmId: 'f1', role: 'OWNER' },
        { farmId: 'f2', role: 'VIEWER' },
      ],
    });
    expect(owner.status).toBe(422);
    const unknown = await patchUser('Nigar Həsənova', {
      role: 'VIEWER',
      scope: { allFarms: false, farmIds: ['f1', 'f2'] },
      farmRoles: [
        { farmId: 'f1', role: 'role-none' },
        { farmId: 'f2', role: 'VIEWER' },
      ],
    });
    expect(unknown.status).toBe(422);
    const allFarms = await patchUser('Nigar Həsənova', {
      role: 'VIEWER',
      scope: { allFarms: true },
      farmRoles: [{ farmId: 'f1', role: 'MANAGER' }],
    });
    expect(allFarms.status).toBe(422);
  });

  test('a user row carries `farmRoles` only when the roles differ; a role alone again drops them', async () => {
    await patchUser('Nigar Həsənova', {
      role: 'MANAGER',
      scope: { allFarms: false, farmIds: ['f1', 'f2'] },
      farmRoles: [
        { farmId: 'f1', role: 'MANAGER' },
        { farmId: 'f2', role: 'VIEWER' },
      ],
    });
    expect((await userNamed('Nigar Həsənova')).farmRoles).toEqual([
      { farmId: 'f1', role: 'MANAGER' },
      { farmId: 'f2', role: 'VIEWER' },
    ]);
    await patchUser('Nigar Həsənova', { role: 'VIEWER' });
    expect('farmRoles' in (await userNamed('Nigar Həsənova'))).toBe(false);
    expect('farmRoles' in (await userNamed('Leyla Məmmədova'))).toBe(false);
  });

  test('the frontend-only keys and route are listed as pending drift (BR-11, BR-12)', () => {
    const drift = contractDrift
      .filter(
        (entry) =>
          entry.op === 'POST /v1/roles/copy' ||
          ((entry.op === 'POST /v1/users' || entry.op === 'PATCH /v1/users/{id}') &&
            entry.key === 'farmRoles'),
      )
      .map((entry) => `${entry.op} ${entry.kind} ${entry.slice}`);
    expect(drift).toEqual([
      'POST /v1/roles/copy route pending',
      'POST /v1/users body pending',
      'PATCH /v1/users/{id} body pending',
    ]);
  });

  test('RE4-18: the new texts in az and en', () => {
    for (const key of ['copy', 'copyFrom', 'copyPick', 'copyText', 'copyConfirm']) {
      expect(az.registry.roles).toHaveProperty(key);
      expect(en.registry.roles).toHaveProperty(key);
    }
    expect(az.registry.users.form).toHaveProperty('farmRole');
    expect(en.registry.users.form).toHaveProperty('farmRole');
  });
});
