// Group gate BG1b round 1 fixes (report docs/inventory/gates/bg1b-registry-people.md) and BG2 G-7 / G-8
// (docs/inventory/gates/bg2-auth-shell-settings.md). One describe per finding; each test was seen red on the code
// before its fix.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { delay, http } from 'msw';
import { onTestFinished } from 'vitest';
import { accessOf } from '@/features/auth';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { financePermissions } from '@/features/finance/permissions';
import { landPermissions } from '@/features/land/permissions';
import { materialPermissions } from '@/features/materials/permissions';
import { plantingPermissions } from '@/features/plantings/permissions';
import { db } from '@/mocks/db';
import { FARM_SETTINGS, FARMS, MOCK_PASSWORD, USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { ACCOUNTS } from '@/mocks/users';
import { env } from '@/shared/config/env';
import { formatDateTime } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;

/** The mock backend called straight, as the given user. */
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
  const json = text
    ? (JSON.parse(text) as { data?: unknown; error?: { code: string; rule?: string } })
    : {};
  return { status: response.status, data: json.data, error: json.error };
}

/** Şamaxı Bağı (f2) archived for one test (no seed farm is archived; owner decision 6a). */
function archiveShamaxi() {
  const farm = FARMS.find((item) => item.id === 'f2')!;
  farm.status = 'ARCHIVED';
  onTestFinished(() => {
    farm.status = 'ACTIVE';
  });
}

async function openSettings(email: string, farm: string) {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(email);
  renderApp('/registry/config');
  await screen.findByRole('heading', { name: 'Bağ & Torpaq defaultları' });
}

describe('G-36: two settings saved one after the other', () => {
  test('the second PATCH carries the token of the first answer, not the one read before it', async () => {
    const bodies: Record<string, unknown>[] = [];
    server.use(
      // The first answer takes a moment: the second row is left before it lands (the gate's «typed and left at once»).
      http.patch(`${v1}/farm-settings`, async ({ request }) => {
        bodies.push((await request.clone().json()) as Record<string, unknown>);
        if (bodies.length === 1) await delay(300);
        return undefined;
      }),
    );
    await openSettings('sahib@shoomla.az', 'f1');
    const lease = screen.getByRole('textbox', { name: 'İcarə bitmə xəbərdarlığı (gün)' });
    fireEvent.change(lease, { target: { value: '100' } });
    fireEvent.blur(lease);
    const tara = screen.getByRole('textbox', { name: 'Kənar tara xəbərdarlığı (gün)' });
    fireEvent.change(tara, { target: { value: '25' } });
    fireEvent.blur(tara);
    await waitFor(() => expect(bodies).toHaveLength(2));
    await waitFor(() => expect(FARM_SETTINGS.f1?.taraWarnDays).toBe(25));
    expect(bodies[1]?.updatedAt).not.toBe(bodies[0]?.updatedAt);
    expect(screen.queryByText(/Qeyd başqa istifadəçi tərəfindən dəyişdirilib/)).toBeNull();
  });
});

describe('G-37 / BG2 G-8: the settings read-only callout', () => {
  test('no promise that the Sahib can open the settings (Q578 a)', async () => {
    await openSettings('muhasib@shoomla.az', 'f1');
    const text = t('registry.settings.readOnly');
    expect(screen.getByText(text)).toBeTruthy();
    expect(text).not.toMatch(/aça bilər/);
    expect(i18n.getFixedT('en')('registry.settings.readOnly')).not.toMatch(/open them/);
  });

  test('BG2 G-8: on an archived farm the Sahib sees the farm notice, not the role callout', async () => {
    archiveShamaxi();
    await openSettings('sahib@shoomla.az', 'f2');
    expect(await screen.findByText(t('shell.archivedFarmNotice'))).toBeTruthy();
    expect(screen.queryByText(t('registry.settings.readOnly'))).toBeNull();
  });
});

describe('G-41 / BG2 G-7: the salary start month on an archived farm', () => {
  test('the Sahib gets no month input and no «Təsdiqlə…» there; the row says why', async () => {
    archiveShamaxi();
    expect(FARM_SETTINGS.f2?.salaryStart).toBeNull();
    await openSettings('sahib@shoomla.az', 'f2');
    expect(screen.queryByLabelText('Maaş uçotunun başlanğıc ayı')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Təsdiqlə…' })).toBeNull();
    expect(screen.getByText(t('registry.settings.salaryStart.archived'))).toBeTruthy();
  });

  test('an active farm keeps the input for the Sahib', async () => {
    await openSettings('sahib@shoomla.az', 'f2');
    expect(screen.getByLabelText('Maaş uçotunun başlanğıc ayı')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Təsdiqlə…' })).toBeTruthy();
  });

  test('the mock refuses every farm-settings write but the lock there: 422 F09-1', async () => {
    archiveShamaxi();
    const month = new Date().toISOString().slice(0, 7);
    const salary = await send('sahib@shoomla.az', 'PUT', '/farm-settings/salary-start', {
      farmId: 'f2',
      month,
    });
    const token = FARM_SETTINGS.f2!.updatedAt;
    const patch = await send('sahib@shoomla.az', 'PATCH', '/farm-settings', {
      farmId: 'f2',
      updatedAt: token,
      leaseWarnDays: 99,
    });
    const investment = await send('sahib@shoomla.az', 'PUT', '/farm-settings/initial-investment', {
      farmId: 'f2',
      updatedAt: token,
      amount: 1000,
    });
    expect(
      [salary, patch, investment].map((answer) => [answer.status, answer.error?.rule]),
    ).toEqual([
      [422, 'F09-1'],
      [422, 'F09-1'],
      [422, 'F09-1'],
    ]);
    expect(FARM_SETTINGS.f2?.salaryStart).toBeNull();
  });
});

async function openUsers() {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const app = renderApp('/registry/users');
  const table = await screen.findByRole('table', { name: 'İstifadəçilər' });
  await waitFor(() => expect(within(table).getByText('Leyla Məmmədova')).toBeTruthy());
  return { ...app, table };
}
/** The JSON bodies of the app's requests by method and path. */
function recordBodies(method: string, path: string) {
  const bodies: Record<string, unknown>[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === method && new URL(request.url).pathname === path)
      void request
        .clone()
        .json()
        .then((body: Record<string, unknown>) => bodies.push(body));
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return bodies;
}
const userRow = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => tr.querySelector('td p')?.textContent === name) as HTMLElement;

describe('G-19: «Yeni istifadəçi» starts with no orchard (Q354 b)', () => {
  test('nothing ticked, no role yet; saved only with an orchard and its role', async () => {
    const { user } = await openUsers();
    const posts = recordBodies('POST', '/v1/users');
    await user.click(screen.getByRole('button', { name: 'Yeni istifadəçi' }));
    const dialog = await screen.findByRole('dialog', { name: 'Yeni istifadəçi' });
    const save = within(dialog).getByRole('button', { name: 'Əlavə et' });
    expect(
      within(dialog)
        .getAllByRole<HTMLInputElement>('checkbox')
        .filter((box) => box.checked)
        .map((box) => box.labels?.[0]?.textContent),
    ).toEqual([]);
    expect(within(dialog).queryByLabelText(/^Rol/)).toBeNull();
    await user.type(within(dialog).getByLabelText(/^Ad Soyad/), 'Qala Bəyli');
    await user.type(within(dialog).getByLabelText(/^E-poçt/), 'qala@shoomla.az');
    expect(save.hasAttribute('disabled')).toBe(true);
    await user.click(within(dialog).getByRole('checkbox', { name: 'Quba Bağı' }));
    expect(save.hasAttribute('disabled')).toBe(true);
    await user.selectOptions(
      within(dialog).getByLabelText(/Quba Bağı/, { selector: 'select' }),
      'VIEWER',
    );
    expect(save.hasAttribute('disabled')).toBe(false);
    await user.click(save);
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(posts[0]).toMatchObject({ role: 'VIEWER', scope: { allFarms: false, farmIds: ['f1'] } });
  });

  test('«Bütün bağlar» ticked by hand gives the one role select', async () => {
    const { user } = await openUsers();
    await user.click(screen.getByRole('button', { name: 'Yeni istifadəçi' }));
    const dialog = await screen.findByRole('dialog', { name: 'Yeni istifadəçi' });
    await user.click(within(dialog).getByRole('checkbox', { name: 'Bütün bağlar' }));
    expect(within(dialog).getByLabelText<HTMLSelectElement>(/^Rol/).value).toBe('');
  });
});

describe('G-20: «Son giriş» on the desktop users table (Q355 b)', () => {
  test('the column after «Status»; the date and time, «—» when never signed in', async () => {
    const { table } = await openUsers();
    const heads = within(table)
      .getAllByRole('columnheader')
      .map((th) => th.textContent);
    expect(heads.slice(3, 5)).toEqual(['Status', 'Son giriş']);
    const cell = (name: string) =>
      within(userRow(table, name)).getAllByRole('cell')[4]?.textContent;
    expect(cell('Leyla Məmmədova')).toBe(formatDateTime(ACCOUNTS['u-acc']!.lastLoginAt!));
    expect(cell('Aysel Quliyeva')).toBe('—');
  });

  test('the mock writes it at sign-in', async () => {
    expect(ACCOUNTS['u-view']?.lastLoginAt).toBeNull();
    const response = await fetch(`${v1}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'baxis@shoomla.az', password: MOCK_PASSWORD }),
    });
    expect(response.status).toBe(200);
    expect(ACCOUNTS['u-view']?.lastLoginAt).toMatch(/^\d{4}-\d\d-\d\dT/);
  });
});

describe('G-21: the lock delegation for a deactivated user', () => {
  test('the refusal says why, not «Xəta baş verdi. Yenidən cəhd edin.»', async () => {
    const { table, user } = await openUsers();
    await user.click(
      within(userRow(table, 'Səbuhi Nəsirov')).getByRole('button', {
        name: 'Kassa icazəsi — kim pul verə / qəbul edə bilər',
      }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Kassa icazəsi' });
    await user.click(within(dialog).getByRole('switch', { name: 'Dövr kilidini idarə edir' }));
    expect(await screen.findByText(t('registry.kassa.lock.inactive'))).toBeTruthy();
    expect(screen.queryByText(t('common.errors.generic'))).toBeNull();
    expect(ACCOUNTS['u-sebuhi']?.periodLockDelegate).toBe(false);
  });
});

describe('G-30: a Sahib who does not cover every orchard (sezon@)', () => {
  const MATRIX = 'Rol – icazə matrisi';

  async function openMatrix(email: string, farm: string) {
    useFarmScopeStore.setState({ selection: farm });
    signInAs(email);
    const app = renderApp('/registry/users');
    const matrix = (await screen.findByRole('heading', { name: MATRIX })).closest('section, div')!
      .parentElement as HTMLElement;
    await within(matrix).findByRole('table');
    return { ...app, matrix };
  }

  test('no «Yeni rol» and no «Rolu sil» (the backend refuses both, 403 rule 4.4); a level pencil stays', async () => {
    const created = await send('teskilat@shoomla.az', 'POST', '/custom-roles', {
      clientUuid: crypto.randomUUID(),
      name: 'QA Sezon Rol',
      baseRole: 'VIEWER',
    });
    expect(created.status).toBe(201);
    const { user, matrix } = await openMatrix('sezon@shoomla.az', 'f4');
    expect(within(matrix).queryByRole('button', { name: t('registry.roles.add') })).toBeNull();
    const pencil = await within(matrix).findByRole('button', {
      name: `${t('registry.roles.edit')}: QA Sezon Rol`,
    });
    expect(
      within(matrix).getByRole('button', { name: `${t('registry.roles.edit')}: Operator` }),
    ).toBeTruthy();
    await user.click(pencil);
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).queryByRole('button', { name: t('registry.roles.delete') })).toBeNull();
    // «Başqa bağdan köçür» stays: it needs only the two orchards (mock `/roles/copy`, holds both).
    const copy = await send('sezon@shoomla.az', 'POST', '/roles/copy', {
      sourceFarmId: 'f5',
      farmId: 'f4',
    });
    expect(copy.status).toBe(200);
  });

  test('teskilat@ (every orchard of the same organisation) keeps «Yeni rol» and «Rolu sil»', async () => {
    await send('teskilat@shoomla.az', 'POST', '/custom-roles', {
      clientUuid: crypto.randomUUID(),
      name: 'QA Sezon Rol',
      baseRole: 'VIEWER',
    });
    const { user, matrix } = await openMatrix('teskilat@shoomla.az', 'f4');
    expect(within(matrix).getByRole('button', { name: t('registry.roles.add') })).toBeTruthy();
    await user.click(
      await within(matrix).findByRole('button', {
        name: `${t('registry.roles.edit')}: QA Sezon Rol`,
      }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('button', { name: t('registry.roles.delete') })).toBeTruthy();
  });
});

/** The Sahib picks a level in the role editor (RE1 API). */
async function setLevel(farmId: string, role: string, module: string, level: string) {
  const { data } = await send('sahib@shoomla.az', 'GET', `/roles?farmId=${farmId}`);
  const row = (data as { role: string; updatedAt: string }[]).find((item) => item.role === role)!;
  const result = await send('sahib@shoomla.az', 'PUT', `/roles/${role}/modules/${module}`, {
    farmId,
    level,
    updatedAt: row.updatedAt,
  });
  expect(result.status).toBe(200);
}

// Owner rule Q611 (OA4): Maliyyə opens only after the money is on, so the Operator gets the money first here.
describe('G-28 / G-29: Operator · Maliyyə «Baxır» on Quba (money on first, Q611)', () => {
  const reads = ['/seasons?farmId=f1', '/fin-categories?farmId=f1', '/parties?farmId=f1'];

  test('G-28: the Maliyyə screen’s reads pass the mock once the level is raised; not before', async () => {
    const before = await Promise.all(reads.map((path) => send('operator@shoomla.az', 'GET', path)));
    expect(before.map((answer) => [answer.status, answer.error?.code])).toEqual(
      reads.map(() => [403, 'FORBIDDEN_SCOPE']),
    );
    await setToggle('f1', 'OPERATOR', 'finance.SEE_MONEY', true);
    await setLevel('f1', 'OPERATOR', 'finance', 'VIEW');
    const after = await Promise.all(reads.map((path) => send('operator@shoomla.az', 'GET', path)));
    expect(after.map((answer) => answer.status)).toEqual([200, 200, 200]);
    // Another farm keeps the Operator's default.
    expect((await send('operator@shoomla.az', 'GET', '/seasons?farmId=f2')).status).toBe(403);
  });

  test('G-28 / G-29: the screen opens without a refusal; «İxrac» offers the money file (Q611), not the audit', async () => {
    await setToggle('f1', 'OPERATOR', 'finance.SEE_MONEY', true);
    await setLevel('f1', 'OPERATOR', 'finance', 'VIEW');
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('operator@shoomla.az');
    const { user } = renderApp('/finance?tab=opex');
    await user.click(await screen.findByRole('button', { name: t('finance.export') }));
    const drawer = await screen.findByRole('dialog');
    expect(within(drawer).getByText(t('exports.types.ziyan'))).toBeTruthy();
    expect(within(drawer).getByText(t('exports.types.fin'))).toBeTruthy();
    expect(within(drawer).queryByText(t('exports.types.audit'))).toBeNull();
    expect(screen.queryByText(t('common.errors.forbidden'))).toBeNull();
  });

  // Round 2 note (G-58, «not verified»): the money-free files carry no «₼» column (P:14236 `_exRows`); the Mühasib
  // (money on) keeps it. A check of the mock as built (RE5), not a fix: Q611 holds the Maliyyə tabs' amounts.
  test('G-58 CSV (P:14236): money off, «Ziyan jurnalı» and «Anbar balansı» drop their «₼» columns; the Mühasib keeps them', async () => {
    // Money off now means Maliyyə «Görmür» (Q611): the Operator's default.
    const header = async (email: string, type: string) => {
      const user = USERS.find((item) => item.email === email)!;
      const response = await fetch(`${v1}/exports?type=${type}&farmId=f1`, {
        headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
      });
      expect(response.status).toBe(200);
      return (await response.text()).split('\r\n')[0];
    };
    // «Ziyan jurnalı» needs Maliyyə, which now brings the money (Q611): only «Anbar balansı» is reachable without it.
    expect(await header('operator@shoomla.az', 'anbar')).not.toContain('₼');
    for (const type of ['ziyan', 'anbar'])
      expect(await header('muhasib@shoomla.az', type)).toContain('₼');
    expect((await send('operator@shoomla.az', 'GET', '/exports?type=fin&farmId=f1')).status).toBe(
      403,
    );
  });
});

/** The Sahib switches a role's «əlavə icazə» on one farm (RE2 API). */
async function setToggle(farmId: string, role: string, toggle: string, on: boolean) {
  const [module, key] = toggle.split('.');
  const { data } = await send('sahib@shoomla.az', 'GET', `/roles?farmId=${farmId}`);
  const row = (data as { role: string; updatedAt: string }[]).find((item) => item.role === role)!;
  const result = await send(
    'sahib@shoomla.az',
    'PUT',
    `/roles/${role}/modules/${module}/toggles/${key}`,
    { farmId, on, updatedAt: row.updatedAt },
  );
  expect(result.status).toBe(200);
}

describe('G-31: the four «Silə bilər» toggles take effect (Q580 a)', () => {
  // [toggle, role, email, the deletes of that module] — a made-up id: the toggle answers before the record lookup.
  const CASES = [
    [
      'orchards.DELETE',
      'MANAGER',
      'menecer@shoomla.az',
      [
        ['DELETE', '/parcels/x?farmId=f1', undefined],
        ['PATCH', '/parcels/x', { farmId: 'f1', status: 'ARCHIVED', archiveReason: 'qa' }],
      ],
    ],
    [
      'plantings.DELETE',
      'MANAGER',
      'menecer@shoomla.az',
      [
        ['DELETE', '/plantings/x?farmId=f1', undefined],
        ['DELETE', '/plantings/x/losses/y?farmId=f1', undefined],
      ],
    ],
    [
      'materials.DELETE',
      'MANAGER',
      'menecer@shoomla.az',
      [
        ['DELETE', '/tara-types/x?farmId=f1&reason=qa%20yox', undefined],
        ['POST', '/purchases/x/void', { farmId: 'f1', reason: 'qa yox' }],
      ],
    ],
    [
      'finance.DELETE',
      'ACCOUNTANT',
      'muhasib@shoomla.az',
      [
        ['POST', '/finance/events/x/cancel', { farmId: 'f1', reason: 'qa yox' }],
        ['POST', '/payments/x/cancel', { farmId: 'f1', reason: 'qa yox' }],
        ['POST', '/cash-operations/x/cancel', { farmId: 'f1', reason: 'qa yox' }],
        ['POST', '/cash-counts/x/void', { farmId: 'f1', reason: 'qa yox' }],
        ['POST', '/finance/opening-balances/x/cancel', { farmId: 'f1', reason: 'qa yox' }],
        ['POST', '/finance/damage-entries/x/cancel', { farmId: 'f1', reason: 'qa yox' }],
      ],
    ],
  ] as const;

  test.each(CASES)(
    'mock: %s off for %s → 403 on each delete; on (default) → not 403',
    async (toggle, role, email, calls) => {
      const statuses = async () => {
        const answers = [];
        for (const [method, path, body] of calls)
          answers.push(await send(email, method, path, body));
        return answers.map((answer) => answer.status);
      };
      expect((await statuses()).every((status) => status !== 403)).toBe(true);
      await setToggle('f1', role, toggle, false);
      expect(await statuses()).toEqual(calls.map(() => 403));
    },
  );

  test('app: the helpers read the toggles', () => {
    const rights = (email: string) => {
      const user = USERS.find((item) => item.email === email)!;
      return accessOf({ role: user.role, farms: user.farms }, 'f1');
    };
    const manager = rights('menecer@shoomla.az');
    const off = (toggle: string) =>
      manager.map((entry) => ({
        ...entry,
        toggles: entry.toggles.filter((item) => item !== toggle),
      }));
    expect(landPermissions(manager).canDelete).toBe(true);
    expect(landPermissions(off('orchards.DELETE')).canDelete).toBe(false);
    expect(plantingPermissions(off('plantings.DELETE')).canDelete).toBe(false);
    expect(materialPermissions(off('materials.DELETE')).canDelete).toBe(false);
    const accountant = rights('muhasib@shoomla.az');
    expect(financePermissions(accountant).canDelete).toBe(true);
    expect(
      financePermissions(accountant.map((entry) => ({ ...entry, toggles: [] }))).canDelete,
    ).toBe(false);
  });
});

describe('G-1 / G-2: the staff delete (B3, Q350 b)', () => {
  test('G-1: the warning counts every record that names the person, not only work lines', async () => {
    const free = await send(
      'sahib@shoomla.az',
      'GET',
      '/employees/emp-f2-3/delete-impact?farmId=f2',
    );
    expect(free.data).toMatchObject({ linkedCount: 0, blocked: false });
    // A kassa operation that names Nərmin as «Tapşırıq verən» (she has no work line).
    db.cashOperations.push({
      ...structuredClone(db.cashOperations.find((item) => item.farmId === 'f2')!),
      id: 'qa-cash-g1',
      assignedById: 'emp-f2-3',
    });
    const used = await send(
      'sahib@shoomla.az',
      'GET',
      '/employees/emp-f2-3/delete-impact?farmId=f2',
    );
    expect(used.data).toMatchObject({ linkedCount: 1, blocked: false });
  });

  test('G-2: a seeded person with an open balance is blocked in the dialog and by the mock', async () => {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    const { user } = renderApp('/registry/staff');
    const table = await screen.findByRole('table');
    const row = await within(table).findByRole('button', { name: 'Kamran Əliyev' });
    await user.click(row);
    const detail = await screen.findByRole('dialog', { name: 'Kamran Əliyev' });
    await user.click(within(detail).getByRole('button', { name: 'Sil' }));
    const dialog = await screen.findByRole('dialog', { name: 'Silinsin?' });
    expect(await within(dialog).findByText(/borc bağlanmamış qeyd silinmir/)).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: 'Sil' })).toHaveProperty('disabled', true);
    const refused = await send('sahib@shoomla.az', 'DELETE', '/employees/emp-f1-4?farmId=f1');
    expect([refused.status, refused.error?.rule]).toEqual([422, '3.10.5-balance']);
  });
});
