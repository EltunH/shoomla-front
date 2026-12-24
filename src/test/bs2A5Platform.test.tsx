import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { useSessionStore } from '@/features/auth';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { PLATFORM_ADMIN, platformDb } from '@/mocks/platform';
import { apiError } from '@/mocks/respond';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp } from './renderApp';
import { server } from './server';

// BS2 A5 (docs/backend/sync-2026-12/a5.md): the platform panel on the answers the backend really sends.

const v1 = `${env.apiBaseUrl}/v1/platform`;
const ok = (data: unknown, status = 200) =>
  HttpResponse.json({ data, meta: { requestId: 'r-1' } }, { status });
const page = (data: unknown[]) =>
  HttpResponse.json({
    data,
    meta: { requestId: 'r-1', page: 1, limit: 25, total: data.length, totalCapped: false },
  });

async function signIn() {
  const ctx = renderApp('/platform/login');
  await ctx.user.type(await screen.findByLabelText(/E-poçt/i), 'admin@shoomla.az');
  await ctx.user.type(screen.getByLabelText(/Şifrə/i), MOCK_PASSWORD);
  await ctx.user.click(screen.getByRole('button', { name: /Daxil ol/i }));
  await screen.findByText('Elçin Rəhimov');
  return ctx;
}

async function openProfile(orgName: string) {
  const ctx = await signIn();
  await ctx.user.click(screen.getByRole('link', { name: /Müştərilər/i }));
  await ctx.user.click(await screen.findByText(orgName));
  await screen.findByRole('tab', { name: 'Aktivlik' });
  return ctx;
}

const journalRow = {
  id: 'journal-1',
  occurredAt: '2026-12-20T10:00:00.000Z',
  platformAdminId: 'pa-1',
  platformAdminName: 'Elçin Rəhimov',
  sessionId: null,
  orgId: null,
  orgName: null,
  action: 'login',
  mode: null,
  sourceModule: null,
  operation: null,
  sourceEntityId: null,
  farmId: null,
  diff: null,
  reason: null,
  docNo: null,
  errorCode: null,
  rule: null,
};

describe('F1 the platform journal', () => {
  test('reads `occurredAt` and a row without a diff; a refused silent change says so', async () => {
    server.use(
      http.get(`${v1}/audit`, () =>
        page([
          journalRow,
          {
            ...journalRow,
            id: 'journal-2',
            action: 'imp_change',
            mode: 'B',
            orgId: 'org-1',
            orgName: 'Şəfa Bağları MMC',
            sourceModule: 'finance',
            operation: 'income_created',
            errorCode: 'VALIDATION',
            rule: 'R-24',
          },
        ]),
      ),
    );
    const ctx = await signIn();
    await ctx.user.click(screen.getByRole('link', { name: /Platforma auditi/i }));
    // The journal's own table: the overview's crop table is the page before it.
    const table = (await screen.findByRole('columnheader', { name: 'Detal' })).closest('table')!;
    expect(within(table).getByText('Panelə giriş')).toBeInTheDocument();
    expect(within(table).getAllByText(/^20\.12\.2026/)).toHaveLength(2);
    expect(within(table).getByText('Maliyyə · yaradıldı · rədd edildi · R-24')).toBeInTheDocument();
  });
});

describe('F2 the customer profile', () => {
  test('opens without an active owner and with a farm that has no region', async () => {
    const org = platformDb.orgs.find((o) => o.id === 'org-1')!;
    org.owner = null;
    org.farms[0]!.location = null;
    const ctx = await openProfile('Şəfa Bağları MMC');
    expect(screen.getByText('— · Quba · — · +994 50 312 44 10')).toBeInTheDocument();
    await ctx.user.click(screen.getByRole('tab', { name: 'Bağlar' }));
    const row = screen.getByText('Quba Bağları').closest('tr')!;
    expect(within(row).getByText('—')).toBeInTheDocument();
  });
});

describe('F3 a new customer and the invite link', () => {
  async function fillCreate(phone = '') {
    const ctx = await signIn();
    await ctx.user.click(screen.getByRole('link', { name: /Müştərilər/i }));
    await ctx.user.click(await screen.findByRole('button', { name: 'Yeni müştəri' }));
    const dialog = await screen.findByRole('dialog');
    await ctx.user.type(within(dialog).getByLabelText(/Təsərrüfat adı/), 'Yeni Bağ');
    await ctx.user.type(within(dialog).getByLabelText(/Sahibin adı/), 'Aytən');
    await ctx.user.type(within(dialog).getByLabelText(/Sahibin e-poçtu/), 'ayten@bag.az');
    if (phone) await ctx.user.type(within(dialog).getByLabelText(/Telefon/), phone);
    await ctx.user.click(within(dialog).getByRole('button', { name: 'Yarat' }));
    return dialog;
  }
  const created = (inviteLink: unknown) => ({
    organization: {
      id: 'org-n',
      name: 'Yeni Bağ',
      createdAt: '2026-12-24T08:00:00.000Z',
      phone: null,
      region: null,
    },
    owner: { id: 'u-n', name: 'Aytən', email: 'ayten@bag.az' },
    inviteLink,
  });

  test('shows the one-time link of the answer and its end', async () => {
    const url = 'https://app.shoomla.az/parol-teyin-et?token=t-1';
    server.use(
      http.post(`${v1}/organizations`, () =>
        ok(created({ url, expiresAt: '2026-12-31T08:00:00.000Z' }), 201),
      ),
    );
    const dialog = await fillCreate();
    expect(await within(dialog).findByDisplayValue(url)).toBeInTheDocument();
    expect(within(dialog).getByText(/31\.12\.2026/)).toBeInTheDocument();
    expect(window.location.href).not.toContain('t-1');
  });

  test('a repeat without a link says the customer exists and where the link is renewed', async () => {
    server.use(http.post(`${v1}/organizations`, () => ok(created(null), 201)));
    const dialog = await fillCreate();
    expect(
      await within(dialog).findByText(/Müştəri artıq yaradılıb.*İstifadəçilər.*Linki yenilə/),
    ).toBeInTheDocument();
    expect(within(dialog).queryByRole('button', { name: 'Yarat' })).toBeNull();
  });

  test('an address in use has its own words; a phone needs a digit before any request', async () => {
    let calls = 0;
    server.use(
      http.post(`${v1}/organizations`, () => {
        calls += 1;
        return apiError(422, 'VALIDATION', 'The address is taken', {
          rule: 'platform-owner-email',
        });
      }),
    );
    const dialog = await fillCreate('+');
    expect(await within(dialog).findByText(/ən azı bir rəqəm/)).toBeInTheDocument();
    expect(calls).toBe(0);
    await userTypePhone(dialog);
    expect(
      await within(dialog).findByText('Bu e-poçt artıq başqa hesabda istifadə olunur.'),
    ).toBeInTheDocument();
    expect(calls).toBe(1);
  });
});

async function userTypePhone(dialog: HTMLElement) {
  const { default: userEvent } = await import('@testing-library/user-event');
  const user = userEvent.setup();
  await user.type(within(dialog).getByLabelText(/Telefon/), '99450');
  await user.click(within(dialog).getByRole('button', { name: 'Yarat' }));
}

const tenantUser = {
  id: 'u-1',
  createdAt: '2026-12-01T08:00:00.000Z',
  updatedAt: '2026-12-01T08:00:00.000Z',
  name: 'Vaqif',
  email: 'vaqif@bag.az',
  role: 'MANAGER',
  active: true,
  allFarms: true,
  periodLockDelegate: false,
  customRoleId: null,
  status: 'INVITE_PENDING',
  lastLoginAt: null,
  note: null,
  employee: null,
};

describe('F4 the users tab', () => {
  test('reads `status`; the renewed link shows once, an accepted invitation says why not', async () => {
    let answers = 0;
    const url = 'https://app.shoomla.az/parol-teyin-et?token=t-2';
    server.use(
      http.get(`${v1}/organizations/org-1/users`, () =>
        page([
          tenantUser,
          {
            ...tenantUser,
            id: 'u-2',
            name: 'Kənan',
            status: 'LOCKED',
            allFarms: false,
            farmIds: ['farm-quba'],
          },
          { ...tenantUser, id: 'u-3', name: 'Sevda', status: 'INACTIVE', active: false },
        ]),
      ),
      http.post(`${v1}/organizations/org-1/users/u-1/invite-link`, () => {
        answers += 1;
        return answers === 1
          ? ok({ url, expiresAt: '2026-12-31T08:00:00.000Z' })
          : apiError(422, 'VALIDATION', 'Already accepted', { rule: '3.2.4-9' });
      }),
    );
    const ctx = await openProfile('Şəfa Bağları MMC');
    await ctx.user.click(screen.getByRole('tab', { name: 'İstifadəçilər' }));
    const rowOf = (name: string) => screen.getByText(name).closest('tr')!;
    expect(await screen.findByText('Dəvət gözləyir')).toBeInTheDocument();
    expect(within(rowOf('Vaqif')).getByText('Bütün bağlar')).toBeInTheDocument();
    expect(within(rowOf('Kənan')).getByText('Kilidlənib')).toBeInTheDocument();
    expect(within(rowOf('Kənan')).getByText('Quba Bağları')).toBeInTheDocument();
    expect(within(rowOf('Sevda')).getByText('Deaktiv')).toBeInTheDocument();

    await ctx.user.click(screen.getByRole('button', { name: 'Linki yenilə' }));
    expect(await screen.findByText(url)).toBeInTheDocument();
    await ctx.user.click(screen.getByRole('button', { name: 'Linki yenilə' }));
    expect(await screen.findByText('Bu istifadəçi dəvəti artıq qəbul edib.')).toBeInTheDocument();
    // The retired first link does not stay on screen.
    await ctx.user.click(screen.getByRole('tab', { name: 'Xülasə' }));
    await ctx.user.click(screen.getByRole('tab', { name: 'İstifadəçilər' }));
    expect(screen.queryByText(url)).toBeNull();
  });
});

describe('F5 the customer journal tab', () => {
  test('names the actor by its kind', async () => {
    const entry = {
      id: 'e-1',
      occurredAt: '2026-12-20T10:00:00.000Z',
      actorKind: 'USER',
      actorId: 'u-1',
      actorName: 'Vaqif',
      actorRole: 'MANAGER',
      platformAdminId: null,
      platformAdminName: null,
      farmId: null,
      sourceModule: 'finance',
      sourceEntityId: null,
      operation: 'income_created',
      diff: [],
      reason: null,
      docNo: null,
      errorCode: null,
      rule: null,
    };
    server.use(
      http.get(`${v1}/organizations/org-1/audit-entries`, () =>
        page([
          entry,
          { ...entry, id: 'e-2', actorKind: 'SYSTEM', actorName: null },
          {
            ...entry,
            id: 'e-3',
            actorKind: 'PLATFORM',
            actorName: null,
            platformAdminId: 'pa-1',
            platformAdminName: 'Elçin Rəhimov',
            sourceModule: 'platform',
            operation: 'organization_status_changed',
          },
        ]),
      ),
    );
    const ctx = await openProfile('Şəfa Bağları MMC');
    await ctx.user.click(screen.getByRole('tab', { name: 'Aktivlik' }));
    expect(await screen.findByRole('cell', { name: 'Vaqif' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Sistem' })).toBeInTheDocument();
    expect(
      screen.getByRole('cell', { name: 'Shoomla dəstək (Elçin Rəhimov)' }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/^20\.12\.2026/)).toHaveLength(3);
  });
});

describe('F6 the export', () => {
  test('saves `content` of the JSON answer under its name', async () => {
    server.use(
      http.get(`${v1}/exports`, () =>
        ok({ fileName: 'shoomla-musteriler.csv', content: '\uFEFF"Ad";"Status"', rowCount: 0 }),
      ),
    );
    const blobs: Blob[] = [];
    vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
      blobs.push(blob as Blob);
      return 'blob:x';
    });
    const ctx = await signIn();
    await ctx.user.click(screen.getByRole('link', { name: /Müştərilər/i }));
    await ctx.user.click(await screen.findByRole('button', { name: /CSV ixrac/i }));
    await screen.findByText('CSV faylı endirildi');
    const bytes = new Uint8Array(await blobs[0]!.arrayBuffer());
    expect(new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes)).toBe('\uFEFF"Ad";"Status"');
  });
});

describe('F7 a support session names one of the staff, never the administrator', () => {
  function enter(path: string) {
    const now = Date.now();
    platformDb.sessions.unshift({
      sessionId: 'ps-a5',
      orgId: 'org-1',
      orgName: 'Şəfa Bağları MMC',
      platformAdminId: PLATFORM_ADMIN.id,
      platformAdminName: PLATFORM_ADMIN.name,
      mode: 'B',
      reason: null,
      startedAt: new Date(now).toISOString(),
      expiresAt: new Date(now + 30 * 60_000).toISOString(),
      maxExpiresAt: new Date(now + 120 * 60_000).toISOString(),
      endedAt: null,
      extensionCount: 0,
    });
    platformDb.entryTokens.set('mock-entry-a5', 'ps-a5');
    useFarmScopeStore.setState({ selection: 'f1' });
    useSessionStore.getState().startSession('mock-entry-a5', { platformEntry: true });
    return renderApp(path);
  }
  const person = (dialog: HTMLElement) =>
    within(dialog).getByRole<HTMLSelectElement>('combobox', { name: /Məsul şəxs/ });
  const names = (select: HTMLSelectElement) => [...select.options].map((o) => o.textContent);

  test('the irrigation log', async () => {
    const { user } = enter(MODULE_PATHS.irrigation);
    await user.click(await screen.findByRole('tab', { name: 'Jurnal' }));
    await user.click(await screen.findByRole('button', { name: 'Suvarma yaz' }));
    const select = person(await screen.findByRole('dialog', { name: 'Suvarma yaz' }));
    expect(select).toHaveValue('');
    expect(names(select).length).toBeGreaterThan(1);
    expect(names(select).join()).not.toContain(PLATFORM_ADMIN.name);
  });

  test('the work plan', async () => {
    const { user } = enter(MODULE_PATHS.fieldWork);
    await user.click((await screen.findAllByRole('button', { name: 'Yeni iş qeydi' }))[0]!);
    const select = person(await screen.findByRole('dialog'));
    expect(select).toHaveValue('');
    expect(names(select).length).toBeGreaterThan(1);
    expect(names(select).join()).not.toContain(PLATFORM_ADMIN.name);
  });
});

describe('F8 no platform refresh route', () => {
  test('an expired platform token ends in the sign-in page without a refresh call', async () => {
    const calls: string[] = [];
    const seen = ({ request }: { request: Request }) => {
      const { pathname } = new URL(request.url);
      if (pathname.includes('/platform/')) calls.push(pathname);
    };
    server.events.on('request:start', seen);
    try {
      const ctx = await signIn();
      platformDb.tokens.clear();
      await ctx.user.click(screen.getByRole('link', { name: /Müştərilər/i }));
      await waitFor(() => expect(ctx.router.state.location.pathname).toBe('/platform/login'));
      expect(calls.filter((path) => path.endsWith('/refresh'))).toEqual([]);
    } finally {
      server.events.removeListener('request:start', seen);
    }
  });
});

describe('F9 the lists', () => {
  test('a customer without an owner stays in the list; a trial shows its days past the alert window', async () => {
    const org = platformDb.orgs.find((o) => o.id === 'org-3')!;
    org.owner = null;
    const far = new Date();
    far.setDate(far.getDate() + 20);
    org.trialUntil = `${far.getFullYear()}-${String(far.getMonth() + 1).padStart(2, '0')}-${String(far.getDate()).padStart(2, '0')}`;
    const ctx = await signIn();
    await ctx.user.click(screen.getByRole('link', { name: /^Lisenziya$/i }));
    const row = (await screen.findByText(org.name)).closest('tr')!;
    expect(within(row).getByText('20 gün')).toBeInTheDocument();
  });
});

describe('F10 refusals in words', () => {
  test('a throttled sign-in says to wait', async () => {
    server.use(
      http.post(`${v1}/auth/login`, () => apiError(429, 'RATE_LIMITED', 'Too many requests')),
    );
    const { user } = renderApp('/platform/login');
    await user.type(await screen.findByLabelText(/E-poçt/i), 'admin@shoomla.az');
    await user.type(screen.getByLabelText(/Şifrə/i), 'x');
    await user.click(screen.getByRole('button', { name: /Daxil ol/i }));
    expect(
      await screen.findByText('Çox sayda cəhd — bir az sonra yenidən yoxlayın.'),
    ).toBeInTheDocument();
  });

  test('a reason and a note over the limit say the limit', async () => {
    const ctx = await openProfile('Şəfa Bağları MMC');
    await ctx.user.click(screen.getByRole('button', { name: 'Dondur' }));
    const dialog = await screen.findByRole('dialog');
    await ctx.user.click(within(dialog).getByLabelText(/Səbəb/));
    await ctx.user.paste('x'.repeat(501));
    await ctx.user.click(within(dialog).getByRole('button', { name: 'Dondur' }));
    expect(
      await within(dialog).findByText('Səbəb ən çox 500 simvol ola bilər.'),
    ).toBeInTheDocument();
    await ctx.user.click(within(dialog).getByRole('button', { name: 'Ləğv et' }));
    await ctx.user.click(await screen.findByRole('button', { name: 'Bəli, bağla' }));

    await ctx.user.click(await screen.findByRole('tab', { name: 'Qeydlər' }));
    await ctx.user.click(await screen.findByLabelText('Yeni daxili qeyd'));
    await ctx.user.paste('x'.repeat(2001));
    await ctx.user.click(screen.getByRole('button', { name: 'Qeyd əlavə et' }));
    expect(await screen.findByText('Qeyd ən çox 2000 simvol ola bilər.')).toBeInTheDocument();
  });
});
