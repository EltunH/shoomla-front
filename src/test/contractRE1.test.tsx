// Group RE (role editor, owner Q458 b, Müzakirə 2026-11-19 1a .. 1f), sub-slice RE1
// (docs/inventory/drafts/registry-role-editor-re.md «RE1 - module levels in the role modal», rows RE1-1 .. RE1-19): the
// matrix card reads the header farm's matrix (`GET /v1/roles?farmId=`), the column pencils open the role modal
// «Rol icazələri — {role}» (P:4145-4159) with a Görmür / Baxır / Tam segment per nav module, and a pick writes one cell
// (`PUT /v1/roles/{role}/modules/{module}` with the farm and the matrix token, AN-308; pending BR-10). Built on the
// «Tövsiyəm» of Q481 a («Bütün bağlar»: no matrix, a note) and Q491 a (the Menecer's default = the app's Q3 levels).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { contractDrift } from '@/mocks/contractDrift';
import { USERS } from '@/mocks/fixtures';
import { roleAudit } from '@/mocks/roles';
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
const OPERATOR_MODAL = 'Rol icazələri — Operator';
const NOTE =
  'Seçim dərhal yadda saxlanır və auditə düşür. Baxır = yalnız oxu (yazı-blok tətbiqi mərhələlidir), Tam = əlavə/redaktə daxil.';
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
const PUT_PATH = /\/v1\/roles\/[^/]+\/modules\/[^/]+$/;

type Json = { data?: unknown; error?: { code?: string } };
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
  const json = (text ? JSON.parse(text) : {}) as Json;
  return { status: response.status, data: json.data, error: json.error };
}

async function rowOf(role: string, farmId = 'f1') {
  const { data } = await send('sahib@shoomla.az', 'GET', `/roles?farmId=${farmId}`);
  return (data as Row[]).find((row) => row.role === role)!;
}

/** Every body of a role-cell write from now to the end of the test. */
function putBodies() {
  const bodies: { path: string; body: unknown }[] = [];
  const on = ({ request }: { request: Request }) => {
    const { pathname } = new URL(request.url);
    if (request.method === 'PUT' && PUT_PATH.test(pathname))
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

async function openMatrix(farm: string = 'f1') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs('sahib@shoomla.az');
  const app = renderApp(usersPath);
  const table = await screen.findByRole('table', { name: MATRIX });
  return { ...app, table };
}

async function openOperator() {
  const app = await openMatrix();
  await app.user.click(within(app.table).getByRole('button', { name: `${EDIT}: Operator` }));
  const dialog = await screen.findByRole('dialog', { name: OPERATOR_MODAL });
  return { ...app, dialog };
}

const segment = (dialog: HTMLElement, module: string) =>
  within(dialog).getByRole('group', { name: module });
const option = (dialog: HTMLElement, module: string, level: string) =>
  within(segment(dialog, module)).getByRole('button', { name: `${module}: ${level}` });
const pressed = (dialog: HTMLElement, module: string) =>
  within(segment(dialog, module))
    .getAllByRole('button')
    .filter((button) => button.getAttribute('aria-pressed') === 'true')
    .map((button) => button.textContent);
const bodyRows = (table: HTMLElement) => within(table).getAllByRole('row').slice(1);
/** The Operator column (index 1 after Sahib) of one module row. */
const operatorCell = (table: HTMLElement, module: string) =>
  within(bodyRows(table)[NAV.indexOf(module)]!).getAllByRole('cell')[1]!;

describe('RE1 matrix card per farm (RE1-1, RE1-17)', () => {
  test('RE1-1: the header farm’s matrix, the farm named, an enabled pencil per non-Sahib column', async () => {
    const reads = recordRequests('GET', '/v1/roles');
    const { table } = await openMatrix();
    expect(reads.map((url) => new URL(url).searchParams.get('farmId'))).toContain('f1');
    const card = screen.getByRole('heading', { name: MATRIX }).closest('section')!;
    expect(within(card).getByText('Quba Bağı')).toBeTruthy();
    const pencils = within(table).getAllByRole('button', { name: new RegExp(`^${EDIT}`) });
    expect(pencils.map((button) => button.getAttribute('aria-label'))).toEqual([
      `${EDIT}: Operator`,
      `${EDIT}: Aqronom`,
      `${EDIT}: Baxış`,
      `${EDIT}: Mühasib`,
      `${EDIT}: Menecer`,
    ]);
    for (const pencil of pencils) expect((pencil as HTMLButtonElement).disabled).toBe(false);
    expect(within(within(table).getAllByRole('columnheader')[1]!).queryByRole('button')).toBeNull();
  });

  test('RE1-17: «Bütün bağlar» shows no matrix, the note to pick a farm, and reads no farm’s matrix', async () => {
    const reads = recordRequests('GET', '/v1/roles');
    useFarmScopeStore.setState({ selection: ALL_FARMS });
    signInAs('sahib@shoomla.az');
    renderApp(usersPath);
    expect(await screen.findByText(t('registry.roles.pickFarm'))).toBeTruthy();
    expect(t('registry.roles.pickFarm')).toBe('Rol icazələrini dəyişmək üçün yuxarıda bağ seçin');
    expect(screen.queryByRole('table', { name: MATRIX })).toBeNull();
    expect(screen.queryAllByRole('button', { name: new RegExp(`^${EDIT}`) })).toHaveLength(0);
    // FX3a: the created roles' names come from the organisation's rows (no `farmId`); no farm's matrix is read.
    expect(reads.filter((url) => new URL(url).searchParams.has('farmId'))).toEqual([]);
  });
});

describe('RE1 role modal (RE1-2 .. RE1-16)', () => {
  test('RE1-2: title, farm, the note verbatim, 12 module rows at the API level', async () => {
    const { dialog } = await openOperator();
    expect(within(dialog).getByText('Quba Bağı')).toBeTruthy();
    expect(within(dialog).getByText(/^Seçim dərhal/).textContent).toBe(NOTE);
    const groups = within(dialog).getAllByRole('group');
    expect(groups.map((group) => group.getAttribute('aria-label'))).toEqual(NAV);
    // The owner's screenshot (docs/questions/image.png, live L-1): Sahə işləri Tam, Materiallar Baxır, Suvarma Tam.
    expect(NAV.map((module) => pressed(dialog, module)[0])).toEqual([
      'Görmür',
      'Görmür',
      'Görmür',
      'Tam',
      'Baxır',
      'Görmür',
      'Görmür',
      'Tam',
      'Görmür',
      'Görmür',
      'Görmür',
      'Görmür',
    ]);
    // Filled #64748b / #d97706 / #16a34a with white text; the others white with #64748b (P:10113).
    expect(option(dialog, 'Sahə işləri', 'Tam').className).toContain('bg-brand-600');
    expect(option(dialog, 'Materiallar & Anbar', 'Baxır').className).toContain('bg-warning-accent');
    expect(option(dialog, 'Texnika', 'Görmür').className).toContain('bg-muted');
    expect(option(dialog, 'Texnika', 'Görmür').className).toContain('text-white');
    expect(option(dialog, 'Texnika', 'Tam').className).toContain('bg-surface');
    expect(option(dialog, 'Texnika', 'Tam').className).toContain('text-muted');
  });

  test('RE1-4, RE1-11, RE1-12: one write; busy segments; Tam, the toast, the cell ✓ with its tooltip after ×', async () => {
    const bodies = putBodies();
    const before = await rowOf('OPERATOR');
    const { dialog, user, table } = await openOperator();
    const release = holdRequests('put', '/v1/roles/:role/modules/:module');
    await user.click(option(dialog, 'Texnika', 'Tam'));
    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0]).toEqual({
      path: '/v1/roles/OPERATOR/modules/machinery',
      body: { farmId: 'f1', level: 'FULL', updatedAt: before.updatedAt },
    });
    for (const button of within(dialog).getAllByRole('button', { name: /: (Görmür|Baxır|Tam)$/ }))
      expect((button as HTMLButtonElement).disabled).toBe(true);
    expect(option(dialog, 'Texnika', 'Tam').getAttribute('aria-busy')).toBe('true');
    release();
    expect(await screen.findByText('Yadda saxlanıldı')).toBeTruthy();
    await waitFor(() => expect(pressed(dialog, 'Texnika')).toEqual(['Tam']));
    expect((option(dialog, 'Texnika', 'Baxır') as HTMLButtonElement).disabled).toBe(false);
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.close') }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(operatorCell(table, 'Texnika').textContent).toBe('✓'));
    expect(operatorCell(table, 'Texnika').getAttribute('title')).toBe('Operator · Texnika: tam');
    expect(bodies).toHaveLength(1);
  });

  test('RE1-5: the level already set sends nothing and says nothing', async () => {
    const bodies = putBodies();
    const { dialog, user } = await openOperator();
    await user.click(option(dialog, 'Texnika', 'Görmür'));
    await user.click(option(dialog, 'Sahə işləri', 'Tam'));
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(bodies).toEqual([]);
    expect(screen.queryByText('Yadda saxlanıldı')).toBeNull();
  });

  test('RE1-6: a double click on «Baxır» sends one request', async () => {
    const puts = recordRequests('PUT', PUT_PATH);
    const { dialog } = await openOperator();
    await slowDoubleClick(option(dialog, 'Texnika', 'Baxır'));
    await screen.findByText('Yadda saxlanıldı');
    expect(puts).toHaveLength(1);
  });

  test('RE1-7: a pick on another row while a write runs is ignored', async () => {
    const puts = recordRequests('PUT', PUT_PATH);
    const { dialog } = await openOperator();
    const release = holdRequests('put', '/v1/roles/:role/modules/:module');
    fireEvent.click(option(dialog, 'Texnika', 'Tam'));
    fireEvent.click(option(dialog, 'İdarə paneli', 'Baxır'));
    release();
    await screen.findByText('Yadda saxlanıldı');
    expect(puts).toHaveLength(1);
    expect(pressed(dialog, 'İdarə paneli')).toEqual(['Görmür']);
  });

  test('RE1-8: a failed write keeps the server value and shows the error', async () => {
    server.use(
      http.put(`${v1}/roles/:role/modules/:module`, () =>
        HttpResponse.json(
          { error: { code: 'INTERNAL', message: 'boom', requestId: 'r' } },
          { status: 500 },
        ),
      ),
    );
    const { dialog, user } = await openOperator();
    await user.click(option(dialog, 'Texnika', 'Tam'));
    expect(await screen.findByText(t('common.errors.generic'))).toBeTruthy();
    expect(pressed(dialog, 'Texnika')).toEqual(['Görmür']);
    expect((option(dialog, 'Texnika', 'Tam') as HTMLButtonElement).disabled).toBe(false);
    expect(screen.queryByText('Yadda saxlanıldı')).toBeNull();
  });

  test('RE1-9: a stale write (409) shows the stale text and the other session’s value', async () => {
    const { dialog, user } = await openOperator();
    // Another session changes the Operator's İdarə paneli meanwhile.
    const fresh = await rowOf('OPERATOR');
    const other = await send('sahib@shoomla.az', 'PUT', '/roles/OPERATOR/modules/dashboard', {
      farmId: 'f1',
      level: 'VIEW',
      updatedAt: fresh.updatedAt,
    });
    expect(other.status).toBe(200);
    await user.click(option(dialog, 'Texnika', 'Tam'));
    expect(await screen.findByText(t('common.errors.stale'))).toBeTruthy();
    await waitFor(() => expect(pressed(dialog, 'İdarə paneli')).toEqual(['Baxır']));
    expect(pressed(dialog, 'Texnika')).toEqual(['Görmür']);
  });

  test('RE1-13 (OB4, owner Q717 a; was «Escape keeps»): Escape, a click outside and × close it', async () => {
    const { user, table } = await openOperator();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await user.click(within(table).getByRole('button', { name: `${EDIT}: Operator` }));
    let dialog = await screen.findByRole('dialog', { name: OPERATOR_MODAL });
    fireEvent.pointerDown(dialog.parentElement!);
    fireEvent.click(dialog.parentElement!);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await user.click(within(table).getByRole('button', { name: `${EDIT}: Operator` }));
    dialog = await screen.findByRole('dialog', { name: OPERATOR_MODAL });
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.close') }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  test('RE1-16: focus moves into the modal; segments are aria-pressed buttons; Enter and Space pick', async () => {
    const puts = recordRequests('PUT', PUT_PATH);
    const { dialog, user } = await openOperator();
    expect(dialog.contains(document.activeElement)).toBe(true);
    const texnika = within(segment(dialog, 'Texnika')).getAllByRole('button');
    expect(texnika.map((button) => button.getAttribute('aria-label'))).toEqual([
      'Texnika: Görmür',
      'Texnika: Baxır',
      'Texnika: Tam',
    ]);
    expect(texnika.map((button) => button.getAttribute('aria-pressed'))).toEqual([
      'true',
      'false',
      'false',
    ]);
    option(dialog, 'Texnika', 'Baxır').focus();
    await user.keyboard('{Enter}');
    await waitFor(() => expect(pressed(dialog, 'Texnika')).toEqual(['Baxır']));
    option(dialog, 'Reyestr', 'Baxır').focus();
    await user.keyboard(' ');
    await waitFor(() => expect(pressed(dialog, 'Reyestr')).toEqual(['Baxır']));
    expect(puts).toHaveLength(2);
  });
});

describe('RE1 mock rules (AN-308; pending BR-10)', () => {
  test('RE1-10, RE1-14: a write changes one cell of one farm, audits it once; the same level again changes nothing', async () => {
    const before = await rowOf('OPERATOR');
    const shamaxi = await rowOf('OPERATOR', 'f2');
    const first = await send('sahib@shoomla.az', 'PUT', '/roles/OPERATOR/modules/machinery', {
      farmId: 'f1',
      level: 'FULL',
      updatedAt: before.updatedAt,
    });
    expect(first.status).toBe(200);
    const row = first.data as Row;
    expect(row.modules.machinery).toBe('FULL');
    expect(row.updatedAt).not.toBe(before.updatedAt);
    expect(roleAudit).toEqual([
      { farmId: 'f1', role: 'OPERATOR', module: 'machinery', from: 'NONE', to: 'FULL' },
    ]);
    // Another farm keeps its own matrix (Müzakirə 1b).
    expect((await rowOf('OPERATOR', 'f2')).modules).toEqual(shamaxi.modules);
    const again = await send('sahib@shoomla.az', 'PUT', '/roles/OPERATOR/modules/machinery', {
      farmId: 'f1',
      level: 'FULL',
      updatedAt: row.updatedAt,
    });
    expect(again.status).toBe(200);
    expect((again.data as Row).updatedAt).toBe(row.updatedAt);
    expect(roleAudit).toHaveLength(1);
  });

  test('RE1-9: an old token is refused 409 STALE_UPDATE', async () => {
    const before = await rowOf('OPERATOR');
    await send('sahib@shoomla.az', 'PUT', '/roles/OPERATOR/modules/dashboard', {
      farmId: 'f1',
      level: 'VIEW',
      updatedAt: before.updatedAt,
    });
    const stale = await send('sahib@shoomla.az', 'PUT', '/roles/OPERATOR/modules/machinery', {
      farmId: 'f1',
      level: 'FULL',
      updatedAt: before.updatedAt,
    });
    expect(stale.status).toBe(409);
    expect(stale.error?.code).toBe('STALE_UPDATE');
  });

  test('RE1-14: the Sahib role is not written (403)', async () => {
    const owner = await rowOf('OWNER');
    const answer = await send('sahib@shoomla.az', 'PUT', '/roles/OWNER/modules/finance', {
      farmId: 'f1',
      level: 'VIEW',
      updatedAt: owner.updatedAt,
    });
    expect(answer.status).toBe(403);
    expect(roleAudit).toEqual([]);
  });

  test('RE1-18: every other role is refused the read and the write (403)', async () => {
    const before = await rowOf('OPERATOR');
    for (const email of [
      'muhasib@shoomla.az',
      'menecer@shoomla.az',
      'aqronom@shoomla.az',
      'operator@shoomla.az',
      'baxis@shoomla.az',
    ]) {
      expect((await send(email, 'GET', '/roles?farmId=f1')).status).toBe(403);
      const write = await send(email, 'PUT', '/roles/OPERATOR/modules/machinery', {
        farmId: 'f1',
        level: 'FULL',
        updatedAt: before.updatedAt,
      });
      expect(write.status).toBe(403);
    }
  });

  test('a matrix is one farm’s: «Bütün bağlar» is refused 422; an invalid level 422', async () => {
    // FX3a: without `farmId` the read answers the organisation's rows, as today's backend does (role.controller.ts).
    const organisation = await send('sahib@shoomla.az', 'GET', '/roles');
    expect(organisation.status).toBe(200);
    expect((organisation.data as { permissions: unknown }[])[0]?.permissions).toBeTruthy();
    expect((await send('sahib@shoomla.az', 'GET', '/roles?farmId=all')).status).toBe(422);
    const before = await rowOf('OPERATOR');
    const bad = await send('sahib@shoomla.az', 'PUT', '/roles/OPERATOR/modules/machinery', {
      farmId: 'f1',
      level: 'ALL',
      updatedAt: before.updatedAt,
    });
    expect(bad.status).toBe(422);
  });

  test('the frontend-only parts are listed as pending drift (BR-10)', () => {
    const roleDrift = contractDrift.filter((entry) => entry.op.includes('/v1/roles'));
    expect(roleDrift.map((entry) => `${entry.op} ${entry.kind} ${entry.key ?? ''}`.trim())).toEqual(
      [
        'GET /v1/roles query farmId',
        'PUT /v1/roles/{id}/modules/{id} route',
        // RE2's toggle write (AN-309).
        'PUT /v1/roles/{id}/modules/{id}/toggles/{id} route',
        // RE4's copy from another farm (AN-311, BR-12).
        'POST /v1/roles/copy route',
      ],
    );
    for (const entry of roleDrift) expect(entry.slice).toBe('pending');
  });
});
