// Phase UPR slice UPR2 (docs/inventory/drafts/upr2-user-override.md, B1 .. B30): the per-user permission override of
// owner Q743 a / Q744 a / Q745 a and backend item BR-185 (docs/backend/DOC2-2026-12.md:1865-1969). A button on the user
// opens that user's own copy of the role's farm row; «roldan fərqli» marks it; «Rola qaytar» removes it.
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { operationBadge } from '@/features/audit/labels';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { permissionOf, roleMatrixOf } from '@/mocks/roles';
import { issueSession } from '@/mocks/session';
import { ACCOUNTS } from '@/mocks/users';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, MODULES, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { holdRequests, recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const ZAUR = 'Zaur Əliyev'; // u-agr, Aqronom, «Bütün bağlar»
const SEBUHI = 'Səbuhi Nəsirov'; // u-sebuhi, Menecer, f1 + f2
const BUTTON = 'Fərdi icazələr';
const PILL = 'roldan fərqli';
const SAME = 'Rolun icazələri ilə eynidir';
const SAVE = 'Yadda saxla';
const RESET = 'Rola qaytar';
const MONEY = 'Maliyyə: Pul məbləğlərini görür';
const MONEY_OFF =
  'Bu rol pul məbləğlərini görmür, ona görə Maliyyəni aça bilməz. Əvvəlcə «Pul məbləğlərini görür» düyməsini açın.';
const ORCHARDS = 'Bağlar & Torpaq';
const PERMS = /\/v1\/users\/[^/]+\/permissions$/;

type Toggle = { module: string; key: string; on: boolean; requiresFull?: boolean };
type PermRow = {
  userId: string;
  farmId: string;
  role: string;
  hasOverride: boolean;
  modules: Record<string, string>;
  toggles: Toggle[];
  updatedAt: string | null;
};
type Override = { farmId: string; hasOverride: boolean; roleChanged: boolean };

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
  const json = (text ? JSON.parse(text) : {}) as {
    data?: unknown;
    error?: { code?: string; rule?: string; details?: unknown };
  };
  return { status: response.status, data: json.data, error: json.error };
}

const read = async (userId: string, farmId: string) =>
  (await send(SAHIB, 'GET', `/users/${userId}/permissions?farmId=${farmId}`)).data as PermRow;

const bodyOf = (row: PermRow, change: (row: PermRow) => void = () => undefined) => {
  const next = structuredClone(row);
  change(next);
  return {
    farmId: next.farmId,
    modules: next.modules,
    toggles: next.toggles.map(({ module, key, on }) => ({ module, key, on })),
    updatedAt: next.updatedAt,
  };
};
const financeWithMoney = (row: PermRow) => {
  row.modules.finance = 'VIEW';
  row.toggles = row.toggles.map((item) =>
    item.module === 'finance' && item.key === 'SEE_MONEY' ? { ...item, on: true } : item,
  );
};
/** Aqronom u-agr on f1: Finance «Baxır» with money (the owner's case, BR-185 «Done when»). */
async function overrideZaur(farmId = 'f1') {
  const row = await read('u-agr', farmId);
  return send(SAHIB, 'PUT', '/users/u-agr/permissions', bodyOf(row, financeWithMoney));
}
const overridesOf = async (userId: string) => {
  const { data } = await send(SAHIB, 'GET', '/users?limit=100');
  return (data as { id: string; farmOverrides?: Override[] }[]).find((row) => row.id === userId)!
    .farmOverrides;
};

const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row', { hidden: true })
    .find((tr) => tr.querySelector('td p')?.textContent === name) as HTMLElement;

async function openUsers(farm = 'f1') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(SAHIB);
  const app = renderApp(ROUTES.registryTab('users'));
  const table = await screen.findByRole('table', { name: 'İstifadəçilər' });
  await waitFor(() => expect(rowOf(table, ZAUR)).toBeTruthy());
  return { ...app, table };
}
async function openDialog(name = ZAUR, farm = 'f1') {
  const app = await openUsers(farm);
  await app.user.click(
    within(rowOf(app.table, name)).getByRole('button', { name: `${BUTTON}: ${name}` }),
  );
  const dialog = await screen.findByRole('dialog', { name: `${BUTTON} — ${name}` });
  await within(dialog).findByRole('group', { name: 'Maliyyə' });
  return { ...app, dialog };
}
const level = (dialog: HTMLElement, module: string, value: string) =>
  within(within(dialog).getByRole('group', { name: module })).getByRole('button', {
    name: `${module}: ${value}`,
  });
const moneySwitch = (dialog: HTMLElement) => within(dialog).queryByRole('switch', { name: MONEY });
const saveButton = (dialog: HTMLElement) => within(dialog).getByRole('button', { name: SAVE });

describe('UPR2 mock: the user row (BR-185)', () => {
  test('B6 api: no row answers the role row on that farm, hasOverride false, updatedAt null', async () => {
    const row = await read('u-agr', 'f1');
    const roleRow = roleMatrixOf('f1').find((item) => item.role === 'AGRONOMIST')!;
    expect(row).toMatchObject({
      userId: 'u-agr',
      farmId: 'f1',
      role: 'AGRONOMIST',
      hasOverride: false,
      updatedAt: null,
      modules: roleRow.modules,
    });
    expect(row.toggles).toEqual(roleRow.toggles);
  });

  test('B25 B29: money off is 422 4.3-money-finance; with money the user gets Finance on f1, another Aqronom not', async () => {
    const row = await read('u-agr', 'f1');
    const refused = await send(
      SAHIB,
      'PUT',
      '/users/u-agr/permissions',
      bodyOf(row, (next) => (next.modules.finance = 'VIEW')),
    );
    expect(refused.status).toBe(422);
    expect(refused.error?.rule).toBe('4.3-money-finance');
    expect(refused.error?.details).toEqual({
      field: 'modules.finance',
      subject: 'finance',
      needs: 'SEE_MONEY',
    });
    const created = await send(SAHIB, 'POST', '/users', {
      clientUuid: crypto.randomUUID(),
      name: 'İkinci Aqronom',
      email: 'aqronom2@shoomla.az',
      role: 'AGRONOMIST',
      scope: { allFarms: false, farmIds: ['f1'] },
    });
    expect(created.status).toBe(201);
    const saved = await overrideZaur();
    expect(saved.status).toBe(200);
    expect(saved.data).toMatchObject({ hasOverride: true, role: 'AGRONOMIST' });
    const zaur = USERS.find((user) => user.id === 'u-agr')!;
    const other = USERS.find((user) => user.email === 'aqronom2@shoomla.az')!;
    expect(permissionOf(zaur, 'f1').modules.finance).toBe('VIEW');
    expect(permissionOf(zaur, 'f1').toggles).toContainEqual({
      module: 'finance',
      key: 'SEE_MONEY',
    });
    expect(permissionOf(zaur, 'f2').modules.finance).toBe('NONE');
    expect(permissionOf(other, 'f1').modules.finance).toBe('NONE');
    expect(await overridesOf('u-agr')).toEqual([
      { farmId: 'f1', hasOverride: true, roleChanged: false },
      { farmId: 'f2', hasOverride: false, roleChanged: false },
    ]);
    expect(await overridesOf('u-owner')).toEqual([]);
  });

  test('B29 rules: 403 not Sahib / OWNER user, 404, 409 token, 422 farm / modules / toggles', async () => {
    const row = await read('u-agr', 'f1');
    expect(
      (await send('aqronom@shoomla.az', 'GET', '/users/u-agr/permissions?farmId=f1')).status,
    ).toBe(403);
    expect(
      (await send('menecer@shoomla.az', 'PUT', '/users/u-agr/permissions', bodyOf(row))).status,
    ).toBe(403);
    expect((await send(SAHIB, 'GET', '/users/u-owner/permissions?farmId=f1')).status).toBe(403);
    expect((await send(SAHIB, 'PUT', '/users/u-owner/permissions', bodyOf(row))).status).toBe(403);
    expect((await send(SAHIB, 'GET', '/users/u-none/permissions?farmId=f1')).status).toBe(404);
    // u-op holds f1 only.
    const outside = await send(SAHIB, 'PUT', '/users/u-op/permissions', {
      ...bodyOf(row),
      farmId: 'f2',
    });
    expect(outside.status).toBe(422);
    expect(outside.error?.details).toMatchObject({ field: 'farmId' });
    const noModule = bodyOf(row);
    delete noModule.modules.audit;
    const missing = await send(SAHIB, 'PUT', '/users/u-agr/permissions', noModule);
    expect(missing.error?.details).toMatchObject({ field: 'modules' });
    const twice = bodyOf(row);
    twice.toggles.push(twice.toggles[0]!);
    const repeated = await send(SAHIB, 'PUT', '/users/u-agr/permissions', twice);
    expect(repeated.status).toBe(422);
    expect(repeated.error?.details).toMatchObject({ field: 'toggles' });
    const belowFull = bodyOf(row, (next) => {
      next.modules.orchards = 'VIEW';
      next.toggles = next.toggles.map((item) =>
        item.module === 'orchards' && item.key === 'DELETE' ? { ...item, on: true } : item,
      );
    });
    const bound = await send(SAHIB, 'PUT', '/users/u-agr/permissions', belowFull);
    expect(bound.status).toBe(422);
    expect(bound.error?.details).toMatchObject({ field: 'toggles' });
    expect((await overrideZaur()).status).toBe(200);
    // `updatedAt: null` while a row exists, and an old token: 409 3.0.4.
    const stale = await send(SAHIB, 'PUT', '/users/u-agr/permissions', bodyOf(row));
    expect(stale.status).toBe(409);
    expect(stale.error?.rule).toBe('3.0.4');
  });

  test('B26: a change of the Aqronom role on f1 leaves the user row as stored', async () => {
    await overrideZaur();
    const roleRow = roleMatrixOf('f1').find((item) => item.role === 'AGRONOMIST')!;
    const before = roleRow.modules.dashboard;
    const changed = await send(SAHIB, 'PUT', '/roles/AGRONOMIST/modules/dashboard', {
      farmId: 'f1',
      level: before === 'NONE' ? 'VIEW' : 'NONE',
      updatedAt: roleRow.updatedAt,
    });
    expect(changed.status).toBe(200);
    const row = await read('u-agr', 'f1');
    expect(row.hasOverride).toBe(true);
    expect(roleRow.modules.dashboard).not.toBe(before);
    expect(row.modules.dashboard).toBe(before);
    expect(row.modules.finance).toBe('VIEW');
  });

  test('B27: the user role changes on f1 → roleChanged; the rights stay; a PUT clears the flag', async () => {
    await overrideZaur();
    const patched = await send(SAHIB, 'PATCH', '/users/u-agr', {
      role: 'MANAGER',
      updatedAt: ACCOUNTS['u-agr']!.updatedAt,
    });
    expect(patched.status).toBe(200);
    expect((await overridesOf('u-agr'))?.[0]).toEqual({
      farmId: 'f1',
      hasOverride: true,
      roleChanged: true,
    });
    const zaur = USERS.find((user) => user.id === 'u-agr')!;
    expect(permissionOf(zaur, 'f1')).toMatchObject({
      role: 'MANAGER',
      modules: { finance: 'VIEW' },
    });
    const row = await read('u-agr', 'f1');
    expect(row.role).toBe('MANAGER');
    expect((await send(SAHIB, 'PUT', '/users/u-agr/permissions', bodyOf(row))).status).toBe(200);
    expect((await overridesOf('u-agr'))?.[0]?.roleChanged).toBe(false);
  });

  test('B28: f2 cut from the scope drops the row on f2 and journals user_permissions_cleared', async () => {
    const row = await read('u-sebuhi', 'f2');
    expect(
      (
        await send(
          SAHIB,
          'PUT',
          '/users/u-sebuhi/permissions',
          bodyOf(row, (next) => (next.modules.audit = 'NONE')),
        )
      ).status,
    ).toBe(200);
    const patched = await send(SAHIB, 'PATCH', '/users/u-sebuhi', {
      scope: { allFarms: false, farmIds: ['f1'] },
      updatedAt: ACCOUNTS['u-sebuhi']!.updatedAt,
    });
    expect(patched.status).toBe(200);
    expect(await overridesOf('u-sebuhi')).toEqual([
      { farmId: 'f1', hasOverride: false, roleChanged: false },
    ]);
    expect(
      db.auditLog.filter(
        (entry) => entry.operation === 'user_permissions_cleared' && entry.farmId === 'f2',
      ),
    ).toHaveLength(1);
  });

  test('B20 B30: PUT and DELETE journal registry:users with the user, the farm and per-cell diffs; no-ops write none', async () => {
    await overrideZaur();
    const changed = db.auditLog.filter((entry) => entry.operation === 'user_permissions_changed');
    expect(changed).toHaveLength(1);
    expect(changed[0]).toMatchObject({
      sourceModule: 'registry:users',
      sourceEntityId: 'u-agr',
      farmId: 'f1',
    });
    expect(changed[0]!.diff).toEqual(
      expect.arrayContaining([
        { field: 'finance', old: 'NONE', new: 'VIEW' },
        { field: 'finance.SEE_MONEY', old: false, new: true },
      ]),
    );
    // The same row again: nothing written.
    const row = await read('u-agr', 'f1');
    expect((await send(SAHIB, 'PUT', '/users/u-agr/permissions', bodyOf(row))).status).toBe(200);
    expect(
      db.auditLog.filter((entry) => entry.operation === 'user_permissions_changed'),
    ).toHaveLength(1);
    const removed = await send(SAHIB, 'DELETE', '/users/u-agr/permissions?farmId=f1');
    expect(removed.status).toBe(200);
    expect(removed.data).toMatchObject({
      hasOverride: false,
      updatedAt: null,
      modules: { finance: 'NONE' },
    });
    const cleared = db.auditLog.filter((entry) => entry.operation === 'user_permissions_cleared');
    expect(cleared).toHaveLength(1);
    expect(cleared[0]!.diff).toEqual(
      expect.arrayContaining([{ field: 'finance', old: 'VIEW', new: 'NONE' }]),
    );
    expect((await send(SAHIB, 'DELETE', '/users/u-agr/permissions?farmId=f1')).status).toBe(200);
    expect(
      db.auditLog.filter((entry) => entry.operation === 'user_permissions_cleared'),
    ).toHaveLength(1);
    expect(operationBadge('user_permissions_changed', t).label).toBe(t('audit.operations.changed'));
    expect(operationBadge('user_permissions_cleared', t).label).toBe(t('audit.operations.cleared'));
  });
});

describe('UPR2 users table (D1, D2)', () => {
  test('B1: the button on every other non-OWNER user; none on the own row or an OWNER user', async () => {
    await send(SAHIB, 'POST', '/users', {
      clientUuid: crypto.randomUUID(),
      name: 'İkinci Sahib',
      email: 'sahib2@shoomla.az',
      role: 'OWNER',
      scope: { allFarms: true },
    });
    const { table } = await openUsers();
    await waitFor(() => expect(rowOf(table, 'İkinci Sahib')).toBeTruthy());
    for (const name of [ZAUR, SEBUHI, 'Rəşad Hüseynov'])
      expect(
        within(rowOf(table, name)).getByRole('button', { name: `${BUTTON}: ${name}` }),
      ).toHaveAttribute('title', BUTTON);
    for (const name of ['Elçin Şəfa', 'İkinci Sahib'])
      expect(
        within(rowOf(table, name)).queryByRole('button', { name: `${BUTTON}: ${name}` }),
      ).toBeNull();
  });

  test('B2 B3 B4 B5: the pill on the header farm with a row, none on the other, all farms with the names, · rol dəyişib', async () => {
    await overrideZaur('f1');
    let app = await openUsers('f1');
    expect(within(rowOf(app.table, ZAUR)).getByText(PILL)).toBeInTheDocument();
    expect(within(rowOf(app.table, SEBUHI)).queryByText(PILL)).toBeNull();
    cleanup();
    app = await openUsers('f2');
    expect(within(rowOf(app.table, ZAUR)).queryByText(PILL)).toBeNull();
    cleanup();
    app = await openUsers('all');
    const pill = within(rowOf(app.table, ZAUR)).getByText(PILL);
    expect(pill.getAttribute('title')).toContain('Quba Bağı');
    expect(pill.getAttribute('title')).not.toContain('Şamaxı Bağı');
    cleanup();
    await send(SAHIB, 'PATCH', '/users/u-agr', {
      role: 'MANAGER',
      updatedAt: ACCOUNTS['u-agr']!.updatedAt,
    });
    app = await openUsers('f1');
    expect(within(rowOf(app.table, ZAUR)).getByText(`${PILL} · rol dəyişib`)).toBeInTheDocument();
  });
});

describe('UPR2 dialog (D3 .. D5)', () => {
  test('B6: head, description, the role row, status, Yadda saxla disabled, no Rola qaytar', async () => {
    const { dialog } = await openDialog();
    expect(within(dialog).getByText('Aqronom · Quba Bağı')).toBeInTheDocument();
    expect(within(dialog).getByText(SAME)).toBeInTheDocument();
    expect(saveButton(dialog)).toBeDisabled();
    expect(within(dialog).queryByRole('button', { name: RESET })).toBeNull();
    const roleRow = roleMatrixOf('f1').find((item) => item.role === 'AGRONOMIST')!;
    for (const module of MODULES) {
      const label = t(`shell.nav.${module}`);
      const value = t(`registry.roles.options.${roleRow.modules[module]}`);
      expect(level(dialog, label, value)).toHaveAttribute('aria-pressed', 'true');
    }
    expect(within(dialog).queryAllByText(PILL)).toEqual([]);
  });

  test('B7 B8: two farms under «Bütün bağlar»: select with the first farm; a change reads the other; disabled while changed', async () => {
    const reads = recordRequests('GET', PERMS);
    const { dialog, user } = await openDialog(SEBUHI, 'all');
    const select = within(dialog).getByRole('combobox', { name: 'Bağ' });
    expect(select).toHaveValue('f1');
    await user.selectOptions(select, 'f2');
    await waitFor(() => expect(reads.some((url) => url.includes('farmId=f2'))).toBe(true));
    await within(dialog).findByText('Menecer · Şamaxı Bağı');
    await user.click(level(dialog, ORCHARDS, 'Görmür'));
    expect(select).toBeDisabled();
  });

  test('B9: the level already set changes nothing', async () => {
    const { dialog, user } = await openDialog();
    await user.click(level(dialog, 'Maliyyə', 'Görmür'));
    expect(saveButton(dialog)).toBeDisabled();
  });

  test('B10: Finance «Baxır» with money off → the toast, the level stays', async () => {
    const { dialog, user } = await openDialog();
    await user.click(level(dialog, 'Maliyyə', 'Baxır'));
    expect(await screen.findByText(MONEY_OFF)).toBeInTheDocument();
    expect(level(dialog, 'Maliyyə', 'Görmür')).toHaveAttribute('aria-pressed', 'true');
    expect(saveButton(dialog)).toBeDisabled();
  });

  test('B11: money on, then Finance «Baxır»: set, the switch hidden, the Finance row marked', async () => {
    const { dialog, user } = await openDialog();
    await user.click(moneySwitch(dialog)!);
    const financeRow = within(dialog).getByRole('group', { name: 'Maliyyə' }).parentElement!;
    expect(within(financeRow).getByText(PILL)).toBeInTheDocument();
    await user.click(level(dialog, 'Maliyyə', 'Baxır'));
    expect(level(dialog, 'Maliyyə', 'Baxır')).toHaveAttribute('aria-pressed', 'true');
    expect(moneySwitch(dialog)).toBeNull();
    expect(within(financeRow).getByText(PILL)).toBeInTheDocument();
    expect(saveButton(dialog)).toBeEnabled();
  });

  test('B12: Tam with a Tam-bound toggle on, then «Baxır»: the toggle goes off and is locked', async () => {
    const { dialog, user } = await openDialog();
    const orchards = t('shell.nav.orchards');
    await user.click(level(dialog, orchards, 'Tam'));
    const toggle = () => within(dialog).getByRole('switch', { name: `${orchards}: Silə bilər` });
    await user.click(toggle());
    expect(toggle()).toHaveAttribute('aria-checked', 'true');
    await user.click(level(dialog, orchards, 'Baxır'));
    expect(toggle()).toHaveAttribute('aria-checked', 'false');
    expect(toggle()).toBeDisabled();
    expect(within(dialog).getAllByText(t('registry.roles.needsFull')).length).toBeGreaterThan(0);
  });

  test('B13 B15: one PUT of the whole row on a double click; toast; closes; the pill appears', async () => {
    const puts = recordRequests('PUT', PERMS);
    let sent: unknown;
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'PUT' && PERMS.test(new URL(request.url).pathname))
        void request
          .clone()
          .json()
          .then((body: unknown) => {
            sent = body;
          });
    });
    const { dialog, user, table } = await openDialog();
    await user.click(moneySwitch(dialog)!);
    await user.click(level(dialog, 'Maliyyə', 'Baxır'));
    await slowDoubleClick(saveButton(dialog));
    expect(await screen.findByText('Fərdi icazələr yadda saxlandı')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(puts).toHaveLength(1);
    const body = sent as {
      farmId: string;
      modules: Record<string, string>;
      toggles: Toggle[];
      updatedAt: null;
    };
    expect(body.farmId).toBe('f1');
    expect(body.updatedAt).toBeNull();
    expect(Object.keys(body.modules).toSorted()).toEqual([...MODULES].toSorted());
    expect(body.modules.finance).toBe('VIEW');
    expect(body.toggles).toHaveLength(roleMatrixOf('f1')[0]!.toggles.length);
    expect(body.toggles).toContainEqual({ module: 'finance', key: 'SEE_MONEY', on: true });
    expect(body.toggles.every((item) => !('requiresFull' in item))).toBe(true);
    await waitFor(() => expect(within(rowOf(table, ZAUR)).getByText(PILL)).toBeInTheDocument());
  });

  test('B14: reopened after a save: the status with the date, Rola qaytar, the saved values', async () => {
    await overrideZaur();
    const { dialog } = await openDialog();
    expect(within(dialog).getByText(/^Roldan fərqli · son dəyişiklik /)).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: RESET })).toBeInTheDocument();
    expect(level(dialog, 'Maliyyə', 'Baxır')).toHaveAttribute('aria-pressed', 'true');
  });

  test('B16: 409 → the stale text, the row read again, the dialog stays', async () => {
    const reads = recordRequests('GET', PERMS);
    server.use(
      http.put(`${v1}/users/:id/permissions`, () =>
        HttpResponse.json(
          { error: { code: 'STALE_UPDATE', message: 'stale', rule: '3.0.4' } },
          { status: 409 },
        ),
      ),
    );
    const { dialog, user } = await openDialog();
    const before = reads.length;
    await user.click(level(dialog, ORCHARDS, 'Görmür'));
    await user.click(saveButton(dialog));
    expect(await screen.findByText(t('common.errors.stale'))).toBeInTheDocument();
    await waitFor(() => expect(reads.length).toBeGreaterThan(before));
    expect(screen.getByRole('dialog', { name: `${BUTTON} — ${ZAUR}` })).toBeInTheDocument();
  });

  test('B17: 422 4.3-money-finance → the money text; stays', async () => {
    server.use(
      http.put(`${v1}/users/:id/permissions`, () =>
        HttpResponse.json(
          { error: { code: 'VALIDATION', message: 'money', rule: '4.3-money-finance' } },
          { status: 422 },
        ),
      ),
    );
    const { dialog, user } = await openDialog();
    await user.click(level(dialog, ORCHARDS, 'Görmür'));
    await user.click(saveButton(dialog));
    expect(await screen.findByText(MONEY_OFF)).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: `${BUTTON} — ${ZAUR}` })).toBeInTheDocument();
  });

  test('B18: 403 / 500 → the common text; stays; the button again enabled', async () => {
    for (const status of [403, 500]) {
      server.use(
        http.put(`${v1}/users/:id/permissions`, () =>
          HttpResponse.json(
            { error: { code: status === 403 ? 'FORBIDDEN_SCOPE' : 'INTERNAL', message: 'x' } },
            { status },
          ),
        ),
      );
      const { dialog, user } = await openDialog();
      await user.click(level(dialog, ORCHARDS, 'Görmür'));
      await user.click(saveButton(dialog));
      await waitFor(() => expect(saveButton(dialog)).toBeEnabled());
      expect(screen.getByRole('dialog', { name: `${BUTTON} — ${ZAUR}` })).toBeInTheDocument();
      cleanup();
    }
  });

  test('B19 B20: Rola qaytar asks first; İmtina sends nothing; confirmed → DELETE, toast, closes, the pill goes', async () => {
    await overrideZaur();
    const deletes = recordRequests('DELETE', PERMS);
    const { dialog, user, table } = await openDialog();
    await user.click(within(dialog).getByRole('button', { name: RESET }));
    let ask = await screen.findByRole('dialog', { name: `${ZAUR} rolun icazələrinə qaytarılsın?` });
    await user.click(within(ask).getByRole('button', { name: 'İmtina' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /qaytarılsın/ })).toBeNull());
    expect(deletes).toEqual([]);
    expect(screen.getByRole('dialog', { name: `${BUTTON} — ${ZAUR}` })).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: RESET }));
    ask = await screen.findByRole('dialog', { name: `${ZAUR} rolun icazələrinə qaytarılsın?` });
    await user.click(within(ask).getByRole('button', { name: RESET }));
    expect(await screen.findByText('Rolun icazələrinə qaytarıldı')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(deletes).toHaveLength(1);
    await waitFor(() => expect(within(rowOf(table, ZAUR)).queryByText(PILL)).toBeNull());
  });

  test('B21: a clean dialog closes on Escape and on İmtina', async () => {
    const { dialog, user } = await openDialog();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(dialog).not.toBeInTheDocument();
    cleanup();
    const again = await openDialog();
    await again.user.click(within(again.dialog).getByRole('button', { name: 'İmtina' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  test('B22: a changed dialog asks on Escape; «Formaya qayıt» keeps the draft', async () => {
    const { dialog, user } = await openDialog();
    await user.click(level(dialog, ORCHARDS, 'Görmür'));
    await user.keyboard('{Escape}');
    expect(await screen.findByText(t('common.discard.title'))).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: t('common.discard.back') }));
    await waitFor(() => expect(screen.queryByText(t('common.discard.title'))).toBeNull());
    expect(level(dialog, ORCHARDS, 'Görmür')).toHaveAttribute('aria-pressed', 'true');
    expect(saveButton(dialog)).toBeEnabled();
  });

  test('B23: Escape while the PUT runs keeps it open', async () => {
    const release = holdRequests('put', '/v1/users/u-agr/permissions');
    const { dialog, user } = await openDialog();
    await user.click(level(dialog, ORCHARDS, 'Görmür'));
    await user.click(saveButton(dialog));
    await waitFor(() => expect(saveButton(dialog)).toBeDisabled());
    act(() => {
      fireEvent.keyDown(dialog, { key: 'Escape' });
    });
    expect(screen.getByRole('dialog', { name: `${BUTTON} — ${ZAUR}` })).toBeInTheDocument();
    release();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  test('B24: the read fails → ErrorState with retry, no save', async () => {
    server.use(
      http.get(`${v1}/users/:id/permissions`, () =>
        HttpResponse.json({ error: { code: 'INTERNAL', message: 'x' } }, { status: 500 }),
      ),
    );
    const app = await openUsers();
    await app.user.click(
      within(rowOf(app.table, ZAUR)).getByRole('button', { name: `${BUTTON}: ${ZAUR}` }),
    );
    const dialog = await screen.findByRole('dialog', { name: `${BUTTON} — ${ZAUR}` });
    expect(
      await within(dialog).findByRole('button', { name: t('common.actions.retry') }),
    ).toBeInTheDocument();
    expect(within(dialog).queryByRole('button', { name: SAVE })).toBeNull();
  });

  test('B25 app: after the override the Aqronom sees Maliyyə in the nav on f1', async () => {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('aqronom@shoomla.az');
    renderApp(MODULE_PATHS.dashboard);
    let nav = (await screen.findAllByRole('navigation', { name: t('shell.mainNav') }))[0]!;
    expect(within(nav).queryByRole('link', { name: t('shell.nav.finance') })).toBeNull();
    cleanup();
    await overrideZaur();
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('aqronom@shoomla.az');
    renderApp(MODULE_PATHS.dashboard);
    nav = (await screen.findAllByRole('navigation', { name: t('shell.mainNav') }))[0]!;
    expect(
      await within(nav).findByRole('link', { name: t('shell.nav.finance') }),
    ).toBeInTheDocument();
  });
});
