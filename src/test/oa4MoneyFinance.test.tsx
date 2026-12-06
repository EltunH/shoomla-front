// Group OA slice OA4 (docs/inventory/drafts/oa4-money-finance.md, B1 .. B16): the owner's 2026-12-06 rule for Q611
// (MORNING_QUESTIONS.md Q611 «Cavab:»). Finance «Baxır» / «Tam» ⇒ the role sees money and the «Pul məbləğlərini görür»
// switch is not shown; money off ⇒ Finance «Görmür», a raise is refused with a toast; to switch money off Finance goes
// to «Görmür» first; a stored Finance ≥ «Baxır» with money off reads as money on.
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import {
  DEFAULT_TOGGLES,
  defaultLevel,
  roleSchema,
  toggleOn,
  type FarmAccess,
} from '@/features/auth';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { roleErrorText } from '@/features/registry/api/rolesApi';
import { ME_SHAPE_KEY } from '@/mocks/backendMe';
import { USERS } from '@/mocks/fixtures';
import { roleMatrixOf } from '@/mocks/roles';
import { issueSession } from '@/mocks/session';
import { ApiError } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULES, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const MATRIX = 'Rol – icazə matrisi';
const EDIT = 'Rolun icazələrini redaktə et';
const MONEY = 'Maliyyə: Pul məbləğlərini görür';
const MONEY_OFF =
  'Bu rol pul məbləğlərini görmür, ona görə Maliyyəni aça bilməz. Əvvəlcə «Pul məbləğlərini görür» düyməsini açın.';
const LEVEL_PUT = /\/v1\/roles\/[^/]+\/modules\/finance$/;

type Row = { role: string; updatedAt: string; modules: Record<string, string> };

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
    error?: { rule?: string; code?: string };
  };
  return { status: response.status, data: json.data, error: json.error };
}

async function rowOf(role: string) {
  const { data } = await send(SAHIB, 'GET', '/roles?farmId=f1');
  return (data as Row[]).find((row) => row.role === role)!;
}

const setMoney = async (role: string, on: boolean) =>
  send(SAHIB, 'PUT', `/roles/${role}/modules/finance/toggles/SEE_MONEY`, {
    farmId: 'f1',
    on,
    updatedAt: (await rowOf(role)).updatedAt,
  });
const setFinance = async (role: string, level: string) =>
  send(SAHIB, 'PUT', `/roles/${role}/modules/finance`, {
    farmId: 'f1',
    level,
    updatedAt: (await rowOf(role)).updatedAt,
  });

async function openRole(label: string) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(SAHIB);
  const app = renderApp(ROUTES.registryTab('users'));
  const table = await screen.findByRole('table', { name: MATRIX });
  await waitFor(() =>
    expect(within(table).getByRole('button', { name: `${EDIT}: ${label}` })).toBeTruthy(),
  );
  await app.user.click(within(table).getByRole('button', { name: `${EDIT}: ${label}` }));
  const dialog = await screen.findByRole('dialog', { name: `Rol icazələri — ${label}` });
  return { ...app, dialog };
}

const finance = (dialog: HTMLElement, level: string) =>
  within(within(dialog).getByRole('group', { name: 'Maliyyə' })).getByRole('button', {
    name: `Maliyyə: ${level}`,
  });
const moneySwitch = (dialog: HTMLElement) => within(dialog).queryByRole('switch', { name: MONEY });

describe('OA4 the money switch follows the Finance level', () => {
  test('T1 B1 B3 B4: shown while Finance is «Görmür» (Operator), not at «Baxır» (Baxış) or «Tam» (Mühasib)', async () => {
    const operator = await openRole('Operator');
    expect(moneySwitch(operator.dialog)).not.toBeNull();
    cleanup();
    for (const label of ['Baxış', 'Mühasib']) {
      const { dialog } = await openRole(label);
      expect(moneySwitch(dialog)).toBeNull();
      // The other Maliyyə switches stay.
      expect(
        within(dialog).getByRole('switch', { name: 'Maliyyə: Dövrü bağlaya bilər' }),
      ).toBeTruthy();
      cleanup();
    }
  });

  test('T2 B5: money off, a Finance raise sends nothing and shows the toast; «Görmür» stays pressed', async () => {
    const puts = recordRequests('PUT', LEVEL_PUT);
    const { dialog, user } = await openRole('Operator');
    await user.click(finance(dialog, 'Baxır'));
    expect(await screen.findByText(MONEY_OFF)).toBeInTheDocument();
    await user.click(finance(dialog, 'Tam'));
    expect(puts).toEqual([]);
    expect(finance(dialog, 'Görmür').getAttribute('aria-pressed')).toBe('true');
    expect(t('registry.roles.errors.moneyOff')).toBe(MONEY_OFF);
  });

  test('T3 B6 B7: money on, Finance «Baxır» hides the switch; back to «Görmür» it shows again, still on', async () => {
    const puts = recordRequests('PUT', LEVEL_PUT);
    const { dialog, user } = await openRole('Operator');
    await user.click(moneySwitch(dialog)!);
    await waitFor(() => expect(moneySwitch(dialog)?.getAttribute('aria-checked')).toBe('true'));
    await user.click(finance(dialog, 'Baxır'));
    await waitFor(() => expect(moneySwitch(dialog)).toBeNull());
    expect(puts).toHaveLength(1);
    await user.click(finance(dialog, 'Görmür'));
    await waitFor(() => expect(moneySwitch(dialog)?.getAttribute('aria-checked')).toBe('true'));
    expect(screen.queryByText(MONEY_OFF)).toBeNull();
  });
});

describe('OA4 the mock refuses what the rule forbids (BR-159)', () => {
  test('T4 B9 B10: money off at Finance «Baxır», a raise with money off: 422 4.3-money-finance; the text', async () => {
    const off = await setMoney('VIEWER', false);
    expect([off.status, off.error?.rule]).toEqual([422, '4.3-money-finance']);
    const raise = await setFinance('OPERATOR', 'VIEW');
    expect([raise.status, raise.error?.rule]).toEqual([422, '4.3-money-finance']);
    expect((await rowOf('OPERATOR')).modules.finance).toBe('NONE');
    const error = new ApiError({
      status: 422,
      code: 'VALIDATION',
      message: 'x',
      rule: '4.3-money-finance',
    });
    expect(roleErrorText(error, t, true)).toBe(MONEY_OFF);
  });
});

describe('OA4 a stored Finance ≥ «Baxır» with money off reads as money on', () => {
  const arrange = () => {
    const row = roleMatrixOf('f1').find((item) => item.role === 'OPERATOR')!;
    row.modules = { ...row.modules, finance: 'VIEW' };
    row.toggles = row.toggles.map((toggle) =>
      toggle.key === 'SEE_MONEY' ? { ...toggle, on: false } : toggle,
    );
  };

  test('T5 B11: the readers see money (toggleOn, field-work driverWage); the modal has no switch and allows «Tam»', async () => {
    const entry: FarmAccess = {
      farmId: 'f1',
      role: 'OPERATOR',
      modules: {
        ...(Object.fromEntries(MODULES.map((module) => [module, 'none'])) as FarmAccess['modules']),
        finance: 'view',
      },
      toggles: [],
    };
    expect(toggleOn(entry, 'finance.SEE_MONEY')).toBe(true);
    arrange();
    const rows = (
      await send('operator@shoomla.az', 'GET', '/work-entries?farmId=f1&page=1&limit=100')
    ).data as Record<string, unknown>[];
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((row) => 'driverWage' in row)).toBe(true);
    const puts = recordRequests('PUT', LEVEL_PUT);
    const { dialog, user } = await openRole('Operator');
    expect(moneySwitch(dialog)).toBeNull();
    await user.click(finance(dialog, 'Tam'));
    await waitFor(() => expect(puts).toHaveLength(1));
    expect(screen.queryByText(MONEY_OFF)).toBeNull();
  });
});

describe('OA4 a created role and today’s backend rows', () => {
  test('T6 B12: a created role (all «Görmür», money off): the raise is refused; after money on it passes', async () => {
    const created = await send(SAHIB, 'POST', '/custom-roles', {
      clientUuid: crypto.randomUUID(),
      name: 'QA OA4 Rol',
    });
    expect(created.status).toBe(201);
    const puts = recordRequests('PUT', LEVEL_PUT);
    const { dialog, user } = await openRole('QA OA4 Rol');
    await user.click(finance(dialog, 'Baxır'));
    expect(await screen.findByText(MONEY_OFF)).toBeInTheDocument();
    expect(puts).toEqual([]);
    await user.click(moneySwitch(dialog)!);
    await waitFor(() => expect(moneySwitch(dialog)?.getAttribute('aria-checked')).toBe('true'));
    await user.click(finance(dialog, 'Baxır'));
    await waitFor(() => expect(moneySwitch(dialog)).toBeNull());
    expect(puts).toHaveLength(1);
  });

  test('T7 B14: the organisation rows show no money switch; a Finance pick sends its cells', async () => {
    sessionStorage.setItem(ME_SHAPE_KEY, 'backend');
    const puts = recordRequests('PUT', /\/v1\/roles\/OPERATOR\/permissions$/);
    const { dialog, user } = await openRole('Operator');
    expect(moneySwitch(dialog)).toBeNull();
    await user.click(finance(dialog, 'Baxır'));
    await waitFor(() => expect(puts).toHaveLength(1));
    expect(screen.queryByText(MONEY_OFF)).toBeNull();
  });

  test('T8 OA4-7: every system role whose default Finance is above «Görmür» has money in its defaults (pin)', () => {
    for (const role of roleSchema.options)
      if (defaultLevel(role, 'finance') !== 'none')
        expect(DEFAULT_TOGGLES[role]).toContain('finance.SEE_MONEY');
  });
});
