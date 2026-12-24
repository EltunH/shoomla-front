// Group RE5 parity (session brief 2026-11-20): with the seeded default matrix every system role keeps the nav, the landing
// and the write rights it had before the app read `/me` `permissions`. BEFORE was printed from the code at 37e31bc
// (`canSee` / `landingModule` / the per-feature role lists of each role) before RE5 changed it; the rights are those
// that were true. The new keys `fieldWork.canSetRate` and `finance.canLockForward` (RE5-10, RE5-14) are not in it, nor
// `finance.canReadSalaries` (BW8j7, the backend's SALARIES READ).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { NAV_GROUPS } from '@/app/layout/navItems';
import { accessOf, canSee, currentUserSchema, landingModule, type Access } from '@/features/auth';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { fieldWorkPermissions } from '@/features/field-work/permissions';
import { financePermissions } from '@/features/finance/permissions';
import { landPermissions } from '@/features/land/permissions';
import { materialPermissions } from '@/features/materials/permissions';
import { plantingPermissions } from '@/features/plantings/permissions';
import {
  canWriteSalary,
  canWriteSettings,
  catalogPermissions,
  partyPermissions,
} from '@/features/registry/permissions';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, MODULES, type ModuleId } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// The sidebar lists the modules in its groups (LT1, owner 2026-12-20), not in `MODULES` order.
const NAV_ORDER: readonly ModuleId[] = NAV_GROUPS.flatMap((group) => group.modules);

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);

const BEFORE: Record<string, { nav: ModuleId[]; landing: ModuleId; rights: string[] }> = {
  OWNER: {
    nav: [
      'dashboard',
      'orchards',
      'plantings',
      'fieldWork',
      'materials',
      'finance',
      'agronomy',
      'irrigation',
      'machinery',
      'registry',
      'alerts',
      'audit',
    ],
    landing: 'dashboard',
    rights: [
      'fieldWork.canPlan',
      'fieldWork.canComplete',
      'fieldWork.canCancel',
      'fieldWork.canWriteWater',
      'fieldWork.canResolvePhi',
      'fieldWork.canSetWage',
      'fieldWork.readsStaff',
      'fieldWork.seesMoney',
      'fieldWork.canWriteAttendance',
      'fieldWork.canApproveAttendance',
      'finance.canWrite',
      // FX3b (owner 6a): the settlement part of `canWrite`, equal to it on an active farm.
      'finance.canSettle',
      // BG1b G-31: the module deletes, on by default wherever the write was (owner Q580 a).
      'finance.canDelete',
      'finance.canPayWages',
      // C2 (owner Q757 a): a tara deposit, backend `finance:tara-deposits` (rbac-matrix.ts:112, 171, 218).
      'finance.canWriteTaraDeposits',
      // C3: money is seen by the switch, on by default for these roles (backend farm-permission.defaults.ts:149-164).
      'finance.seesMoney',
      'finance.canLock',
      'finance.canCloseShipment',
      'finance.canCloseLot',
      'finance.canEditCapital',
      // AM1 (owner Q707 a): a crew's pay period, the Owner's pay schedule right.
      'finance.canSetPayPeriod',
      'land.canWrite',
      'land.canDelete',
      'materials.canWrite',
      'materials.canDelete',
      'materials.seesMoney',
      'plantings.canWrite',
      'plantings.canDelete',
      'plantings.canManageSeasons',
      'parties.canWrite',
      'parties.canDelete',
      'catalog.canWrite',
      'catalog.canDelete',
      'workers.canWrite',
      'workers.canDelete',
      'categories.canWrite',
      'categories.canDelete',
      'staff.canWrite',
      'staff.canDelete',
      'settings',
      'salary',
    ],
  },
  ACCOUNTANT: {
    nav: [
      'dashboard',
      'orchards',
      'materials',
      'finance',
      'machinery',
      'registry',
      'alerts',
      'audit',
    ],
    landing: 'dashboard',
    rights: [
      'fieldWork.readsStaff',
      'fieldWork.seesMoney',
      'finance.canWrite',
      // FX3b (owner 6a): the settlement part of `canWrite`, equal to it on an active farm.
      'finance.canSettle',
      // BG1b G-31: the module deletes, on by default wherever the write was (owner Q580 a).
      'finance.canDelete',
      'finance.canPayWages',
      // C2 (owner Q757 a): a tara deposit, backend `finance:tara-deposits` (rbac-matrix.ts:112, 171, 218).
      'finance.canWriteTaraDeposits',
      // C3: money is seen by the switch, on by default for these roles (backend farm-permission.defaults.ts:149-164).
      'finance.seesMoney',
      'materials.seesMoney',
      'parties.canWrite',
      'parties.canDelete',
      'categories.canWrite',
      'categories.canDelete',
      'staff.canWrite',
      'staff.canDelete',
      'salary',
    ],
  },
  MANAGER: {
    nav: [
      'dashboard',
      'orchards',
      'plantings',
      'fieldWork',
      'materials',
      'finance',
      'agronomy',
      'irrigation',
      'machinery',
      'registry',
      'alerts',
      'audit',
    ],
    landing: 'dashboard',
    rights: [
      'fieldWork.canPlan',
      'fieldWork.canComplete',
      'fieldWork.canCancel',
      'fieldWork.canWriteWater',
      'fieldWork.canResolvePhi',
      'fieldWork.canSetWage',
      'fieldWork.readsStaff',
      'fieldWork.seesMoney',
      'fieldWork.canWriteAttendance',
      'finance.canPayWages',
      // C2 (owner Q757 a): a tara deposit, backend `finance:tara-deposits` (rbac-matrix.ts:112, 171, 218).
      'finance.canWriteTaraDeposits',
      // C3: money is seen by the switch, on by default for these roles (backend farm-permission.defaults.ts:149-164).
      'finance.seesMoney',
      'land.canWrite',
      'land.canDelete',
      'materials.canWrite',
      'materials.canDelete',
      'materials.seesMoney',
      'plantings.canWrite',
      'plantings.canDelete',
      'parties.canWrite',
      'catalog.canWrite',
      'workers.canWrite',
      'categories.canWrite',
      'staff.canWrite',
    ],
  },
  AGRONOMIST: {
    nav: ['orchards', 'fieldWork', 'agronomy', 'irrigation', 'alerts'],
    landing: 'orchards',
    rights: [],
  },
  OPERATOR: {
    nav: ['fieldWork', 'materials', 'irrigation'],
    landing: 'fieldWork',
    rights: [
      'fieldWork.canPlan',
      'fieldWork.canComplete',
      'fieldWork.canCancel',
      'fieldWork.readsStaff',
      'fieldWork.canWriteAttendance',
    ],
  },
  VIEWER: {
    nav: [
      'dashboard',
      'orchards',
      'plantings',
      'fieldWork',
      'materials',
      'finance',
      'agronomy',
      'irrigation',
      'machinery',
      'registry',
      'alerts',
      'audit',
    ],
    landing: 'dashboard',
    rights: [
      'fieldWork.readsStaff',
      'fieldWork.seesMoney',
      // C3: money is seen by the switch, on by default for these roles (backend farm-permission.defaults.ts:149-164).
      'finance.seesMoney',
      'materials.seesMoney',
    ],
  },
};

const EMAIL: Record<string, string> = {
  OWNER: 'sahib@shoomla.az',
  ACCOUNTANT: 'muhasib@shoomla.az',
  MANAGER: 'menecer@shoomla.az',
  AGRONOMIST: 'aqronom@shoomla.az',
  OPERATOR: 'operator@shoomla.az',
  VIEWER: 'baxis@shoomla.az',
};

async function accessFor(email: string, farmId: string) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${env.apiBaseUrl}/v1/auth/me`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  const me = currentUserSchema.parse(((await response.json()) as { data: unknown }).data);
  return accessOf(me, farmId);
}

const NEW_KEYS = new Set(['canSetRate', 'canLockForward', 'canReadSalaries']);
function rightsOf(access: Access) {
  const groups: Record<string, Record<string, boolean> | boolean> = {
    fieldWork: fieldWorkPermissions(access),
    finance: financePermissions(access),
    land: landPermissions(access),
    materials: materialPermissions(access),
    plantings: plantingPermissions(access),
    parties: partyPermissions(access),
    catalog: catalogPermissions(access),
    workers: catalogPermissions(access, 'workers'),
    categories: catalogPermissions(access, 'categories'),
    staff: catalogPermissions(access, 'staff'),
    settings: canWriteSettings(access),
    salary: canWriteSalary(access),
  };
  return Object.entries(groups).flatMap(([group, value]) =>
    typeof value === 'boolean'
      ? value
        ? [group]
        : []
      : Object.entries(value)
          .filter(([key, on]) => on && !NEW_KEYS.has(key))
          .map(([key]) => `${group}.${key}`),
  );
}

describe.each(Object.keys(BEFORE))('%s on Quba with the seeded matrix', (role) => {
  test('the nav, the landing and the rights equal those before RE5', async () => {
    const access = await accessFor(EMAIL[role]!, 'f1');
    const before = BEFORE[role]!;
    expect(MODULES.filter((module) => canSee(access, module))).toEqual(before.nav);
    expect(landingModule(access)).toBe(before.landing);
    expect(rightsOf(access)).toEqual(before.rights);
  });

  test('the rendered nav lists the same modules and «/» opens the landing module', async () => {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(EMAIL[role]!);
    const { router } = renderApp('/');
    const nav = (await screen.findAllByRole('navigation', { name: t('shell.mainNav') }))[0]!;
    const before = BEFORE[role]!;
    await waitFor(() =>
      expect(
        within(nav)
          .getAllByRole('link')
          .map((link) => link.getAttribute('aria-label') ?? link.textContent.trim()),
      ).toEqual(
        before.nav
          .toSorted((a, b) => NAV_ORDER.indexOf(a) - NAV_ORDER.indexOf(b))
          .map((module) => t(`shell.nav.${module}`)),
      ),
    );
    await waitFor(() => expect(router.state.location.pathname).toBe(MODULE_PATHS[before.landing]));
  });
});
