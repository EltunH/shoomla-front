// Group RE (role editor, owner Q458 b, Müzakirə 2026-11-19 1a .. 1f), sub-slice RE2
// (docs/inventory/drafts/registry-role-editor-re.md «RE2 - «əlavə icazə» toggles under the modules», rows RE2-1 ..
// RE2-17): under the module rows of the role modal the «əlavə icazə» switches the API lists for the module (owner 1a;
// not in the prototype, P:4153-4159; the switch is the prototype's kassa switch, P:4411-4443). The role row carries
// them (`toggles`), a switch writes one toggle (`PUT /v1/roles/{role}/modules/{module}/toggles/{key}`, AN-309;
// BR-10), and a level write answers them too: the backend turns a module's write toggles off below Tam (Q484 a). Built on
// the «Tövsiyəm» of Q483 a (which module carries which toggle), Q484 a (below Tam: off and disabled) and Q488 a
// («Pul məbləğlərini görür» a separate role-wide toggle, default on where Maliyyə ≥ Baxır).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { USERS } from '@/mocks/fixtures';
import { roleMatrixOf, roleToggleAudit } from '@/mocks/roles';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { holdRequests, recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const usersPath = ROUTES.registryTab('users');
const MATRIX = 'Rol – icazə matrisi';
const EDIT = 'Rolun icazələrini redaktə et';
const NEEDS_FULL = 'Tam səviyyəsində açılır';
const DELETE = 'Silə bilər';
const DAY_RATE = 'Günlük haqqı dəyişə bilər';
const CANCEL_PLAN = 'Planı ləğv edə bilər';
const PHI = 'PHI-ni bağlaya bilər';
const MONEY = 'Pul məbləğlərini görür';
const LOCK = 'Dövrü bağlaya bilər';
const SALARY = 'Maaşı dəyişə bilər';
/** Owner Q483 a: each toggle under the module whose screen it changes; «Silə bilər» where the module has a delete. */
const TOGGLES_OF: [module: string, toggles: string[]][] = [
  ['Bağlar & Torpaq', [DELETE]],
  ['Əkmələr & Mövsümlər', [DELETE]],
  ['Sahə işləri', [DAY_RATE, CANCEL_PLAN, PHI]],
  ['Materiallar & Anbar', [DELETE]],
  ['Maliyyə', [MONEY, LOCK, DELETE]],
  ['Reyestr', [SALARY, DELETE]],
];
const NAV = [
  'İdarə paneli',
  'Bağlar & Torpaq',
  'Əkmələr & Mövsümlər',
  'Sahə işləri',
  'Materiallar & Anbar',
  'Maliyyə',
  'Aqronomluq',
  'Suvarma & Göllər',
  'Texnika',
  'Reyestr',
  'Xəbərdarlıqlar',
  'Audit jurnalı',
];
const TOGGLE_PATH = /\/v1\/roles\/[^/]+\/modules\/[^/]+\/toggles\/[^/]+$/;
const LEVEL_PATH = /\/v1\/roles\/[^/]+\/modules\/[^/]+$/;

type Json = { data?: unknown; error?: { code?: string } };
type Toggle = { module: string; key: string; on: boolean; requiresFull: boolean };
type Row = { role: string; updatedAt: string; modules: Record<string, string>; toggles: Toggle[] };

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

async function rowOf(role: string, farmId = 'f1') {
  const { data } = await send('sahib@shoomla.az', 'GET', `/roles?farmId=${farmId}`);
  return (data as Row[]).find((row) => row.role === role)!;
}

const flags = (row: Row) =>
  Object.fromEntries(row.toggles.map((toggle) => [`${toggle.module}.${toggle.key}`, toggle.on]));

/** Every toggle write (path and body) from now to the end of the test. */
function toggleBodies() {
  const bodies: { path: string; body: unknown }[] = [];
  const on = ({ request }: { request: Request }) => {
    const { pathname } = new URL(request.url);
    if (request.method === 'PUT' && TOGGLE_PATH.test(pathname))
      void request
        .clone()
        .json()
        .then((body: unknown) => bodies.push({ path: pathname, body }));
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return bodies;
}

async function openRole(label: string) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const app = renderApp(usersPath);
  const table = await screen.findByRole('table', { name: MATRIX });
  await app.user.click(within(table).getByRole('button', { name: `${EDIT}: ${label}` }));
  const dialog = await screen.findByRole('dialog', { name: `Rol icazələri — ${label}` });
  return { ...app, table, dialog };
}

const toggle = (dialog: HTMLElement, module: string, label: string) =>
  within(dialog).getByRole<HTMLButtonElement>('switch', { name: `${module}: ${label}` });
const checked = (element: HTMLElement) => element.getAttribute('aria-checked') === 'true';
const option = (dialog: HTMLElement, module: string, level: string) =>
  within(within(dialog).getByRole('group', { name: module })).getByRole<HTMLButtonElement>(
    'button',
    { name: `${module}: ${level}` },
  );
// `hidden`: while the modal is open the page behind it is out of the accessibility tree.
const operatorColumn = (table: HTMLElement) =>
  within(table)
    .getAllByRole('row', { hidden: true })
    .slice(1)
    .map((row) => within(row).getAllByRole('cell', { hidden: true })[1]!.textContent);

describe('RE2 toggles in the role modal (RE2-1 .. RE2-4, RE2-12, RE2-15)', () => {
  test('RE2-1, RE2-15: the toggles the API lists, each a switch named with its module, under its module row', async () => {
    const { dialog } = await openRole('Operator');
    const names = within(dialog)
      .getAllByRole('switch')
      .map((element) => element.getAttribute('aria-label'));
    expect(names).toEqual(
      TOGGLES_OF.flatMap(([module, toggles]) => toggles.map((label) => `${module}: ${label}`)),
    );
    // Each switch sits after its own module's segment and before the next module's.
    for (const [module, toggles] of TOGGLES_OF) {
      const own = within(dialog).getByRole('group', { name: module });
      const next = within(dialog).getByRole('group', { name: NAV[NAV.indexOf(module) + 1]! });
      for (const label of toggles) {
        const element = toggle(dialog, module, label);
        expect(
          own.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
        expect(
          next.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_PRECEDING,
        ).toBeTruthy();
      }
    }
    // Modules without a toggle keep their plain row (İdarə paneli, Aqronomluq, …, Audit jurnalı).
    expect(names.some((name) => name?.startsWith('İdarə paneli'))).toBe(false);
  });

  test('RE2-2: the Operator on a new farm has the API’s defaults (Q456 b, Q461 a, Q37 b, R-63)', async () => {
    const { dialog } = await openRole('Operator');
    expect(checked(toggle(dialog, 'Sahə işləri', DAY_RATE))).toBe(false);
    expect(checked(toggle(dialog, 'Sahə işləri', CANCEL_PLAN))).toBe(true);
    expect(checked(toggle(dialog, 'Sahə işləri', PHI))).toBe(false);
    expect(checked(toggle(dialog, 'Maliyyə', MONEY))).toBe(false);
    expect(checked(toggle(dialog, 'Maliyyə', LOCK))).toBe(false);
  });

  test('RE2-3: a write toggle of a module below Tam is off, disabled, with the hint; at Tam it is enabled', async () => {
    const { dialog } = await openRole('Operator');
    for (const [module, label] of [
      ['Materiallar & Anbar', DELETE],
      ['Bağlar & Torpaq', DELETE],
      ['Maliyyə', LOCK],
    ] as const) {
      const element = toggle(dialog, module, label);
      expect(element.disabled).toBe(true);
      expect(checked(element)).toBe(false);
      expect(element.closest('label')!.textContent).toContain(NEEDS_FULL);
    }
    expect(t('registry.roles.needsFull')).toBe(NEEDS_FULL);
    // Sahə işləri is Tam for the Operator: its toggles are live and carry no hint.
    const dayRate = toggle(dialog, 'Sahə işləri', DAY_RATE);
    expect(dayRate.disabled).toBe(false);
    expect(dayRate.closest('label')!.textContent).not.toContain(NEEDS_FULL);
  });

  test('RE2-4: «Pul məbləğlərini görür» stays enabled with Maliyyə «Görmür» (Q488 a)', async () => {
    const { dialog } = await openRole('Operator');
    const money = toggle(dialog, 'Maliyyə', MONEY);
    expect(option(dialog, 'Maliyyə', 'Görmür').getAttribute('aria-pressed')).toBe('true');
    expect(money.disabled).toBe(false);
    expect(money.closest('label')!.textContent).not.toContain(NEEDS_FULL);
  });

  test('RE2-12: Baxış (Baxır everywhere) has every Tam-bound write toggle disabled, no money switch', async () => {
    const { dialog } = await openRole('Baxış');
    const switches = within(dialog).getAllByRole<HTMLButtonElement>('switch');
    // Owner rule Q611 (OA4): Maliyyə «Baxır» sees money, the switch is not shown.
    expect(within(dialog).queryByRole('switch', { name: `Maliyyə: ${MONEY}` })).toBeNull();
    // The Reyestr salary and delete are not bound to Tam (Q575 c): rows Q575-5.
    const free = [toggle(dialog, 'Reyestr', SALARY), toggle(dialog, 'Reyestr', DELETE)];
    for (const element of switches.filter((item) => !free.includes(item))) {
      expect(element.disabled).toBe(true);
      expect(checked(element)).toBe(false);
    }
  });
});

describe('RE2 toggle writes (RE2-5 .. RE2-10, RE2-14)', () => {
  test('RE2-5: switching on sends one write; everything waits; the toast; the switch on; the audit «verildi»', async () => {
    const bodies = toggleBodies();
    const before = await rowOf('OPERATOR');
    const { dialog } = await openRole('Operator');
    const release = holdRequests('put', '/v1/roles/:role/modules/:module/toggles/:key');
    fireEvent.click(toggle(dialog, 'Sahə işləri', DAY_RATE));
    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0]).toEqual({
      path: '/v1/roles/OPERATOR/modules/fieldWork/toggles/SET_DAY_RATE',
      body: { farmId: 'f1', on: true, updatedAt: before.updatedAt },
    });
    expect(toggle(dialog, 'Sahə işləri', DAY_RATE).getAttribute('aria-busy')).toBe('true');
    for (const element of within(dialog).getAllByRole('switch'))
      expect((element as HTMLButtonElement).disabled).toBe(true);
    for (const button of within(dialog).getAllByRole('button', { name: /: (Görmür|Baxır|Tam)$/ }))
      expect((button as HTMLButtonElement).disabled).toBe(true);
    release();
    expect(await screen.findByText('Yadda saxlanıldı')).toBeTruthy();
    await waitFor(() => expect(checked(toggle(dialog, 'Sahə işləri', DAY_RATE))).toBe(true));
    expect(toggle(dialog, 'Sahə işləri', DAY_RATE).disabled).toBe(false);
    expect(roleToggleAudit).toEqual([
      { farmId: 'f1', role: 'OPERATOR', module: 'fieldWork', key: 'SET_DAY_RATE', on: true },
    ]);
  });

  test('RE2-6: switching off sends `on: false`; the audit «alındı»', async () => {
    const bodies = toggleBodies();
    const { dialog } = await openRole('Operator');
    fireEvent.click(toggle(dialog, 'Sahə işləri', CANCEL_PLAN));
    expect(await screen.findByText('Yadda saxlanıldı')).toBeTruthy();
    await waitFor(() => expect(checked(toggle(dialog, 'Sahə işləri', CANCEL_PLAN))).toBe(false));
    expect(bodies.map((item) => item.path)).toEqual([
      '/v1/roles/OPERATOR/modules/fieldWork/toggles/CANCEL_PLAN',
    ]);
    expect((bodies[0]!.body as { on: boolean }).on).toBe(false);
    expect(roleToggleAudit).toEqual([
      { farmId: 'f1', role: 'OPERATOR', module: 'fieldWork', key: 'CANCEL_PLAN', on: false },
    ]);
  });

  test('RE2-7: a double click on a switch sends one request', async () => {
    const puts = recordRequests('PUT', TOGGLE_PATH);
    const { dialog } = await openRole('Operator');
    await slowDoubleClick(toggle(dialog, 'Sahə işləri', PHI));
    await screen.findByText('Yadda saxlanıldı');
    expect(puts).toHaveLength(1);
    expect(checked(toggle(dialog, 'Sahə işləri', PHI))).toBe(true);
  });

  test('RE2-8: a failed write keeps the server value and shows the error', async () => {
    server.use(
      http.put(`${v1}/roles/:role/modules/:module/toggles/:key`, () =>
        HttpResponse.json(
          { error: { code: 'INTERNAL', message: 'boom', requestId: 'r' } },
          { status: 500 },
        ),
      ),
    );
    const { dialog } = await openRole('Operator');
    fireEvent.click(toggle(dialog, 'Sahə işləri', DAY_RATE));
    expect(await screen.findByText(t('common.errors.generic'))).toBeTruthy();
    expect(checked(toggle(dialog, 'Sahə işləri', DAY_RATE))).toBe(false);
    await waitFor(() => expect(toggle(dialog, 'Sahə işləri', DAY_RATE).disabled).toBe(false));
    expect(screen.queryByText('Yadda saxlanıldı')).toBeNull();
  });

  test('RE2-9, RE2-10: Sahə işləri Tam → Baxır turns «Planı ləğv» off and disabled (the answer); back to Tam it stays off', async () => {
    const toggles = recordRequests('PUT', TOGGLE_PATH);
    const levels = recordRequests('PUT', LEVEL_PATH);
    const { dialog, user } = await openRole('Operator');
    expect(checked(toggle(dialog, 'Sahə işləri', CANCEL_PLAN))).toBe(true);
    await user.click(option(dialog, 'Sahə işləri', 'Baxır'));
    await screen.findByText('Yadda saxlanıldı');
    await waitFor(() => expect(checked(toggle(dialog, 'Sahə işləri', CANCEL_PLAN))).toBe(false));
    expect(toggle(dialog, 'Sahə işləri', CANCEL_PLAN).disabled).toBe(true);
    expect(toggle(dialog, 'Sahə işləri', CANCEL_PLAN).closest('label')!.textContent).toContain(
      NEEDS_FULL,
    );
    expect(roleToggleAudit).toEqual([
      { farmId: 'f1', role: 'OPERATOR', module: 'fieldWork', key: 'CANCEL_PLAN', on: false },
    ]);
    await user.click(option(dialog, 'Sahə işləri', 'Tam'));
    await waitFor(() => expect(toggle(dialog, 'Sahə işləri', CANCEL_PLAN).disabled).toBe(false));
    expect(checked(toggle(dialog, 'Sahə işləri', CANCEL_PLAN))).toBe(false);
    expect(levels).toHaveLength(2);
    expect(toggles).toEqual([]);
  });

  test('RE2-14: the matrix shows levels only; a toggle change adds no mark', async () => {
    const { dialog, user, table } = await openRole('Operator');
    const before = operatorColumn(table);
    fireEvent.click(toggle(dialog, 'Sahə işləri', DAY_RATE));
    await screen.findByText('Yadda saxlanıldı');
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.close') }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(operatorColumn(table)).toEqual(before);
    expect(before.every((mark) => ['✓', '◐', '·'].includes(mark))).toBe(true);
  });

  test('RE2-15: Space on a focused switch writes it', async () => {
    const puts = recordRequests('PUT', TOGGLE_PATH);
    const { dialog, user } = await openRole('Operator');
    toggle(dialog, 'Maliyyə', MONEY).focus();
    await user.keyboard(' ');
    await waitFor(() => expect(checked(toggle(dialog, 'Maliyyə', MONEY))).toBe(true));
    expect(puts).toHaveLength(1);
  });

  test('RE2-16: a toggle key the app does not know is not shown and breaks nothing', async () => {
    server.use(
      http.get(`${v1}/roles`, () =>
        HttpResponse.json({
          data: roleMatrixOf('f1').map((row) => ({
            ...row,
            // The list without a farm (`RoleResponseDTO`) is answered here too.
            customRole: null,
            toggles: [
              ...row.toggles,
              { module: 'fieldWork', key: 'FUTURE_KEY', on: true, requiresFull: true },
            ],
          })),
        }),
      ),
    );
    const { dialog } = await openRole('Operator');
    const names = within(dialog)
      .getAllByRole('switch')
      .map((element) => element.getAttribute('aria-label'));
    expect(names.filter((name) => name?.startsWith('Sahə işləri'))).toEqual([
      `Sahə işləri: ${DAY_RATE}`,
      `Sahə işləri: ${CANCEL_PLAN}`,
      `Sahə işləri: ${PHI}`,
    ]);
    expect(names).toHaveLength(11);
  });
});

describe('RE2 mock rules (AN-309; BR-10)', () => {
  test('the seeded toggles of a new farm (draft «Toggle defaults»; Q484 a: none on below Tam)', async () => {
    expect(flags(await rowOf('MANAGER'))).toEqual({
      'orchards.DELETE': true,
      'plantings.DELETE': true,
      'fieldWork.SET_DAY_RATE': true,
      'fieldWork.CANCEL_PLAN': true,
      'fieldWork.RESOLVE_PHI': true,
      'materials.DELETE': true,
      'finance.SEE_MONEY': true,
      'finance.LOCK_PERIOD': false,
      'finance.DELETE': false,
      'registry.SET_SALARY': false,
      'registry.DELETE': false,
      'irrigation.VOID_LAKES': true,
    });
    const accountant = flags(await rowOf('ACCOUNTANT'));
    expect(accountant['finance.SEE_MONEY']).toBe(true);
    expect(accountant['finance.DELETE']).toBe(true);
    expect(accountant['finance.LOCK_PERIOD']).toBe(false);
    // Reyestr is Baxır for the Mühasib (P:7867), yet its salary and delete stay on (Q575 c, rows Q575-1).
    expect(accountant['registry.SET_SALARY']).toBe(true);
    expect(accountant['registry.DELETE']).toBe(true);
    expect(flags(await rowOf('AGRONOMIST'))['finance.SEE_MONEY']).toBe(false);
    for (const row of [await rowOf('OPERATOR'), await rowOf('VIEWER'), await rowOf('ACCOUNTANT')])
      for (const item of row.toggles)
        if (item.on && item.requiresFull) expect(row.modules[item.module]).toBe('FULL');
    expect((await rowOf('OPERATOR')).toggles.find((item) => item.key === 'SEE_MONEY')).toEqual({
      module: 'finance',
      key: 'SEE_MONEY',
      on: false,
      requiresFull: false,
    });
  });

  test('a write toggle cannot go on below Tam (422); an unknown key 404; an old token 409', async () => {
    const before = await rowOf('OPERATOR');
    const belowFull = await send(
      'sahib@shoomla.az',
      'PUT',
      '/roles/OPERATOR/modules/materials/toggles/DELETE',
      {
        farmId: 'f1',
        on: true,
        updatedAt: before.updatedAt,
      },
    );
    expect(belowFull.status).toBe(422);
    const unknown = await send(
      'sahib@shoomla.az',
      'PUT',
      '/roles/OPERATOR/modules/dashboard/toggles/DELETE',
      {
        farmId: 'f1',
        on: true,
        updatedAt: before.updatedAt,
      },
    );
    expect(unknown.status).toBe(404);
    const first = await send(
      'sahib@shoomla.az',
      'PUT',
      '/roles/OPERATOR/modules/fieldWork/toggles/SET_DAY_RATE',
      {
        farmId: 'f1',
        on: true,
        updatedAt: before.updatedAt,
      },
    );
    expect(first.status).toBe(200);
    expect(flags(first.data as Row)['fieldWork.SET_DAY_RATE']).toBe(true);
    expect((first.data as Row).updatedAt).not.toBe(before.updatedAt);
    // Another farm keeps its own toggles (Müzakirə 1b).
    expect(flags(await rowOf('OPERATOR', 'f2'))['fieldWork.SET_DAY_RATE']).toBe(false);
    const stale = await send(
      'sahib@shoomla.az',
      'PUT',
      '/roles/OPERATOR/modules/fieldWork/toggles/RESOLVE_PHI',
      {
        farmId: 'f1',
        on: true,
        updatedAt: before.updatedAt,
      },
    );
    expect(stale.status).toBe(409);
    expect(stale.error?.code).toBe('STALE_UPDATE');
    expect(roleToggleAudit).toHaveLength(1);
  });

  test('RE2-11: the Sahib role is not written (403); every other role is refused (403)', async () => {
    const owner = await rowOf('OWNER');
    const answer = await send(
      'sahib@shoomla.az',
      'PUT',
      '/roles/OWNER/modules/finance/toggles/SEE_MONEY',
      {
        farmId: 'f1',
        on: false,
        updatedAt: owner.updatedAt,
      },
    );
    expect(answer.status).toBe(403);
    const before = await rowOf('OPERATOR');
    for (const email of ['menecer@shoomla.az', 'muhasib@shoomla.az', 'operator@shoomla.az']) {
      const write = await send(
        email,
        'PUT',
        '/roles/OPERATOR/modules/fieldWork/toggles/SET_DAY_RATE',
        {
          farmId: 'f1',
          on: true,
          updatedAt: before.updatedAt,
        },
      );
      expect(write.status).toBe(403);
    }
    expect(roleToggleAudit).toEqual([]);
  });

  test('RE2-9: a level below Tam turns that module’s write toggles off, money stays (Q484 a, Q488 a)', async () => {
    const before = await rowOf('ACCOUNTANT');
    const answer = await send('sahib@shoomla.az', 'PUT', '/roles/ACCOUNTANT/modules/finance', {
      farmId: 'f1',
      level: 'NONE',
      updatedAt: before.updatedAt,
    });
    expect(answer.status).toBe(200);
    const after = flags(answer.data as Row);
    expect(after['finance.DELETE']).toBe(false);
    expect(after['finance.SEE_MONEY']).toBe(true);
    expect(roleToggleAudit).toEqual([
      { farmId: 'f1', role: 'ACCOUNTANT', module: 'finance', key: 'DELETE', on: false },
    ]);
  });
});

describe('Q575 c: the Reyestr salary and delete toggles leave the Tam rule (Q268 a, Q301 a, W8-26)', () => {
  test('Q575-1: the seed keeps the Mühasib salary and Reyestr delete on; only they and money are free of Tam', async () => {
    const accountant = await rowOf('ACCOUNTANT');
    expect(accountant.modules.registry).toBe('VIEW');
    expect(flags(accountant)['registry.SET_SALARY']).toBe(true);
    expect(flags(accountant)['registry.DELETE']).toBe(true);
    const free = accountant.toggles
      .filter((item) => !item.requiresFull)
      .map((item) => `${item.module}.${item.key}`);
    expect(free).toEqual([
      'finance.SEE_MONEY',
      'registry.SET_SALARY',
      'registry.DELETE',
      'irrigation.VOID_LAKES',
    ]);
    // The Menecer's salary and Reyestr delete stay off (W8-26; today's delete lists, registry/permissions.ts:7).
    expect(flags(await rowOf('MANAGER'))['registry.SET_SALARY']).toBe(false);
    expect(flags(await rowOf('MANAGER'))['registry.DELETE']).toBe(false);
  });

  test('Q575-2: the Mühasib modal shows both on and enabled, no hint, while Reyestr is Baxır', async () => {
    const { dialog } = await openRole('Mühasib');
    expect(option(dialog, 'Reyestr', 'Baxır').getAttribute('aria-pressed')).toBe('true');
    for (const label of [SALARY, DELETE]) {
      const element = toggle(dialog, 'Reyestr', label);
      expect(checked(element)).toBe(true);
      expect(element.disabled).toBe(false);
      expect(element.closest('label')!.textContent).not.toContain(NEEDS_FULL);
    }
    // The other write toggles keep the Tam rule (Q484 a): Materiallar is Baxır for the Mühasib.
    expect(toggle(dialog, 'Materiallar & Anbar', DELETE).disabled).toBe(true);
  });

  test('Q575-3: Reyestr down to Görmür switches both off, each audited (role.service.ts:197)', async () => {
    const before = await rowOf('ACCOUNTANT');
    const answer = await send('sahib@shoomla.az', 'PUT', '/roles/ACCOUNTANT/modules/registry', {
      farmId: 'f1',
      level: 'NONE',
      updatedAt: before.updatedAt,
    });
    expect(answer.status).toBe(200);
    expect(flags(answer.data as Row)['registry.SET_SALARY']).toBe(false);
    expect(flags(answer.data as Row)['registry.DELETE']).toBe(false);
    expect(roleToggleAudit.map((item) => [item.key, item.on])).toEqual([
      ['SET_SALARY', false],
      ['DELETE', false],
    ]);
  });

  test('Q575-4: both can be switched on with Reyestr at Baxır (200, audited), not at Görmür; a Tam-bound one still 422', async () => {
    const none = await rowOf('OPERATOR');
    expect(none.modules.registry).toBe('NONE');
    const put = (path: string, body: object) =>
      send('sahib@shoomla.az', 'PUT', `/roles/OPERATOR/modules/registry${path}`, {
        farmId: 'f1',
        ...body,
      });
    const early = await put('/toggles/SET_SALARY', { on: true, updatedAt: none.updatedAt });
    expect(early.status).toBe(422);
    const before = (await put('', { level: 'VIEW', updatedAt: none.updatedAt })).data as Row;
    const salary = await send(
      'sahib@shoomla.az',
      'PUT',
      '/roles/OPERATOR/modules/registry/toggles/SET_SALARY',
      { farmId: 'f1', on: true, updatedAt: before.updatedAt },
    );
    expect(salary.status).toBe(200);
    const remove = await send(
      'sahib@shoomla.az',
      'PUT',
      '/roles/OPERATOR/modules/registry/toggles/DELETE',
      {
        farmId: 'f1',
        on: true,
        updatedAt: (salary.data as Row).updatedAt,
      },
    );
    expect(remove.status).toBe(200);
    expect(flags(remove.data as Row)['registry.DELETE']).toBe(true);
    const finance = await send(
      'sahib@shoomla.az',
      'PUT',
      '/roles/OPERATOR/modules/finance/toggles/DELETE',
      {
        farmId: 'f1',
        on: true,
        updatedAt: (remove.data as Row).updatedAt,
      },
    );
    expect(finance.status).toBe(422);
    expect(roleToggleAudit).toEqual([
      { farmId: 'f1', role: 'OPERATOR', module: 'registry', key: 'SET_SALARY', on: true },
      { farmId: 'f1', role: 'OPERATOR', module: 'registry', key: 'DELETE', on: true },
    ]);
  });

  test('Q575-5: the Baxış modal has the Reyestr salary and delete enabled and off; one click writes', async () => {
    const puts = recordRequests('PUT', TOGGLE_PATH);
    const { dialog } = await openRole('Baxış');
    const salary = toggle(dialog, 'Reyestr', SALARY);
    expect(salary.disabled).toBe(false);
    expect(checked(salary)).toBe(false);
    expect(toggle(dialog, 'Reyestr', DELETE).disabled).toBe(false);
    fireEvent.click(salary);
    await screen.findByText('Yadda saxlanıldı');
    await waitFor(() => expect(checked(toggle(dialog, 'Reyestr', SALARY))).toBe(true));
    expect(puts).toHaveLength(1);
  });
});
