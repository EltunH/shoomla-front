// Slice A1 of the backend sync (docs/backend/sync-2026-12/a1.md, F3 .. F7): the money toggle of `/me`, the role editor's
// repair of a role with Finance open and money off, and the user form against the backend's answers.
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { toggleOn, type FarmAccess } from '@/features/auth';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { roleFields } from '@/features/registry/api/usersApi';
import { USERS } from '@/mocks/fixtures';
import { roleMatrixOf } from '@/mocks/roles';
import { apiError } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import { ACCOUNTS } from '@/mocks/users';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, MODULES, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';

const access = (finance: 'none' | 'view' | 'full', toggles: string[]): FarmAccess => ({
  farmId: 'f1',
  role: 'ACCOUNTANT',
  modules: {
    ...(Object.fromEntries(MODULES.map((module) => [module, 'none'])) as FarmAccess['modules']),
    finance,
  },
  toggles,
});

async function call(method: string, path: string, body?: unknown) {
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession('u-owner').accessToken}`,
      'Content-Type': 'application/json',
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const json = (await response.json()) as {
    data: Record<string, unknown>;
    error?: { rule?: string };
  };
  return { status: response.status, data: json.data, rule: json.error?.rule };
}

function openUsers() {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(SAHIB);
  return renderApp(ROUTES.registryTab('users'));
}

async function openNewUser(name: string) {
  const app = openUsers();
  await app.user.click(await screen.findByRole('button', { name: t('registry.users.primary') }));
  const dialog = await screen.findByRole('dialog', { name: t('registry.users.form.newTitle') });
  const form = within(dialog);
  await app.user.type(form.getByLabelText(/Ad Soyad/), name);
  await app.user.type(form.getByLabelText(/E-poçt/), `qa.${crypto.randomUUID()}@shoomla.az`);
  await app.user.click(form.getByRole('checkbox', { name: t('registry.users.allFarms') }));
  await app.user.selectOptions(form.getByLabelText(/^Rol/), 'VIEWER');
  const save = () => app.user.click(form.getByRole('button', { name: /^(Yadda saxla|Əlavə et)/ }));
  return { ...app, dialog, form, save };
}

describe('F3 money is the /me toggle alone', () => {
  test.each([
    ['full', [], false],
    ['view', [], false],
    ['none', ['finance.SEE_MONEY'], true],
    ['full', ['finance.SEE_MONEY'], true],
  ] as const)('Finance %s, toggles %j: %s', (finance, toggles, sees) => {
    expect(toggleOn(access(finance, [...toggles]), 'finance.SEE_MONEY')).toBe(sees);
  });

  test('a role stored with Finance open and money off shows its switch; on, it hides again', async () => {
    const row = roleMatrixOf('f1').find((item) => item.role === 'VIEWER')!;
    row.toggles = row.toggles.map((toggle) =>
      toggle.key === 'SEE_MONEY' ? { ...toggle, on: false } : toggle,
    );
    const { user } = openUsers();
    await user.click(
      await screen.findByRole('button', { name: 'Rolun icazələrini redaktə et: Baxış' }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Rol icazələri — Baxış' });
    const name = 'Maliyyə: Pul məbləğlərini görür';
    await user.click(within(dialog).getByRole('switch', { name }));
    await waitFor(() => expect(within(dialog).queryByRole('switch', { name })).toBeNull());
    expect(
      roleMatrixOf('f1')
        .find((item) => item.role === 'VIEWER')!
        .toggles.find((toggle) => toggle.key === 'SEE_MONEY')!.on,
    ).toBe(true);
  });
});

test('F3: the dashboard without money asks for no wage and debt sums (403 there) and keeps its signal strip', async () => {
  const row = roleMatrixOf('f1').find((item) => item.role === 'VIEWER')!;
  row.toggles = row.toggles.map((toggle) =>
    toggle.key === 'SEE_MONEY' ? { ...toggle, on: false } : toggle,
  );
  const refused = () => apiError(403, 'FORBIDDEN_SCOPE', 'No money');
  server.use(
    http.get(`${v1}/finance/payroll-today`, refused),
    http.get(`${v1}/balances/summary`, refused),
  );
  const asked = [
    recordRequests('GET', '/finance/payroll-today'),
    recordRequests('GET', '/balances/summary'),
  ];
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('baxis@shoomla.az');
  renderApp(MODULE_PATHS.dashboard);
  const strip = await screen.findByRole('region', { name: t('dashboard.signals.region') });
  await waitFor(() => expect(within(strip).queryByRole('status')).toBeNull());
  expect(within(strip).queryByRole('button')).toBeNull();
  expect(asked).toEqual([[], []]);
});

test('a Reyestr switch is locked at «Görmür» with its reason: the backend refuses it there', async () => {
  const { user } = openUsers();
  await user.click(
    await screen.findByRole('button', { name: 'Rolun icazələrini redaktə et: Operator' }),
  );
  const dialog = await screen.findByRole('dialog', { name: 'Rol icazələri — Operator' });
  const salary = within(dialog).getByRole('switch', { name: /^Reyestr: .*maaş/i });
  expect(salary).toBeDisabled();
  expect(within(dialog).getAllByText(t('registry.roles.needsView'))).toHaveLength(2);
  await user.click(within(dialog).getByRole('button', { name: 'Reyestr: Baxır' }));
  await waitFor(() => expect(salary).toBeEnabled());
});

describe('F4 .. F6 the user form', () => {
  test('F4: a refused person shows under «İşçi»; another pick clears it', async () => {
    server.use(
      http.post(`${v1}/users`, () =>
        apiError(422, 'VALIDATION', 'The employee is linked', { details: { field: 'employeeId' } }),
      ),
    );
    const { user, form, save } = await openNewUser('QA Bağlı');
    const text = t('registry.users.form.employeeRefused');
    await save();
    expect(await form.findByText(text)).toBeInTheDocument();
    const person = form.getByLabelText(/^İşçi/);
    await waitFor(() => expect(within(person).getAllByRole('option').length).toBeGreaterThan(1));
    await user.selectOptions(person, within(person).getAllByRole('option')[1]!);
    expect(form.queryByText(text)).toBeNull();
  });

  test('F5: an account whose invite mail failed does not say «göndərildi»', async () => {
    server.use(
      http.post(`${v1}/users`, async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>;
        const list = await call('GET', '/users?limit=1');
        const [seed] = list.data as unknown as Record<string, unknown>[];
        return HttpResponse.json(
          { data: { ...seed, id: 'u-x', name: body.name, inviteSentAt: null } },
          { status: 201 },
        );
      }),
    );
    const { save } = await openNewUser('QA Məktubsuz');
    await save();
    expect(
      await screen.findByText(t('registry.users.toast.createdNoMail', { name: 'QA Məktubsuz' })),
    ).toBeInTheDocument();
  });

  test('F5: «Dəvəti yenidən göndər» whose mail failed says so', async () => {
    server.use(
      http.post(`${v1}/users/:id/resend-invite`, async ({ params }) => {
        const list = await call('GET', '/users?limit=100');
        const rows = list.data as unknown as Record<string, unknown>[];
        return HttpResponse.json({ data: rows.find((row) => row.id === params.id) });
      }),
    );
    const { user } = openUsers();
    const pending = USERS.find((item) => ACCOUNTS[item.id]?.invitePending)!;
    await user.click(
      await screen.findByRole('button', { name: new RegExp(`Redaktə.*${pending.name}`) }),
    );
    await user.click(await screen.findByRole('button', { name: t('registry.users.form.resend') }));
    expect(
      await screen.findByText(t('registry.users.toast.inviteNotSent', { email: pending.email })),
    ).toBeInTheDocument();
  });

  test('F6: a created role goes out with its own base role', () => {
    const created = [{ id: 'role-1', name: 'Anbardar', baseRole: 'OPERATOR' as const }];
    expect(roleFields('role-1', undefined, created)).toEqual({
      role: 'OPERATOR',
      customRoleId: 'role-1',
    });
  });

  test('Q332 a on the real backend: a name the organisation has is refused before sending', async () => {
    const posts = recordRequests('POST', '/v1/users');
    const taken = USERS.find((item) => item.email === 'muhasib@shoomla.az')!;
    const { form, save } = await openNewUser(taken.name.toUpperCase());
    await save();
    expect(await form.findByText(t('registry.users.form.nameTaken'))).toBeInTheDocument();
    expect(posts).toHaveLength(0);
  });
});

test('F7: no per-user route on the server (404) is said in words, not a generic error', async () => {
  server.use(http.get(`${v1}/users/:id/permissions`, () => apiError(404, 'NOT_FOUND', 'x')));
  const { user } = openUsers();
  const [button] = await screen.findAllByRole('button', { name: /^Fərdi icazələr: / });
  await user.click(button!);
  expect(await screen.findByText(t('registry.userPermissions.notAvailable'))).toBeInTheDocument();
});

describe('F8 the mock answers as the backend', () => {
  const rowOf = async (role: string) =>
    ((await call('GET', '/roles?farmId=f1')).data as unknown as Record<string, unknown>[]).find(
      (row) => row.role === role,
    ) as { updatedAt: string; toggles: { module: string; key: string; on: boolean }[] };
  const put = (role: string, path: string, body: object) =>
    call('PUT', `/roles/${role}/modules/${path}`, { farmId: 'f1', ...body });

  test('role writes: the same value is 200 whatever the token; a stale token is 409 before the level rule', async () => {
    const stale = '2020-01-01T00:00:00.000Z';
    expect((await put('MANAGER', 'finance', { level: 'FULL', updatedAt: stale })).status).toBe(200);
    expect(
      (await put('VIEWER', 'finance/toggles/DELETE', { on: false, updatedAt: stale })).status,
    ).toBe(200);
    expect(
      (await put('VIEWER', 'finance/toggles/DELETE', { on: true, updatedAt: stale })).status,
    ).toBe(409);
  });

  test('money may go off with Finance open; Registry NONE switches its two toggles off', async () => {
    const { updatedAt } = await rowOf('ACCOUNTANT');
    const off = await put('ACCOUNTANT', 'finance/toggles/SEE_MONEY', { on: false, updatedAt });
    expect(off.status).toBe(200);
    const none = await put('ACCOUNTANT', 'registry', {
      level: 'NONE',
      updatedAt: off.data.updatedAt,
    });
    expect(none.status).toBe(200);
    const { toggles } = await rowOf('ACCOUNTANT');
    expect(toggles.filter((item) => item.module === 'registry' && item.on)).toEqual([]);
  });

  test('VOID_LAKES: on for the Menecer and the Operator, not for the Baxış', async () => {
    const lakes = async (role: string) =>
      (await rowOf(role)).toggles.find((item) => item.key === 'VOID_LAKES')?.on;
    expect([await lakes('MANAGER'), await lakes('OPERATOR'), await lakes('VIEWER')]).toEqual([
      true,
      true,
      false,
    ]);
  });

  test('deactivate drops the cash grants and the lock delegate', async () => {
    Object.assign(ACCOUNTS['u-acc']!, { periodLockDelegate: true });
    const { status, data } = await call('POST', '/users/u-acc/deactivate');
    expect(status).toBe(200);
    expect(data.periodLockDelegate).toBe(false);
    expect(
      (data.cash as { canPayOut: boolean; canReceive: boolean }[]).some(
        (item) => item.canPayOut || item.canReceive,
      ),
    ).toBe(false);
  });

  test('a second reset link inside a minute is 429 3.2.4-link-interval', async () => {
    expect((await call('POST', '/users/u-man/reset-password')).status).toBe(200);
    const again = await call('POST', '/users/u-man/reset-password');
    expect([again.status, again.rule]).toEqual([429, '3.2.4-link-interval']);
  });

  test('a person linked to another account is refused on employeeId; two users may share a name', async () => {
    const linked = Object.values(ACCOUNTS).find((meta) => meta.employeeId !== null)!.employeeId;
    const body = (extra: object) => ({
      clientUuid: crypto.randomUUID(),
      name: 'QA Eyni Ad',
      email: `qa.${crypto.randomUUID()}@shoomla.az`,
      role: 'VIEWER',
      scope: { allFarms: true },
      ...extra,
    });
    expect((await call('POST', '/users', body({ employeeId: linked }))).status).toBe(422);
    expect((await call('POST', '/users', body({}))).status).toBe(201);
    expect((await call('POST', '/users', body({}))).status).toBe(201);
  });
});

test('code review A2, A3: a user stored with a lost answer: «Əlavə et» again returns that account', async () => {
  const keys: unknown[] = [];
  server.use(
    http.post(`${v1}/users`, async ({ request }) => {
      keys.push(((await request.clone().json()) as { clientUuid: string }).clientUuid);
      if (keys.length > 1) return undefined;
      // The backend wrote the account, the answer was lost on the way.
      await fetch(request.clone());
      return HttpResponse.error();
    }),
  );
  const { form, save, dialog } = await openNewUser('Lost Answer');
  await save();
  // The list behind the form has the account now.
  expect(
    await screen.findByRole('button', { name: /^Redaktə et: Lost Answer$/, hidden: true }),
  ).toBeTruthy();
  await waitFor(() =>
    expect(form.getByRole('button', { name: /^(Yadda saxla|Əlavə et)/ })).toBeEnabled(),
  );
  await save();
  await waitFor(() => expect(dialog).not.toBeInTheDocument());
  expect(new Set(keys).size).toBe(1);
  expect(USERS.filter((item) => item.name === 'Lost Answer')).toHaveLength(1);
});
