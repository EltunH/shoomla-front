// S3 RS3a step 2 (inventory docs/inventory/drafts/registry-users-rs3a.md I-1 .. I-15, I-16 .. I-17 and I-22 for system
// users, I-24 .. I-32): Reyestr › «Sistem girişi & Rollar», the users half. Built on the «Tövsiyəm» line of owner Q322 a
// (the tab for the Sahib only), Q323 b (four statuses, invite, unlock / reset link / resend invite), Q324 a (every row
// but the signed-in user's own; last Sahib 409), Q325 a («Bütün bağlar» or several orchards), Q326 a (the backend links
// the employee), Q328 b, Q329 a, Q330 a (lock delegation now), Q331 a (six roles, Sahib last, none preselected), Q332 a
// with its two source fixes, Q335 a (role order), and the backend vault 3.02-users.md.
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { FARM_SETTINGS, MOCK_PASSWORD, USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { ACCOUNTS } from '@/mocks/users';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { formatDateTime } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const usersPath = ROUTES.registryTab('users');
const KASSA = 'Kassa icazəsi — kim pul verə / qəbul edə bilər';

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
    ? (JSON.parse(text) as {
        data?: unknown;
        error?: { code: string; rule?: string; details?: unknown };
      })
    : {};
  return { status: response.status, data: json.data, error: json.error };
}
const login = (email: string) =>
  fetch(`${v1}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: MOCK_PASSWORD }),
  }).then((response) => response.status);

/** The field of a DTO validation failure (`details[{field, constraints}]`, BE app.module.ts:51-57). */
const detailsField = (details: unknown) =>
  Array.isArray(details) ? (details[0] as { field?: string } | undefined)?.field : undefined;

const cellsOf = (row: HTMLElement) =>
  within(row)
    .queryAllByRole('cell', { hidden: true })
    .map((cell) => cell.textContent.trim());
/** The row whose «Ad» cell names the person (the cell also holds the avatar, e-mail and note). */
const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row', { hidden: true })
    .find((tr) => tr.querySelector('td p')?.textContent === name) as HTMLElement;

async function openUsers(email = 'sahib@shoomla.az', farm = 'f1') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(email);
  const rendered = renderApp(usersPath);
  const table = await screen.findByRole('table', { name: 'İstifadəçilər' });
  await waitFor(() => expect(rowOf(table, 'Leyla Məmmədova')).toBeTruthy());
  return { ...rendered, table };
}

describe('RS3a nav and access (I-1 .. I-3, Q322 a)', () => {
  test('the Sahib: the sub-nav head «Sistem» and its item after «Kataloq»; the phone select ends with it', async () => {
    await openUsers();
    const nav = screen.getByRole('navigation');
    expect(
      [...nav.querySelectorAll('p:not([data-nav-group])')].map((item) => item.textContent),
    ).toEqual(['Tərəflər', 'İşçilər', 'Kataloq', 'Giriş və tənzimləmə']);
    expect(
      within(nav).getByRole('link', { name: 'Sistem girişi & Rollar' }).getAttribute('href'),
    ).toBe(usersPath);
    const select = screen.getByLabelText<HTMLSelectElement>('Bölmə');
    expect([...select.options].map((option) => option.text).slice(-3)).toEqual([
      'Maliyyə kateqoriyaları',
      'Sistem girişi & Rollar',
      'Tənzimləmələr',
    ]);
    expect(select.value).toBe('users');
  });

  test.each(['muhasib@shoomla.az', 'menecer@shoomla.az', 'baxis@shoomla.az'])(
    '%s: no «Sistem girişi & Rollar» in the sub-nav or the select; the URL goes to the customers',
    async (email) => {
      signInAs(email);
      const { router } = renderApp(usersPath);
      await waitFor(() => expect(router.state.location.pathname).toBe('/registry/customers'));
      const nav = screen.getByRole('navigation');
      expect(within(nav).queryByRole('link', { name: 'Sistem girişi & Rollar' })).toBeNull();
      const select = await screen.findByLabelText<HTMLSelectElement>('Bölmə');
      expect([...select.options].map((option) => option.value)).not.toContain('users');
    },
  );
});

describe('RS3a header, banner, footer (I-4, I-5, I-24, Q329 a)', () => {
  test('title, no subtitle (LT REG-2), primary; no search; the banner and footer texts in the «i»', async () => {
    const { user } = await openUsers();
    const title = screen.getByRole('heading', { name: 'Sistem girişi & Rollar' });
    expect(title.parentElement!.parentElement!.querySelector('p')).toBeNull();
    expect(screen.getByRole('button', { name: 'Yeni istifadəçi' })).toBeTruthy();
    // No list search on this tab (live L-1); the shell's own search bar is outside `main`.
    expect(within(screen.getByRole('main')).queryByRole('searchbox')).toBeNull();
    await user.click(within(title.parentElement!).getByRole('button', { name: 'İzah' }));
    expect((await screen.findByRole('dialog')).textContent).toBe(
      'Proqrama girənlər və görə bildikləri — işçi əməyi bura aid deyil (ona İşçilər / Günəmuzd kateqoriyaları ' +
        'baxır). İşdən çıxan istifadəçinin hesabı silinmir — deaktiv edilir (dünya praktikası). Yeni istifadəçi ' +
        '«Yeni istifadəçi» ilə yaradılır: e-poçtuna dəvət linki gedir, parolu özü təyin edir. «İşçi qeydi» sütunu ' +
        'körpüdür: login sahibi eyni zamanda İşçilər tabında qeyddirsə «qeydə bax» keçidi çıxır, deyilsə «—».',
    );
    // G-18 (BG1b): Q352 a / Q329 a, the roles are edited per orchard now (RE, Q458 b).
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const card = screen.getByRole('heading', { level: 2, name: 'İstifadəçilər' }).parentElement!;
    await user.click(within(card).getByRole('button', { name: 'İzah' }));
    expect((await screen.findByRole('dialog')).textContent).toBe(
      'Rol icazələri hər bağda ayrıca seçilir; giriş nəzarətini backend icra edir. «Kassa icazəsi»: ' +
        'hər bağ üçün ayrıca «Pul verir» / «Pul qəbul edir». İcazəsi olmayan şəxs Ödəyən / Qəbul edən siyahısında ' +
        'görünmür (Sahib həmişə icazəlidir). Burada həm də «Dövr kilidini idarə edir» həvaləsi verilir.',
    );
  });
});

describe('RS3a users table (I-6 .. I-11, I-16, I-25)', () => {
  // BW8d4: the backend lists newest first (BE user.repo `created_at DESC`); the seed's last account is the newest.
  test('columns and the rows of the organisation in the backend order', async () => {
    const { table } = await openUsers();
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((head) => head.textContent),
    ).toEqual([
      'Ad',
      'Rol',
      'Bağ əhatəsi',
      'Status',
      // BG1b G-20, owner Q355 b (desktop only).
      'Son giriş',
      'Kassa icazəsi',
      'İşçi qeydi',
      'Əməliyyatlar',
    ]);
    const names = within(table)
      .getAllByRole('row')
      .slice(1)
      .map((tr) => tr.querySelector('td p')?.textContent);
    expect(names).toEqual([
      'Aysel Quliyeva',
      'Səbuhi Nəsirov',
      'Elşən Quliyev',
      'Nigar Həsənova',
      'Rəşad Hüseynov',
      'Zaur Əliyev',
      'Tural Quliyev',
      'Leyla Məmmədova',
      'Elçin Şəfa',
    ]);
  });

  test('cells: initials, e-mail, the note cut at 45, the role pill, the scope, status, kassa, the employee link', async () => {
    const { table } = await openUsers();
    const own = rowOf(table, 'Elçin Şəfa');
    expect(cellsOf(own)).toEqual([
      'EŞElçin Şəfasahib@shoomla.az',
      'Sahib',
      'Bütün bağlar',
      'aktiv',
      formatDateTime(ACCOUNTS['u-owner']!.lastLoginAt!),
      'Sahib — hər yerdə',
      '—',
      '',
    ]);
    // Q324 a: the signed-in user's own row has no switch and no pencil.
    expect(within(own).queryByRole('switch')).toBeNull();
    expect(within(own).queryByRole('button', { name: /Redaktə et/ })).toBeNull();
    const elsen = cellsOf(rowOf(table, 'Elşən Quliyev'));
    expect(elsen[0]).toBe(
      'EQElşən Quliyevelsen@shoomla.azBriqadir; kassadan nağd verir, axşam hesabatı…',
    );
    expect(elsen.slice(1, 7)).toEqual([
      'Operator',
      'Quba Bağı',
      'kilidli',
      '—',
      'verir',
      'qeydə bax',
    ]);
    expect(cellsOf(rowOf(table, 'Leyla Məmmədova')).slice(1, 7)).toEqual([
      'Mühasib',
      'Bütün bağlar',
      '',
      formatDateTime(ACCOUNTS['u-acc']!.lastLoginAt!),
      'Quba: verir, qəbul edir',
      '—',
    ]);
    expect(cellsOf(rowOf(table, 'Səbuhi Nəsirov')).slice(1, 6)).toEqual([
      'Menecer',
      'Quba Bağı · Şamaxı Bağı',
      '',
      '—',
      'İcazə yoxdur',
    ]);
    expect(cellsOf(rowOf(table, 'Aysel Quliyeva'))[3]).toBe('dəvət gözləyir');
    const sebuhiSwitch = within(rowOf(table, 'Səbuhi Nəsirov')).getByRole('switch');
    expect(sebuhiSwitch.getAttribute('aria-checked')).toBe('false');
    expect(sebuhiSwitch.getAttribute('title')).toBe(
      'Hesab deaktivdir — giriş bağlıdır; klik → aktivləşdir',
    );
    expect(within(rowOf(table, 'Tural Quliyev')).getByRole('switch').getAttribute('title')).toBe(
      'Aktivdir — söndürsən girişi bağlanar (hesab silinmir)',
    );
  });

  test('B-2: «Bütün bağlar» shows the same rows and writes (the tab is not per orchard)', async () => {
    const { table } = await openUsers('sahib@shoomla.az', 'all');
    expect(within(table).getAllByRole('row')).toHaveLength(10);
    expect(screen.getByRole('button', { name: 'Yeni istifadəçi' })).toBeTruthy();
    expect(within(rowOf(table, 'Tural Quliyev')).getByRole('switch')).toBeTruthy();
  });

  test('B-37: a failed list shows the error with a retry', async () => {
    server.use(
      http.get(`${v1}/users`, () =>
        HttpResponse.json(
          { error: { code: 'UNAVAILABLE', message: 'down', requestId: 'x' } },
          { status: 503 },
        ),
      ),
    );
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    renderApp(usersPath);
    expect(await screen.findByRole('button', { name: t('common.actions.retry') })).toBeTruthy();
  });
});

describe('RS3a status switch (I-12, I-13; owner confirm rule)', () => {
  test('off asks first, then deactivates: toast, the switch off, the account cannot sign in', async () => {
    const { table, user } = await openUsers();
    const posts = recordRequests('POST', '/deactivate');
    await user.click(within(rowOf(table, 'Tural Quliyev')).getByRole('switch'));
    const ask = await screen.findByRole('dialog', { name: '«Tural Quliyev» deaktiv edilsin?' });
    expect(
      within(ask).getByText(
        'Hesab silinmir: giriş bağlanır, şəxs seçim siyahılarından çıxır. İstənilən vaxt yenidən aktiv edə bilərsiniz.',
      ),
    ).toBeTruthy();
    await user.click(within(ask).getByRole('button', { name: 'Deaktiv et' }));
    expect(await screen.findByText('Tural Quliyev deaktiv edildi — girişi bağlandı')).toBeTruthy();
    expect(posts).toHaveLength(1);
    await waitFor(() =>
      expect(
        within(rowOf(table, 'Tural Quliyev')).getByRole('switch').getAttribute('aria-checked'),
      ).toBe('false'),
    );
    // After the right password a deactivated account is told so (owner OQ-7 a, AU4; AN-279).
    expect(await login('menecer@shoomla.az')).toBe(403);
  });

  test('on is one click; a double click sends one request', async () => {
    const { table } = await openUsers();
    const posts = recordRequests('POST', '/activate');
    await slowDoubleClick(within(rowOf(table, 'Səbuhi Nəsirov')).getByRole('switch'));
    expect(await screen.findByText('Səbuhi Nəsirov aktivləşdirildi')).toBeTruthy();
    expect(posts).toHaveLength(1);
    expect(ACCOUNTS['u-sebuhi']?.active).toBe(true);
  });
});

describe('RS3a kassa for system users (I-16, I-17, I-19, I-22)', () => {
  test('the Sahib row: toast «Sahib həmişə icazəlidir — dəyişdirilmir.», no modal', async () => {
    const { table, user } = await openUsers();
    await user.click(within(rowOf(table, 'Elçin Şəfa')).getByRole('button', { name: KASSA }));
    expect(await screen.findByText('Sahib həmişə icazəlidir — dəyişdirilmir.')).toBeTruthy();
    expect(screen.queryByRole('dialog', { name: 'Kassa icazəsi' })).toBeNull();
  });

  test('a «Bütün bağlar» user: a box per orchard, the system-user note, the lock box; a grant', async () => {
    const { table, user } = await openUsers();
    const puts = recordRequests('PUT', '/cash-permission');
    await user.click(within(rowOf(table, 'Leyla Məmmədova')).getByRole('button', { name: KASSA }));
    const dialog = await screen.findByRole('dialog', { name: 'Kassa icazəsi' });
    expect(
      within(dialog)
        .getAllByRole('group')
        .map((box) => box.getAttribute('aria-label')),
    ).toEqual(['Quba Bağı', 'Şamaxı Bağı']);
    expect(
      within(dialog).getByText(
        'Bağlararası köçürmədə pul göndərən kimi yalnız sistem istifadəçiləri seçilir — bu şəxs «Pul verir» icazəsi olan bağdan göndərə bilər.',
      ),
    ).toBeTruthy();
    expect(
      within(dialog).getByText(
        'Yalnız irəli çəkə bilər (yeni dövrü bağlamaq). Bağlı dövrü açmaq yalnız Sahibdədir. Hər dəyişiklik sizə xəbərdarlıq kimi gəlir.',
      ),
    ).toBeTruthy();
    const samaxi = within(dialog).getByRole('group', { name: 'Şamaxı Bağı' });
    await user.click(within(samaxi).getByRole('switch', { name: 'Pul verir' }));
    expect(
      await screen.findByText('Leyla Məmmədova — Şamaxı Bağı: pul vermə icazəsi verildi'),
    ).toBeTruthy();
    expect(puts).toHaveLength(1);
    expect(ACCOUNTS['u-acc']?.cash.f2).toEqual({ out: true, in: false });
  });

  test('lock delegation: one click grants; the summary adds «dövr kilidi»; taking it away asks', async () => {
    const { table, user } = await openUsers();
    await user.click(within(rowOf(table, 'Tural Quliyev')).getByRole('button', { name: KASSA }));
    const dialog = await screen.findByRole('dialog', { name: 'Kassa icazəsi' });
    await user.click(within(dialog).getByRole('switch', { name: 'Dövr kilidini idarə edir' }));
    expect(await screen.findByText('Tural Quliyev — dövr kilidi həvaləsi verildi')).toBeTruthy();
    expect(ACCOUNTS['u-man']?.periodLockDelegate).toBe(true);
    await waitFor(() => expect(cellsOf(rowOf(table, 'Tural Quliyev'))[5]).toBe('dövr kilidi'));
    await user.click(within(dialog).getByRole('switch', { name: 'Dövr kilidini idarə edir' }));
    const ask = await screen.findByRole('dialog', {
      name: 'Tural Quliyev — dövr kilidi həvaləsi alınsın?',
    });
    await user.click(within(ask).getByRole('button', { name: 'Həvaləni al' }));
    expect(await screen.findByText('Tural Quliyev — dövr kilidi həvaləsi alındı')).toBeTruthy();
    expect(ACCOUNTS['u-man']?.periodLockDelegate).toBe(false);
  });
});

// Z-20 (BW8d2, owner Q501 a): the delegate moves the lock through `PUT /v1/farm-settings/lock-date/forward`; the
// owner's `/lock-date` refuses everyone else, a pull back on `/forward` is 403 R-52-forward (was R-54 on `/lock-date`).
describe('RS3a lock delegate in the period lock (I-22, Z-20)', () => {
  test('a delegate moves the lock forward; pulling back is the Sahib’s only (403)', async () => {
    ACCOUNTS['u-acc']!.periodLockDelegate = true;
    const me = await send('muhasib@shoomla.az', 'GET', '/auth/me');
    expect((me.data as { periodLockDelegate: boolean }).periodLockDelegate).toBe(true);
    const forward = await send('muhasib@shoomla.az', 'PUT', '/farm-settings/lock-date/forward', {
      farmId: 'f1',
      lockDate: '2026-09-30',
      updatedAt: FARM_SETTINGS.f1?.updatedAt,
    });
    expect(forward.status).toBe(200);
    const back = await send('muhasib@shoomla.az', 'PUT', '/farm-settings/lock-date/forward', {
      farmId: 'f1',
      lockDate: '2026-09-01',
      updatedAt: FARM_SETTINGS.f1?.updatedAt,
    });
    expect([back.status, back.error?.rule]).toEqual([403, 'R-52-forward']);
    const ownerRoute = await send('muhasib@shoomla.az', 'PUT', '/farm-settings/lock-date', {
      farmId: 'f1',
      lockDate: '2026-09-01',
      updatedAt: FARM_SETTINGS.f1?.updatedAt,
      reason: 'səhv tarix',
    });
    expect(ownerRoute.status).toBe(403);
    ACCOUNTS['u-acc']!.periodLockDelegate = false;
    const plain = await send('muhasib@shoomla.az', 'PUT', '/farm-settings/lock-date/forward', {
      farmId: 'f1',
      lockDate: '2026-10-10',
      updatedAt: FARM_SETTINGS.f1?.updatedAt,
    });
    expect(plain.status).toBe(403);
  });

  test('the dialog: a delegate has no read-only notice and may save a later day; a pull back stays blocked', async () => {
    ACCOUNTS['u-acc']!.periodLockDelegate = true;
    FARM_SETTINGS.f1 = { ...FARM_SETTINGS.f1!, lockDate: '2026-09-30' };
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('muhasib@shoomla.az');
    const { user } = renderApp(MODULE_PATHS.finance);
    const strip = within(await screen.findByRole('navigation', { name: t('finance.tabsLabel') }));
    await user.click(
      await strip.findByRole('button', { name: t('finance.lockedUntil', { date: '30.09.2026' }) }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.lockDialog.title') }),
    );
    expect(dialog.queryByText(t('finance.lockDialog.notOwner'))).toBeNull();
    expect(dialog.queryByRole('button', { name: t('finance.lockDialog.clear') })).toBeNull();
    fireEvent.change(dialog.getByLabelText(t('finance.lockDialog.date')), {
      target: { value: '2026-09-01' },
    });
    expect(dialog.getByText(t('finance.lockDialog.backBlocked'))).toBeTruthy();
    fireEvent.change(dialog.getByLabelText(t('finance.lockDialog.date')), {
      target: { value: '2026-10-10' },
    });
    await waitFor(() =>
      expect(
        dialog.getByRole('button', { name: t('finance.lockDialog.save') }).hasAttribute('disabled'),
      ).toBe(false),
    );
  });
});

describe('RS3a user form: create (I-26 .. I-30, Q331 a, Q332 a)', () => {
  /** The form opens with no orchard (BG1b G-19, Q354 b); `allFarms` ticks «Bütün bağlar» for the one role select. */
  async function openCreate(allFarms = true) {
    const opened = await openUsers();
    await opened.user.click(screen.getByRole('button', { name: 'Yeni istifadəçi' }));
    const dialog = await screen.findByRole('dialog', { name: 'Yeni istifadəçi' });
    const save = within(dialog).getByRole('button', { name: 'Əlavə et' });
    if (allFarms)
      await opened.user.click(within(dialog).getByRole('checkbox', { name: 'Bütün bağlar' }));
    return { ...opened, dialog, save };
  }

  test('fields; six roles, Sahib last, none picked; «Bütün bağlar» off (Q354 b); the gate', async () => {
    const { dialog, user, save } = await openCreate(false);
    expect(
      within(dialog).getByRole<HTMLInputElement>('checkbox', { name: 'Bütün bağlar' }).checked,
    ).toBe(false);
    await user.click(within(dialog).getByRole('checkbox', { name: 'Bütün bağlar' }));
    const role = within(dialog).getByLabelText<HTMLSelectElement>(/^Rol/);
    expect([...role.options].map((option) => option.text)).toEqual([
      '— seçin —',
      'Operator',
      'Aqronom',
      'Baxış',
      'Mühasib',
      'Menecer',
      'Sahib',
    ]);
    expect(role.value).toBe('');
    expect(
      within(dialog).getByRole<HTMLInputElement>('checkbox', { name: 'Bütün bağlar' }).checked,
    ).toBe(true);
    expect(
      within(dialog)
        .getByLabelText(/^Ad Soyad/)
        .getAttribute('maxlength'),
    ).toBe('120');
    expect(within(dialog).getByLabelText(/^Qeyd/).tagName).toBe('TEXTAREA');
    expect(save.hasAttribute('disabled')).toBe(true);
    await user.type(within(dialog).getByLabelText(/^Ad Soyad/), ' Q ');
    await user.type(within(dialog).getByLabelText(/^E-poçt/), 'qa');
    await user.selectOptions(role, 'OPERATOR');
    expect(save.hasAttribute('disabled')).toBe(true);
    await user.type(within(dialog).getByLabelText(/^Ad Soyad/), 'A');
    expect(save.hasAttribute('disabled')).toBe(false);
    await user.selectOptions(role, '');
    expect(save.hasAttribute('disabled')).toBe(true);
  });

  test('scope: without «Bütün bağlar» at least one orchard', async () => {
    const { dialog, user, save } = await openCreate();
    await user.type(within(dialog).getByLabelText(/^Ad Soyad/), 'Kamran Vəliyev');
    await user.type(within(dialog).getByLabelText(/^E-poçt/), 'kamran@shoomla.az');
    await user.selectOptions(within(dialog).getByLabelText(/^Rol/), 'OPERATOR');
    await user.click(within(dialog).getByRole('checkbox', { name: 'Bütün bağlar' }));
    expect(save.hasAttribute('disabled')).toBe(true);
    await user.click(within(dialog).getByRole('checkbox', { name: 'Quba Bağı' }));
    expect(save.hasAttribute('disabled')).toBe(false);
  });

  test.each(['qamap', '@x.az', 'a@', 'ab@c'])(
    'e-mail «%s»: a field error, nothing sent',
    async (email) => {
      const { dialog, user, save } = await openCreate();
      const posts = recordRequests('POST', '/v1/users');
      await user.type(within(dialog).getByLabelText(/^Ad Soyad/), 'QA Map');
      await user.type(within(dialog).getByLabelText(/^E-poçt/), email);
      await user.selectOptions(within(dialog).getByLabelText(/^Rol/), 'VIEWER');
      await user.click(save);
      expect(
        await within(dialog).findByText(
          'E-poçt düzgün deyil — giriş açarıdır, məs. ad@agroshefa.az',
        ),
      ).toBeTruthy();
      expect(posts).toHaveLength(0);
    },
  );

  test.each([' SAHIB@shoomla.az ', 'Menecer@Shoomla.AZ', 'yeni@shoomla.az'])(
    'a taken e-mail «%s» (any organisation): the generic field error, modal open',
    async (email) => {
      const { dialog, user, save } = await openCreate();
      await user.type(within(dialog).getByLabelText(/^Ad Soyad/), 'QA Map');
      await user.type(within(dialog).getByLabelText(/^E-poçt/), email);
      await user.selectOptions(within(dialog).getByLabelText(/^Rol/), 'VIEWER');
      await user.click(save);
      expect(
        await within(dialog).findByText('Bu e-poçtla hesab yaratmaq olmur — başqa e-poçt yazın.'),
      ).toBeTruthy();
    },
  );

  test.each(['zaur eliyev', 'ELÇİN ŞƏFA', 'Rəşad-Hüseynov'])(
    'a taken name «%s»: a field error under the name',
    async (name) => {
      const { dialog, user, save } = await openCreate();
      await user.type(within(dialog).getByLabelText(/^Ad Soyad/), name);
      await user.type(within(dialog).getByLabelText(/^E-poçt/), 'qa-new@shoomla.az');
      await user.selectOptions(within(dialog).getByLabelText(/^Rol/), 'VIEWER');
      await user.click(save);
      expect(
        await within(dialog).findByText('Bu adda istifadəçi artıq var — adı fərqləndirin.'),
      ).toBeTruthy();
    },
  );

  test('a valid create: one POST (double click), the invite toast, the row «dəvət gözləyir»', async () => {
    const { dialog, user, save, table } = await openCreate();
    const bodies: unknown[] = [];
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'POST' && new URL(request.url).pathname === '/v1/users')
        void request
          .clone()
          .json()
          .then((body) => bodies.push(body));
    });
    await user.type(within(dialog).getByLabelText(/^Ad Soyad/), '  QA Map İstifadəçi ');
    await user.type(within(dialog).getByLabelText(/^E-poçt/), ' QAmap@Shoomla.az ');
    await user.selectOptions(within(dialog).getByLabelText(/^Rol/), 'AGRONOMIST');
    await user.click(within(dialog).getByRole('checkbox', { name: 'Bütün bağlar' }));
    await user.click(within(dialog).getByRole('checkbox', { name: 'Şamaxı Bağı' }));
    await slowDoubleClick(save);
    expect(
      await screen.findByText(
        'QA Map İstifadəçi əlavə edildi — dəvət linki qamap@shoomla.az ünvanına göndərildi',
      ),
    ).toBeTruthy();
    await waitFor(() => expect(bodies).toHaveLength(1));
    // BW8d4: openapi `CreateUserRequestDTO` (scope nested, a `clientUuid`); an empty note is not sent (OA11, Q519 b).
    expect((bodies[0] as { clientUuid?: string }).clientUuid).toMatch(/^[0-9a-f-]{36}$/);
    expect(bodies[0]).toEqual({
      clientUuid: (bodies[0] as { clientUuid?: unknown }).clientUuid,
      name: 'QA Map İstifadəçi',
      email: 'qamap@shoomla.az',
      role: 'AGRONOMIST',
      scope: { allFarms: false, farmIds: ['f2'] },
    });
    // The «Rol» column names the role on the header farm (group RE4, Müzakirə 1b, owner Q487 a): none on Quba, where
    // the user does not work; Aqronom on Şamaxı.
    await waitFor(() =>
      expect(cellsOf(rowOf(table, 'QA Map İstifadəçi')).slice(1, 4)).toEqual([
        '—',
        'Şamaxı Bağı',
        'dəvət gözləyir',
      ]),
    );
    act(() => {
      useFarmScopeStore.setState({ selection: 'f2' });
    });
    await waitFor(() => expect(cellsOf(rowOf(table, 'QA Map İstifadəçi'))[1]).toBe('Aqronom'));
    expect(await login('qamap@shoomla.az')).toBe(401);
  });
});

describe('RS3a user form: edit and the account actions (I-14, I-15, I-31, Q323 b)', () => {
  async function openEdit(name: string) {
    const opened = await openUsers();
    await opened.user.click(
      within(rowOf(opened.table, name)).getByRole('button', { name: `Redaktə et: ${name}` }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Redaktə — istifadəçi' });
    return { ...opened, dialog };
  }

  test('prefilled; the e-mail is read-only; no «Sil»; a save toasts «{name} yeniləndi»', async () => {
    const { dialog, user } = await openEdit('Tural Quliyev');
    expect(within(dialog).getByLabelText<HTMLInputElement>(/^Ad Soyad/).value).toBe(
      'Tural Quliyev',
    );
    const email = within(dialog).getByLabelText<HTMLInputElement>(/^E-poçt/);
    expect([email.value, email.readOnly]).toEqual(['menecer@shoomla.az', true]);
    expect(within(dialog).getByLabelText<HTMLSelectElement>(/^Rol/).value).toBe('MANAGER');
    expect(within(dialog).queryByRole('button', { name: 'Sil' })).toBeNull();
    const patches = recordRequests('PATCH', '/v1/users/');
    await user.selectOptions(within(dialog).getByLabelText(/^Rol/), 'ACCOUNTANT');
    await user.click(within(dialog).getByRole('button', { name: 'Yadda saxla' }));
    expect(await screen.findByText('Tural Quliyev yeniləndi')).toBeTruthy();
    expect(patches).toHaveLength(1);
    expect(USERS.find((item) => item.id === 'u-man')?.role).toBe('ACCOUNTANT');
  });

  test('a rename to another account’s name is a field error', async () => {
    const { dialog, user } = await openEdit('Tural Quliyev');
    const name = within(dialog).getByLabelText(/^Ad Soyad/);
    await user.clear(name);
    await user.type(name, 'Zaur Əliyev');
    await user.click(within(dialog).getByRole('button', { name: 'Yadda saxla' }));
    expect(
      await within(dialog).findByText('Bu adda istifadəçi artıq var — adı fərqləndirin.'),
    ).toBeTruthy();
  });

  test('active: «Reset linki göndər» sends the link; no «Kilidi aç»', async () => {
    const active = await openEdit('Tural Quliyev');
    expect(within(active.dialog).queryByRole('button', { name: 'Kilidi aç' })).toBeNull();
    await active.user.click(
      within(active.dialog).getByRole('button', { name: 'Reset linki göndər' }),
    );
    expect(
      await screen.findByText('Parol yeniləmə linki menecer@shoomla.az ünvanına göndərildi'),
    ).toBeTruthy();
  });

  test('locked: «Kilidi aç» unlocks, the status becomes «aktiv»', async () => {
    const { dialog, user, table } = await openEdit('Elşən Quliyev');
    await user.click(within(dialog).getByRole('button', { name: 'Kilidi aç' }));
    expect(await screen.findByText('Elşən Quliyev — kilid açıldı')).toBeTruthy();
    expect(ACCOUNTS['u-elsen']?.lockedUntil).toBeNull();
    await user.click(within(dialog).getByRole('button', { name: 'Ləğv et' }));
    await waitFor(() => expect(cellsOf(rowOf(table, 'Elşən Quliyev'))[3]).toBe(''));
  });

  test('invited: «Dəvəti yenidən göndər»; no reset link', async () => {
    const { dialog, user } = await openEdit('Aysel Quliyeva');
    expect(within(dialog).queryByRole('button', { name: 'Reset linki göndər' })).toBeNull();
    await user.click(within(dialog).getByRole('button', { name: 'Dəvəti yenidən göndər' }));
    expect(
      await screen.findByText('Dəvət linki yenidən aysel@shoomla.az ünvanına göndərildi'),
    ).toBeTruthy();
  });
});

describe('RS3a «İşçi qeydi» (I-25, Q326 a)', () => {
  test('«qeydə bax» opens the İşçilər tab and the person’s detail', async () => {
    const { table, user, router } = await openUsers();
    await user.click(
      within(rowOf(table, 'Elşən Quliyev')).getByRole('button', { name: 'qeydə bax' }),
    );
    await waitFor(() => expect(router.state.location.pathname).toBe('/registry/staff'));
    expect(await screen.findByRole('dialog', { name: 'Elşən Quliyev' })).toBeTruthy();
  });
});

describe('RS3a mock rules (3.02-users.md, AN-260 .. AN-266)', () => {
  test('every users endpoint is the Sahib’s: others 403', async () => {
    for (const email of ['muhasib@shoomla.az', 'menecer@shoomla.az', 'baxis@shoomla.az']) {
      expect((await send(email, 'GET', '/users')).status).toBe(403);
    }
  });

  // BW8d4: the backend's answers (BE user.service.ts): the format is the DTO's `details[{field}]` without a rule, a
  // taken e-mail names no field.
  test('create: format, role, scope and uniqueness answers; no account leaked', async () => {
    const base = () => ({
      clientUuid: crypto.randomUUID(),
      name: 'QA',
      email: 'qa@shoomla.az',
      role: 'VIEWER',
      scope: { allFarms: true },
    });
    const bad = await send('sahib@shoomla.az', 'POST', '/users', { ...base(), email: 'ab@c' });
    expect([bad.status, bad.error?.rule, detailsField(bad.error?.details)]).toEqual([
      422,
      undefined,
      'email',
    ]);
    const noScope = await send('sahib@shoomla.az', 'POST', '/users', {
      ...base(),
      scope: { allFarms: false },
    });
    expect([noScope.status, noScope.error?.rule]).toEqual([422, '3.2.5-scope']);
    const both = await send('sahib@shoomla.az', 'POST', '/users', {
      ...base(),
      scope: { allFarms: true, farmIds: ['f1'] },
    });
    expect(both.error?.rule).toBe('3.2.5-scope');
    const taken = await send('sahib@shoomla.az', 'POST', '/users', {
      ...base(),
      email: 'Sezon@shoomla.az',
    });
    expect([taken.status, taken.error?.rule, taken.error?.details]).toEqual([
      422,
      '3.2.5-email',
      undefined,
    ]);
    const noRole = await send('sahib@shoomla.az', 'POST', '/users', { ...base(), role: undefined });
    expect(noRole.status).toBe(422);
  });

  test('the last active Sahib: deactivating or demoting is 409 LAST_OWNER; the e-mail is not editable', async () => {
    const down = await send('sahib@shoomla.az', 'POST', '/users/u-owner/deactivate');
    expect([down.status, down.error?.code]).toEqual([409, 'LAST_OWNER']);
    const owner = USERS.find((item) => item.id === 'u-owner')!;
    const demote = await send('sahib@shoomla.az', 'PATCH', '/users/u-owner', {
      updatedAt: ACCOUNTS[owner.id]?.updatedAt,
      role: 'MANAGER',
    });
    expect(demote.error?.code).toBe('LAST_OWNER');
    const email = await send('sahib@shoomla.az', 'PATCH', '/users/u-man', {
      updatedAt: ACCOUNTS['u-man']?.updatedAt,
      email: 'x@shoomla.az',
    });
    expect(email.status).toBe(422);
  });

  test('sign-in: locked and invited accounts get the generic 401, a deactivated one its 403 (OQ-7 a, AU4); deactivation ends the session', async () => {
    expect(await login('sebuhi@shoomla.az')).toBe(403);
    expect(await login('elsen@shoomla.az')).toBe(401);
    expect(await login('aysel@shoomla.az')).toBe(401);
    const manager = USERS.find((item) => item.email === 'menecer@shoomla.az')!;
    const token = issueSession(manager.id).accessToken;
    await send('sahib@shoomla.az', 'POST', '/users/u-man/deactivate');
    const after = await fetch(`${v1}/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
    expect(after.status).toBe(401);
  });

  test('kassa for a user: the orchard must be in the scope; the Sahib row is refused (BW8c4: the per-user route)', async () => {
    const out = await send('sahib@shoomla.az', 'PUT', '/users/u-op/cash-permission', {
      farmId: 'f2',
      pay: true,
      receive: false,
    });
    expect([out.status, out.error?.rule]).toEqual([422, '3.2.5-scope']);
    const owner = await send('sahib@shoomla.az', 'PUT', '/users/u-owner/cash-permission', {
      farmId: 'f1',
      pay: false,
      receive: false,
    });
    expect([owner.status, owner.error?.rule]).toEqual([422, 'R-53']);
  });
});
