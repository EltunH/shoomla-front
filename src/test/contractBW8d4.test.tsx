// Group BW8d, sub-slice BW8d4 (docs/inventory/drafts/bw8d-farm-settings-users.md «BW8d4», rows D4-1 .. D4-19): the
// «Sistem girişi & Rollar» users move to the backend contract (api/openapi.json at 82533ed: `UserResponseDTO`,
// `CreateUserRequestDTO`, `UpdateUserRequestDTO`, `FarmScopeDTO`, `MeResponseDTO`). The row carries `status` INACTIVE /
// LOCKED / INVITE_PENDING / ACTIVE and `allFarms` + `farmIds?` (names joined from the session orchards); the writes
// nest the scope and carry a `clientUuid` on the create; the note is sent since OA11 (owner Q519 b, AN-261); `cash[]`,
// `note`, `employee` stay BR-71 extras of the mock (Q520 a, Q494 a).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { contractRows } from '@/mocks/contract.gen';
import { STAMP, USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { ACCOUNTS } from '@/mocks/users';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;

type Json = {
  data?: unknown;
  error?: { code?: string; message?: string; rule?: string; details?: unknown };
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

/** The field of a DTO validation failure (`details[{field, constraints}]`, BE app.module.ts:51-57). */
const detailsField = (details: unknown) =>
  Array.isArray(details) ? (details[0] as { field?: string } | undefined)?.field : undefined;
const keysOf = (body: Record<string, unknown> | undefined) => Object.keys(body ?? {}).toSorted();
/**
 * The body keys openapi declares for an operation (the generated contract rows) without the optional ones a plain save
 * leaves out: `customRoleId` (a created role, FX2 `roleFields`), `farmRoles` (roles that differ), `note`, `employeeId`.
 */
const declared = (method: string, path: string) =>
  (contractRows.find((row) => row[0] === method && row[1] === path)?.[5] ?? '')
    .split(' ')
    .filter((key) => !['customRoleId', 'farmRoles', 'note', 'employeeId'].includes(key))
    .toSorted();

const DTO_KEYS = [
  'id',
  'createdAt',
  'updatedAt',
  'name',
  'email',
  'role',
  'active',
  'allFarms',
  'periodLockDelegate',
  // FX2: a created role beside its base `role` (backend cdf4568, A C5); null for a system role.
  'customRoleId',
  'status',
  'lockedUntil',
  'lastLoginAt',
  'inviteSentAt',
  'farmIds',
];
/** The mock's BR-71 extras (Q494 a, Q519 a, Q520 a) and BR-185's `farmOverrides` (Phase UPR, Q743 a / Q744 a). */
const EXTRAS = ['cash', 'note', 'employee', 'farmOverrides'];

/** A row exactly as `UserResponseDTO`: the required keys and the given optional ones. */
const dto = (over: Record<string, unknown>) => ({
  createdAt: STAMP,
  updatedAt: STAMP,
  role: 'OPERATOR',
  active: true,
  allFarms: false,
  periodLockDelegate: false,
  customRoleId: null,
  note: null,
  employee: null,
  status: 'ACTIVE',
  ...over,
});

function serveRows(rows: Record<string, unknown>[]) {
  server.use(
    http.get(`${v1}/users`, () =>
      HttpResponse.json({
        data: rows,
        meta: { page: 1, limit: 100, total: rows.length, totalCapped: false },
      }),
    ),
  );
}

const cellsOf = (row: HTMLElement) =>
  within(row)
    .queryAllByRole('cell', { hidden: true })
    .map((cell) => cell.textContent.trim());
/** The row whose «Ad» cell names the person (the cell also holds the avatar, e-mail and note). */
const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row', { hidden: true })
    .find((tr) => tr.querySelector('td p')?.textContent === name) as HTMLElement;
const namesOf = (table: HTMLElement) =>
  within(table)
    .getAllByRole('row')
    .slice(1)
    .map((tr) => tr.querySelector('td p')?.textContent);

async function openUsers(wait = 'Rəşad Hüseynov') {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(ROUTES.registryTab('users'));
  const table = await screen.findByRole('table', { name: 'İstifadəçilər' });
  await waitFor(() => expect(rowOf(table, wait)).toBeTruthy());
  return { ...rendered, table };
}

async function openCreate() {
  const opened = await openUsers();
  await opened.user.click(screen.getByRole('button', { name: 'Yeni istifadəçi' }));
  const dialog = await screen.findByRole('dialog', { name: 'Yeni istifadəçi' });
  const save = within(dialog).getByRole('button', { name: 'Əlavə et' });
  return { ...opened, dialog, save };
}

/** Name, e-mail, role, and Quba only unless `all`. */
async function fillCreate(
  opened: Awaited<ReturnType<typeof openCreate>>,
  {
    name = 'Leyla Əliyeva',
    email = 'leyla.eliyeva@shoomla.az',
    role = 'ACCOUNTANT',
    all = false,
  } = {},
) {
  const { dialog, user } = opened;
  await user.type(within(dialog).getByLabelText(/^Ad Soyad/), name);
  await user.type(within(dialog).getByLabelText(/^E-poçt/), email);
  // The form opens with no orchard (BG1b G-19, Q354 b): «Bütün bağlar» + one role, or Quba + its role.
  await user.click(
    within(dialog).getByRole('checkbox', { name: all ? 'Bütün bağlar' : 'Quba Bağı' }),
  );
  await user.selectOptions(
    within(dialog).getByLabelText(all ? /^Rol/ : /^Quba Bağı — rol/, { selector: 'select' }),
    role,
  );
}

async function openEdit(name: string) {
  const opened = await openUsers();
  await opened.user.click(
    within(rowOf(opened.table, name)).getByRole('button', { name: `Redaktə et: ${name}` }),
  );
  const dialog = await screen.findByRole('dialog', { name: 'Redaktə — istifadəçi' });
  return { ...opened, dialog };
}

describe('D4-1 .. D4-4 the list', () => {
  test('D4-1 GET /v1/users?page=1&limit=100; the mock answers `UserResponseDTO` (+ BR-71 extras), newest first', async () => {
    const gets = recordRequests('GET', /\/v1\/users$/);
    const { table } = await openUsers();
    expect(gets.length).toBeGreaterThan(0);
    expect([...new URL(gets[0]!).searchParams.entries()]).toEqual([
      ['page', '1'],
      ['limit', '100'],
    ]);
    const list = await send('sahib@shoomla.az', 'GET', '/users?page=1&limit=100');
    const rows = list.data as Record<string, unknown>[];
    for (const row of rows) {
      expect(
        Object.keys(row).filter((key) => !DTO_KEYS.includes(key) && !EXTRAS.includes(key)),
      ).toEqual([]);
      for (const key of DTO_KEYS.slice(0, 11)) expect(row).toHaveProperty(key);
      expect(['INACTIVE', 'LOCKED', 'INVITE_PENDING', 'ACTIVE']).toContain(row.status);
      expect(row.allFarms ? 'farmIds' in row : Array.isArray(row.farmIds)).toBe(!row.allFarms);
    }
    const created = rows.map((row) => String(row.createdAt));
    expect(created).toEqual(created.toSorted().toReversed());
    expect(namesOf(table)).toEqual([
      'Aysel Quliyeva',
      'Səbuhi Nəsirov',
      'Elşən Quliyev',
      'Nigar Həsənova',
      'Rəşad Hüseynov',
      'Zaur Əliyev',
      'Tural Quliyev',
      'Leyla Məmmədova',
      'Elçin Şəfa',
    ]);
  });

  test('D4-1 /me answers `MeResponseDTO` exactly (orgId, allFarms)', async () => {
    const owner = await send('sahib@shoomla.az', 'GET', '/auth/me');
    expect(keysOf(owner.data as Record<string, unknown>)).toEqual(
      [
        'id',
        'orgId',
        'name',
        'email',
        'role',
        'periodLockDelegate',
        'allFarms',
        'farmIds',
        'farms',
        'customRole',
        'platformSession',
        'permissions',
      ].toSorted(),
    );
    expect(owner.data).toMatchObject({ orgId: 'org-main', allFarms: true, farmIds: [] });
    const operator = await send('operator@shoomla.az', 'GET', '/auth/me');
    expect(operator.data).toMatchObject({ allFarms: false, farmIds: ['f1'] });
  });

  test('D4-2 INACTIVE, INVITE_PENDING, LOCKED: the texts of today', async () => {
    serveRows([
      dto({
        id: 'u-1',
        name: 'Bir Nəfər',
        email: 'bir@x.az',
        status: 'INACTIVE',
        active: false,
        farmIds: ['f1'],
      }),
      dto({
        id: 'u-2',
        name: 'İki Nəfər',
        email: 'iki@x.az',
        status: 'INVITE_PENDING',
        farmIds: ['f1'],
      }),
      dto({
        id: 'u-3',
        name: 'Üç Nəfər',
        email: 'uc@x.az',
        status: 'LOCKED',
        lockedUntil: '2099-01-01T10:00:00.000Z',
        farmIds: ['f1'],
      }),
      dto({ id: 'u-4', name: 'Dörd Nəfər', email: 'dord@x.az', status: 'LOCKED', farmIds: ['f1'] }),
    ]);
    const { table, user } = await openUsers('Bir Nəfər');
    const inactive = within(rowOf(table, 'Bir Nəfər')).getByRole('switch');
    expect(inactive.getAttribute('aria-checked')).toBe('false');
    expect(inactive.getAttribute('title')).toBe(t('registry.users.inactiveHint'));
    expect(cellsOf(rowOf(table, 'İki Nəfər'))[3]).toBe('dəvət gözləyir');
    expect(cellsOf(rowOf(table, 'Üç Nəfər'))[3]).toBe('kilidli');
    expect(cellsOf(rowOf(table, 'Dörd Nəfər'))[3]).toBe('kilidli');
    await user.click(
      within(rowOf(table, 'Üç Nəfər')).getByRole('button', { name: 'Redaktə et: Üç Nəfər' }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Redaktə — istifadəçi' });
    expect(within(dialog).getByText(/-dək kilidlidir/)).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: 'Kilidi aç' })).toBeTruthy();
  });

  test('D4-3 scope: «Bütün bağlar»; ids joined from the session orchards; an unknown id «—»', async () => {
    serveRows([
      dto({ id: 'u-1', name: 'Bir Nəfər', email: 'bir@x.az', allFarms: true }),
      dto({ id: 'u-2', name: 'İki Nəfər', email: 'iki@x.az', farmIds: ['f1', 'f2'] }),
      dto({ id: 'u-3', name: 'Üç Nəfər', email: 'uc@x.az', farmIds: ['f9'] }),
    ]);
    const { table } = await openUsers('Bir Nəfər');
    expect(cellsOf(rowOf(table, 'Bir Nəfər'))[2]).toBe('Bütün bağlar');
    expect(cellsOf(rowOf(table, 'İki Nəfər'))[2]).toBe('Quba Bağı · Şamaxı Bağı');
    expect(cellsOf(rowOf(table, 'Üç Nəfər'))[2]).toBe('—');
  });

  test('D4-4 a row with null note and employee and no `cash`: no note line, no employee link, kassa «—»', async () => {
    serveRows([dto({ id: 'u-1', name: 'Bir Nəfər', email: 'bir@x.az', farmIds: ['f1'] })]);
    const { table } = await openUsers('Bir Nəfər');
    const cells = cellsOf(rowOf(table, 'Bir Nəfər'));
    expect(cells[0]).toBe('BNBir Nəfərbir@x.az');
    expect(cells[4]).toBe('—');
    expect(cells[5]).toBe('—');
  });
});

describe('D4-5 .. D4-11 create', () => {
  test('D4-5 Mühasib, Quba only: body exactly {clientUuid, name, email, role, scope}; the toast names the e-mail', async () => {
    const posts = bodiesOf('POST', /\/v1\/users$/);
    const opened = await openCreate();
    await fillCreate(opened);
    await opened.user.click(opened.save);
    expect(
      await screen.findByText(
        'Leyla Əliyeva əlavə edildi — dəvət linki leyla.eliyeva@shoomla.az ünvanına göndərildi',
      ),
    ).toBeTruthy();
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(keysOf(posts[0])).toEqual(declared('POST', '/v1/users'));
    expect(posts[0]).toMatchObject({
      name: 'Leyla Əliyeva',
      email: 'leyla.eliyeva@shoomla.az',
      role: 'ACCOUNTANT',
      scope: { allFarms: false, farmIds: ['f1'] },
    });
    expect(posts[0]!.clientUuid).toMatch(/^[0-9a-f-]{36}$/);
    await waitFor(() =>
      expect(cellsOf(rowOf(opened.table, 'Leyla Əliyeva')).slice(1, 4)).toEqual([
        'Mühasib',
        'Quba Bağı',
        'dəvət gözləyir',
      ]),
    );
  });

  test('D4-6 «Bütün bağlar»: scope {allFarms: true}', async () => {
    const posts = bodiesOf('POST', /\/v1\/users$/);
    const opened = await openCreate();
    await fillCreate(opened, { all: true });
    await opened.user.click(opened.save);
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(posts[0]!.scope).toEqual({ allFarms: true });
  });

  test('D4-7 a failed create saved again from the same form carries the same `clientUuid`; one account', async () => {
    const posts = bodiesOf('POST', /\/v1\/users$/);
    let failed = false;
    server.use(
      http.post(`${v1}/users`, () => {
        if (failed) return undefined;
        failed = true;
        return HttpResponse.json(
          { error: { code: 'INTERNAL', message: 'Lost answer' } },
          { status: 500 },
        );
      }),
    );
    const opened = await openCreate();
    await fillCreate(opened);
    await opened.user.click(opened.save);
    await waitFor(() => expect(posts).toHaveLength(1));
    await waitFor(() => expect(opened.save).toHaveProperty('disabled', false));
    await opened.user.click(opened.save);
    expect(await screen.findByText(/Leyla Əliyeva əlavə edildi/)).toBeTruthy();
    await waitFor(() => expect(posts).toHaveLength(2));
    expect(posts[0]!.clientUuid).toMatch(/^[0-9a-f-]{36}$/);
    expect(posts[1]!.clientUuid).toBe(posts[0]!.clientUuid);
    expect(USERS.filter((item) => item.email === 'leyla.eliyeva@shoomla.az')).toHaveLength(1);
  });

  test('D4-7 (mock) the same `clientUuid` again returns the account it created', async () => {
    const body = {
      clientUuid: crypto.randomUUID(),
      name: 'QA Təkrar',
      email: 'qa-tekrar@shoomla.az',
      role: 'VIEWER',
      scope: { allFarms: true },
    };
    const first = await send('sahib@shoomla.az', 'POST', '/users', body);
    const again = await send('sahib@shoomla.az', 'POST', '/users', body);
    expect([first.status, again.status]).toEqual([201, 201]);
    expect((again.data as { id: string }).id).toBe((first.data as { id: string }).id);
    expect(USERS.filter((item) => item.email === 'qa-tekrar@shoomla.az')).toHaveLength(1);
  });

  // OA11 (owner Q519 b / Q353 a): the note is live and sent when it has text (oa11UserNote.test.tsx); empty, not sent.
  test('D4-8 the note: a live field; an empty note is not in the create body', async () => {
    const posts = bodiesOf('POST', /\/v1\/users$/);
    const opened = await openCreate();
    const note = within(opened.dialog).getByLabelText<HTMLTextAreaElement>(/^Qeyd/);
    expect(note.disabled).toBe(false);
    expect(note.closest(`[title="${t('common.soon')}"]`)).toBeNull();
    await fillCreate(opened);
    await opened.user.click(opened.save);
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(posts[0]).not.toHaveProperty('note');
  });

  test('D4-8 edit: the stored note shows in the live field and goes back in the PATCH (OA11, Q519 b)', async () => {
    const patches = bodiesOf('PATCH', /\/v1\/users\/u-elsen$/);
    const { dialog, user } = await openEdit('Elşən Quliyev');
    const note = within(dialog).getByLabelText<HTMLTextAreaElement>(/^Qeyd/);
    expect([note.value, note.disabled]).toEqual([
      'Briqadir; kassadan nağd verir, axşam hesabatını Sahibə göndərir',
      false,
    ]);
    // A farm-scoped user has a role per farm (group RE4, Müzakirə 1b, owner Q486 a).
    await user.selectOptions(within(dialog).getByLabelText(/^Quba Bağı — rol/), 'VIEWER');
    await user.click(within(dialog).getByRole('button', { name: 'Yadda saxla' }));
    await waitFor(() => expect(patches).toHaveLength(1));
    expect(patches[0]).toMatchObject({
      note: 'Briqadir; kassadan nağd verir, axşam hesabatını Sahibə göndərir',
    });
  });

  test('D4-9 a taken e-mail: 422 rule 3.2.5-email without a field → the error under «E-poçt»', async () => {
    const taken = await send('sahib@shoomla.az', 'POST', '/users', {
      clientUuid: crypto.randomUUID(),
      name: 'QA',
      email: 'menecer@shoomla.az',
      role: 'VIEWER',
      scope: { allFarms: true },
    });
    expect([taken.status, taken.error?.rule, taken.error?.details]).toEqual([
      422,
      '3.2.5-email',
      undefined,
    ]);
    const opened = await openCreate();
    await fillCreate(opened, { email: 'Menecer@Shoomla.AZ' });
    await opened.user.click(opened.save);
    const email = within(opened.dialog).getByLabelText(/^E-poçt/);
    await waitFor(() => expect(email.getAttribute('aria-invalid')).toBe('true'));
    expect(within(opened.dialog).getByText(t('registry.users.form.emailTaken'))).toBeTruthy();
  });

  test('D4-10 «Validation failed» with details[{field: email}] → the format error under «E-poçt»', async () => {
    const bad = await send('sahib@shoomla.az', 'POST', '/users', {
      clientUuid: crypto.randomUUID(),
      name: 'QA',
      email: 'leyla@',
      role: 'VIEWER',
      scope: { allFarms: true },
    });
    expect([bad.status, bad.error?.message, bad.error?.rule]).toEqual([
      422,
      'Validation failed',
      undefined,
    ]);
    expect(detailsField(bad.error?.details)).toBe('email');
    server.use(
      http.post(`${v1}/users`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'VALIDATION',
              message: 'Validation failed',
              details: [{ field: 'email', constraints: ['email must be an email'] }],
            },
          },
          { status: 422 },
        ),
      ),
    );
    const opened = await openCreate();
    await fillCreate(opened);
    await opened.user.click(opened.save);
    expect(
      await within(opened.dialog).findByText(t('registry.users.form.emailError')),
    ).toBeTruthy();
  });

  test('D4-11 a name another user has: refused under «Ad» before sending (Q332 a; the backend has no name rule)', async () => {
    const posts = bodiesOf('POST', /\/v1\/users$/);
    const opened = await openCreate();
    await fillCreate(opened, { name: 'Zaur Əliyev' });
    await opened.user.click(opened.save);
    expect(await within(opened.dialog).findByText(t('registry.users.form.nameTaken'))).toBeTruthy();
    expect(posts).toEqual([]);
  });
});

describe('D4-12 .. D4-14 edit', () => {
  test('D4-12 role Menecer, Quba + Şamaxı: body exactly {updatedAt, name, role, scope}', async () => {
    const patches = bodiesOf('PATCH', /\/v1\/users\/u-op$/);
    const { dialog, user, table } = await openEdit('Rəşad Hüseynov');
    const token = ACCOUNTS['u-op']?.updatedAt;
    // A farm-scoped user has a role per farm; Şamaxı ticked after starts at Quba's (group RE4, owner Q486 a, Q577 a),
    // so one role on both farms keeps the openapi body.
    await user.selectOptions(within(dialog).getByLabelText(/^Quba Bağı — rol/), 'MANAGER');
    await user.click(within(dialog).getByRole('checkbox', { name: 'Şamaxı Bağı' }));
    await user.click(within(dialog).getByRole('button', { name: 'Yadda saxla' }));
    expect(await screen.findByText('Rəşad Hüseynov yeniləndi')).toBeTruthy();
    await waitFor(() => expect(patches).toHaveLength(1));
    expect(keysOf(patches[0])).toEqual(declared('PATCH', '/v1/users/{id}'));
    expect(patches[0]).toEqual({
      updatedAt: token,
      name: 'Rəşad Hüseynov',
      role: 'MANAGER',
      scope: { allFarms: false, farmIds: ['f1', 'f2'] },
    });
    await waitFor(() =>
      expect(cellsOf(rowOf(table, 'Rəşad Hüseynov')).slice(1, 3)).toEqual([
        'Menecer',
        'Quba Bağı · Şamaxı Bağı',
      ]),
    );
  });

  test('D4-13 the only Sahib demoted: 409 LAST_OWNER rule 3.2.4-2; the form toasts it and stays', async () => {
    const demote = await send('sahib@shoomla.az', 'PATCH', '/users/u-owner', {
      updatedAt: ACCOUNTS['u-owner']?.updatedAt,
      role: 'MANAGER',
    });
    expect([demote.status, demote.error?.code, demote.error?.rule]).toEqual([
      409,
      'LAST_OWNER',
      '3.2.4-2',
    ]);
    server.use(
      http.patch(`${v1}/users/:id`, () =>
        HttpResponse.json(
          { error: { code: 'LAST_OWNER', message: 'last owner', rule: '3.2.4-2' } },
          { status: 409 },
        ),
      ),
    );
    const { dialog, user } = await openEdit('Tural Quliyev');
    await user.click(within(dialog).getByRole('button', { name: 'Yadda saxla' }));
    expect(await screen.findByText(t('common.errors.lastOwner'))).toBeTruthy();
    expect(screen.getByRole('dialog', { name: 'Redaktə — istifadəçi' })).toBeTruthy();
  });

  test('D4-14 a stale edit: 409 STALE_UPDATE → toast, the list re-read', async () => {
    const reads = recordRequests('GET', /\/v1\/users$/);
    const { dialog, user } = await openEdit('Tural Quliyev');
    const meanwhile = await send('sahib@shoomla.az', 'PATCH', '/users/u-man', {
      updatedAt: ACCOUNTS['u-man']?.updatedAt,
      name: 'Tural Quliyev',
    });
    expect(meanwhile.status).toBe(200);
    const before = reads.length;
    await user.click(within(dialog).getByRole('button', { name: 'Yadda saxla' }));
    expect(await screen.findByText(t('common.errors.stale'))).toBeTruthy();
    await waitFor(() => expect(reads.length).toBeGreaterThan(before));
  });
});

describe('D4-15 .. D4-19 account actions', () => {
  test('D4-15 deactivate → 200 row; already inactive 409; activate an active one 409; the last Sahib 409 LAST_OWNER', async () => {
    const down = await send('sahib@shoomla.az', 'POST', '/users/u-man/deactivate');
    expect([down.status, (down.data as { status: string }).status]).toEqual([200, 'INACTIVE']);
    const again = await send('sahib@shoomla.az', 'POST', '/users/u-man/deactivate');
    expect([again.status, again.error?.code]).toEqual([409, 'STALE_UPDATE']);
    const up = await send('sahib@shoomla.az', 'POST', '/users/u-acc/activate');
    expect([up.status, up.error?.code]).toEqual([409, 'STALE_UPDATE']);
    const owner = await send('sahib@shoomla.az', 'POST', '/users/u-owner/deactivate');
    expect([owner.status, owner.error?.code, owner.error?.rule]).toEqual([
      409,
      'LAST_OWNER',
      '3.2.4-2',
    ]);
  });

  test('D4-15 the switch on a row deactivated meanwhile: 409 → the stale toast', async () => {
    const { table, user } = await openUsers();
    await send('sahib@shoomla.az', 'POST', '/users/u-man/deactivate');
    await user.click(within(rowOf(table, 'Tural Quliyev')).getByRole('switch'));
    const ask = await screen.findByRole('dialog', { name: '«Tural Quliyev» deaktiv edilsin?' });
    await user.click(within(ask).getByRole('button', { name: 'Deaktiv et' }));
    expect(await screen.findByText(t('common.errors.stale'))).toBeTruthy();
  });

  test('D4-16 «Kilidi aç» after the lock ran out: 409 → toast, the list re-read', async () => {
    const reads = recordRequests('GET', /\/v1\/users$/);
    const { dialog, user, table } = await openEdit('Elşən Quliyev');
    ACCOUNTS['u-elsen']!.lockedUntil = new Date(Date.now() - 60_000).toISOString();
    const before = reads.length;
    await user.click(within(dialog).getByRole('button', { name: 'Kilidi aç' }));
    expect(await screen.findByText(t('common.errors.stale'))).toBeTruthy();
    await waitFor(() => expect(reads.length).toBeGreaterThan(before));
    await waitFor(() => expect(cellsOf(rowOf(table, 'Elşən Quliyev'))[3]).toBe(''));
  });

  test('D4-17 resend after the invite was accepted: 422 3.2.4-9 → its toast; twice in a row: 429 → toast', async () => {
    const first = await send('sahib@shoomla.az', 'POST', '/users/u-aysel/resend-invite');
    expect([first.status, (first.data as { id: string }).id]).toEqual([200, 'u-aysel']);
    const second = await send('sahib@shoomla.az', 'POST', '/users/u-aysel/resend-invite');
    expect([second.status, second.error?.code, second.error?.rule]).toEqual([
      429,
      'RATE_LIMITED',
      '3.2.4-9',
    ]);
    const { dialog, user } = await openEdit('Aysel Quliyeva');
    await user.click(within(dialog).getByRole('button', { name: 'Dəvəti yenidən göndər' }));
    expect(await screen.findByText(t('common.errors.rateLimited'))).toBeTruthy();
    ACCOUNTS['u-aysel']!.invitePending = false;
    const accepted = await send('sahib@shoomla.az', 'POST', '/users/u-aysel/resend-invite');
    expect([accepted.status, accepted.error?.rule]).toEqual([422, '3.2.4-9']);
  });

  test('D4-17 (UI) the invite accepted meanwhile: the accepted toast', async () => {
    const { dialog, user } = await openEdit('Aysel Quliyeva');
    ACCOUNTS['u-aysel']!.invitePending = false;
    await user.click(within(dialog).getByRole('button', { name: 'Dəvəti yenidən göndər' }));
    expect(await screen.findByText(t('registry.users.errors.inviteAccepted'))).toBeTruthy();
  });

  test('D4-18 reset link: an active account 200 → toast; a deactivated one 422 3.2.5-inactive → its toast', async () => {
    const active = await send('sahib@shoomla.az', 'POST', '/users/u-acc/reset-password');
    expect([active.status, (active.data as { id: string }).id]).toEqual([200, 'u-acc']);
    const inactive = await send('sahib@shoomla.az', 'POST', '/users/u-sebuhi/reset-password');
    expect([inactive.status, inactive.error?.rule]).toEqual([422, '3.2.5-inactive']);
    const { dialog, user } = await openEdit('Tural Quliyev');
    await user.click(within(dialog).getByRole('button', { name: 'Reset linki göndər' }));
    expect(
      await screen.findByText('Parol yeniləmə linki menecer@shoomla.az ünvanına göndərildi'),
    ).toBeTruthy();
    await send('sahib@shoomla.az', 'POST', '/users/u-man/deactivate');
    await user.click(within(dialog).getByRole('button', { name: 'Reset linki göndər' }));
    expect(await screen.findByText(t('registry.users.errors.inactive'))).toBeTruthy();
  });

  test('D4-19 PATCH /users/u-man {email}: the guard’s 422', async () => {
    const email = await send('sahib@shoomla.az', 'PATCH', '/users/u-man', {
      updatedAt: ACCOUNTS['u-man']?.updatedAt,
      email: 'x@shoomla.az',
    });
    expect([email.status, email.error?.message]).toEqual([422, 'Validation failed']);
    expect(detailsField(email.error?.details)).toBe('email');
  });
});

test('code review A2: a lost answer, then a corrected user: another clientUuid', async () => {
  server.use(http.post(`${v1}/users`, () => HttpResponse.error()));
  const posts = bodiesOf('POST', /\/v1\/users$/);
  const opened = await openCreate();
  await fillCreate(opened);
  for (const count of [1, 2, 3]) {
    await waitFor(() => expect(opened.save).toHaveProperty('disabled', false));
    if (count === 3)
      await opened.user.type(
        screen.getByLabelText(t('registry.users.form.note'), { exact: false }),
        'düzəliş',
      );
    await opened.user.click(opened.save);
    await waitFor(() => expect(posts).toHaveLength(count));
  }
  const keys = posts.map((post) => post.clientUuid);
  expect(keys[1]).toBe(keys[0]);
  expect(keys[2]).not.toBe(keys[0]);
});
