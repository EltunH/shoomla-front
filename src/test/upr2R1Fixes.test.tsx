// UPR2 parity gate round 1 fixes (docs/inventory/gates/upr2-user-override.md G-1, G-3, G-5, G-6; brief
// scripts/parity/gates/upr/R1-FIX-BRIEF.md). G-1: the journal row of a per-user rights change names the user and the
// farm and words its diff; G-3: a scope cut's «new» side is the role the user held on that farm before the change;
// G-5: «İmtina» is disabled while the save or the reset runs; G-6: «Bütün bağlar» field work shows the rows of the
// user's farms and does not crash on a row of a farm the user no longer reads.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { roleMatrixOf } from '@/mocks/roles';
import { issueSession } from '@/mocks/session';
import { ACCOUNTS } from '@/mocks/users';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, MODULES, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { holdRequests } from './requests';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const ZAUR = 'Zaur Əliyev'; // u-agr, Aqronom
const DETAIL = 'Audit qeydinin təfsilatı';

type PermRow = {
  farmId: string;
  modules: Record<string, string>;
  toggles: { module: string; key: string; on: boolean }[];
  updatedAt: string | null;
};

async function send(method: string, path: string, body?: unknown) {
  const user = USERS.find((item) => item.email === SAHIB)!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      'Content-Type': 'application/json',
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  const json = (text ? JSON.parse(text) : {}) as { data?: unknown };
  return { status: response.status, data: json.data };
}
const read = async (userId: string, farmId: string) =>
  (await send('GET', `/users/${userId}/permissions?farmId=${farmId}`)).data as PermRow;
async function put(userId: string, farmId: string, change: (row: PermRow) => void) {
  const row = structuredClone(await read(userId, farmId));
  change(row);
  return send('PUT', `/users/${userId}/permissions`, {
    farmId,
    modules: row.modules,
    toggles: row.toggles.map(({ module, key, on }) => ({ module, key, on })),
    updatedAt: row.updatedAt,
  });
}
const financeWithMoney = (row: PermRow) => {
  row.modules.finance = 'VIEW';
  row.toggles = row.toggles.map((item) =>
    item.module === 'finance' && item.key === 'SEE_MONEY' ? { ...item, on: true } : item,
  );
};

describe('G-1: the journal row names whose rights, which farm, in words', () => {
  test('G-1 mock: the diff opens with the user name and the farm as unchanged parts', async () => {
    expect((await put('u-agr', 'f1', financeWithMoney)).status).toBe(200);
    const row = db.auditLog.find((entry) => entry.operation === 'user_permissions_changed')!;
    expect(row.diff.slice(0, 2)).toEqual([
      { field: 'name', old: ZAUR, new: ZAUR },
      { field: 'farmId', old: 'f1', new: 'f1' },
    ]);
  });

  test('G-1 app: list row and detail read «Ad: Zaur Əliyev · Bağ: Quba Bağı · Maliyyə: Görmür → Baxır · …»', async () => {
    expect((await put('u-agr', 'f1', financeWithMoney)).status).toBe(200);
    expect((await send('DELETE', '/users/u-agr/permissions?farmId=f1')).status).toBe(200);
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(SAHIB);
    const { user } = renderApp(MODULE_PATHS.audit);
    const changed =
      'Ad: Zaur Əliyev · Bağ: Quba Bağı · Maliyyə: Görmür → Baxır · Maliyyə · Pul məbləğlərini görür: alındı → verildi';
    const cleared =
      'Ad: Zaur Əliyev · Bağ: Quba Bağı · Maliyyə: Baxır → Görmür · Maliyyə · Pul məbləğlərini görür: verildi → alındı';
    expect(await screen.findByTitle(changed)).toBeInTheDocument();
    expect(screen.getByTitle(cleared)).toBeInTheDocument();
    await user.click(
      within(screen.getByTitle(changed).closest('tr')!).getByRole('button', {
        name: 'Ətraflı bax',
      }),
    );
    const dialog = await screen.findByRole('dialog', { name: DETAIL });
    const pairs = within(dialog)
      .getAllByRole('term')
      .map((term) => [term.textContent, term.nextElementSibling?.textContent]);
    expect(pairs).toEqual(
      expect.arrayContaining([
        ['Ad', ZAUR],
        ['Bağ', 'Quba Bağı'],
        ['Maliyyə', 'Görmür → Baxır'],
        ['Maliyyə · Pul məbləğlərini görür', 'alındı → verildi'],
      ]),
    );
  });
});

test('G-3: the scope cut «təmizləndi» takes «new» from the role held on that farm before the change', async () => {
  // Səbuhi (Menecer, f1 + f2) becomes Aqronom, gets a row on f2, then in one change goes back to Menecer and loses f2.
  const asAgronomist = await send('PATCH', '/users/u-sebuhi', {
    role: 'AGRONOMIST',
    updatedAt: ACCOUNTS['u-sebuhi']!.updatedAt,
  });
  expect(asAgronomist.status).toBe(200);
  const agronomist = roleMatrixOf('f2').find((row) => row.role === 'AGRONOMIST')!;
  const manager = roleMatrixOf('f2').find((row) => row.role === 'MANAGER')!;
  const cell = MODULES.find((module) => agronomist.modules[module] !== manager.modules[module])!;
  const own = agronomist.modules[cell] === 'NONE' ? 'VIEW' : 'NONE';
  expect(cell).not.toBe('finance');
  expect((await put('u-sebuhi', 'f2', (row) => (row.modules[cell] = own))).status).toBe(200);
  const cut = await send('PATCH', '/users/u-sebuhi', {
    role: 'MANAGER',
    scope: { allFarms: false, farmIds: ['f1'] },
    updatedAt: ACCOUNTS['u-sebuhi']!.updatedAt,
  });
  expect(cut.status).toBe(200);
  const cleared = db.auditLog.find(
    (entry) => entry.operation === 'user_permissions_cleared' && entry.farmId === 'f2',
  )!;
  expect(cleared.diff).toContainEqual({ field: cell, old: own, new: agronomist.modules[cell] });
});

describe('G-5: «İmtina» disabled while a write runs', () => {
  async function openDialog() {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(SAHIB);
    const app = renderApp(ROUTES.registryTab('users'));
    await app.user.click(await screen.findByRole('button', { name: `Fərdi icazələr: ${ZAUR}` }));
    const dialog = await screen.findByRole('dialog', { name: `Fərdi icazələr — ${ZAUR}` });
    await within(dialog).findByRole('group', { name: 'Maliyyə' });
    return { ...app, dialog };
  }
  const dismiss = (dialog: HTMLElement) =>
    within(dialog).getByRole('button', { name: 'İmtina', hidden: true });

  test('G-5 save: the PUT held → «İmtina» disabled; released → the dialog closes', async () => {
    const release = holdRequests('put', '/v1/users/u-agr/permissions');
    const { dialog, user } = await openDialog();
    expect(dismiss(dialog)).toBeEnabled();
    await user.click(
      within(within(dialog).getByRole('group', { name: 'Bağlar & Torpaq' })).getByRole('button', {
        name: 'Bağlar & Torpaq: Görmür',
      }),
    );
    await user.click(within(dialog).getByRole('button', { name: 'Yadda saxla' }));
    await waitFor(() => expect(dismiss(dialog)).toBeDisabled());
    release();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  test('G-5 reset: the DELETE held → «İmtina» of the dialog disabled', async () => {
    expect((await put('u-agr', 'f1', financeWithMoney)).status).toBe(200);
    const release = holdRequests('delete', '/v1/users/u-agr/permissions');
    const { dialog, user } = await openDialog();
    await user.click(within(dialog).getByRole('button', { name: 'Rola qaytar' }));
    const confirm = await screen.findByRole('dialog', {
      name: `${ZAUR} rolun icazələrinə qaytarılsın?`,
    });
    await user.click(within(confirm).getByRole('button', { name: 'Rola qaytar' }));
    await waitFor(() => expect(dismiss(dialog)).toBeDisabled());
    release();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});

test('G-6: «Bütün bağlar» field work with no right left on f2: f1 rows shown, no f2 row, no crash', async () => {
  // Zaur's own row on f2: every module «Görmür» (gate variant userNoneF2; roleNoneF2 is the same state by the role).
  expect(
    (
      await put('u-agr', 'f2', (row) => {
        for (const module of Object.keys(row.modules)) row.modules[module] = 'NONE';
        row.toggles = row.toggles.map((item) => ({ ...item, on: false }));
      })
    ).status,
  ).toBe(200);
  const docsOf = (farmId: string) =>
    new Set(db.workEntries.filter((line) => line.farmId === farmId).map((line) => line.docNo));
  const [f1, f2] = [docsOf('f1'), docsOf('f2')];
  const f2Only = [...f2].filter((docNo) => !f1.has(docNo));
  expect(f2Only.length).toBeGreaterThan(0);
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  signInAs('aqronom@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  await user.click(await screen.findByRole('button', { name: t('common.actions.clear') }));
  await screen.findByText('Sİ-011', {}, { timeout: 5000 });
  expect(screen.queryByText(/Gözlənilməz xəta/)).toBeNull();
  for (const docNo of f2Only) expect(screen.queryByText(docNo)).toBeNull();
  await user.click(screen.getByRole('button', { name: t('fieldWork.tabs.attendance') }));
  expect(
    await screen.findByRole('heading', { name: t('fieldWork.attendance.staffTitle') }),
  ).toBeInTheDocument();
  expect(screen.queryByText(/Gözlənilməz xəta/)).toBeNull();
});

test('G-7 (round 2): the staff month dialog in the same state opens without the f2 lines, no crash', async () => {
  expect(
    (
      await put('u-agr', 'f2', (row) => {
        for (const module of Object.keys(row.modules)) row.modules[module] = 'NONE';
        row.toggles = row.toggles.map((item) => ({ ...item, on: false }));
      })
    ).status,
  ).toBe(200);
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  signInAs('aqronom@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.fieldWork);
  await user.click(await screen.findByRole('button', { name: t('fieldWork.tabs.attendance') }));
  const month = await screen.findByLabelText(t('fieldWork.attendance.month'));
  fireEvent.change(month, { target: { value: '2026-08' } });
  await user.click(
    await screen.findByRole('button', { name: /Vasif Məmmədov/ }, { timeout: 5000 }),
  );
  expect(await screen.findByRole('dialog')).toBeInTheDocument();
  expect(screen.queryByText(/Gözlənilməz xəta/)).toBeNull();
});
