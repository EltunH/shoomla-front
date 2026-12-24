// S3 RS3b (inventory docs/inventory/drafts/registry-roles-rs3b.md J-1 .. J-21): Reyestr › «Sistem girişi & Rollar»,
// the role matrix «Rol – icazə matrisi». Built on the «Tövsiyəm» line of owner Q333 a (a read-only matrix of the six
// fixed roles from `GET /v1/roles`; the column pencils and «Yeni rol» shown disabled «tezliklə», Q17; the role editor
// after MVP-1, Dəq 5 a, OWNER-QERARLAR.md:803), Q334 a (legend without the stale click clause) and Q335 a (column
// order). The levels are the backend's (3.02-users.md:70, :121), never a frontend table.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { defaultLevel, roleSchema } from '@/features/auth';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULES, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const usersPath = ROUTES.registryTab('users');
const MATRIX = 'Rol – icazə matrisi';
const EDIT = 'Rolun icazələrini redaktə et';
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

async function getRoles(email: string) {
  const user = USERS.find((item) => item.email === email)!;
  // RE1: a matrix is one farm's (Müzakirə 2026-11-19 1b, owner Q481 a; AN-308).
  const response = await fetch(`${v1}/roles?farmId=f1`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  const json = (await response.json()) as {
    data?: { role: string; modules: Record<string, string> }[];
  };
  return { status: response.status, data: json.data };
}

async function openMatrix(farm = 'f1') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs('sahib@shoomla.az');
  renderApp(usersPath);
  return screen.findByRole('table', { name: MATRIX });
}

const headTexts = (table: HTMLElement) =>
  within(table)
    .getAllByRole('columnheader')
    // The label only, without the pencil.
    .map((th) => th.firstChild?.textContent?.trim());
const bodyRows = (table: HTMLElement) => within(table).getAllByRole('row').slice(1);
const cellsOf = (row: HTMLElement) => within(row).getAllByRole('cell');

describe('RS3b matrix card (J-1 .. J-5, Q334 a, Q335 a)', () => {
  test('head, legend without the stale click clause; columns in the Q335 a order; the 12 nav modules', async () => {
    const table = await openMatrix();
    expect(screen.getByRole('heading', { name: MATRIX })).toBeTruthy();
    const legend = screen.getByText(/Sahib sütunu kilidlidir/);
    expect(legend.textContent.replace(/\s+/g, ' ')).toBe(
      '· görmür · ◐ baxır (yalnız oxu) · ✓ tam — Sahib sütunu kilidlidir',
    );
    expect(legend.textContent).not.toContain('klikləyib');
    expect(headTexts(table)).toEqual([
      'Modul',
      'Sahib',
      'Operator',
      'Aqronom',
      'Baxış',
      'Mühasib',
      'Menecer',
    ]);
    expect(bodyRows(table).map((row) => within(row).getByRole('rowheader').textContent)).toEqual(
      NAV,
    );
  });

  test('marks and tooltips per level (row İdarə paneli of the mock)', async () => {
    const table = await openMatrix();
    const cells = cellsOf(bodyRows(table)[0]!);
    expect(cells.map((cell) => cell.textContent)).toEqual(['✓', '·', '·', '◐', '◐', '✓']);
    expect(cells.map((cell) => cell.getAttribute('title'))).toEqual([
      'Sahib · İdarə paneli: tam',
      'Operator · İdarə paneli: görmür',
      'Aqronom · İdarə paneli: görmür',
      'Baxış · İdarə paneli: baxır (yalnız oxu)',
      'Mühasib · İdarə paneli: baxır (yalnız oxu)',
      'Menecer · İdarə paneli: tam',
    ]);
    expect(cells[0]!.className).toContain('text-brand-600');
    expect(cells[1]!.className).toContain('text-disabled');
    expect(cells[3]!.className).toContain('text-warning-accent');
  });

  test('J-6: the cells show the backend’s answer, not a frontend table', async () => {
    server.use(
      http.get(`${v1}/roles`, () =>
        HttpResponse.json({
          data: roleSchema.options.map((role) => ({
            role,
            customRole: null,
            updatedAt: '2026-11-20T00:00:00.000Z',
            modules: Object.fromEntries(
              MODULES.map((module) => [module, role === 'OPERATOR' ? 'FULL' : 'NONE']),
            ),
            // The role row carries its «əlavə icazə» toggles since RE2 (AN-309).
            toggles: [],
          })),
        }),
      ),
    );
    const table = await openMatrix();
    const row = cellsOf(bodyRows(table)[0]!);
    expect(row.map((cell) => cell.textContent)).toEqual(['·', '✓', '·', '·', '·', '·']);
  });

  test('B-19: a failed read shows the error with a retry; the retry reads again', async () => {
    let calls = 0;
    server.use(
      http.get(`${v1}/roles`, () => {
        calls += 1;
        return HttpResponse.json(
          { error: { code: 'UNAVAILABLE', message: 'down', requestId: 'x' } },
          { status: 503 },
        );
      }),
    );
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    renderApp(usersPath);
    const card = (await screen.findByRole('heading', { name: MATRIX })).closest('section')!;
    const retry = await within(card).findByRole('button', { name: t('common.actions.retry') });
    const before = calls;
    fireEvent.click(retry);
    await waitFor(() => expect(calls).toBeGreaterThan(before));
  });

  test('B-20 (RE1-17): «Bütün bağlar» shows no matrix but the note to pick a farm (Müzakirə 1b, owner Q481 a)', async () => {
    useFarmScopeStore.setState({ selection: 'all' });
    signInAs('sahib@shoomla.az');
    renderApp(usersPath);
    expect(await screen.findByText(t('registry.roles.pickFarm'))).toBeTruthy();
    expect(screen.queryByRole('table', { name: MATRIX })).toBeNull();
  });
});

describe('RS3b editing controls (J-7, J-9, J-16; RE1: the editor, owner Q458 b)', () => {
  test('a pencil per non-Sahib column, enabled (RE1-1, owner Q458 b); none on Sahib', async () => {
    const table = await openMatrix();
    const pencils = within(table).getAllByRole('button', { name: new RegExp(`^${EDIT}`) });
    expect(pencils.map((button) => button.getAttribute('aria-label'))).toEqual([
      `${EDIT}: Operator`,
      `${EDIT}: Aqronom`,
      `${EDIT}: Baxış`,
      `${EDIT}: Mühasib`,
      `${EDIT}: Menecer`,
    ]);
    for (const pencil of pencils) {
      expect((pencil as HTMLButtonElement).disabled).toBe(false);
      expect(pencil.getAttribute('title')).toBe(EDIT);
    }
    const sahib = within(table).getAllByRole('columnheader')[1]!;
    expect(within(sahib).queryByRole('button')).toBeNull();
  });

  // Flipped by group RE3 (owner Q458 b: «Yeni rol» now; Dəq 5 a superseded): enabled, it opens the «Yeni rol» form.
  test('«Yeni rol» enabled; a click opens the «Yeni rol» form', async () => {
    await openMatrix();
    const add = screen.getByRole<HTMLButtonElement>('button', { name: 'Yeni rol' });
    expect(add.disabled).toBe(false);
    expect(add.parentElement?.getAttribute('title')).not.toBe(t('common.soon'));
    fireEvent.click(add);
    expect(await screen.findByRole('dialog', { name: 'Yeni rol' })).toBeTruthy();
  });

  test('J-7: the cells are not controls', async () => {
    const table = await openMatrix();
    for (const row of bodyRows(table)) {
      expect(within(row).queryAllByRole('button')).toHaveLength(0);
    }
  });
});

describe('RS3b mock rules (GET /v1/roles, 3.02-users.md:70, AN-12, AN-267)', () => {
  test('the Sahib reads six roles × 12 modules; the levels are the ones the nav uses', async () => {
    const { status, data } = await getRoles('sahib@shoomla.az');
    expect(status).toBe(200);
    expect(data?.map((row) => row.role)).toEqual(roleSchema.options);
    const word = { none: 'NONE', view: 'VIEW', full: 'FULL' } as const;
    for (const row of data ?? []) {
      const role = roleSchema.parse(row.role);
      expect(row.modules).toEqual(
        Object.fromEntries(MODULES.map((module) => [module, word[defaultLevel(role, module)]])),
      );
    }
  });

  test('every other role is refused (403)', async () => {
    for (const email of [
      'muhasib@shoomla.az',
      'menecer@shoomla.az',
      'aqronom@shoomla.az',
      'operator@shoomla.az',
      'baxis@shoomla.az',
    ]) {
      expect((await getRoles(email)).status).toBe(403);
    }
  });
});
