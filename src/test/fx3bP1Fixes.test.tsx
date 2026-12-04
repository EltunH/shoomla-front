// Fix slice FX3b (docs/inventory/drafts/fx3b-p1-fixes.md, rows FX3b-1 .. FX3b-21): the P1 lines of
// docs/backend/main-2026-11/FRONTEND_FIXES.md outside the role editor, against backend `main` `cdf4568`. FERTIGATION is a
// locked base task with material always (owner decision 3a, replaces Q493 a); an archived farm takes the settlement
// writes only (owner decision 6a, rule F09-1); the base «Suvarma» is not planned (B C4, P:13968, 3.6.5-irrigation); the
// mock guards lakes as the Reyestr subject `registry:lakes` (B C8).
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { onTestFinished } from 'vitest';
import { accessOf, type CurrentUser, type Role } from '@/features/auth';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { fieldWorkPermissions } from '@/features/field-work/permissions';
import { financePermissions } from '@/features/finance/permissions';
import { landPermissions } from '@/features/land/permissions';
import { materialPermissions } from '@/features/materials/permissions';
import { plantingPermissions } from '@/features/plantings/permissions';
import {
  canWriteSettings,
  catalogPermissions,
  partyPermissions,
} from '@/features/registry/permissions';
import { db } from '@/mocks/db';
import { TASK_TYPES } from '@/mocks/fieldWork';
import { FARMS, USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { ApiError, errorMessageKey } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;

type Answer = {
  status: number;
  data?: unknown;
  error?: { code?: string; rule?: string; details?: { field?: string } };
};

/** The mock backend called straight, as the given user. */
async function send(email: string, method: string, path: string, body?: unknown): Promise<Answer> {
  const account = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(account.id).accessToken}`,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  return { status: response.status, ...(text ? (JSON.parse(text) as Omit<Answer, 'status'>) : {}) };
}

/** Şamaxı Bağı (f2) archived for this test (no seed farm is archived; the app has no farm archive yet). */
function archiveShamaxi() {
  const farm = FARMS.find((item) => item.id === 'f2')!;
  farm.status = 'ARCHIVED';
  onTestFinished(() => {
    farm.status = 'ACTIVE';
  });
}

const tomorrow = () => new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
const plan = (farmId: string, taskTypeId: string, parcelId: string) => ({
  clientUuid: crypto.randomUUID(),
  farmId,
  businessDate: tomorrow(),
  payMode: 'DAILY',
  workers: [],
  staffIds: [`emp-${farmId}-1`],
  entries: [{ parcelId, taskTypeId }],
});

const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => within(tr).queryAllByRole('cell')[0]?.textContent.trim() === name) as HTMLElement;

async function openTasks(email = 'sahib@shoomla.az', farm = 'f1') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(email);
  const rendered = renderApp(ROUTES.registryTab('tasks'));
  const table = await screen.findByRole('table');
  await waitFor(() => expect(rowOf(table, 'Fertiqasiya')).toBeTruthy());
  return { ...rendered, table };
}

describe('FERTIGATION is a locked base task with material always (owner 3a)', () => {
  test('FX3b-1 / FX3b-2: the material cell is text and the row has no switch, for a writer at 1280', async () => {
    const { table } = await openTasks();
    const row = rowOf(table, 'Fertiqasiya');
    expect(
      within(row).getByText(t('registry.catalog.tasks.material.alwaysFertigation')),
    ).toBeInTheDocument();
    expect(within(row).queryByRole('switch')).toBeNull();
    expect(within(row).queryByRole('button', { pressed: true })).toBeNull();
    expect(within(row).queryByRole('button', { pressed: false })).toBeNull();
    expect(within(row).getByText(t('registry.catalog.tasks.systemRow'))).toBeInTheDocument();
  });

  test('FX3b-3: the same text for the Menecer and the Baxış', async () => {
    for (const email of ['menecer@shoomla.az', 'baxis@shoomla.az']) {
      const { table } = await openTasks(email);
      expect(
        within(rowOf(table, 'Fertiqasiya')).getByText(
          t('registry.catalog.tasks.material.alwaysFertigation'),
        ),
      ).toBeInTheDocument();
      cleanup();
    }
  });

  test('FX3b-4 / FX3b-5 / FX3b-6: the mock answers locked + material and refuses both switch-offs with 3.10.5-system', async () => {
    const rows = (await send('sahib@shoomla.az', 'GET', '/task-types?farmId=f1&limit=100'))
      .data as {
      id: string;
      systemKey: string | null;
      locked: boolean;
      needsMaterial: boolean;
      updatedAt: string;
    }[];
    const fertigation = rows.find((row) => row.systemKey === 'FERTIGATION')!;
    expect(fertigation).toMatchObject({ locked: true, needsMaterial: true });
    const material = await send('sahib@shoomla.az', 'PATCH', `/task-types/${fertigation.id}`, {
      farmId: 'f1',
      updatedAt: fertigation.updatedAt,
      needsMaterial: false,
    });
    expect(material.status).toBe(422);
    expect(material.error).toMatchObject({
      code: 'VALIDATION',
      rule: '3.10.5-system',
      details: { field: 'needsMaterial' },
    });
    const off = await send('sahib@shoomla.az', 'PATCH', `/task-types/${fertigation.id}`, {
      farmId: 'f1',
      updatedAt: fertigation.updatedAt,
      active: false,
    });
    expect(off.status).toBe(422);
    expect(off.error?.rule).toBe('3.10.5-system');
    const stored = TASK_TYPES.find((item) => item.id === fertigation.id)!;
    expect(stored.active).toBe(true);
  });
});

const user = (role: Role): Pick<CurrentUser, 'role' | 'farms' | 'permissions'> => ({
  role,
  farms: [
    { id: 'f1', name: 'Quba Bağı', status: 'ACTIVE' },
    { id: 'f2', name: 'Şamaxı Bağı', status: 'ARCHIVED' },
  ],
});

describe('an archived farm takes settlement only (owner 6a, F09-1)', () => {
  test('FX3b-8: field work: no plan, complete, water, PHI or attendance approval; the cancel stays (Operator too)', () => {
    for (const role of ['OWNER', 'MANAGER', 'OPERATOR'] as const) {
      const active = fieldWorkPermissions(accessOf(user(role), 'f1'));
      const archived = fieldWorkPermissions(accessOf(user(role), 'f2'));
      expect({ role, plan: active.canPlan, cancel: active.canCancel }).toEqual({
        role,
        plan: true,
        cancel: true,
      });
      expect({
        role,
        plan: archived.canPlan,
        complete: archived.canComplete,
        water: archived.canWriteWater,
        phi: archived.canResolvePhi,
        wage: archived.canSetWage,
        rate: archived.canSetRate,
        attendance: archived.canWriteAttendance,
        approve: archived.canApproveAttendance,
        cancel: archived.canCancel,
      }).toEqual({
        role,
        plan: false,
        complete: false,
        water: false,
        phi: false,
        wage: false,
        rate: false,
        attendance: false,
        approve: false,
        cancel: true,
      });
    }
  });

  test('FX3b-9 / FX3b-10 / FX3b-12: finance: settlement and the Sahib lock stay, the other writes go; money still shows', () => {
    const owner = financePermissions(accessOf(user('OWNER'), 'f2'));
    expect(owner).toMatchObject({
      canWrite: false,
      canSettle: true,
      canPayWages: true,
      canLock: true,
      canLockForward: false,
      canCloseShipment: false,
      canCloseLot: false,
      canEditCapital: false,
    });
    const accountant = financePermissions(accessOf(user('ACCOUNTANT'), 'f2'));
    expect(accountant).toMatchObject({ canWrite: false, canSettle: true, canPayWages: true });
    const manager = financePermissions(accessOf(user('MANAGER'), 'f2'));
    expect(manager).toMatchObject({ canWrite: false, canSettle: false, canPayWages: true });
    expect(financePermissions(accessOf(user('OWNER'), 'f1'))).toMatchObject({
      canWrite: true,
      canSettle: true,
      canEditCapital: true,
    });
    // BG1b G-31: the purchase void is a settlement write, so «Silə bilər» stays readable there (6a).
    expect(materialPermissions(accessOf(user('MANAGER'), 'f2'))).toEqual({
      canWrite: false,
      canDelete: true,
      seesMoney: true,
    });
  });

  test('FX3b-11: land, plantings, materials, parties, catalogues and settings write nothing there', () => {
    const access = accessOf(user('OWNER'), 'f2');
    expect(landPermissions(access).canWrite).toBe(false);
    expect(plantingPermissions(access)).toEqual({
      canWrite: false,
      canDelete: false,
      canManageSeasons: false,
    });
    expect(materialPermissions(access).canWrite).toBe(false);
    expect(partyPermissions(access)).toEqual({ canWrite: false, canDelete: false });
    expect(catalogPermissions(access)).toEqual({ canWrite: false, canDelete: false });
    expect(canWriteSettings(access)).toBe(false);
    expect(landPermissions(accessOf(user('OWNER'), 'f1')).canWrite).toBe(true);
  });

  test('FX3b-13: a 422 F09-1 has its own text', () => {
    const error = new ApiError({
      status: 422,
      code: 'VALIDATION',
      message: 'The farm is archived',
      rule: 'F09-1',
      details: { field: 'farmId' },
    });
    expect(errorMessageKey(error)).toBe('common.errors.archivedFarm');
    expect(t('common.errors.archivedFarm')).not.toBe('common.errors.archivedFarm');
  });

  test('FX3b-7 / FX3b-8: the shell notice on the archived farm, no plan button, no role notice; none on an active farm', async () => {
    archiveShamaxi();
    useFarmScopeStore.setState({ selection: 'f2' });
    signInAs('sahib@shoomla.az');
    renderApp(MODULE_PATHS.fieldWork);
    await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
    expect(await screen.findByText(t('shell.archivedFarmNotice'))).toBeInTheDocument();
    // The supplier write of a party-less credit record is a settlement write too (owner Q647 a; gate BF G-8, NT-3).
    expect(screen.getByText(t('shell.archivedFarmNotice'))).toHaveTextContent(
      'təchizatçının sonradan yazılması',
    );
    expect(screen.queryByRole('button', { name: t('fieldWork.add') })).toBeNull();
    expect(screen.queryByText(t('common.readOnlyRole'))).toBeNull();
  });

  test('FX3b-7: no notice on an active farm', async () => {
    archiveShamaxi();
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    renderApp(MODULE_PATHS.fieldWork);
    expect(await screen.findByRole('button', { name: t('fieldWork.add') })).toBeInTheDocument();
    expect(screen.queryByText(t('shell.archivedFarmNotice'))).toBeNull();
  });

  test('FX3b-9 / FX3b-10: Maliyyə on the archived farm: «Kassa əməliyyatı» stays, «Məsrəf yaz» goes', async () => {
    archiveShamaxi();
    useFarmScopeStore.setState({ selection: 'f2' });
    signInAs('sahib@shoomla.az');
    const { router } = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
    expect(
      await screen.findByRole('button', { name: t('finance.tabs.cash.action') }),
    ).toBeInTheDocument();
    await router.navigate(`${MODULE_PATHS.finance}?tab=opex`);
    await screen.findByRole('heading', { name: t('shell.nav.finance') });
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: t('finance.tabs.cash.action') })).toBeNull(),
    );
    expect(screen.queryByRole('button', { name: t('finance.tabs.opex.action') })).toBeNull();
  });

  test('FX3b-14 / FX3b-15 / FX3b-16: the mock refuses the other writes with F09-1, passes settlement and reads', async () => {
    archiveShamaxi();
    const before = db.workEntries.length;
    const planned = await send(
      'sahib@shoomla.az',
      'POST',
      '/work-entries',
      plan('f2', 'tt-f2-mow', 'f2k1'),
    );
    expect(planned.status).toBe(422);
    expect(planned.error).toMatchObject({
      code: 'VALIDATION',
      rule: 'F09-1',
      details: { field: 'farmId' },
    });
    expect(db.workEntries).toHaveLength(before);
    const party = await send('sahib@shoomla.az', 'POST', '/parties', {
      clientUuid: crypto.randomUUID(),
      farmId: 'f2',
      name: 'QA FX3b',
      type: 'CUSTOMER',
    });
    expect(party.error?.rule).toBe('F09-1');
    const pending = db.workEntries.find(
      (entry) => entry.farmId === 'f2' && entry.status === 'PENDING',
    )!;
    const cancelled = await send('sahib@shoomla.az', 'POST', `/work-entries/${pending.id}/cancel`, {
      farmId: 'f2',
      reason: 'Arxiv bağ sınağı',
    });
    expect(cancelled.error?.rule).not.toBe('F09-1');
    expect(cancelled.status).toBeLessThan(400);
    const lock = await send('sahib@shoomla.az', 'PUT', '/farm-settings/lock-date', {
      farmId: 'f2',
      lockDate: null,
    });
    expect(lock.error?.rule).not.toBe('F09-1');
    expect((await send('sahib@shoomla.az', 'GET', '/parties?farmId=f2')).status).toBe(200);
    expect(
      (await send('sahib@shoomla.az', 'POST', '/work-entries', plan('f1', 'tt-f1-mow', 'f1k1')))
        .status,
    ).toBe(201);
  });
});

describe('the base «Suvarma» is not planned (B C4)', () => {
  test('FX3b-17: the plan drawer offers no «Suvarma» and no legacy fertigation; «Fertiqasiya» stays', async () => {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    const app = renderApp(MODULE_PATHS.fieldWork);
    await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
    await app.user.click(await screen.findByRole('button', { name: t('fieldWork.add') }));
    const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
    const task = within(drawer).getAllByRole('combobox', { name: t('fieldWork.plan.task') })[0]!;
    await app.user.click(task);
    const options = (await within(task.parentElement!).findAllByRole('option')).map(
      (option) => option.textContent,
    );
    expect(options).toContain('Fertiqasiya');
    expect(options).not.toContain('Suvarma');
    expect(options).not.toContain('Fertiqasiya (suvarma+dərman)');
  });

  test('FX3b-18: the mock refuses a plan line of the base IRRIGATION task with 3.6.5-irrigation', async () => {
    const refused = await send(
      'sahib@shoomla.az',
      'POST',
      '/work-entries',
      plan('f1', 'tt-f1-irrigate', 'f1k1'),
    );
    expect(refused.status).toBe(422);
    expect(refused.error).toMatchObject({
      code: 'VALIDATION',
      rule: '3.6.5-irrigation',
      details: { field: 'entries[0].taskTypeId' },
    });
  });
});

describe('lakes are the Reyestr subject `registry:lakes` (B C8)', () => {
  test('FX3b-20: every system role reads `GET /v1/lakes` of its farm', async () => {
    for (const email of [
      'sahib@shoomla.az',
      'menecer@shoomla.az',
      'muhasib@shoomla.az',
      'aqronom@shoomla.az',
      'operator@shoomla.az',
      'baxis@shoomla.az',
    ]) {
      const answer = await send(email, 'GET', '/lakes?farmId=f1&limit=100');
      expect({ email, status: answer.status }).toEqual({ email, status: 200 });
      expect((answer.data as unknown[]).length).toBeGreaterThan(0);
    }
  });
});
