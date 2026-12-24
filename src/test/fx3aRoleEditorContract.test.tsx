// Fix slice FX3a (docs/inventory/drafts/fx3a-role-editor-contract.md): the role editor on the backend contract. The
// created roles come from `GET /v1/roles` (no `GET /v1/custom-roles`); a cell is written per farm (BR-10a, BR-10c); a
// created role starts at «Görmür» (BR-10b); a used role's refusal carries the count (BR-10d).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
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
const SAVED = 'Yadda saxlanıldı';
const ALL_FARMS_ONLY = 'Rolları yalnız bütün bağları əhatə edən Sahib dəyişə bilər.';
const LIMIT = 'Yaradılmış rolların sayı həddə çatıb — yeni rol üçün birini silin.';
type Json = { data?: unknown; error?: { code?: string; rule?: string; details?: unknown } };
type OrgRow = {
  role: string;
  customRole: { id: string; name: string } | null;
  permissions: unknown[];
};
type User = { id: string; name: string; updatedAt: string };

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

/** A created role of the Sahib's organisation, as the app creates it; its id. */
async function createRole(name: string) {
  const answer = await send(SAHIB, 'POST', '/custom-roles', {
    clientUuid: crypto.randomUUID(),
    name,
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
const option = (dialog: HTMLElement, module: string, level: string) =>
  within(segment(dialog, module)).getByRole<HTMLButtonElement>('button', {
    name: `${module}: ${level}`,
  });
const pressed = (dialog: HTMLElement, module: string) =>
  within(segment(dialog, module))
    .getAllByRole('button')
    .filter((button) => button.getAttribute('aria-pressed') === 'true')
    .map((button) => button.textContent);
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

describe('FX3a the created roles’ names (FX3a-3, FX3a-24)', () => {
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

describe('FX3a the role modal', () => {
  // A cell write needs that farm only (role.service.ts), unlike a created role's (FX3a-19).
  test('FX3a-14: a Sahib who does not cover every farm still edits the roles of a farm of theirs', async () => {
    const { table } = await openMatrix('sezon@shoomla.az', 'f4');
    expect(
      await within(table).findByRole('button', { name: `${EDIT}: Operator` }),
    ).toBeInTheDocument();
  });

  test('FX3a-15: a 500 shows the error toast; the segment at the server value', async () => {
    server.use(
      http.put(`${v1}/roles/:role/modules/:module`, () =>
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

  test('FX3a-16, FF-a-1: `{clientUuid, name}`, no `baseRole`; 201; the new column «·» everywhere (BR-10b)', async () => {
    const bodies = createBodies();
    const { table } = await createInForm('QA Rol');
    expect(await screen.findByText(SAVED)).toBeTruthy();
    expect(Object.keys(bodies[0]!).sort()).toEqual(['clientUuid', 'name']);
    expect(bodies[0]).toMatchObject({ name: 'QA Rol' });
    await waitFor(() => expect(headers(table).at(-1)).toContain('QA Rol'));
    expect(column(table, 6)).toEqual(Array.from({ length: 12 }, () => '·'));
  });

  test('FX3a-17: a name the organisation has: 422 3.10.5-unique under the field; the form stays', async () => {
    await createRole('QA Rol');
    const { form } = await createInForm('qa rol');
    expect(await within(form).findByText('«qa rol» adlı rol artıq var.')).toBeTruthy();
    expect(screen.getByRole('dialog', { name: 'Yeni rol' })).toBeTruthy();
  });

  test('FX3a-18: the 21st role: 422 3.2.5-role-limit shows its text; the form stays', async () => {
    for (let index = 1; index <= 20; index += 1) await createRole(`QA Rol ${index}`);
    await createInForm('QA Rol 21');
    expect(await screen.findByText(LIMIT)).toBeTruthy();
    expect(screen.getByRole('dialog', { name: 'Yeni rol' })).toBeTruthy();
  });

  // BG1b G-30: no «Yeni rol» for that caller; the backend's 403 stays.
  test('FX3a-19: a Sahib who does not cover every farm: no «Yeni rol»; the create is refused 403', async () => {
    await openMatrix('sezon@shoomla.az', 'f4');
    expect(screen.queryByRole('button', { name: 'Yeni rol' })).toBeNull();
    const refused = await send('sezon@shoomla.az', 'POST', '/custom-roles', {
      clientUuid: crypto.randomUUID(),
      name: 'QA Rol',
    });
    expect([refused.status, refused.error?.rule]).toEqual([403, '4.4']);
  });

  test('FX3a-20: «Rolu sil» on a created role, confirmed: one DELETE, the toast, the column gone', async () => {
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

  test('FX3a-21: a role given to a user meanwhile: the 422 3.2.5-role-used shows its count, the ask closes', async () => {
    const id = await createRole('QA Rol');
    const { dialog, user } = await openRole('QA Rol');
    await giveRole('Nigar Həsənova', id);
    await user.click(within(dialog).getByRole('button', { name: 'Rolu sil' }));
    const ask = await screen.findByRole('dialog', { name: '«QA Rol» rolu silinsin?' });
    await user.click(within(ask).getByRole('button', { name: 'Bəli, sil' }));
    expect(
      (await screen.findAllByText(t('registry.roles.usedNote', { count: 1 }))).length,
    ).toBeGreaterThan(0);
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: '«QA Rol» rolu silinsin?' })).toBeNull(),
    );
  });

  test('FX3a-22: a used role shows the row’s count, no «Rolu sil»; the refusal carries the count', async () => {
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

describe('FX3a mock: `GET /v1/roles` without a farm (`RoleResponseDTO`)', () => {
  test('FX3a-26: the six roles, then a created one over its base role; `permissions` always empty', async () => {
    const id = await createRole('QA Rol');
    const list = (await send(SAHIB, 'GET', '/roles')).data as OrgRow[];
    expect(list.map((row) => row.role)).toEqual([
      'OWNER',
      'ACCOUNTANT',
      'MANAGER',
      'AGRONOMIST',
      'OPERATOR',
      'VIEWER',
      'VIEWER',
    ]);
    expect(list.at(-1)!.customRole).toMatchObject({ id, name: 'QA Rol' });
    expect(list.every((row) => row.permissions.length === 0)).toBe(true);
  });
});

describe('FX3a texts (FX3a-27)', () => {
  test('FX3a-27: the new texts in az and en', () => {
    expect(az.registry.roles.errors).toEqual({
      // Owner rule Q611 (OA4).
      moneyOff:
        'Bu rol pul məbləğlərini görmür, ona görə Maliyyəni aça bilməz. Əvvəlcə «Pul məbləğlərini görür» düyməsini açın.',
      limit: LIMIT,
      allFarms: ALL_FARMS_ONLY,
    });
    expect(Object.keys(en.registry.roles.errors).sort()).toEqual(
      ['allFarms', 'limit', 'moneyOff'].sort(),
    );
  });
});
