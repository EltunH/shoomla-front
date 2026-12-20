// FX1 (docs/inventory/drafts/fx1-me-permissions.md): `/me` accepts today's backend row (`{subject, actions}[]` +
// `customRole`, backend main cdf4568 `MeResponseDTO`) next to the per-farm shape the app asks for (BR-13), normalised
// into the app's per-farm model. The backend rows are the mock's `BACKEND_ME_CELLS` (printed from the backend files).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http } from 'msw';
import {
  accessOf,
  canSee,
  createSessionBridge,
  landingModule,
  levelIn,
  roleLabelOf,
  type Access,
} from '@/features/auth';
import { NAV_GROUPS } from '@/app/layout/navItems';
import { authApi } from '@/features/auth/api/authApi';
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
import { BACKEND_ME_CELLS, ME_SHAPE_KEY } from '@/mocks/backendMe';
import { USERS } from '@/mocks/fixtures';
import { ok } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import { configureApiAuth } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, MODULES, type ModuleId } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// The sidebar lists the modules in its groups (LT1, owner 2026-12-20), not in `MODULES` order.
const NAV_ORDER: readonly ModuleId[] = NAV_GROUPS.flatMap((group) => group.modules);

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);

const EMAIL: Record<string, string> = {
  OWNER: 'sahib@shoomla.az',
  ACCOUNTANT: 'muhasib@shoomla.az',
  MANAGER: 'menecer@shoomla.az',
  AGRONOMIST: 'aqronom@shoomla.az',
  OPERATOR: 'operator@shoomla.az',
  VIEWER: 'baxis@shoomla.az',
};

const ALL: ModuleId[] = [...MODULES];
/** FX1-1 .. FX1-6: the nav and landing with the backend's default row = those of the per-farm defaults. */
const EXPECTED: Record<string, { nav: ModuleId[]; landing: ModuleId; lost: string[] }> = {
  OWNER: { nav: ALL, landing: 'dashboard', lost: [] },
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
    lost: [],
  },
  // `field-work:phi-resolution` is OWNER_ONLY in the backend (grant-rules.ts:71).
  MANAGER: { nav: ALL, landing: 'dashboard', lost: ['fieldWork.canResolvePhi'] },
  AGRONOMIST: {
    nav: ['orchards', 'fieldWork', 'agronomy', 'irrigation', 'alerts'],
    landing: 'orchards',
    lost: [],
  },
  // The cancel route needs `field-work` VOID (work-entry.controller.ts:118-119); the Operator's row has none.
  OPERATOR: {
    nav: ['fieldWork', 'materials', 'irrigation'],
    landing: 'fieldWork',
    lost: ['fieldWork.canCancel'],
  },
  VIEWER: { nav: ALL, landing: 'dashboard', lost: [] },
};

type Cell = { subject: string; actions: string[] };

const backendShape = () => sessionStorage.setItem(ME_SHAPE_KEY, 'backend');

/** `/me` through the app's own request and parse (`authApi.me`), as the signed-in user. */
async function meOf(email: string) {
  signInAs(email);
  configureApiAuth(createSessionBridge(() => undefined));
  return authApi.me();
}

/** The mock's backend-shape `/me` body of the user, edited, served for the rest of the test. */
async function serveBackendMe(
  email: string,
  edit: (body: Record<string, unknown>) => Record<string, unknown>,
) {
  backendShape();
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${env.apiBaseUrl}/v1/auth/me`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  const body = edit(((await response.json()) as { data: Record<string, unknown> }).data);
  server.use(http.get(`${env.apiBaseUrl}/v1/auth/me`, () => ok(body)));
}

/** The row with one cell's actions replaced (null: the cell left out). */
const withCell = (cells: Cell[], subject: string, actions: string[] | null): Cell[] =>
  actions === null
    ? cells.filter((cell) => cell.subject !== subject)
    : cells.map((cell) => (cell.subject === subject ? { subject, actions } : cell));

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
          .filter(([, on]) => on)
          .map(([key]) => `${group}.${key}`),
  );
}

const contractErrors = () =>
  vi
    .mocked(console.error)
    .mock.calls.filter((call) => String(call[0]).includes('does not match the contract'));

beforeEach(() => {
  vi.spyOn(console, 'error');
});

describe.each(Object.keys(EXPECTED))('FX1 %s, backend shape, default row', (role) => {
  test('sign-in parses; nav, landing and rights as the per-farm defaults', async () => {
    const perFarm = accessOf(await meOf(EMAIL[role]!), 'f1');
    backendShape();
    const me = await meOf(EMAIL[role]!);
    const access = accessOf(me, 'f1');
    const expected = EXPECTED[role]!;
    expect(contractErrors()).toEqual([]);
    expect(MODULES.filter((module) => canSee(access, module))).toEqual(expected.nav);
    expect(landingModule(access)).toBe(expected.landing);
    expect(rightsOf(access)).toEqual(
      rightsOf(perFarm).filter((right) => !expected.lost.includes(right)),
    );
  });

  test('the rendered nav lists the modules and «/» opens the landing module', async () => {
    backendShape();
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(EMAIL[role]!);
    const { router } = renderApp('/');
    const nav = (await screen.findAllByRole('navigation', { name: t('shell.mainNav') }))[0]!;
    const expected = EXPECTED[role]!;
    await waitFor(() =>
      expect(
        within(nav)
          .getAllByRole('link')
          .map((link) => link.getAttribute('aria-label') ?? link.textContent.trim()),
      ).toEqual(
        expected.nav
          .toSorted((a, b) => NAV_ORDER.indexOf(a) - NAV_ORDER.indexOf(b))
          .map((module) => t(`shell.nav.${module}`)),
      ),
    );
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(MODULE_PATHS[expected.landing]),
    );
    expect(contractErrors()).toEqual([]);
  });
});

describe('FX1 backend shape, edge rows', () => {
  test('FX1-7 a custom role: its name labels the session, the base role decides the levels', async () => {
    await serveBackendMe('muhasib@shoomla.az', (body) => ({
      ...body,
      customRole: { id: '6f1c2a40-0000-4000-8000-000000000001', name: 'Kassir' },
    }));
    const me = await meOf('muhasib@shoomla.az');
    expect(me.role).toBe('ACCOUNTANT');
    expect(me.roleName).toBe('Kassir');
    expect(roleLabelOf(me, t)).toBe('Kassir');
    expect(MODULES.filter((module) => canSee(accessOf(me, 'f1'), module))).toEqual(
      EXPECTED.ACCOUNTANT!.nav,
    );
  });

  test('FX1-8 an unknown subject and an unknown action are ignored', async () => {
    await serveBackendMe('menecer@shoomla.az', (body) => ({
      ...body,
      permissions: [
        ...withCell(body.permissions as Cell[], 'land', ['read', 'export', 'approve']),
        { subject: 'future:thing', actions: ['read', 'create'] },
      ],
    }));
    const access = accessOf(await meOf('menecer@shoomla.az'), 'f1');
    expect(contractErrors()).toEqual([]);
    expect(levelIn(access, 'orchards')).toBe('view');
    expect(MODULES.filter((module) => canSee(access, module))).toEqual(ALL);
  });

  test('FX1-9 an empty row: nothing on any farm', async () => {
    await serveBackendMe('menecer@shoomla.az', (body) => ({ ...body, permissions: [] }));
    const me = await meOf('menecer@shoomla.az');
    expect(contractErrors()).toEqual([]);
    expect(MODULES.filter((module) => canSee(accessOf(me, null), module))).toEqual([]);
    expect(rightsOf(accessOf(me, 'f1'))).toEqual([]);
  });

  test('FX1-10 a module with no cell reads «Görmür»', async () => {
    await serveBackendMe('menecer@shoomla.az', (body) => ({
      ...body,
      permissions: withCell(body.permissions as Cell[], 'finance', null),
    }));
    const access = accessOf(await meOf('menecer@shoomla.az'), 'f1');
    expect(levelIn(access, 'finance')).toBe('none');
    expect(financePermissions(access).canPayWages).toBe(false);
  });

  test('FX1-11 Menecer with Bağlar lowered to «Baxır»: the add button hidden, the read-only callout shown', async () => {
    await serveBackendMe('menecer@shoomla.az', (body) => ({
      ...body,
      permissions: withCell(body.permissions as Cell[], 'land', ['read', 'export']),
    }));
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('menecer@shoomla.az');
    renderApp(MODULE_PATHS.orchards);
    expect(await screen.findByText(t('common.readOnlyRole'))).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Kvartal əlavə et' })).not.toBeInTheDocument();
  });

  test('FX1-11 control: Menecer with the default row sees the add button', async () => {
    backendShape();
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('menecer@shoomla.az');
    renderApp(MODULE_PATHS.orchards);
    expect(await screen.findByRole('button', { name: 'Kvartal əlavə et' })).toBeInTheDocument();
    expect(screen.queryByText(t('common.readOnlyRole'))).not.toBeInTheDocument();
  });

  test('FX1-12 Mühasib with Əkinlər raised to «Tam»: plantings full and in the nav', async () => {
    await serveBackendMe('muhasib@shoomla.az', (body) => ({
      ...body,
      permissions: withCell(body.permissions as Cell[], 'plantings', [
        'read',
        'create',
        'update',
        'void',
        'export',
      ]),
    }));
    const access = accessOf(await meOf('muhasib@shoomla.az'), 'f1');
    expect(levelIn(access, 'plantings')).toBe('full');
    expect(canSee(access, 'plantings')).toBe(true);
  });

  test('the mock row is the backend row: 44 subjects per role', () => {
    for (const cells of Object.values(BACKEND_ME_CELLS)) expect(cells).toHaveLength(44);
  });
});

describe('FX1-13 per-farm shape (mock default) unchanged', () => {
  test('the Menecer gets one entry per farm, as sent', async () => {
    const me = await meOf('menecer@shoomla.az');
    expect(me.permissions?.map((entry) => entry.farmId)).toEqual(me.farms.map((farm) => farm.id));
    expect(me.permissions?.[0]?.toggles).toContain('fieldWork.RESOLVE_PHI');
  });
});
