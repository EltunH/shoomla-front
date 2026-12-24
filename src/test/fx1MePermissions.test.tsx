// `/me` (openapi `MeResponseDTO`): the role, the created role (`customRole`) and one permission row per farm (BR-13), read
// into the app's rights: nav, landing, write buttons (FX1, docs/inventory/drafts/fx1-me-permissions.md).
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
} from '@/features/auth';
import { NAV_GROUPS } from '@/app/layout/navItems';
import { authApi } from '@/features/auth/api/authApi';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { financePermissions } from '@/features/finance/permissions';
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
/** FX1-1 .. FX1-6: the nav and landing of each system role's defaults. */
const EXPECTED: Record<string, { nav: ModuleId[]; landing: ModuleId }> = {
  OWNER: { nav: ALL, landing: 'dashboard' },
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
  },
  MANAGER: { nav: ALL, landing: 'dashboard' },
  AGRONOMIST: {
    nav: ['orchards', 'fieldWork', 'agronomy', 'irrigation', 'alerts'],
    landing: 'orchards',
  },
  OPERATOR: {
    nav: ['fieldWork', 'materials', 'irrigation'],
    landing: 'fieldWork',
  },
  VIEWER: { nav: ALL, landing: 'dashboard' },
};

type FarmRow = {
  farmId: string;
  role: string;
  modules: Record<string, string>;
  toggles: { module: string; key: string }[];
};

/** `/me` through the app's own request and parse (`authApi.me`), as the signed-in user. */
async function meOf(email: string) {
  signInAs(email);
  configureApiAuth(createSessionBridge(() => undefined));
  return authApi.me();
}

/** The mock's `/me` body of the user, edited, served for the rest of the test. */
async function serveMe(
  email: string,
  edit: (body: Record<string, unknown>) => Record<string, unknown>,
) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${env.apiBaseUrl}/v1/auth/me`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  const body = edit(((await response.json()) as { data: Record<string, unknown> }).data);
  server.use(http.get(`${env.apiBaseUrl}/v1/auth/me`, () => ok(body)));
}

/** The body with one module's level replaced on every farm. */
const withLevel = (body: Record<string, unknown>, module: ModuleId, level: string) => ({
  ...body,
  permissions: (body.permissions as FarmRow[]).map((row) => ({
    ...row,
    modules: { ...row.modules, [module]: level },
  })),
});

const contractErrors = () =>
  vi
    .mocked(console.error)
    .mock.calls.filter((call) => String(call[0]).includes('does not match the contract'));

beforeEach(() => {
  vi.spyOn(console, 'error');
});

describe.each(Object.keys(EXPECTED))('FX1 %s, default row', (role) => {
  test('sign-in parses; nav and landing', async () => {
    const access = accessOf(await meOf(EMAIL[role]!), 'f1');
    const expected = EXPECTED[role]!;
    expect(contractErrors()).toEqual([]);
    expect(MODULES.filter((module) => canSee(access, module))).toEqual(expected.nav);
    expect(landingModule(access)).toBe(expected.landing);
  });

  test('the rendered nav lists the modules and «/» opens the landing module', async () => {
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

describe('FX1 edge rows', () => {
  test('FX1-7 a created role: its name labels the session, `role` is its base role, the farm row decides the levels', async () => {
    const id = '6f1c2a40-0000-4000-8000-000000000001';
    await serveMe('muhasib@shoomla.az', (body) => ({
      ...body,
      role: 'VIEWER',
      customRole: { id, name: 'Kassir' },
      permissions: (body.permissions as FarmRow[]).map((row) => ({ ...row, role: id })),
    }));
    const me = await meOf('muhasib@shoomla.az');
    expect(contractErrors()).toEqual([]);
    expect(me.role).toBe('VIEWER');
    expect(me.roleName).toBe('Kassir');
    expect(roleLabelOf(me, t)).toBe('Kassir');
    expect(MODULES.filter((module) => canSee(accessOf(me, 'f1'), module))).toEqual(
      EXPECTED.ACCOUNTANT!.nav,
    );
  });

  test('FX1-8 a toggle the app has no label for is ignored', async () => {
    await serveMe('menecer@shoomla.az', (body) => ({
      ...body,
      permissions: (body.permissions as FarmRow[]).map((row) => ({
        ...row,
        toggles: [...row.toggles, { module: 'finance', key: 'FUTURE' }],
      })),
    }));
    const access = accessOf(await meOf('menecer@shoomla.az'), 'f1');
    expect(contractErrors()).toEqual([]);
    expect(MODULES.filter((module) => canSee(access, module))).toEqual(ALL);
  });

  test('FX1-9 no farm row: nothing on any farm', async () => {
    await serveMe('menecer@shoomla.az', (body) => ({ ...body, permissions: [] }));
    const me = await meOf('menecer@shoomla.az');
    expect(contractErrors()).toEqual([]);
    expect(MODULES.filter((module) => canSee(accessOf(me, null), module))).toEqual([]);
  });

  test('FX1-10 Finance at «Görmür»: no level, no wage payment', async () => {
    await serveMe('menecer@shoomla.az', (body) => withLevel(body, 'finance', 'NONE'));
    const access = accessOf(await meOf('menecer@shoomla.az'), 'f1');
    expect(levelIn(access, 'finance')).toBe('none');
    expect(financePermissions(access).canPayWages).toBe(false);
  });

  test('FX1-11 Menecer with Bağlar lowered to «Baxır»: the add button hidden, the read-only callout shown', async () => {
    await serveMe('menecer@shoomla.az', (body) => withLevel(body, 'orchards', 'VIEW'));
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('menecer@shoomla.az');
    renderApp(MODULE_PATHS.orchards);
    expect(await screen.findByText(t('common.readOnlyRole'))).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Kvartal əlavə et' })).not.toBeInTheDocument();
  });

  test('FX1-11 control: Menecer with the default row sees the add button', async () => {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('menecer@shoomla.az');
    renderApp(MODULE_PATHS.orchards);
    expect(await screen.findByRole('button', { name: 'Kvartal əlavə et' })).toBeInTheDocument();
    expect(screen.queryByText(t('common.readOnlyRole'))).not.toBeInTheDocument();
  });

  test('FX1-12 Mühasib with Əkinlər raised to «Tam»: plantings full and in the nav', async () => {
    await serveMe('muhasib@shoomla.az', (body) => withLevel(body, 'plantings', 'FULL'));
    const access = accessOf(await meOf('muhasib@shoomla.az'), 'f1');
    expect(levelIn(access, 'plantings')).toBe('full');
    expect(canSee(access, 'plantings')).toBe(true);
  });
});

describe('FX1-13 the rows as sent', () => {
  test('the Menecer gets one entry per farm, as sent', async () => {
    const me = await meOf('menecer@shoomla.az');
    expect(me.permissions?.map((entry) => entry.farmId)).toEqual(me.farms.map((farm) => farm.id));
    expect(me.permissions?.[0]?.toggles).toContain('fieldWork.RESOLVE_PHI');
  });
});
