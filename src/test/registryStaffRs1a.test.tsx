// S3 RS1a (inventory docs/inventory/drafts/registry-staff-list-rs1a.md): the «İşçilər» tab of Reyestr: sub-nav group,
// list cells, leave status, the status switch with the leave day, the kassa summary, detail, delete (rule B3), roles,
// «Bütün bağlar» and the pickers. Built on the «Tövsiyəm» line of owner Q301 .. Q308 and the backend vault
// 3.10-registry.md: rights :50 (Q301), «Bütün bağlar» view only (OQ-2 c, Q302), the frame toast (Q303), the leave day
// goes with the switch-off :158 (Q306 b), the app money format and a detail that repeats its row (Q308 a), delete B3
// OWNER-QERARLAR.md:482 (Q305 b).
import { screen, waitFor, within } from '@testing-library/react';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { EMPLOYEES } from '@/mocks/fieldWork';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { todayIso } from '@/features/plantings';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';

const v1 = `${env.apiBaseUrl}/v1`;
/** The app money format (owner Q308 a): «800 ₼» with a no-break space. */
const m = (qepik: number) => formatMoney(qepik);
const staffPath = ROUTES.registryTab('staff');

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

const cellsOf = (row: HTMLElement) =>
  within(row)
    .queryAllByRole('cell')
    .map((cell) => cell.textContent.trim());
const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => cellsOf(tr)[0] === name) as HTMLElement;
const detailRows = (dialog: HTMLElement) =>
  [...dialog.querySelectorAll('dl > div')].map((row) =>
    [...row.children].map((part) => part.textContent).join(' | '),
  );

async function openStaff(email = 'sahib@shoomla.az', farm = 'f1', first = 'Elşən Quliyev') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(email);
  const rendered = renderApp(staffPath);
  const table = await screen.findByRole('table');
  await waitFor(() => expect(rowOf(table, first)).toBeTruthy());
  return { ...rendered, table };
}

/** A salary record of the month with nothing paid: the orchard owes the person (`employee_balances` < 0). */
async function owe(employeeId: string, amount: number) {
  // openapi `BookSalariesRequestDTO`: the farm in the body (drift #50 gone, BW8j7); another amount than the card names why.
  const answer = await send('sahib@shoomla.az', 'POST', '/finance/salaries/calculate', {
    clientUuid: crypto.randomUUID(),
    farmId: 'f1',
    month: '2026-10',
    assignedById: 'emp-f1-1',
    rows: [{ employeeId, amount, note: 'test məbləği' }],
  });
  expect(answer.status).toBe(201);
}

describe('RS1a list', () => {
  test('S-1, S-3: the sub-nav group «İşçilər» sits between «Tərəflər» and «Kataloq»', async () => {
    await openStaff();
    const nav = screen.getByRole('navigation');
    const heads = [...nav.querySelectorAll('p:not([data-nav-group])')].map(
      (item) => item.textContent,
    );
    // «Sistem» after «Kataloq» for the Sahib since RS3a (P:8613, owner Q322 a).
    expect(heads).toEqual(['Tərəflər', 'İşçilər', 'Kataloq', 'Giriş və tənzimləmə']);
    expect(within(nav).getByRole('link', { name: 'İşçilər' }).getAttribute('href')).toBe(staffPath);
  });

  test('S-2: the phone «Bölmə» select lists «İşçilər» after the parties', async () => {
    await openStaff();
    const select = screen.getByLabelText<HTMLSelectElement>('Bölmə');
    const options = [...select.options].map((option) => option.text);
    expect(options.slice(0, 5)).toEqual([
      'Müştərilər',
      'Təchizatçılar',
      'Torpaq sahibləri',
      'İşçilər',
      'Məhsullar',
    ]);
    expect(select.value).toBe('staff');
  });

  test('S-4 .. S-12, S-16: title, subtitle, banner, columns and cells on Quba Bağı', async () => {
    const { table, user } = await openStaff();
    expect(screen.getByRole('heading', { name: 'İşçilər' })).toBeTruthy();
    expect(screen.getByText('Reyestr · 4 qeyd')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Yeni işçi' })).toBeTruthy();
    // LT REG-5: the note sits in the «i» beside the title.
    await user.click(
      within(screen.getByRole('heading', { level: 1 }).parentElement!).getByRole('button', {
        name: 'İzah',
      }),
    );
    expect((await screen.findByRole('dialog')).textContent).toBe(
      'Adlı heyət — aylıq maaşlılar və sürücülər: maaş, ödəniş günləri, adbaad davamiyyət. Günəmuzd gələnlər ' +
        'ada görə izlənmir → Günəmuzd kateqoriyaları tabı. Status açarı işçini seçim siyahılarından çıxarır — ' +
        'tarixçə və balans qalır.',
    );
    const heads = within(table)
      .getAllByRole('columnheader')
      .map((head) => head.textContent);
    expect(heads).toEqual([
      'Ad Soyad',
      'Vəzifə',
      'Ödəniş',
      'Ödəniş qrafiki',
      'Status',
      'Kassa icazəsi',
      'Əməliyyatlar',
    ]);
    expect(cellsOf(rowOf(table, 'Elşən Quliyev')).slice(0, 4)).toEqual([
      'Elşən Quliyev',
      'Briqadir · Kişi · Quba Bağı',
      `${m(80_000)}/ay`,
      '1-5',
    ]);
    expect(cellsOf(rowOf(table, 'Elnur Məmmədov')).slice(0, 4)).toEqual([
      'Elnur Məmmədov',
      'Sürücü · Kişi · Quba Bağı',
      `${m(800)}/motor-saat`,
      'saatlıq (iş qeydindən)',
    ]);
    expect(cellsOf(rowOf(table, 'Kamran Əliyev')).slice(2, 4)).toEqual([
      `${m(4000)}/gün`,
      'günəmuzd (iş qeydindən)',
    ]);
    // The kassa summary (P:9596-9602): both, one, none.
    expect(cellsOf(rowOf(table, 'Elşən Quliyev'))[5]).toBe('verir, qəbul edir');
    expect(cellsOf(rowOf(table, 'Rauf Hüseynov'))[5]).toBe('verir');
    expect(cellsOf(rowOf(table, 'Elnur Məmmədov'))[5]).toBe('İcazə yoxdur');
  });

  test('S-13, S-15, S-18: a leaver: «İşdən çıxıb · {day}» by the off switch, dimmed, found by «çıxıb»', async () => {
    const { table, user } = await openStaff('sahib@shoomla.az', 'f2', 'Vasif Məmmədov');
    const row = rowOf(table, 'Nərmin Testova');
    expect(cellsOf(row).slice(0, 5)).toEqual([
      'Nərmin Testova',
      '— · Qadın · Şamaxı Bağı',
      `${m(50_000)}/ay`,
      '5',
      'İşdən çıxıb · 17.10.2026',
    ]);
    expect(within(row).getByRole('switch').getAttribute('aria-checked')).toBe('false');
    expect(within(row).getByRole('switch').getAttribute('title')).toBe(
      'Deaktivdir — seçim siyahılarında görünmür; klik → aktivləşdir',
    );
    expect(row.className).toMatch(/opacity/);
    await user.type(screen.getByRole('searchbox', { name: 'Siyahıda axtar' }), 'çıxıb');
    await waitFor(() =>
      expect(
        within(table)
          .getAllByRole('row')
          .slice(1)
          .map((tr) => cellsOf(tr)[0]),
      ).toEqual(['Nərmin Testova']),
    );
  });
});

describe('RS1a status switch (Q306 b: off = leaving, with its day)', () => {
  test('S-14: switch off asks with the leave day; empty = today; the frame toast; the row shows the day', async () => {
    const { table, user } = await openStaff();
    const patches = recordRequests('PATCH', '/v1/employees/');
    const row = rowOf(table, 'Rauf Hüseynov');
    expect(within(row).getByRole('switch').getAttribute('title')).toBe(
      'Aktivdir — söndürsən seçimlərdən çıxar, tarixçə və balans qalar',
    );
    await user.click(within(row).getByRole('switch'));
    const dialog = await screen.findByRole('dialog', { name: '«Rauf Hüseynov» deaktiv edilsin?' });
    expect(
      within(dialog)
        .getByLabelText(/^İşdən çıxma tarixi/)
        .getAttribute('max'),
    ).toBe(todayIso());
    await user.click(within(dialog).getByRole('button', { name: 'Deaktiv et' }));
    expect(await screen.findByText('Rauf Hüseynov — deaktiv edildi')).toBeTruthy();
    expect(patches).toHaveLength(1);
    await waitFor(() =>
      expect(cellsOf(rowOf(table, 'Rauf Hüseynov'))[4]).toBe(
        `İşdən çıxıb · ${formatDate(todayIso())}`,
      ),
    );
    expect(EMPLOYEES.find((item) => item.id === 'emp-f1-2')).toMatchObject({
      active: false,
      leftOn: todayIso(),
    });
  });

  test('S-14: a past leave day is written; a day after today is refused on the field', async () => {
    const { table, user } = await openStaff();
    await user.click(within(rowOf(table, 'Rauf Hüseynov')).getByRole('switch'));
    const dialog = await screen.findByRole('dialog', { name: '«Rauf Hüseynov» deaktiv edilsin?' });
    const date = within(dialog).getByLabelText(/^İşdən çıxma tarixi/);
    await user.type(date, '2099-01-01');
    await user.click(within(dialog).getByRole('button', { name: 'Deaktiv et' }));
    expect(
      await within(dialog).findByText(
        'İşdən çıxma tarixi bu gündən sonra və ya işə girişdən əvvəl ola bilməz.',
      ),
    ).toBeTruthy();
    await user.clear(date);
    await user.type(date, '2026-10-20');
    await user.click(within(dialog).getByRole('button', { name: 'Deaktiv et' }));
    await waitFor(() =>
      expect(cellsOf(rowOf(table, 'Rauf Hüseynov'))[4]).toBe('İşdən çıxıb · 20.10.2026'),
    );
  });

  test('S-14: switch on is one click, clears the day, toast «— aktivləşdirildi»', async () => {
    const { table, user } = await openStaff('sahib@shoomla.az', 'f2', 'Vasif Məmmədov');
    await user.click(within(rowOf(table, 'Nərmin Testova')).getByRole('switch'));
    expect(await screen.findByText('Nərmin Testova — aktivləşdirildi')).toBeTruthy();
    await waitFor(() => expect(cellsOf(rowOf(table, 'Nərmin Testova'))[4]).toBe(''));
    expect(EMPLOYEES.find((item) => item.id === 'emp-f2-3')).toMatchObject({
      active: true,
      leftOn: null,
    });
  });
});

describe('RS1a detail', () => {
  test('S-19, S-20, S-21: a driver by the hour: rows, relations, «Sil» and «Redaktə et»', async () => {
    const { table, user } = await openStaff();
    await user.click(
      within(rowOf(table, 'Elnur Məmmədov')).getByRole('button', { name: 'Elnur Məmmədov' }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Elnur Məmmədov' });
    expect(detailRows(dialog)).toEqual([
      'Vəzifə | Sürücü',
      'Cinsiyyət | Kişi',
      'Bağ | Quba Bağı',
      `Ödəniş | ${m(800)}/motor-saat`,
      'Ödəniş günləri | saatlıq — iş qeydindən',
      'İş qeydləri | 2 qeyd',
      `Balans | ${m(0)}`,
    ]);
    expect(within(dialog).getByRole('button', { name: 'Sil' })).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: 'Redaktə et' })).toBeTruthy();
  });

  test('S-19 (Q308 a): a day-wage driver repeats the row; a leaver names the day', async () => {
    const { table, user } = await openStaff();
    await user.click(
      within(rowOf(table, 'Kamran Əliyev')).getByRole('button', { name: 'Kamran Əliyev' }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Kamran Əliyev' });
    expect(detailRows(dialog).slice(3, 5)).toEqual([
      `Ödəniş | ${m(4000)}/gün`,
      'Ödəniş günləri | günəmuzd — iş qeydindən',
    ]);
  });

  test('S-19: a leaver: «İşdən çıxma tarixi · seçimlərdə görünmür»; a salary debt «— veriləcək»', async () => {
    const { table, user } = await openStaff('sahib@shoomla.az', 'f2', 'Vasif Məmmədov');
    await user.click(
      within(rowOf(table, 'Nərmin Testova')).getByRole('button', { name: 'Nərmin Testova' }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Nərmin Testova' });
    expect(detailRows(dialog)).toEqual([
      'Vəzifə | —',
      'Cinsiyyət | Qadın',
      'Bağ | Şamaxı Bağı',
      `Ödəniş | ${m(50_000)}/ay`,
      'Ödəniş günləri | 5',
      'İşdən çıxma tarixi | 17.10.2026 · seçimlərdə görünmür',
      'İş qeydləri | qeyd yoxdur',
      `Balans | ${m(0)}`,
    ]);
  });

  test('S-20: a salary owed shows «{amount} — veriləcək»', async () => {
    await owe('emp-f1-2', 80_000);
    const { table, user } = await openStaff();
    await user.click(
      within(rowOf(table, 'Rauf Hüseynov')).getByRole('button', { name: 'Rauf Hüseynov' }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Rauf Hüseynov' });
    expect(detailRows(dialog).at(-1)).toBe(`Balans | ${m(-80_000)} — veriləcək`);
  });
});

describe('RS1a delete (B3, Q305 b)', () => {
  test('S-22: an open balance blocks with the amount, «Sil» off', async () => {
    await owe('emp-f1-2', 80_000);
    const { table, user } = await openStaff();
    await user.click(
      within(rowOf(table, 'Rauf Hüseynov')).getByRole('button', { name: 'Rauf Hüseynov' }),
    );
    const detail = await screen.findByRole('dialog', { name: 'Rauf Hüseynov' });
    await user.click(within(detail).getByRole('button', { name: 'Sil' }));
    const dialog = await screen.findByRole('dialog', { name: 'Silinsin?' });
    expect(await within(dialog).findByText(/borc bağlanmamış qeyd silinmir/)).toBeTruthy();
    expect([...dialog.querySelectorAll('strong')].map((item) => item.textContent)).toContain(
      m(-80_000),
    );
    expect(within(dialog).getByRole('button', { name: 'Sil' })).toHaveProperty('disabled', true);
  });

  test('S-22, S-23: a person in work lines warns with the count and is soft-deleted; lines keep the name', async () => {
    const { table, user } = await openStaff();
    await user.click(
      within(rowOf(table, 'Elnur Məmmədov')).getByRole('button', { name: 'Elnur Məmmədov' }),
    );
    const detail = await screen.findByRole('dialog', { name: 'Elnur Məmmədov' });
    await user.click(within(detail).getByRole('button', { name: 'Sil' }));
    const dialog = await screen.findByRole('dialog', { name: 'Silinsin?' });
    // BG1b G-1 (owner Q350 b): one count of every record kind that names him, not only the two work lines.
    const impact = await send(
      'sahib@shoomla.az',
      'GET',
      '/employees/emp-f1-3/delete-impact?farmId=f1',
    );
    const linked = (impact.data as { linkedCount: number }).linkedCount;
    expect(linked).toBeGreaterThanOrEqual(2);
    expect(
      await within(dialog).findByText(
        `Bu qeydlə bağlı ${linked} qeyd var — silinsə tarixçə köhnə adla qalır (kağız-dəftər prinsipi).`,
      ),
    ).toBeTruthy();
    await user.click(within(dialog).getByRole('button', { name: 'Sil' }));
    expect(await screen.findByText('Elnur Məmmədov silindi')).toBeTruthy();
    await waitFor(() => expect(rowOf(table, 'Elnur Məmmədov')).toBeUndefined());
    // Soft delete: switched off and never listed again; the old lines keep the name (owner Q450 a, AN-280).
    expect(EMPLOYEES.find((item) => item.id === 'emp-f1-3')?.active).toBe(false);
    expect(
      (await send('sahib@shoomla.az', 'GET', '/employees?farmId=f1&includeDeleted=true')).status,
    ).toBe(422);
    // Elnur is the driver of the two lines, which store his name (`driverName`).
    const lines = db.workEntries.filter((entry) => entry.driverId === 'emp-f1-3');
    expect(lines).toHaveLength(2);
    for (const line of lines) expect(line.driverName).toBe('Elnur Məmmədov');
  });

  test('S-22: a person nothing names is «sərbəst silinir» and removed', async () => {
    const created = await send('sahib@shoomla.az', 'POST', '/employees', {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      name: 'Səbinə',
      surname: 'Boş',
      gender: 'FEMALE',
      position: null,
      isDriver: false,
      payMode: 'MONTHLY',
      salary: 50_000,
      payday: '5',
    });
    expect(created.status).toBe(201);
    const { table, user } = await openStaff();
    await user.click(
      within(rowOf(table, 'Səbinə Boş')).getByRole('button', { name: 'Səbinə Boş' }),
    );
    const detail = await screen.findByRole('dialog', { name: 'Səbinə Boş' });
    await user.click(within(detail).getByRole('button', { name: 'Sil' }));
    const dialog = await screen.findByRole('dialog', { name: 'Silinsin?' });
    expect(
      await within(dialog).findByText('Heç bir qeyddə istifadə olunmayıb — sərbəst silinir.'),
    ).toBeTruthy();
    await user.click(within(dialog).getByRole('button', { name: 'Sil' }));
    await waitFor(() => expect(EMPLOYEES.some((item) => item.name === 'Səbinə')).toBe(false));
  });
});

describe('RS1a roles and «Bütün bağlar»', () => {
  test('S-25 (Q301 a): the Accountant writes and deletes, the Manager writes without «Sil»', async () => {
    const accountant = await openStaff('muhasib@shoomla.az');
    expect(screen.getByRole('button', { name: 'Yeni işçi' })).toBeTruthy();
    await accountant.user.click(
      within(rowOf(accountant.table, 'Elşən Quliyev')).getByRole('button', {
        name: 'Elşən Quliyev',
      }),
    );
    expect(
      within(await screen.findByRole('dialog', { name: 'Elşən Quliyev' })).getByRole('button', {
        name: 'Sil',
      }),
    ).toBeTruthy();
    accountant.queryClient.clear();
  });

  test('S-25: the Manager has the switch and the pencil, no «Sil»', async () => {
    const { table, user } = await openStaff('menecer@shoomla.az');
    expect(within(rowOf(table, 'Elşən Quliyev')).getByRole('switch')).toBeTruthy();
    await user.click(
      within(rowOf(table, 'Elşən Quliyev')).getByRole('button', { name: 'Elşən Quliyev' }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Elşən Quliyev' });
    expect(within(dialog).queryByRole('button', { name: 'Sil' })).toBeNull();
    expect(within(dialog).getByRole('button', { name: 'Redaktə et' })).toBeTruthy();
  });

  test('S-25: the Viewer reads four columns, no primary, the read-only banner', async () => {
    const { table } = await openStaff('baxis@shoomla.az');
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((head) => head.textContent),
    ).toEqual(['Ad Soyad', 'Vəzifə', 'Ödəniş', 'Ödəniş qrafiki']);
    expect(screen.queryByRole('button', { name: 'Yeni işçi' })).toBeNull();
    expect(screen.getByText(/rolunuz yalnız baxışdır/)).toBeTruthy();
  });

  test('S-26 (Q302 a): «Bütün bağlar» lists both orchards, view only: status and kassa as text', async () => {
    const { table } = await openStaff('sahib@shoomla.az', 'all');
    expect(screen.getByText('Reyestr · 7 qeyd')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Yeni işçi' })).toBeNull();
    expect(cellsOf(rowOf(table, 'Vasif Məmmədov')).slice(0, 2)).toEqual([
      'Vasif Məmmədov',
      'Briqadir · Kişi · Şamaxı Bağı',
    ]);
    expect(within(table).queryAllByRole('switch')).toHaveLength(0);
    expect(within(table).queryAllByRole('button', { name: /^Redaktə et/ })).toHaveLength(0);
    expect(cellsOf(rowOf(table, 'Nərmin Testova'))[4]).toBe('İşdən çıxıb · 17.10.2026');
    expect(cellsOf(rowOf(table, 'Vasif Məmmədov')).slice(4, 6)).toEqual([
      'aktiv',
      'verir, qəbul edir',
    ]);
  });
});

describe('RS1a mock rules (AN-245 .. AN-249)', () => {
  test('rights: the Manager may not delete, the Viewer may not write', async () => {
    expect(
      (await send('menecer@shoomla.az', 'DELETE', '/employees/emp-f1-2?farmId=f1')).status,
    ).toBe(403);
    expect(
      (
        await send('baxis@shoomla.az', 'PATCH', '/employees/emp-f1-2', {
          updatedAt: EMPLOYEES[1]?.updatedAt,
          active: false,
        })
      ).status,
    ).toBe(403);
  });

  test('leftOn only with a switch-off; a balance blocks the delete with 422 3.10.5-balance', async () => {
    const rauf = EMPLOYEES.find((item) => item.id === 'emp-f1-2')!;
    const alone = await send('sahib@shoomla.az', 'PATCH', '/employees/emp-f1-2', {
      updatedAt: rauf.updatedAt,
      leftOn: '2026-10-01',
    });
    expect(alone.error?.rule).toBe('3.10.5-left');
    await owe('emp-f1-2', 80_000);
    const refused = await send('sahib@shoomla.az', 'DELETE', '/employees/emp-f1-2?farmId=f1');
    expect([refused.status, refused.error?.rule]).toEqual([422, '3.10.5-balance']);
  });

  test('S-28: a switched-off person leaves the pickers list (active), the name lookup keeps them', async () => {
    const rauf = EMPLOYEES.find((item) => item.id === 'emp-f1-2')!;
    await send('sahib@shoomla.az', 'PATCH', '/employees/emp-f1-2', {
      updatedAt: rauf.updatedAt,
      active: false,
    });
    const list = (await send('operator@shoomla.az', 'GET', '/employees?farmId=f1')).data as {
      id: string;
      active: boolean;
      salary?: number | null;
    }[];
    expect(list.find((row) => row.id === 'emp-f1-2')?.active).toBe(false);
    // The Operator's name list carries no money (3.10-registry.md:68 ²): the keys are left out (openapi, BW8c3 C3-2).
    expect(list.every((row) => !('salary' in row))).toBe(true);
  });
});
