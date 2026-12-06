// Group RE (role editor, owner Q458 b, Müzakirə 2026-11-19 1a .. 1f), sub-slice RE5
// (docs/inventory/drafts/registry-role-editor-re.md «RE5 - the app reads the caller's effective permissions», rows
// RE5-1 .. RE5-18): `/me` carries the caller's level per module and its «əlavə icazə» toggles per farm (`permissions`,
// AN-314, pending BR-13); the nav, the landing, the write buttons and the mock guard decide by the farm the screen or the
// request is about («Bütün bağlar»: a module shows when one farm shows it, a write needs every farm); the toggles gate
// their actions (Q575 c: the Mühasib keeps salary and the Reyestr delete with Reyestr «Baxır»); the mock refusal is the
// backend's 403 `FORBIDDEN_SCOPE` (cmp-core #7); a 403, a farm switch and a window focus read `/me` again (Q492 a).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { EMPLOYEES } from '@/mocks/fieldWork';
import { MOCK_PASSWORD, USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES, type ModuleId } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const OPERATOR = 'operator@shoomla.az';
const MUHASIB = 'muhasib@shoomla.az';
const MENECER = 'menecer@shoomla.az';
const SEBUHI = 'sebuhi@shoomla.az';

type Json = { data?: unknown; error?: { code?: string; rule?: string; details?: unknown } };
type Row = {
  role: string;
  updatedAt: string;
  modules: Record<ModuleId, string>;
  toggles: { module: string; key: string; on: boolean }[];
};
type Permission = {
  farmId: string;
  role: string;
  modules: Record<ModuleId, string>;
  toggles: { module: string; key: string }[];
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

async function rowOf(role: string, farmId: string) {
  const { data } = await send(SAHIB, 'GET', `/roles?farmId=${farmId}`);
  return (data as Row[]).find((row) => row.role === role)!;
}

/** The Sahib picks a level in the role editor (RE1 API). */
async function setLevel(farmId: string, role: string, module: ModuleId, level: string) {
  const row = await rowOf(role, farmId);
  const result = await send(SAHIB, 'PUT', `/roles/${role}/modules/${module}`, {
    farmId,
    level,
    updatedAt: row.updatedAt,
  });
  expect(result.status).toBe(200);
}

/** The Sahib switches a toggle in the role editor (RE2 API). */
async function setToggle(farmId: string, role: string, toggle: string, on: boolean) {
  const [module, key] = toggle.split('.');
  const row = await rowOf(role, farmId);
  const result = await send(SAHIB, 'PUT', `/roles/${role}/modules/${module}/toggles/${key}`, {
    farmId,
    on,
    updatedAt: row.updatedAt,
  });
  expect(result.status).toBe(200);
}

/** A user who holds a role per farm (RE4, owner Q486 a), arranged in the mock store. */
function farmRoles(email: string, roles: Record<string, string>) {
  const user = USERS.find((item) => item.email === email)!;
  user.farmRoles = Object.entries(roles).map(([farmId, role]) => ({ farmId, role }) as never);
  user.role = Object.values(roles)[0] as never;
}

async function navLabels() {
  const nav = (await screen.findAllByRole('navigation', { name: t('shell.mainNav') }))[0]!;
  await within(nav).findAllByRole('link');
  return within(nav)
    .getAllByRole('link')
    .map((link) => link.getAttribute('aria-label') ?? link.textContent.trim());
}

const label = (module: ModuleId) => t(`shell.nav.${module}`);

function open(email: string, path: string, farm: string | null = 'f1') {
  useFarmScopeStore.setState({ selection: farm ?? 'all' });
  signInAs(email);
  return renderApp(path);
}

async function openJournal(email: string, farm = 'f1') {
  const app = open(email, MODULE_PATHS.fieldWork, farm);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
  if (clear) await app.user.click(clear);
  await screen.findByText('Sİ-001');
  return app;
}

describe('RE5 the caller’s levels and toggles per farm (AN-314, pending BR-13)', () => {
  test('RE5-1: `/me` carries a level per module and the toggles on, per farm, with the role there', async () => {
    farmRoles(SEBUHI, { f1: 'MANAGER', f2: 'VIEWER' });
    const me = await send(SEBUHI, 'GET', '/auth/me');
    const permissions = (me.data as { permissions: Permission[] }).permissions;
    expect(permissions.map((item) => [item.farmId, item.role])).toEqual([
      ['f1', 'MANAGER'],
      ['f2', 'VIEWER'],
    ]);
    expect(permissions[0]!.modules).toMatchObject({ finance: 'FULL', registry: 'FULL' });
    expect(permissions[1]!.modules).toMatchObject({ finance: 'VIEW', orchards: 'VIEW' });
    expect(permissions[0]!.toggles).toContainEqual({ module: 'fieldWork', key: 'CANCEL_PLAN' });
    expect(permissions[1]!.toggles).toEqual([{ module: 'finance', key: 'SEE_MONEY' }]);
  });

  test('RE5-1: a level the Sahib changes on one farm reaches `/me` on that farm only', async () => {
    await setLevel('f2', 'ACCOUNTANT', 'plantings', 'VIEW');
    const me = await send(MUHASIB, 'GET', '/auth/me');
    const byFarm = Object.fromEntries(
      (me.data as { permissions: Permission[] }).permissions.map((item) => [
        item.farmId,
        item.modules.plantings,
      ]),
    );
    expect(byFarm).toMatchObject({ f1: 'NONE', f2: 'VIEW' });
  });
});

describe('RE5 security: a per-farm user acts on each farm with that farm’s rights', () => {
  test('mock: Menecer on Quba writes there; Baxış on Şamaxı is refused 403 FORBIDDEN_SCOPE', async () => {
    farmRoles(SEBUHI, { f1: 'MANAGER', f2: 'VIEWER' });
    const quba = await send(SEBUHI, 'POST', '/parcels', { farmId: 'f1' });
    expect(quba.status).toBe(422);
    const samaxi = await send(SEBUHI, 'POST', '/parcels', { farmId: 'f2' });
    expect([samaxi.status, samaxi.error?.code]).toEqual([403, 'FORBIDDEN_SCOPE']);
    const query = await send(SEBUHI, 'GET', '/finance/summary?farmId=f2');
    expect(query.status).not.toBe(403);
  });

  test('mock: a write by a record’s id is decided on the record’s farm (no farm in the query or body)', async () => {
    farmRoles(SEBUHI, { f1: 'MANAGER', f2: 'VIEWER' });
    // we-25 is a Şamaxı line (Baxış there): refused; we-1 is a Quba line (Menecer there): past the role check.
    const samaxi = await send(SEBUHI, 'POST', '/work-entries/we-25/phi-reopen', {});
    expect([samaxi.status, samaxi.error?.code]).toEqual([403, 'FORBIDDEN_SCOPE']);
    const quba = await send(SEBUHI, 'POST', '/work-entries/we-1/phi-reopen', {});
    expect(quba.status).not.toBe(403);
  });

  test('app: no write controls on the farm where the role is lower, the banner instead', async () => {
    farmRoles(SEBUHI, { f1: 'MANAGER', f2: 'VIEWER' });
    open(SEBUHI, MODULE_PATHS.orchards, 'f2');
    expect(await screen.findByText(t('common.readOnlyRole'))).toBeInTheDocument();
  });

  test('app: the same user on the farm where it is Menecer has no banner', async () => {
    farmRoles(SEBUHI, { f1: 'MANAGER', f2: 'VIEWER' });
    open(SEBUHI, MODULE_PATHS.orchards, 'f1');
    await screen.findByRole('heading', { name: label('orchards') });
    await waitFor(() => expect(screen.queryByText(t('common.readOnlyRole'))).toBeNull());
  });

  test('cmp-core #7: the mock role refusal is the backend code FORBIDDEN_SCOPE', async () => {
    const result = await send('aqronom@shoomla.az', 'POST', '/parties', {});
    expect([result.status, result.error?.code]).toEqual([403, 'FORBIDDEN_SCOPE']);
  });
});

describe('RE5 levels', () => {
  test('RE5-2: Operator · Texnika Tam on Quba: the nav has «Texnika»', async () => {
    await setLevel('f1', 'OPERATOR', 'machinery', 'FULL');
    open(OPERATOR, '/');
    await waitFor(async () => expect(await navLabels()).toContain(label('machinery')));
  });

  test('RE5-3: Operator · Sahə işləri Baxır: in the nav, the banner, no plan; the mock refuses the plan', async () => {
    await setLevel('f1', 'OPERATOR', 'fieldWork', 'VIEW');
    await openJournal(OPERATOR);
    expect(await navLabels()).toContain(label('fieldWork'));
    expect(screen.getByText(t('common.readOnlyRole'))).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: t('fieldWork.add') })).toBeNull();
    const plan = await send(OPERATOR, 'POST', '/work-entries', { farmId: 'f1' });
    expect([plan.status, plan.error?.code]).toEqual([403, 'FORBIDDEN_SCOPE']);
  });

  test('RE5-4: a module set to Görmür: its address sends the user to the landing module', async () => {
    await setLevel('f1', 'OPERATOR', 'irrigation', 'NONE');
    const { router } = open(OPERATOR, MODULE_PATHS.irrigation);
    await waitFor(() => expect(router.state.location.pathname).toBe(MODULE_PATHS.fieldWork));
    expect(await navLabels()).not.toContain(label('irrigation'));
  });

  test('RE5-5: «Bütün bağlar»: a module visible on one covered farm is in the nav', async () => {
    await setLevel('f2', 'ACCOUNTANT', 'plantings', 'VIEW');
    open(MUHASIB, '/', null);
    await waitFor(async () => expect(await navLabels()).toContain(label('plantings')));
  });

  test('RE5-5: the same Mühasib on Quba does not have it', async () => {
    await setLevel('f2', 'ACCOUNTANT', 'plantings', 'VIEW');
    open(MUHASIB, '/', 'f1');
    const labels = await navLabels();
    expect(labels).toContain(label('finance'));
    expect(labels).not.toContain(label('plantings'));
  });

  test('RE5-6: a created role with modules signs in and lands on its first visible module', async () => {
    const created = await send(SAHIB, 'POST', '/custom-roles', {
      clientUuid: crypto.randomUUID(),
      name: 'QA RE5 Rol',
    });
    // FX3a: the answer is the role's row (`RoleResponseDTO`); the created role is its `customRole`.
    const role = (created.data as { customRole: { id: string } }).customRole.id;
    await setLevel('f1', role, 'orchards', 'VIEW');
    await setLevel('f1', role, 'materials', 'FULL');
    const nigar = USERS.find((item) => item.email === 'baxis@shoomla.az')!;
    nigar.role = role as never;
    const { user, router } = renderApp(ROUTES.login);
    await user.type(await screen.findByLabelText(t('auth.email')), 'baxis@shoomla.az');
    await user.type(screen.getByLabelText(t('auth.password')), MOCK_PASSWORD);
    await user.click(screen.getByRole('button', { name: t('auth.submit') }));
    await waitFor(() => expect(router.state.location.pathname).toBe(MODULE_PATHS.orchards));
    expect(await navLabels()).toEqual([label('orchards'), label('materials')]);
    // Its reads pass by its levels: the parcel list of Quba.
    expect((await send('baxis@shoomla.az', 'GET', '/parcels?farmId=f1')).status).toBe(200);
    // The Sahib's own reads stay refused (the role matrix, the users), whatever the role sees.
    expect((await send('baxis@shoomla.az', 'GET', '/roles?farmId=f1')).status).toBe(403);
    expect((await send('baxis@shoomla.az', 'GET', '/users?page=1&limit=20')).status).toBe(403);
    // Görmür elsewhere: field work refused.
    expect((await send('baxis@shoomla.az', 'POST', '/work-entries', { farmId: 'f1' })).status).toBe(
      403,
    );
  });
});

describe('RE5 toggles', () => {
  // The wage share, the crew total and the day rate go to the Operator whatever the toggle (owner §30 Q2 = b, Q540 a,
  // BW8g1); the money keys the backend leaves out without the finance read (`driverWage`, `pieceRateE4`, `pieceWage`)
  // follow it.
  test('RE5-7: money off (the Operator’s default): no money keys in its field-work rows', async () => {
    const result = await send(OPERATOR, 'GET', '/work-entries?farmId=f1&page=1&limit=100');
    const rows = result.data as Record<string, unknown>[];
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((row) => !('driverWage' in row) && !('pieceRateE4' in row))).toBe(true);
  });

  test('RE5-8: money on for the Operator on Quba only: amounts on Quba, not on Şamaxı', async () => {
    farmRoles(SEBUHI, { f1: 'OPERATOR', f2: 'OPERATOR' });
    await setToggle('f1', 'OPERATOR', 'finance.SEE_MONEY', true);
    const quba = await send(SEBUHI, 'GET', '/work-entries?farmId=f1&page=1&limit=100');
    const samaxi = await send(SEBUHI, 'GET', '/work-entries?farmId=f2&page=1&limit=100');
    expect((quba.data as Record<string, unknown>[]).every((row) => 'driverWage' in row)).toBe(true);
    expect((samaxi.data as Record<string, unknown>[]).some((row) => 'driverWage' in row)).toBe(
      false,
    );
  });

  test('RE5-9: «Baxır» includes export: the Operator with Maliyyə Baxır and money gets the finance file', async () => {
    const path = '/exports/preview?type=fin&farmId=f1';
    expect((await send(OPERATOR, 'GET', path)).status).toBe(403);
    // Owner rule Q611 (OA4): the money first, then Maliyyə.
    await setToggle('f1', 'OPERATOR', 'finance.SEE_MONEY', true);
    await setLevel('f1', 'OPERATOR', 'finance', 'VIEW');
    expect((await send(OPERATOR, 'GET', path)).status).toBe(200);
  });

  test('RE5-10: «Günlük haqqı dəyişə bilər» on: the Operator’s rate passes the mock (off: 422 3.6.4-rate)', async () => {
    const body = () => ({
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      businessDate: '2026-11-20',
      responsibleId: 'u-op',
      workers: [{ categoryId: 'wc-x', headcount: 1, gender: 'MALE', rate: 3000 }],
      staffIds: [],
      payMode: 'DAILY',
      entries: [{ parcelId: 'f1k1', taskTypeId: 'tt-x' }],
    });
    const off = await send(OPERATOR, 'POST', '/work-entries', body());
    expect(off.error?.rule).toBe('3.6.4-rate');
    await setToggle('f1', 'OPERATOR', 'fieldWork.SET_DAY_RATE', true);
    const on = await send(OPERATOR, 'POST', '/work-entries', body());
    expect(on.error?.rule).not.toBe('3.6.4-rate');
  });

  test('RE5-11: «Planı ləğv edə bilər» off for the Operator: no cancel on pending lines; the mock refuses', async () => {
    await setToggle('f1', 'OPERATOR', 'fieldWork.CANCEL_PLAN', false);
    await openJournal(OPERATOR);
    expect(
      screen.queryByRole('button', {
        name: t('fieldWork.journal.cancelEntry', { docNo: 'Sİ-011' }),
      }),
    ).toBeNull();
    const result = await send(OPERATOR, 'POST', '/work-entries/no-such-line/cancel', {
      farmId: 'f1',
      reason: 'test səbəb',
    });
    expect([result.status, result.error?.code]).toEqual([403, 'FORBIDDEN_SCOPE']);
  });

  test('RE5-12: «PHI-ni bağlaya bilər» on for the Operator: the mock lets the resolve through', async () => {
    const body = { farmId: 'f1', reason: 'yoxlanıldı' };
    expect(
      (await send(OPERATOR, 'POST', '/work-entries/no-such-line/phi-resolution', body)).status,
    ).toBe(403);
    await setToggle('f1', 'OPERATOR', 'fieldWork.RESOLVE_PHI', true);
    expect(
      (await send(OPERATOR, 'POST', '/work-entries/no-such-line/phi-resolution', body)).status,
    ).toBe(404);
  });

  test('RE5-13: «Maaşı dəyişə bilər» on for the Menecer: the salary change passes', async () => {
    const person = EMPLOYEES.find((item) => item.id === 'emp-f1-1')!;
    const patch = () =>
      send(MENECER, 'PATCH', '/employees/emp-f1-1', {
        updatedAt: person.updatedAt,
        salary: 90_000,
      });
    expect((await patch()).error?.rule).toBe('3.10.5-pending-salary');
    await setToggle('f1', 'MANAGER', 'registry.SET_SALARY', true);
    expect((await patch()).status).toBe(200);
  });

  test('RE5-14: «Dövrü bağlaya bilər» on for the Mühasib: the lock moves forward (no person grant)', async () => {
    const settings = await send(SAHIB, 'GET', '/farm-settings?farmId=f1');
    const updatedAt = (settings.data as { updatedAt: string }).updatedAt;
    const body = { farmId: 'f1', lockDate: '2026-01-31', updatedAt };
    expect((await send(MUHASIB, 'PUT', '/farm-settings/lock-date/forward', body)).status).toBe(403);
    await setLevel('f1', 'ACCOUNTANT', 'finance', 'FULL');
    await setToggle('f1', 'ACCOUNTANT', 'finance.LOCK_PERIOD', true);
    expect((await send(MUHASIB, 'PUT', '/farm-settings/lock-date/forward', body)).status).toBe(200);
  });

  test('RE5-15: Reyestr «Silə bilər» off for the Mühasib: no delete; the mock refuses', async () => {
    await setToggle('f1', 'ACCOUNTANT', 'registry.DELETE', false);
    const result = await send(MUHASIB, 'DELETE', '/parties/pty-c-05?farmId=f1');
    expect([result.status, result.error?.code]).toEqual([403, 'FORBIDDEN_SCOPE']);
  });
});

describe('RE5 Q575 c: today’s Mühasib rights hold with Reyestr «Baxır» (Q268 a, Q301 a, W8-26)', () => {
  test('the Mühasib edits a party, deletes one and changes a salary', async () => {
    const party = await send(MUHASIB, 'GET', '/parties/pty-c-02?farmId=f1');
    const updatedAt = (party.data as { updatedAt: string }).updatedAt;
    expect(
      (await send(MUHASIB, 'PATCH', '/parties/pty-c-02', { farmId: 'f1', updatedAt, note: 'RE5' }))
        .status,
    ).toBe(200);
    // Past the role check (the party's open balance then answers 422, BE party.service.ts:178-196).
    const deleted = await send(MUHASIB, 'DELETE', '/parties/pty-c-05?farmId=f1');
    expect(deleted.status).not.toBe(403);
    const person = EMPLOYEES.find((item) => item.id === 'emp-f1-1')!;
    expect(
      (
        await send(MUHASIB, 'PATCH', '/employees/emp-f1-1', {
          updatedAt: person.updatedAt,
          salary: 90_000,
        })
      ).status,
    ).toBe(200);
  });
});

describe('RE5-17 the app reads the permissions again (owner Q492 a)', () => {
  test('a 403 answer, a farm switch and a window focus read `/me` again', async () => {
    const seen = recordRequests('GET', '/v1/auth/me');
    open(MENECER, MODULE_PATHS.orchards, 'f1');
    await screen.findByRole('heading', { name: label('orchards') });
    await waitFor(() => expect(seen.length).toBe(1));
    // TanStack Query's focus manager listens to `visibilitychange` (a return to the tab or window).
    fireEvent(window, new Event('visibilitychange'));
    await waitFor(() => expect(seen.length).toBe(2));
    useFarmScopeStore.getState().select('f2');
    await waitFor(() => expect(seen.length).toBe(3));
  });

  test('a write the API refuses with 403 reads `/me` again and the screen follows the new level', async () => {
    const seen = recordRequests('GET', '/v1/auth/me');
    const { user } = await openJournal(OPERATOR);
    const before = seen.length;
    // The Sahib lowers the Operator's field work while it is signed in: its next write is refused.
    await setLevel('f1', 'OPERATOR', 'fieldWork', 'VIEW');
    await user.click(
      screen.getByRole('button', { name: t('fieldWork.journal.cancelEntry', { docNo: 'Sİ-011' }) }),
    );
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByRole('textbox'), 'test səbəb');
    await user.click(within(dialog).getByRole('button', { name: /ləğv/i }));
    await waitFor(() => expect(seen.length).toBeGreaterThan(before));
    expect(await screen.findByText(t('common.readOnlyRole'))).toBeInTheDocument();
  });
});

// FINAL-2026-12 FF-X-2 (docs/inventory/drafts/ff-frontend-fixes.md FF-2): the lease fee, the pay and the schedule are
// money read = the «Pul məbləğlərini görür» toggle (head «Money read», Q488 a), as the kvartal export; Q608 a keeps
// the Aqronom without it by default.
describe('FF-X-2 tenure money follows the money toggle', () => {
  const lease = async () =>
    (await screen.findByText('İcarə şərtləri', { selector: 'dt' })).nextElementSibling!;

  test('the Aqronom with the toggle on reads the fee and the schedule', async () => {
    await setToggle('f1', 'AGRONOMIST', 'finance.SEE_MONEY', true);
    const tenure = await send('aqronom@shoomla.az', 'GET', '/parcels/f1k2/tenure?farmId=f1');
    expect(tenure.data).toHaveProperty('leaseFee');
    const schedule = await send(
      'aqronom@shoomla.az',
      'GET',
      '/parcels/f1k2/lease-schedule?farmId=f1',
    );
    expect(schedule.status).toBe(200);
    open('aqronom@shoomla.az', ROUTES.parcel('f1k2'));
    await waitFor(async () =>
      expect(await lease()).toHaveTextContent(/^120 ₼\/ha\/il · illik ≈ 475 ₼/),
    );
  });

  test('the Mühasib with the toggle off gets no fee keys and reads no schedule', async () => {
    // Owner rule Q611 (OA4): the money goes off only with Maliyyə at «Görmür».
    await setLevel('f1', 'ACCOUNTANT', 'finance', 'NONE');
    await setToggle('f1', 'ACCOUNTANT', 'finance.SEE_MONEY', false);
    const tenure = await send(MUHASIB, 'GET', '/parcels/f1k2/tenure?farmId=f1');
    expect(tenure.data).not.toHaveProperty('leaseFee');
    expect(tenure.data).not.toHaveProperty('leasePay');
    const schedule = await send(MUHASIB, 'GET', '/parcels/f1k2/lease-schedule?farmId=f1');
    expect([schedule.status, schedule.error?.code]).toEqual([403, 'FORBIDDEN_SCOPE']);
    const reads = recordRequests('GET', /\/lease-schedule$/);
    open(MUHASIB, ROUTES.parcel('f1k2'));
    await waitFor(async () => expect(await lease()).toHaveTextContent(/^müqavilə: /));
    expect(reads).toEqual([]);
  });
});
