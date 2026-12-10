import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { useSessionStore } from '@/features/auth';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { platformDb, PLATFORM_ADMIN } from '@/mocks/platform';
import { apiError } from '@/mocks/respond';
import { env } from '@/shared/config/env';
import { renderApp } from './renderApp';
import { server } from './server';

// AGV gate round 1, SA-A risks G-1 .. G-4 (docs/inventory/gates/sa-a-group.md).

async function signIn() {
  const ctx = renderApp('/platform/login');
  await ctx.user.type(await screen.findByLabelText(/E-poçt/i), 'admin@shoomla.az');
  await ctx.user.type(screen.getByLabelText(/Şifrə/i), MOCK_PASSWORD);
  await ctx.user.click(screen.getByRole('button', { name: /Daxil ol/i }));
  await screen.findByText('Elçin Rəhimov');
  return ctx;
}

/** A session of org-2 that started `startedAgoMs` ago and lapsed `expiredAgoMs` ago, never ended. */
function seedLapsed(startedAgoMs: number, expiredAgoMs: number) {
  const now = Date.now();
  platformDb.sessions.unshift({
    sessionId: `ps-lapsed-${String(now)}`,
    orgId: 'org-2',
    orgName: 'Xaçmaz Aqro',
    platformAdminId: PLATFORM_ADMIN.id,
    platformAdminName: PLATFORM_ADMIN.name,
    mode: 'B',
    reason: null,
    startedAt: new Date(now - startedAgoMs).toISOString(),
    expiresAt: new Date(now - expiredAgoMs).toISOString(),
    maxExpiresAt: new Date(now - startedAgoMs + 120 * 60_000).toISOString(),
    endedAt: null,
    extensionCount: 0,
  });
}

describe('AGV R1 SA-A — sessions in the journal (G-1, G-2, G-3, SI-10)', () => {
  test('G-1: «Sessiyalar» lists every imp_* row, a silent change included (P:1039)', async () => {
    platformDb.audit.unshift({
      id: 'paud-change-r1',
      at: new Date().toISOString(),
      platformAdminId: PLATFORM_ADMIN.id,
      platformAdminName: PLATFORM_ADMIN.name,
      action: 'imp_change',
      orgId: 'org-2',
      orgName: 'Xaçmaz Aqro',
      mode: 'B',
      sourceModule: 'finance',
      operation: 'update',
      sourceEntityId: 'ev-1',
      reason: null,
      diff: [],
    });
    const ctx = await signIn();
    await ctx.user.click(screen.getByRole('link', { name: /Platforma auditi/i }));
    await screen.findByText('Zaqatala Qoz-Fındıq');
    await ctx.user.selectOptions(screen.getByLabelText(/Əməliyyat filtri/i), 'SESSIONS');
    await waitFor(() => expect(screen.queryByText('Zaqatala Qoz-Fındıq')).toBeNull());
    expect(screen.getByRole('cell', { name: 'Səssiz dəyişiklik' })).toBeInTheDocument();
  });

  test('G-2 / G-3: a lapsed session writes «N dəq · vaxt doldu», minutes Math.max(1, round) (P:545, P:773)', async () => {
    // 170 s: Math.round gives 3, Math.floor would give 2.
    seedLapsed(180_000, 10_000);
    const ctx = await signIn();
    await ctx.user.click(screen.getByRole('link', { name: /Platforma auditi/i }));
    expect(await screen.findByText('3 dəq · vaxt doldu')).toBeInTheDocument();
    expect(screen.getAllByRole('cell', { name: 'Sessiya vaxtı bitdi' }).length).toBeGreaterThan(0);
    // Written once: a second read adds no row.
    const rows = platformDb.audit.filter((row) => row.action === 'imp_expire').length;
    await ctx.user.click(screen.getByRole('link', { name: /Sessiyalar/i }));
    await screen.findByText(/Aktiv sessiya yoxdur/i);
    expect(platformDb.audit.filter((row) => row.action === 'imp_expire').length).toBe(rows);
  });

  test('SI-10: the history is one row per journal event with its detail (P:366-372, P:1019-1020)', async () => {
    const ctx = await signIn();
    await ctx.user.click(screen.getByRole('link', { name: /Sessiyalar/i }));
    await screen.findByText(/Aktiv sessiya yoxdur/i);
    const history = screen.getByRole('table');
    expect(within(history).getByText('22 dəq')).toBeInTheDocument();
    expect(within(history).getByText('30 dəq · vaxt doldu')).toBeInTheDocument();
    expect(within(history).getAllByText('Sessiya başladı')).toHaveLength(2);
    expect(within(history).getByText('Sessiya bitdi')).toBeInTheDocument();
    expect(within(history).getByText('Sessiya vaxtı bitdi')).toBeInTheDocument();
    expect(within(history).queryByText('Zaqatala Qoz-Fındıq')).toBeNull();
  });
});

describe('AGV R1 SA-A — searches, export cap, sizes (G-4: SI-9, SA-27, SI-2, SI-14)', () => {
  test('SI-9: one character searches the customers and the journal (P:897, P:1039)', async () => {
    const ctx = await signIn();
    await ctx.user.click(screen.getByRole('link', { name: /Müştərilər/i }));
    await screen.findByText('Zaqatala Qoz-Fındıq');
    await ctx.user.type(screen.getByRole('searchbox'), 'X');
    await waitFor(() => expect(screen.queryByText('Zaqatala Qoz-Fındıq')).toBeNull());
    expect(screen.getByText('Xaçmaz Aqro')).toBeInTheDocument();

    await ctx.user.click(screen.getByRole('link', { name: /Platforma auditi/i }));
    await screen.findByText('Zaqatala Qoz-Fındıq');
    // «f»: Fındıq and Şəfa, not Xaçmaz Aqro.
    await ctx.user.type(screen.getByRole('searchbox'), 'F');
    await waitFor(() => expect(screen.queryByText('Xaçmaz Aqro')).toBeNull());
    expect(screen.getByText('Zaqatala Qoz-Fındıq')).toBeInTheDocument();
  });

  test('SA-27: an export over the cap names the cap (BR-165 422)', async () => {
    server.use(
      http.get(`${env.apiBaseUrl}/v1/platform/exports`, () =>
        apiError(422, 'VALIDATION', 'The file would hold more than 10000 rows', {
          rule: 'platform-export-cap',
          details: { cap: 10_000 },
        }),
      ),
    );
    const ctx = await signIn();
    await ctx.user.click(screen.getByRole('link', { name: /Müştərilər/i }));
    await screen.findByText('Xaçmaz Aqro');
    await ctx.user.click(screen.getByRole('button', { name: /CSV ixrac/i }));
    expect(
      await screen.findByText('Fayl 10 000 sətirdən çox olardı — süzgəci daraldın.'),
    ).toBeInTheDocument();
  });

  test('SI-2: the platform search boxes take the 44 px minimum (P:167, sources/CLAUDE.md:20)', async () => {
    const ctx = await signIn();
    await ctx.user.click(screen.getByRole('link', { name: /Müştərilər/i }));
    expect((await screen.findByRole('searchbox')).className).toContain('min-h-11');
    await ctx.user.click(screen.getByRole('link', { name: /Platforma auditi/i }));
    await screen.findByText('Zaqatala Qoz-Fındıq');
    expect(screen.getByRole('searchbox').className).toContain('min-h-11');
  });

  test('SI-14: the support bar is the floating centred pill (FMS P:79)', async () => {
    const now = Date.now();
    platformDb.sessions.unshift({
      sessionId: 'ps-pill-r1',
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
    platformDb.entryTokens.set('mock-entry-pill-r1', 'ps-pill-r1');
    useSessionStore.getState().startSession('mock-entry-pill-r1', { platformEntry: true });
    renderApp('/');
    const bar = (await screen.findByText(/Shoomla dəstək/i)).closest('[role="status"]');
    expect(bar?.className).toContain('rounded-xl');
    expect(bar?.className).toContain('w-fit');
    expect(bar?.className).not.toContain('border-t-2');
  });
});
