// Fix slice FX3a (docs/inventory/drafts/fx3a-role-editor-contract.md, rows FX3a-1 .. FX3a-27): the role editor works
// against today's backend (`main` cdf4568, docs/backend/main-2026-11/bx1-a-core.md C2 .. C4, C9, C10) without dropping
// the per-farm model (owner rule «frontend logic first», Q458 b; BR-10a .. BR-10d). The shape of `GET /v1/roles` decides:
// the organisation rows `{role, customRole, permissions}` are written through `PUT /v1/roles/{role}/permissions` /
// `PUT /v1/custom-roles/{id}/permissions` `{cells}`; the per-farm rows keep RE1 .. RE4. The mock answers the organisation
// shape while FX1's switch `shoomla.mock.meShape` is `backend`. Created roles come from `GET /v1/roles` (no
// `GET /v1/custom-roles`); a created role goes out with base `VIEWER` (Q588 a).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { ME_SHAPE_KEY } from '@/mocks/backendMe';
import { contractDrift } from '@/mocks/contractDrift';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import az from '@/shared/i18n/locales/az.json';
import en from '@/shared/i18n/locales/en.json';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const usersPath = ROUTES.registryTab('users');
const MATRIX = 'Rol – icazə matrisi';
const EDIT = 'Rolun icazələrini redaktə et';
const SAHIB = 'sahib@shoomla.az';
const NAV = [
  'İdarə paneli',
  'Bağlar & Torpaq',
  'Əkmələr & Mövsümlər',
  'Sahə işləri',
  'Materiallar & Anbar',
  'Maliyyə',
  'Aqronomluq',
  'Suvarma & Göllər',
  'Texnika',
  'Reyestr',
  'Xəbərdarlıqlar',
  'Audit jurnalı',
];
const SAVED = 'Yadda saxlanıldı';
const NEEDS_FINANCE = 'Əvvəlcə «Maliyyə» modulunu açın — bu icazə onsuz işləmir.';
const GRANT = 'Bu icazə bu rola bu səviyyədə verilə bilməz.';
const ALL_FARMS_ONLY = 'Rolları yalnız bütün bağları əhatə edən Sahib dəyişə bilər.';
const LIMIT = 'Yaradılmış rolların sayı həddə çatıb — yeni rol üçün birini silin.';
const USED_BARE =
  'Bu rolda istifadəçi var — rol silinə bilməz (əvvəl istifadəçilərin rolunu dəyişin).';
const PERMISSIONS_PATH = /\/v1\/(roles|custom-roles)\/[^/]+\/permissions$/;

type Json = { data?: unknown; error?: { code?: string; rule?: string; details?: unknown } };
type OrgRow = {
  role: string;
  customRole: { id: string; name: string } | null;
  permissions: { subject: string; level: string | null; levels: string[]; actions: string[] }[];
};
type User = { id: string; name: string; updatedAt: string };

const backendShape = () => sessionStorage.setItem(ME_SHAPE_KEY, 'backend');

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

/** A created role of the Sahib's organisation, as the app creates it (base `VIEWER`, Q588 a); its id. */
async function createRole(name: string) {
  const answer = await send(SAHIB, 'POST', '/custom-roles', {
    clientUuid: crypto.randomUUID(),
    name,
    baseRole: 'VIEWER',
  });
  expect(answer.status).toBe(201);
  return (answer.data as OrgRow).customRole!.id;
}

/** Gives the organisation's user `name` the created role `id` (FX2: base `role` + `customRoleId`). */
async function giveRole(name: string, id: string) {
  const { data } = await send(SAHIB, 'GET', '/users?page=1&limit=100');
  const user = (data as User[]).find((item) => item.name === name)!;
  const answer = await send(SAHIB, 'PATCH', `/users/${user.id}`, {
    updatedAt: user.updatedAt,
    role: 'VIEWER',
    customRoleId: id,
  });
  expect(answer.status).toBe(200);
}

/** Every role-cell PUT `{path, body}` from now to the end of the test. */
function cellWrites() {
  const bodies: { path: string; body: unknown }[] = [];
  const on = ({ request }: { request: Request }) => {
    const { pathname } = new URL(request.url);
    if (request.method === 'PUT' && PERMISSIONS_PATH.test(pathname))
      void request
        .clone()
        .json()
        .then((body: unknown) => bodies.push({ path: pathname, body }));
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return bodies;
}

/** Every `POST /v1/custom-roles` body from now to the end of the test. */
function createBodies() {
  const bodies: Record<string, unknown>[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === 'POST' && new URL(request.url).pathname.endsWith('/v1/custom-roles'))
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

async function openMatrix(email = SAHIB, farm = 'f1') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(email);
  const app = renderApp(usersPath);
  const table = await screen.findByRole('table', { name: MATRIX });
  return { ...app, table };
}

async function openRole(label: string, email = SAHIB, farm = 'f1') {
  const app = await openMatrix(email, farm);
  await waitFor(() =>
    expect(within(app.table).getByRole('button', { name: `${EDIT}: ${label}` })).toBeTruthy(),
  );
  await app.user.click(within(app.table).getByRole('button', { name: `${EDIT}: ${label}` }));
  const dialog = await screen.findByRole('dialog', { name: `Rol icazələri — ${label}` });
  return { ...app, dialog };
}

const segment = (dialog: HTMLElement, module: string) =>
  within(dialog).getByRole('group', { name: module });
const offered = (dialog: HTMLElement, module: string) =>
  within(segment(dialog, module))
    .getAllByRole('button')
    .map((button) => button.textContent);
const option = (dialog: HTMLElement, module: string, level: string) =>
  within(segment(dialog, module)).getByRole<HTMLButtonElement>('button', {
    name: `${module}: ${level}`,
  });
const pressed = (dialog: HTMLElement, module: string) =>
  within(segment(dialog, module))
    .getAllByRole('button')
    .filter((button) => button.getAttribute('aria-pressed') === 'true')
    .map((button) => button.textContent);
const toggle = (dialog: HTMLElement, module: string, label: string) =>
  within(dialog).getByRole<HTMLButtonElement>('switch', { name: `${module}: ${label}` });
const checked = (element: HTMLElement) => element.getAttribute('aria-checked') === 'true';
const headers = (table: HTMLElement) =>
  within(table)
    .getAllByRole('columnheader', { hidden: true })
    .map((cell) => cell.textContent);
/** The marks of one column (the module column is not a cell). */
const column = (table: HTMLElement, index: number) =>
  within(table)
    .getAllByRole('row', { hidden: true })
    .slice(1)
    .map((row) => within(row).getAllByRole('cell', { hidden: true })[index]!.textContent);

describe('FX3a organisation shape: the matrix (FX3a-1 .. FX3a-3)', () => {
  test('FX3a-1: the backend rows show as the matrix: Operator Sahə işləri ✓, Materiallar ◐, Suvarma ✓, the rest ·', async () => {
    backendShape();
    const { table } = await openMatrix();
    expect(headers(table).slice(1, 7)).toEqual([
      'Sahib',
      'Operator',
      'Aqronom',
      'Baxış',
      'Mühasib',
      'Menecer',
    ]);
    expect(column(table, 1)).toEqual(['·', '·', '·', '✓', '◐', '·', '·', '✓', '·', '·', '·', '·']);
  });

  test('FX3a-2: a created role is a column named by the row’s `customRole`, after the system ones', async () => {
    backendShape();
    await createRole('QA Rol');
    const { table } = await openMatrix();
    await waitFor(() => expect(headers(table).at(-1)).toContain('QA Rol'));
    // Created over VIEWER, it starts at VIEWER's code default (backend; Q482 a asked as BR-10b).
    expect(column(table, 6)).toEqual(Array.from({ length: 12 }, () => '◐'));
  });

  test('FX3a-3, FX3a-24: no `GET /v1/custom-roles`; the users table and the user form name a created role from `GET /v1/roles`', async () => {
    const lists = recordRequests('GET', /\/v1\/custom-roles$/);
    const id = await createRole('QA Rol');
    await giveRole('Nigar Həsənova', id);
    const { user } = await openMatrix();
    const users = await screen.findByRole('table', { name: 'İstifadəçilər' });
    await waitFor(() =>
      expect(within(users).getByText('Nigar Həsənova').closest('tr')!.textContent).toContain(
        'QA Rol',
      ),
    );
    await user.click(screen.getByRole('button', { name: 'Yeni istifadəçi' }));
    const form = await screen.findByRole('dialog', { name: 'Yeni istifadəçi' });
    // No orchard on open (BG1b G-19, Q354 b): «Bütün bağlar» gives the one role select.
    await user.click(within(form).getByRole('checkbox', { name: 'Bütün bağlar' }));
    await waitFor(() =>
      expect(
        [...within(form).getByLabelText<HTMLSelectElement>(/^Rol/).options].map(
          (item) => item.textContent,
        ),
      ).toContain('QA Rol'),
    );
    expect(lists).toEqual([]);
  });
});

describe('FX3a organisation shape: the role modal (FX3a-5 .. FX3a-15)', () => {
  test('FX3a-5: each module offers only its cell’s `levels`: İdarə paneli, Xəbərdarlıqlar, Audit jurnalı two', async () => {
    backendShape();
    const { dialog } = await openRole('Operator');
    for (const module of NAV)
      expect(offered(dialog, module)).toEqual(
        ['İdarə paneli', 'Xəbərdarlıqlar', 'Audit jurnalı'].includes(module)
          ? ['Görmür', 'Baxır']
          : ['Görmür', 'Baxır', 'Tam'],
      );
  });

  test('FX3a-6: a pick is one `PUT /v1/roles/{role}/permissions` `{cells}` without `updatedAt`; Tam, the toast, the cell ✓', async () => {
    backendShape();
    const writes = cellWrites();
    const { dialog, user, table } = await openRole('Operator');
    await user.click(option(dialog, 'Aqronomluq', 'Tam'));
    expect(await screen.findByText(SAVED)).toBeTruthy();
    expect(writes).toEqual([
      {
        path: '/v1/roles/OPERATOR/permissions',
        body: { cells: [{ subject: 'agronomy', level: 'FULL' }] },
      },
    ]);
    await waitFor(() => expect(pressed(dialog, 'Aqronomluq')).toEqual(['Tam']));
    await waitFor(() => expect(column(table, 1)[NAV.indexOf('Aqronomluq')]).toBe('✓'));
  });

  test('FX3a-7: the level already shown sends nothing (a derived «Tam» too)', async () => {
    backendShape();
    const writes = cellWrites();
    const { dialog, user } = await openRole('Operator');
    expect(pressed(dialog, 'Sahə işləri')).toEqual(['Tam']);
    await user.click(option(dialog, 'Sahə işləri', 'Tam'));
    await user.click(option(dialog, 'Materiallar & Anbar', 'Baxır'));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(writes).toEqual([]);
  });

  test('FX3a-8: Materiallar Tam without Finance read: 422 4.3-money names Maliyyə; the segment stays Baxır', async () => {
    backendShape();
    const { dialog, user } = await openRole('Operator');
    await user.click(option(dialog, 'Materiallar & Anbar', 'Tam'));
    expect(await screen.findByText(NEEDS_FINANCE)).toBeTruthy();
    expect(pressed(dialog, 'Materiallar & Anbar')).toEqual(['Baxır']);
  });

  test('FX3a-9: only the toggles with a cell of their own: day rate under Sahə işləri, salary under Reyestr', async () => {
    backendShape();
    const { dialog } = await openRole('Operator');
    const names = within(dialog)
      .getAllByRole('switch')
      .map((element) => element.getAttribute('aria-label'));
    expect(names).toEqual([
      'Sahə işləri: Günlük haqqı dəyişə bilər',
      'Reyestr: Maaşı dəyişə bilər',
    ]);
    for (const element of within(dialog).getAllByRole('switch'))
      expect(checked(element)).toBe(false);
  });

  test('FX3a-10: the salary toggle without Finance read: 422 4.3-parent names Maliyyə; the switch stays off', async () => {
    backendShape();
    const { dialog, user } = await openRole('Operator');
    await user.click(toggle(dialog, 'Reyestr', 'Maaşı dəyişə bilər'));
    expect(await screen.findByText(NEEDS_FINANCE)).toBeTruthy();
    expect(checked(toggle(dialog, 'Reyestr', 'Maaşı dəyişə bilər'))).toBe(false);
  });

  test('FX3a-11, FX3a-12: the day rate on; Sahə işləri to Baxır sends the toggle off in the same PUT (Q484 a)', async () => {
    backendShape();
    const writes = cellWrites();
    const { dialog, user } = await openRole('Operator');
    await user.click(toggle(dialog, 'Sahə işləri', 'Günlük haqqı dəyişə bilər'));
    await waitFor(() =>
      expect(checked(toggle(dialog, 'Sahə işləri', 'Günlük haqqı dəyişə bilər'))).toBe(true),
    );
    await user.click(option(dialog, 'Sahə işləri', 'Baxır'));
    await waitFor(() => expect(pressed(dialog, 'Sahə işləri')).toEqual(['Baxır']));
    expect(writes.map((write) => write.body)).toEqual([
      { cells: [{ subject: 'field-work:wage-rates', level: 'FULL' }] },
      {
        cells: [
          { subject: 'field-work', level: 'VIEW' },
          { subject: 'field-work:wage-rates', level: 'NONE' },
        ],
      },
    ]);
    const rate = toggle(dialog, 'Sahə işləri', 'Günlük haqqı dəyişə bilər');
    expect(checked(rate)).toBe(false);
    expect(rate.disabled).toBe(true);
  });

  test('FX3a-13: a 422 4.3-grant shows its text; the segment unchanged', async () => {
    backendShape();
    server.use(
      http.put(`${v1}/roles/:role/permissions`, () =>
        HttpResponse.json(
          { error: { code: 'VALIDATION', message: 'x', rule: '4.3-grant' } },
          { status: 422 },
        ),
      ),
    );
    const { dialog, user } = await openRole('Operator');
    await user.click(option(dialog, 'Texnika', 'Baxır'));
    expect(await screen.findByText(GRANT)).toBeTruthy();
    expect(pressed(dialog, 'Texnika')).toEqual(['Görmür']);
  });

  // BG1b G-30 (the BG1a G-3 pattern): the backend refuses (403 rule 4.4), so no pencil is shown to that caller.
  test('FX3a-14: a Sahib who does not cover every farm gets no pencil on the organisation rows; the backend refuses', async () => {
    backendShape();
    const { table } = await openMatrix('sezon@shoomla.az', 'f4');
    await within(table).findByText('Operator');
    expect(within(table).queryByRole('button', { name: `${EDIT}: Operator` })).toBeNull();
    const refused = await send('sezon@shoomla.az', 'PUT', '/roles/OPERATOR/permissions', {
      cells: [{ subject: 'agronomy', level: 'FULL' }],
    });
    expect([refused.status, refused.error?.rule]).toEqual([403, '4.4']);
  });

  test('FX3a-15: a 500 shows the error toast; the segment at the server value', async () => {
    backendShape();
    server.use(
      http.put(`${v1}/roles/:role/permissions`, () =>
        HttpResponse.json({ error: { code: 'INTERNAL', message: 'x' } }, { status: 500 }),
      ),
    );
    const { dialog, user } = await openRole('Operator');
    await user.click(option(dialog, 'Texnika', 'Tam'));
    expect(await screen.findByText(t('common.errors.generic'))).toBeTruthy();
    expect(pressed(dialog, 'Texnika')).toEqual(['Görmür']);
  });

  // FINAL-2026-12 FF-a-3 (docs/inventory/drafts/ff-frontend-fixes.md FF-a3): a per-farm write needs that farm only, so
  // its 403 (a farm out of scope, the OWNER row) is the common «no access» text, not «needs every farm».
  test('FF-a-3: a 403 on a per-farm write shows the common text, not «needs every farm»', async () => {
    server.use(
      http.put(`${v1}/roles/:role/modules/:module`, () =>
        HttpResponse.json(
          { error: { code: 'FORBIDDEN_SCOPE', message: 'Farm out of scope' } },
          { status: 403 },
        ),
      ),
    );
    const { dialog, user } = await openRole('Operator');
    await user.click(option(dialog, 'Texnika', 'Tam'));
    expect(await screen.findByText(t('common.errors.forbidden'))).toBeTruthy();
    expect(screen.queryByText(ALL_FARMS_ONLY)).toBeNull();
  });
});

describe('FX3a created roles (FX3a-16 .. FX3a-22)', () => {
  async function createInForm(name: string, email = SAHIB, farm = 'f1') {
    const app = await openMatrix(email, farm);
    await app.user.click(screen.getByRole('button', { name: 'Yeni rol' }));
    const form = await screen.findByRole('dialog', { name: 'Yeni rol' });
    await app.user.type(within(form).getByLabelText(/^Rol adı/), name);
    await app.user.click(within(form).getByRole('button', { name: 'Əlavə et' }));
    return { ...app, form };
  }

  test('FX3a-16 (org): `{clientUuid, name, baseRole: VIEWER}`; 201; a new column of VIEWER’s defaults', async () => {
    backendShape();
    const bodies = createBodies();
    const { table } = await createInForm('QA Rol');
    expect(await screen.findByText(SAVED)).toBeTruthy();
    expect(bodies).toHaveLength(1);
    expect(Object.keys(bodies[0]!).sort()).toEqual(['baseRole', 'clientUuid', 'name']);
    expect(bodies[0]).toMatchObject({ name: 'QA Rol', baseRole: 'VIEWER' });
    await waitFor(() => expect(headers(table).at(-1)).toContain('QA Rol'));
    expect(screen.queryByRole('dialog', { name: 'Yeni rol' })).toBeNull();
  });

  test('FX3a-16 (farm), FF-a-1: no `baseRole` once the per-farm rows answer; the new column «·» everywhere (BR-10b)', async () => {
    const bodies = createBodies();
    const { table } = await createInForm('QA Rol');
    expect(await screen.findByText(SAVED)).toBeTruthy();
    expect(Object.keys(bodies[0]!).sort()).toEqual(['clientUuid', 'name']);
    expect(bodies[0]).toMatchObject({ name: 'QA Rol' });
    await waitFor(() => expect(headers(table).at(-1)).toContain('QA Rol'));
    expect(column(table, 6)).toEqual(Array.from({ length: 12 }, () => '·'));
  });

  test('FX3a-17: a name the organisation has: 422 3.10.5-unique under the field; the form stays', async () => {
    backendShape();
    await createRole('QA Rol');
    const { form } = await createInForm('qa rol');
    expect(await within(form).findByText('«qa rol» adlı rol artıq var.')).toBeTruthy();
    expect(screen.getByRole('dialog', { name: 'Yeni rol' })).toBeTruthy();
  });

  test('FX3a-18: the 21st role: 422 3.2.5-role-limit shows its text; the form stays', async () => {
    backendShape();
    for (let index = 1; index <= 20; index += 1) await createRole(`QA Rol ${index}`);
    await createInForm('QA Rol 21');
    expect(await screen.findByText(LIMIT)).toBeTruthy();
    expect(screen.getByRole('dialog', { name: 'Yeni rol' })).toBeTruthy();
  });

  // BG1b G-30: no «Yeni rol» for that caller; the backend's 403 stays.
  test('FX3a-19: a Sahib who does not cover every farm: no «Yeni rol»; the create is refused 403', async () => {
    backendShape();
    await openMatrix('sezon@shoomla.az', 'f4');
    expect(screen.queryByRole('button', { name: 'Yeni rol' })).toBeNull();
    const refused = await send('sezon@shoomla.az', 'POST', '/custom-roles', {
      clientUuid: crypto.randomUUID(),
      name: 'QA Rol',
      baseRole: 'VIEWER',
    });
    expect([refused.status, refused.error?.rule]).toEqual([403, '4.4']);
  });

  test('FX3a-20: org: «Rolu sil» on a created role, confirmed: one DELETE, the toast, the column gone', async () => {
    backendShape();
    const id = await createRole('QA Rol');
    const deletes = recordRequests('DELETE', /\/v1\/custom-roles\/[^/]+$/);
    const { dialog, user, table } = await openRole('QA Rol');
    await user.click(within(dialog).getByRole('button', { name: 'Rolu sil' }));
    const ask = await screen.findByRole('dialog', { name: '«QA Rol» rolu silinsin?' });
    await user.click(within(ask).getByRole('button', { name: 'Bəli, sil' }));
    expect(await screen.findByText('QA Rol rolu silindi')).toBeTruthy();
    expect(deletes.map((url) => new URL(url).pathname)).toEqual([`/v1/custom-roles/${id}`]);
    await waitFor(() => expect(headers(table).join()).not.toContain('QA Rol'));
  });

  test('FX3a-21: org: a used role still offers «Rolu sil»; the 422 3.2.5-role-used shows the prototype text without a number', async () => {
    backendShape();
    const id = await createRole('QA Rol');
    await giveRole('Nigar Həsənova', id);
    const { dialog, user } = await openRole('QA Rol');
    await user.click(within(dialog).getByRole('button', { name: 'Rolu sil' }));
    const ask = await screen.findByRole('dialog', { name: '«QA Rol» rolu silinsin?' });
    await user.click(within(ask).getByRole('button', { name: 'Bəli, sil' }));
    expect(await screen.findByText(USED_BARE)).toBeTruthy();
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: '«QA Rol» rolu silinsin?' })).toBeNull(),
    );
  });

  test('FX3a-22: farm: a used role shows the row’s count, no «Rolu sil»; the refusal carries the count', async () => {
    const lists = recordRequests('GET', /\/v1\/custom-roles$/);
    const id = await createRole('QA Rol');
    await giveRole('Nigar Həsənova', id);
    const { dialog } = await openRole('QA Rol');
    expect(
      within(dialog).getByText(
        'Bu rolda 1 istifadəçi var — rol silinə bilməz (əvvəl istifadəçilərin rolunu dəyişin).',
      ),
    ).toBeTruthy();
    expect(within(dialog).queryByRole('button', { name: 'Rolu sil' })).toBeNull();
    const refused = await send(SAHIB, 'DELETE', `/custom-roles/${id}`);
    expect(refused.status).toBe(422);
    expect(refused.error?.rule).toBe('3.2.5-role-used');
    expect(refused.error?.details).toEqual({ userCount: 1 });
    expect(lists).toEqual([]);
  });
});

describe('FX3a mock: the backend’s organisation rules (FX3a-26)', () => {
  test('FX3a-26: OWNER 4.3-grant; a subject twice 422; an OWNER_ONLY cell 4.3-grant; null back to the default', async () => {
    const put = (role: string, cells: unknown) =>
      send(SAHIB, 'PUT', `/roles/${role}/permissions`, { cells });
    expect((await put('OWNER', [{ subject: 'agronomy', level: 'VIEW' }])).error?.rule).toBe(
      '4.3-grant',
    );
    const twice = await put('OPERATOR', [
      { subject: 'agronomy', level: 'VIEW' },
      { subject: 'agronomy', level: 'FULL' },
    ]);
    expect(twice.status).toBe(422);
    expect(
      (await put('OPERATOR', [{ subject: 'settings:period-lock', level: 'FULL' }])).error?.rule,
    ).toBe('4.3-grant');
    expect((await put('OPERATOR', [{ subject: 'dashboard', level: 'FULL' }])).error?.rule).toBe(
      '4.3-grant',
    );
    const raised = await put('OPERATOR', [{ subject: 'agronomy', level: 'FULL' }]);
    const cellOf = (row: unknown) =>
      (row as OrgRow).permissions.find((cell) => cell.subject === 'agronomy')!;
    expect(cellOf(raised.data).level).toBe('FULL');
    const back = await put('OPERATOR', [{ subject: 'agronomy', level: null }]);
    expect(cellOf(back.data)).toMatchObject({ level: 'NONE', actions: [] });
    const list = await send(SAHIB, 'GET', '/roles');
    expect((list.data as OrgRow[]).map((row) => row.role)).toEqual([
      'OWNER',
      'ACCOUNTANT',
      'MANAGER',
      'AGRONOMIST',
      'OPERATOR',
      'VIEWER',
    ]);
  });
});

describe('FX3a texts and drift (FX3a-27)', () => {
  test('FX3a-27: the new texts in az and en', () => {
    expect(az.registry.roles.usedNoteBare).toBe(USED_BARE);
    expect(az.registry.roles.errors).toEqual({
      grant: GRANT,
      needs: 'Əvvəlcə «{{module}}» modulunu açın — bu icazə onsuz işləmir.',
      // Owner rule Q611 (OA4).
      moneyOff:
        'Bu rol pul məbləğlərini görmür, ona görə Maliyyəni aça bilməz. Əvvəlcə «Pul məbləğlərini görür» düyməsini açın.',
      limit: LIMIT,
      allFarms: ALL_FARMS_ONLY,
    });
    expect(Object.keys(en.registry.roles.errors).sort()).toEqual(
      ['allFarms', 'grant', 'limit', 'moneyOff', 'needs'].sort(),
    );
    expect(en.registry.roles.usedNoteBare).toBeTruthy();
  });

  test('the list read `GET /v1/custom-roles` is no longer drift', () => {
    expect(contractDrift.filter((entry) => entry.op === 'GET /v1/custom-roles')).toEqual([]);
  });
});
