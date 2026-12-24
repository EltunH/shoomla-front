import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { useSessionStore } from '@/features/auth';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { platformDb, PLATFORM_ADMIN } from '@/mocks/platform';
import { ok } from '@/mocks/respond';
import { env } from '@/shared/config/env';
import { renderApp } from './renderApp';
import { server } from './server';

// AGV gate round 1, SA-A nits G-6 .. G-17 (docs/inventory/gates/sa-a-group.md).

async function signIn() {
  const ctx = renderApp('/platform/login');
  await ctx.user.type(await screen.findByLabelText(/E-poçt/i), 'admin@shoomla.az');
  await ctx.user.type(screen.getByLabelText(/Şifrə/i), MOCK_PASSWORD);
  await ctx.user.click(screen.getByRole('button', { name: /Daxil ol/i }));
  await screen.findByText('Elçin Rəhimov');
  return ctx;
}

type Row = (typeof platformDb.audit)[number];
function row(id: string, action: Row['action'], diff: Row['diff'], extra: Partial<Row> = {}): Row {
  return {
    id,
    at: new Date().toISOString(),
    platformAdminId: PLATFORM_ADMIN.id,
    platformAdminName: PLATFORM_ADMIN.name,
    action,
    orgId: 'org-2',
    orgName: 'Xaçmaz Aqro',
    mode: null,
    sourceModule: null,
    operation: null,
    sourceEntityId: null,
    reason: null,
    diff,
    ...extra,
  };
}

function seedNitRows() {
  platformDb.audit.unshift(
    row('paud-n-lic', 'lic', [{ field: 'farmLimit', old: 2, new: 3 }]),
    row(
      'paud-n-exp',
      'export',
      [
        { field: 'kind', old: null, new: 'organizations' },
        { field: 'rowCount', old: null, new: 4 },
      ],
      { orgId: null, orgName: null },
    ),
  );
}

async function openJournal(ctx: Awaited<ReturnType<typeof signIn>>) {
  await ctx.user.click(screen.getByRole('link', { name: /Platforma auditi/i }));
  // The journal's own table (the overview's crop table is the page before it).
  return (await screen.findByRole('columnheader', { name: 'Detal' })).closest('table')!;
}

describe('AGV R1 SA-A nits — journal', () => {
  test('G-7: row action words are the prototype words of the filter (P:526)', async () => {
    seedNitRows();
    const ctx = await signIn();
    const table = await openJournal(ctx);
    expect(within(table).getByText('İxrac')).toBeInTheDocument();
    expect(within(table).getByText('Lisenziya')).toBeInTheDocument();
    expect(within(table).getByText('Status')).toBeInTheDocument();
    expect(within(table).queryByText('CSV ixrac')).toBeNull();
  });

  test('G-8: action and mode cells are tone pills (P:420, P:422, P:936-939)', async () => {
    const ctx = await signIn();
    const table = await openJournal(ctx);
    expect(within(table).getAllByText('Sessiya başladı')[0]?.className).toContain('bg-info-soft');
    expect(within(table).getAllByText('Status')[0]?.className).toContain('bg-pending-soft');
    expect(within(table).getAllByText('A · auditli')[0]?.className).toContain('bg-brand-100');
    expect(within(table).getAllByText('B · səssiz')[0]?.className).toContain('bg-danger-soft');
  });

  test('G-6: search reaches the detail and the admin as P:1039', async () => {
    seedNitRows();
    const ctx = await signIn();
    await openJournal(ctx);
    await ctx.user.type(screen.getByRole('searchbox'), 'sətir');
    const table = await screen.findByRole('table');
    await waitFor(() => expect(within(table).getAllByRole('row')).toHaveLength(2));
    expect(within(table).getByText('Müştəri siyahısı · 4 sətir')).toBeInTheDocument();
  });

  test('G-12: an empty result keeps the pager with «0» (journal)', async () => {
    const ctx = await signIn();
    await openJournal(ctx);
    await ctx.user.type(screen.getByRole('searchbox'), 'zzzzqq');
    expect(await screen.findByText('Qeyd tapılmadı.')).toBeInTheDocument();
    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Əvvəlki/i })).toBeDisabled();
  });

  test('G-17: the export file has «Detal» in the P:1118 order without «Rol»', async () => {
    seedNitRows();
    const ctx = await signIn();
    await openJournal(ctx);
    let blob: Blob | null = null;
    URL.createObjectURL = vi.fn((made: Blob) => {
      blob = made;
      return 'blob:mock';
    });
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    await ctx.user.click(screen.getByRole('button', { name: /CSV ixrac/i }));
    expect(await screen.findByText('CSV faylı endirildi')).toBeInTheDocument();
    const content = new TextDecoder('utf-8').decode(await (blob as Blob | null)!.arrayBuffer());
    expect(content).toContain('"Tarix";"Admin";"Əməliyyat";"Müştəri";"Rejim";"Detal";"Səbəb"');
    expect(content).toContain('"Müştəri siyahısı · 4 sətir"');
  });
});

describe('AGV R1 SA-A nits — other screens', () => {
  test('G-9: crop table headers carry the units of P:146, cells are bare numbers', async () => {
    await signIn();
    expect(await screen.findByRole('columnheader', { name: 'Sahə, ha' })).toBeInTheDocument();
    for (const name of ['Əkilmiş, ha', 'Yığım, t', 'Satılıb, t', 'Satış, ₼', '₼ / kq']) {
      expect(screen.getByRole('columnheader', { name })).toBeInTheDocument();
    }
    const total = screen.getByRole('row', { name: /^Cəmi/ });
    expect(total.textContent).not.toMatch(/ha|₼|kq/);
  });

  test('G-10: the support bar says «A — auditli» (FMS P:16716)', async () => {
    const now = Date.now();
    platformDb.sessions.unshift({
      sessionId: 'ps-bar-n',
      orgId: 'org-1',
      orgName: 'Şəfa Bağları MMC',
      platformAdminId: PLATFORM_ADMIN.id,
      platformAdminName: PLATFORM_ADMIN.name,
      mode: 'A',
      reason: 'Müştəri ilə birlikdə test yoxlaması',
      startedAt: new Date(now).toISOString(),
      expiresAt: new Date(now + 30 * 60_000).toISOString(),
      maxExpiresAt: new Date(now + 120 * 60_000).toISOString(),
      endedAt: null,
      extensionCount: 0,
    });
    platformDb.entryTokens.set('mock-entry-bar-n', 'ps-bar-n');
    useSessionStore.getState().startSession('mock-entry-bar-n', { platformEntry: true });
    renderApp('/');
    const bar = await screen.findByText(/Shoomla dəstək/i);
    expect(bar).toHaveTextContent('Elçin Rəhimov · A — auditli · bitir');
  });

  test('G-11 / G-16: the history is headed «Tarixçə» and its empty state is reachable (P:367-368)', async () => {
    for (let i = platformDb.audit.length - 1; i >= 0; i -= 1) {
      if (platformDb.audit[i]?.action.startsWith('imp')) platformDb.audit.splice(i, 1);
    }
    const ctx = await signIn();
    await ctx.user.click(screen.getByRole('link', { name: /Sessiyalar/i }));
    expect(await screen.findByRole('heading', { name: 'Tarixçə' })).toBeInTheDocument();
    expect(await screen.findByText('Hələ sessiya olmayıb.')).toBeInTheDocument();
  });

  test('G-14: the live card fields sit two to a row at 390 (minmax below 147 px)', async () => {
    const now = Date.now();
    platformDb.sessions.unshift({
      sessionId: 'ps-card-n',
      orgId: 'org-1',
      orgName: 'Şəfa Bağları MMC',
      platformAdminId: PLATFORM_ADMIN.id,
      platformAdminName: PLATFORM_ADMIN.name,
      mode: 'A',
      reason: 'Yoxlama',
      startedAt: new Date(now).toISOString(),
      expiresAt: new Date(now + 30 * 60_000).toISOString(),
      maxExpiresAt: new Date(now + 120 * 60_000).toISOString(),
      endedAt: null,
      extensionCount: 0,
    });
    const ctx = await signIn();
    await ctx.user.click(screen.getByRole('link', { name: /Sessiyalar/i }));
    await screen.findByText('Yoxlama');
    expect(document.querySelector('main dl')?.className).toContain('minmax(140px,1fr)');
  });

  test('G-12 / G-16: a chip with 0 through the search, the list keeps the pager «0»', async () => {
    const ctx = await signIn();
    await ctx.user.click(screen.getByRole('link', { name: /Müştərilər/i }));
    // the İcmal crop table is also a table: wait for the customers search itself (full-run race)
    await ctx.user.type(await screen.findByRole('searchbox'), 'Şəfa');
    const chip = await screen.findByRole('button', { name: /Dondurulub/ });
    await waitFor(() => expect(chip).toHaveTextContent('0'));
    await ctx.user.click(chip);
    expect(await screen.findByText('Süzgəcə uyğun müştəri yoxdur.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Əvvəlki/i })).toBeDisabled();
  });

  test('G-16: no alerts shows the empty text (P:101)', async () => {
    server.use(http.get(`${env.apiBaseUrl}/v1/platform/alerts`, () => ok({ items: [], total: 0 })));
    await signIn();
    expect(await screen.findByText('Diqqət tələb edən müştəri yoxdur')).toBeInTheDocument();
  });

  test('G-16: more than 8 alerts: 8 rows asked and drawn, the count says all (P:892)', async () => {
    const limits: string[] = [];
    server.use(
      http.get(`${env.apiBaseUrl}/v1/platform/alerts`, ({ request }) => {
        const limit = Number(new URL(request.url).searchParams.get('limit'));
        limits.push(String(limit));
        const all = Array.from({ length: 11 }, (_, i) => ({
          kind: 'INACTIVE',
          tone: 'AMBER',
          days: 20 + i,
          orgId: 'org-2',
          orgName: `Müştəri ${String(i + 1)}`,
        }));
        return ok({ items: all.slice(0, limit), total: all.length });
      }),
    );
    await signIn();
    await screen.findByText(/— Müştəri 1$/);
    expect(limits).toContain('8');
    expect(screen.getAllByText(/— Müştəri \d+$/)).toHaveLength(8);
    expect(screen.queryByText(/— Müştəri 9$/)).toBeNull();
    expect(screen.getByText('11')).toBeInTheDocument();
  });
});
