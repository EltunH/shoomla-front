// Group RE (role editor, owner Q458 b, Müzakirə 2026-11-19 1a .. 1f), sub-slice RE3
// (docs/inventory/drafts/registry-role-editor-re.md «RE3 - «Yeni rol» and «Rolu sil»», rows RE3-1 .. RE3-20): the
// Sahib creates a role (form `sysrole` P:16344, gate P:16430, duplicate P:16591, create P:16592) and deletes an unused
// one from its modal (P:4160-4175, P:10109-10120). The roles are the organisation's (owner Q482 a, «Tövsiyəm»): one
// list `GET /v1/custom-roles` with the API's user count, `POST /v1/custom-roles` `{clientUuid, name}`,
// `DELETE /v1/custom-roles/{id}` (AN-310; BR-10); a new role is a column of «·» on every farm. Only the roles
// the Sahib created can be deleted (Q485 c, «Tövsiyəm»); a role with users shows the count instead. The delete is
// confirmed in a ConfirmDialog (owner rule: destructive actions always confirm) with the prototype's texts.
// FX3a (backend cdf4568): the list is the rows of `GET /v1/roles` with `customRole`, the user count is the per-farm
// row's (`GET /v1/custom-roles` is gone); a create answers `RoleResponseDTO` and goes out with `baseRole` (Q588 a); a
// taken name is 422 `3.10.5-unique`, a used role 422 `3.2.5-role-used`.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { USERS } from '@/mocks/fixtures';
import { customRoleAudit, roleMatrixOf } from '@/mocks/roles';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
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
const ADD = 'Yeni rol';
const DELETE_ROLE = 'Rolu sil';
const SYSTEM_LABELS = ['Operator', 'Aqronom', 'Baxış', 'Mühasib', 'Menecer'];
const ROLES_PATH = /\/v1\/custom-roles$/;
const ROLE_PATH = /\/v1\/custom-roles\/[^/]+$/;

type Json = { data?: unknown; error?: { code?: string; rule?: string; details?: unknown } };
type CustomRole = { id: string; name: string };
type OrgRow = { role: string; customRole: CustomRole | null };
type User = { id: string; name: string; updatedAt: string; role: string };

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

/** FX3a: the answer is the role's row (`RoleResponseDTO`); the created role is its `customRole`. */
const createRole = async (name: string) =>
  (
    (
      await send('sahib@shoomla.az', 'POST', '/custom-roles', {
        clientUuid: crypto.randomUUID(),
        name,
      })
    ).data as OrgRow
  ).customRole!;

/**
 * Gives the Sahib organisation's user `name` the role `role` through the users API: a created role as its base `role` +
 * `customRoleId` (FX2, backend cdf4568; the mock's base is Q588's default).
 */
async function giveRole(name: string, role: string) {
  const { data } = await send('sahib@shoomla.az', 'GET', '/users?page=1&limit=100');
  const user = (data as User[]).find((item) => item.name === name)!;
  const answer = await send('sahib@shoomla.az', 'PATCH', `/users/${user.id}`, {
    updatedAt: user.updatedAt,
    ...(role.startsWith('role-') ? { role: 'VIEWER', customRoleId: role } : { role }),
  });
  expect(answer.status).toBe(200);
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

async function openUsers(farm = 'f1') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs('sahib@shoomla.az');
  const app = renderApp(usersPath);
  const table = await screen.findByRole('table', { name: MATRIX });
  return { ...app, table };
}

async function openForm() {
  const app = await openUsers();
  await app.user.click(screen.getByRole('button', { name: ADD }));
  const form = await screen.findByRole('dialog', { name: ADD });
  const field = within(form).getByLabelText<HTMLInputElement>(/^Rol adı/);
  const save = within(form).getByRole<HTMLButtonElement>('button', { name: 'Əlavə et' });
  return { ...app, form, field, save };
}

async function openRole(label: string) {
  const app = await openUsers();
  await waitFor(() =>
    expect(within(app.table).getByRole('button', { name: `${EDIT}: ${label}` })).toBeTruthy(),
  );
  await app.user.click(within(app.table).getByRole('button', { name: `${EDIT}: ${label}` }));
  const dialog = await screen.findByRole('dialog', { name: `Rol icazələri — ${label}` });
  return { ...app, dialog };
}

/** The column headers of the matrix (the module column first). */
const headers = (table: HTMLElement) =>
  within(table)
    .getAllByRole('columnheader', { hidden: true })
    .map((cell) => cell.textContent);
const columnOf = (table: HTMLElement, index: number) =>
  within(table)
    .getAllByRole('row', { hidden: true })
    .slice(1)
    .map((row) => within(row).getAllByRole('cell', { hidden: true })[index]!.textContent);

const roleOptions = (dialog: HTMLElement) =>
  [...within(dialog).getByLabelText<HTMLSelectElement>(/^Rol/).options].map(
    (option) => option.textContent,
  );

describe('RE3 «Yeni rol» form (RE3-1 .. RE3-9)', () => {
  test('RE3-1: «Yeni rol» enabled opens the form: «Rol adı *», the placeholder, max 60, «Əlavə et» + «Ləğv et», focus in the field, no catalogue note', async () => {
    // A mouse (owner Q96 b: a touch screen opens no keyboard).
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (media: string) => ({ matches: media === '(pointer: fine)', media }) as MediaQueryList,
    );
    const { form, field } = await openForm();
    // AGV gate OC G-2: the prototype's «məs. Mühasib» is a name OC7 refuses, so the example is a free name.
    expect(field.placeholder).toBe('məs. Anbardar');
    expect(field.maxLength).toBe(60);
    expect(within(form).getByText('*')).toBeTruthy();
    expect(within(form).getByRole('button', { name: 'Ləğv et' })).toBeTruthy();
    await waitFor(() => expect(document.activeElement).toBe(field));
    expect(form.textContent).not.toContain('Qeyd birbaşa Reyestrə');
  });

  test('RE3-2, RE3-3: «Əlavə et» needs two characters after trimming', async () => {
    const { field, save, user } = await openForm();
    for (const typed of ['', 'a', '  ', ' a ']) {
      await user.clear(field);
      if (typed) await user.type(field, typed);
      expect(save.disabled).toBe(true);
    }
    for (const typed of ['ab', ' ab ']) {
      await user.clear(field);
      await user.type(field, typed);
      expect(save.disabled).toBe(false);
    }
  });

  test('RE3-4: 60 character cap (owner Q589 a, OC7)', async () => {
    const { field } = await openForm();
    fireEvent.change(field, { target: { value: 'x'.repeat(60) } });
    expect(field.value).toHaveLength(60);
    expect(field.maxLength).toBe(60);
  });

  test('RE3-5: a folded duplicate of any role name is refused under the field; the form stays with the typed text', async () => {
    // A live custom role (AGV RE3-A): its folded duplicate is the backend's 422 `3.10.5-unique`, not a local refusal.
    await createRole('Bağban Köməkçisi');
    const audit = [...customRoleAudit];
    const posts = recordRequests('POST', ROLES_PATH);
    const { form, field, save, user } = await openForm();
    for (const typed of [
      'aqronom',
      'SAHIB',
      'Operator-(briqadir)',
      'mühasib',
      'BAGBAN kömekçisi',
    ]) {
      await user.clear(field);
      await user.type(field, typed);
      await user.click(save);
      expect(await within(form).findByText(`«${typed}» adlı rol artıq var.`)).toBeTruthy();
      expect(field.value).toBe(typed);
      expect(screen.getByRole('dialog', { name: ADD })).toBeTruthy();
    }
    // Owner Q589 a (OC7): system role names are refused locally before any POST; the custom one goes to the backend.
    expect(posts).toHaveLength(1);
    expect(customRoleAudit).toEqual(audit);
  });

  test('RE3-6: a valid name sends one POST with the trimmed name; busy; toast; closed; a new last column of «·» on every farm; the audit', async () => {
    const bodies = bodiesOf('POST', ROLES_PATH);
    const { field, save, table, user } = await openForm();
    await user.type(field, ' QA Rol ');
    const release = holdRequests('post', '/v1/custom-roles');
    fireEvent.click(save);
    await waitFor(() => expect(bodies).toHaveLength(1));
    // FF-a-1: the per-farm rows answer (BR-10a), so the create leaves `baseRole` out: «Görmür» (Q482 a, BR-10b); the
    // organisation shape of today's backend still gets Q588's default (fx3aRoleEditorContract FX3a-16 org).
    expect(Object.keys(bodies[0]!).sort()).toEqual(['clientUuid', 'name']);
    expect(bodies[0]!.name).toBe('QA Rol');
    expect(save.disabled).toBe(true);
    expect(save.getAttribute('aria-busy')).toBe('true');
    release();
    expect(await screen.findByText('Yadda saxlanıldı')).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('dialog', { name: ADD })).toBeNull());
    await waitFor(() => expect(headers(table).at(-1)).toContain('QA Rol'));
    // The module is the row header: the last column is cell n - 2.
    const column = headers(table).length - 2;
    expect(columnOf(table, column)).toEqual(Array.from({ length: 12 }, () => '·'));
    expect(within(table).getByRole('button', { name: `${EDIT}: QA Rol` })).toBeTruthy();
    // Q482 a: the role is the organisation's, «Görmür» on every farm.
    for (const farmId of ['f1', 'f2']) {
      const row = roleMatrixOf(farmId).at(-1)!;
      expect(Object.values(row.modules).every((level) => level === 'NONE')).toBe(true);
      expect(row.toggles.every((item) => !item.on)).toBe(true);
    }
    expect(customRoleAudit).toEqual([{ action: 'created', name: 'QA Rol' }]);
  });

  test('RE3-7: a double click and Enter twice create one role', async () => {
    const posts = recordRequests('POST', ROLES_PATH);
    const { field, save, user } = await openForm();
    await user.type(field, 'QA Bir');
    await slowDoubleClick(save);
    await screen.findByText('Yadda saxlanıldı');
    expect(posts).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: ADD }));
    const form = await screen.findByRole('dialog', { name: ADD });
    const again = within(form).getByLabelText(/^Rol adı/);
    await user.type(again, 'QA İki');
    fireEvent.keyDown(again, { key: 'Enter' });
    fireEvent.submit(again.closest('form')!);
    fireEvent.submit(again.closest('form')!);
    await waitFor(() => expect(posts).toHaveLength(2));
    await screen.findByRole('columnheader', { name: /QA İki/ });
    expect(customRoleAudit.map((item) => item.name)).toEqual(['QA Bir', 'QA İki']);
  });

  test('RE3-8: a failed create keeps the form and the name, shows the error, the button active again', async () => {
    server.use(
      http.post(`${v1}/custom-roles`, () =>
        HttpResponse.json(
          { error: { code: 'INTERNAL', message: 'boom', requestId: 'r' } },
          { status: 500 },
        ),
      ),
    );
    const { field, save, user } = await openForm();
    await user.type(field, 'QA Rol');
    await user.click(save);
    expect(await screen.findByText(t('common.errors.generic'))).toBeTruthy();
    expect(screen.getByRole('dialog', { name: ADD })).toBeTruthy();
    expect(field.value).toBe('QA Rol');
    await waitFor(() => expect(save.disabled).toBe(false));
  });

  test('RE3-9 (OB4, owner Q717 a; was «Escape keeps»): empty, Escape, an outside click and «Ləğv et» close it', async () => {
    const { user } = await openForm();
    const reopen = async () => {
      await user.click(screen.getByRole('button', { name: ADD }));
      return screen.findByRole('dialog', { name: ADD });
    };
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: ADD })).toBeNull());
    let form = await reopen();
    fireEvent.pointerDown(form.parentElement!);
    fireEvent.click(form.parentElement!);
    await waitFor(() => expect(screen.queryByRole('dialog', { name: ADD })).toBeNull());
    form = await reopen();
    await user.click(within(form).getByRole('button', { name: 'Ləğv et' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: ADD })).toBeNull());
  });
});

describe('RE3 the new role elsewhere (RE3-10 .. RE3-13)', () => {
  test('RE3-10: the user form offers the new role after the system roles, «Sahib» last', async () => {
    await createRole('QA Rol');
    const { user } = await openUsers();
    await user.click(screen.getByRole('button', { name: 'Yeni istifadəçi' }));
    const dialog = await screen.findByRole('dialog', { name: 'Yeni istifadəçi' });
    // No orchard on open (BG1b G-19, Q354 b): «Bütün bağlar» gives the one role select.
    await user.click(within(dialog).getByRole('checkbox', { name: 'Bütün bağlar' }));
    await waitFor(() => expect(roleOptions(dialog)).toContain('QA Rol'));
    expect(roleOptions(dialog).slice(1)).toEqual([...SYSTEM_LABELS, 'QA Rol', 'Sahib']);
  });

  test('RE3-11: the new role’s modal: every module «Görmür», every toggle off, «Rolu sil»', async () => {
    await createRole('QA Rol');
    const { dialog } = await openRole('QA Rol');
    const pressed = within(dialog)
      .getAllByRole('button', { name: /: (Görmür|Baxır|Tam)$/ })
      .filter((button) => button.getAttribute('aria-pressed') === 'true')
      .map((button) => button.getAttribute('aria-label')!.split(': ')[1]);
    expect(pressed).toEqual(Array.from({ length: 12 }, () => 'Görmür'));
    for (const element of within(dialog).getAllByRole('switch'))
      expect(element.getAttribute('aria-checked')).toBe('false');
    expect(within(dialog).getByRole('button', { name: DELETE_ROLE })).toBeTruthy();
  });

  test('RE3-12: the five system roles never show «Rolu sil» nor the used note (Q485 c)', async () => {
    const { table, user } = await openUsers();
    for (const label of SYSTEM_LABELS) {
      await user.click(within(table).getByRole('button', { name: `${EDIT}: ${label}` }));
      const dialog = await screen.findByRole('dialog', { name: `Rol icazələri — ${label}` });
      expect(within(dialog).queryByRole('button', { name: DELETE_ROLE })).toBeNull();
      expect(dialog.textContent).not.toContain('rol silinə bilməz');
      await user.click(within(dialog).getByRole('button', { name: t('common.actions.close') }));
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    }
  });

  test('RE3-13: a role with users shows the API count note, no «Rolu sil»; the users table names the role', async () => {
    const role = await createRole('QA Rol');
    await giveRole('Nigar Həsənova', role.id);
    await giveRole('Rəşad Hüseynov', role.id);
    const { dialog } = await openRole('QA Rol');
    expect(
      within(dialog).getByText(
        'Bu rolda 2 istifadəçi var — rol silinə bilməz (əvvəl istifadəçilərin rolunu dəyişin).',
      ),
    ).toBeTruthy();
    expect(within(dialog).queryByRole('button', { name: DELETE_ROLE })).toBeNull();
    const users = screen.getByRole('table', { name: 'İstifadəçilər', hidden: true });
    const nigar = within(users)
      .getAllByRole('row', { hidden: true })
      .find((tr) => tr.textContent.includes('Nigar Həsənova'))!;
    expect(nigar.textContent).toContain('QA Rol');
  });
});

describe('RE3 «Rolu sil» (RE3-14 .. RE3-19)', () => {
  async function askDelete() {
    const role = await createRole('QA Rol');
    const opened = await openRole('QA Rol');
    await opened.user.click(within(opened.dialog).getByRole('button', { name: DELETE_ROLE }));
    const confirm = await screen.findByRole('dialog', { name: '«QA Rol» rolu silinsin?' });
    return { ...opened, role, confirm };
  }

  test('RE3-14, RE3-15: «Rolu sil» asks «««QA Rol» rolu silinsin?» with «İmtina» / «Bəli, sil»; nothing sent; «İmtina» goes back', async () => {
    const deletes = recordRequests('DELETE', ROLE_PATH);
    const { confirm, dialog, user } = await askDelete();
    expect(within(confirm).getByRole('button', { name: 'Bəli, sil' })).toBeTruthy();
    await user.click(within(confirm).getByRole('button', { name: 'İmtina' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: '«QA Rol» rolu silinsin?' })).toBeNull(),
    );
    expect(within(dialog).getByRole('button', { name: DELETE_ROLE })).toBeTruthy();
    expect(deletes).toEqual([]);
  });

  test('RE3-16: «Bəli, sil» sends one DELETE; busy; toast; both dialogs closed; the column gone; gone from the user form; the audit', async () => {
    const deletes = recordRequests('DELETE', ROLE_PATH);
    const { confirm, role, table, user } = await askDelete();
    const yes = within(confirm).getByRole<HTMLButtonElement>('button', { name: 'Bəli, sil' });
    const release = holdRequests('delete', '/v1/custom-roles/:id');
    fireEvent.click(yes);
    await waitFor(() => expect(deletes).toHaveLength(1));
    expect(deletes[0]).toContain(`/v1/custom-roles/${role.id}`);
    expect(yes.getAttribute('aria-busy')).toBe('true');
    expect(
      within(confirm).getByRole<HTMLButtonElement>('button', { name: 'İmtina' }).disabled,
    ).toBe(true);
    release();
    expect(await screen.findByText('QA Rol rolu silindi')).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(headers(table).join()).not.toContain('QA Rol'));
    expect(roleMatrixOf('f2').some((row) => row.role === role.id)).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Yeni istifadəçi' }));
    const form = await screen.findByRole('dialog', { name: 'Yeni istifadəçi' });
    await user.click(within(form).getByRole('checkbox', { name: 'Bütün bağlar' }));
    expect(roleOptions(form)).not.toContain('QA Rol');
    expect(customRoleAudit).toEqual([
      { action: 'created', name: 'QA Rol' },
      { action: 'deleted', name: 'QA Rol' },
    ]);
  });

  test('RE3-17: a double click on «Bəli, sil» sends one request', async () => {
    const deletes = recordRequests('DELETE', ROLE_PATH);
    const { confirm } = await askDelete();
    await slowDoubleClick(within(confirm).getByRole('button', { name: 'Bəli, sil' }));
    await screen.findByText('QA Rol rolu silindi');
    expect(deletes).toHaveLength(1);
  });

  test('RE3-18: the role got a user meanwhile: the API refuses with the count, the ask closes, the note shows, the error toast', async () => {
    const { confirm, dialog, role, user } = await askDelete();
    await giveRole('Nigar Həsənova', role.id);
    await user.click(within(confirm).getByRole('button', { name: 'Bəli, sil' }));
    const note =
      'Bu rolda 1 istifadəçi var — rol silinə bilməz (əvvəl istifadəçilərin rolunu dəyişin).';
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: '«QA Rol» rolu silinsin?' })).toBeNull(),
    );
    expect(await within(dialog).findByText(note)).toBeTruthy();
    expect(within(dialog).queryByRole('button', { name: DELETE_ROLE })).toBeNull();
    expect(screen.getAllByText(note).length).toBeGreaterThan(1);
    expect(customRoleAudit.map((item) => item.action)).toEqual(['created']);
  });

  test('RE3-19: the role’s only user moved to another role in the user form: «Rolu sil» back', async () => {
    const role = await createRole('QA Rol');
    await giveRole('Nigar Həsənova', role.id);
    const { table, user } = await openUsers();
    const users = screen.getByRole('table', { name: 'İstifadəçilər' });
    await waitFor(() => expect(users.textContent).toContain('QA Rol'));
    await user.click(within(users).getByRole('button', { name: 'Redaktə et: Nigar Həsənova' }));
    const form = await screen.findByRole('dialog', { name: 'Redaktə — istifadəçi' });
    expect(within(form).getByLabelText<HTMLSelectElement>(/^Rol/).value).toBe(role.id);
    await user.selectOptions(within(form).getByLabelText(/^Rol/), 'VIEWER');
    await user.click(within(form).getByRole('button', { name: 'Yadda saxla' }));
    await screen.findByText('Nigar Həsənova yeniləndi');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await user.click(within(table).getByRole('button', { name: `${EDIT}: QA Rol` }));
    const dialog = await screen.findByRole('dialog', { name: 'Rol icazələri — QA Rol' });
    expect(await within(dialog).findByRole('button', { name: DELETE_ROLE })).toBeTruthy();
  });
});

describe('RE3 mock rules (AN-310; BR-10)', () => {
  test('the farm row carries the API user count; a new role answers 201 with its row; the Sahib only', async () => {
    const created = await send('sahib@shoomla.az', 'POST', '/custom-roles', {
      clientUuid: 'c-1',
      name: '  QA Rol ',
    });
    expect(created.status).toBe(201);
    const role = (created.data as OrgRow).customRole!;
    expect(role.name).toBe('QA Rol');
    const retry = await send('sahib@shoomla.az', 'POST', '/custom-roles', {
      clientUuid: 'c-1',
      name: 'QA Rol',
    });
    expect(retry.status).toBe(201);
    expect((retry.data as OrgRow).customRole!.id).toBe(role.id);
    await giveRole('Nigar Həsənova', role.id);
    // FX3a: the count is on the role's per-farm row (Müzakirə 1d); the list is `GET /v1/roles`.
    const farm = await send('sahib@shoomla.az', 'GET', '/roles?farmId=f1');
    expect((farm.data as { role: string; userCount?: number }[]).at(-1)).toMatchObject({
      role: role.id,
      userCount: 1,
    });
    const list = await send('sahib@shoomla.az', 'GET', '/roles');
    expect((list.data as OrgRow[]).flatMap((row) => row.customRole ?? [])).toMatchObject([
      { id: role.id, name: 'QA Rol' },
    ]);
    for (const email of ['menecer@shoomla.az', 'muhasib@shoomla.az']) {
      expect((await send(email, 'GET', '/roles')).status).toBe(403);
      expect(
        (await send(email, 'POST', '/custom-roles', { clientUuid: email, name: 'X Rol' })).status,
      ).toBe(403);
    }
    // Another organisation does not see it (sezon@ owns «Sezon Bağı»).
    const other = await send('sezon@shoomla.az', 'GET', '/roles');
    expect((other.data as OrgRow[]).filter((row) => row.customRole)).toEqual([]);
  });

  test('an empty or 61-character name 422; a folded duplicate 422 3.10.5-unique (system labels in az and en, the prototype «Operator (briqadir)», the organisation’s roles)', async () => {
    // FX3a: the backend takes 1 .. 60 characters after trimming (`CreateCustomRoleRequestDTO.name`).
    for (const name of ['   ', 'x'.repeat(61)]) {
      const refused = await send('sahib@shoomla.az', 'POST', '/custom-roles', {
        clientUuid: crypto.randomUUID(),
        name,
      });
      expect(refused.status).toBe(422);
    }
    await createRole('QA Rol');
    for (const name of ['aqronom', 'SAHIB', 'Operator (briqadir)', 'Manager', 'qa-rol']) {
      const answer = await send('sahib@shoomla.az', 'POST', '/custom-roles', {
        clientUuid: name,
        name,
      });
      expect(answer.status).toBe(422);
      expect(answer.error?.rule).toBe('3.10.5-unique');
    }
  });

  test('a delete: 404 unknown; 422 3.2.5-role-used with the count (BR-10d); 200 with the row, gone from every matrix', async () => {
    expect((await send('sahib@shoomla.az', 'DELETE', '/custom-roles/role-none')).status).toBe(404);
    const role = await createRole('QA Rol');
    await giveRole('Nigar Həsənova', role.id);
    const used = await send('sahib@shoomla.az', 'DELETE', `/custom-roles/${role.id}`);
    expect(used.status).toBe(422);
    expect(used.error?.rule).toBe('3.2.5-role-used');
    expect(used.error?.details).toEqual({ userCount: 1 });
    await giveRole('Nigar Həsənova', 'VIEWER');
    const done = await send('sahib@shoomla.az', 'DELETE', `/custom-roles/${role.id}`);
    expect(done.status).toBe(200);
    expect((done.data as OrgRow).customRole).toMatchObject({ id: role.id, name: 'QA Rol' });
    expect(roleMatrixOf('f1').some((row) => row.role === role.id)).toBe(false);
  });

  test('a custom role’s cells are written like a system role’s; a user cannot get an unknown role', async () => {
    const role = await createRole('QA Rol');
    const row = roleMatrixOf('f1').find((item) => item.role === role.id)!;
    const level = await send('sahib@shoomla.az', 'PUT', `/roles/${role.id}/modules/machinery`, {
      farmId: 'f1',
      level: 'VIEW',
      updatedAt: row.updatedAt,
    });
    expect(level.status).toBe(200);
    const { data } = await send('sahib@shoomla.az', 'GET', '/users?page=1&limit=100');
    const user = (data as User[]).find((item) => item.name === 'Nigar Həsənova')!;
    const unknown = await send('sahib@shoomla.az', 'PATCH', `/users/${user.id}`, {
      updatedAt: user.updatedAt,
      role: 'role-none',
    });
    expect(unknown.status).toBe(422);
  });

  test('a user of a custom role that sees no module is refused at sign-in (prototype P:16727-16732)', async () => {
    const role = await createRole('QA Rol');
    await giveRole('Nigar Həsənova', role.id);
    const response = await fetch(`${v1}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'baxis@shoomla.az', password: 'demo1234' }),
    });
    expect(response.status).toBe(403);
    // RE4 (owner Q490 a, AN-313): the refusal is the roles' levels, not the account: `/me` names the role; the Sahib's
    // own endpoints refuse it 403 (RE5 reads its levels for the rest).
    expect((await send('baxis@shoomla.az', 'GET', '/auth/me')).data).toMatchObject({
      role: 'VIEWER',
      customRole: { id: role.id, name: 'QA Rol' },
    });
    expect((await send('baxis@shoomla.az', 'GET', '/roles')).status).toBe(403);
  });

  test('RE3-20: the new texts in az and en', () => {
    const keys = ['nameLabel', 'namePlaceholder', 'duplicate', 'delete', 'deleteAsk', 'deleteText'];
    for (const key of keys) {
      expect(az.registry.roles).toHaveProperty(key);
      expect(en.registry.roles).toHaveProperty(key);
    }
    expect(t('registry.roles.usedNote', { count: 1, lng: 'en' })).toContain('1');
  });
});

test('code review A2: a lost role sent again keeps its clientUuid, a corrected one takes another', async () => {
  server.use(http.post(`${v1}/custom-roles`, () => HttpResponse.error()));
  const posts = bodiesOf('POST', ROLES_PATH);
  const { field, save, user } = await openForm();
  await user.type(field, 'QA Rol');
  for (const count of [1, 2, 3]) {
    if (count === 3) await user.type(field, ' 2');
    await waitFor(() => expect(save.disabled).toBe(false));
    await user.click(save);
    await waitFor(() => expect(posts).toHaveLength(count));
  }
  const keys = posts.map((post) => post.clientUuid);
  expect(keys[1]).toBe(keys[0]);
  expect(keys[2]).not.toBe(keys[0]);
});
