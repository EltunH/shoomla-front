import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { useSessionStore } from '@/features/auth';
import { formatPlatformAuditDetail } from '@/features/platform/lib/platformFormat';
import type { PlatformAuditRow } from '@/features/platform/schemas';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { platformDb, PLATFORM_ADMIN } from '@/mocks/platform';
import { renderApp } from './renderApp';

// AGV gate SA-A round 2 closeout (docs/inventory/gates/sa-a-group.closeout.md).

const t = i18n.t.bind(i18n);

function seedLive(entryToken: string) {
  const now = Date.now();
  platformDb.sessions.unshift({
    sessionId: 'ps-close-r2',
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
  platformDb.entryTokens.set(entryToken, 'ps-close-r2');
}

async function signIn(path = '/platform/login') {
  const ctx = renderApp(path);
  await ctx.user.type(await screen.findByLabelText(/E-poçt/i), 'admin@shoomla.az');
  await ctx.user.type(screen.getByLabelText(/Şifrə/i), MOCK_PASSWORD);
  await ctx.user.click(screen.getByRole('button', { name: /Daxil ol/i }));
  await screen.findByText('Elçin Rəhimov');
  return ctx;
}

describe('AGV closeout SA-A', () => {
  test('R2-1: customer-panel extend and end read «müştəri panelindən» (FMS P:7567, P:7570)', async () => {
    seedLive('mock-entry-close-r2');
    useSessionStore.getState().startSession('mock-entry-close-r2', { platformEntry: true });
    const ctx = renderApp('/');
    await screen.findByText(/Shoomla dəstək/i);
    await ctx.user.click(screen.getByRole('button', { name: /\+15 dəq/ }));
    expect(await screen.findByText('Sessiya +15 dəq uzadıldı')).toBeInTheDocument();
    await ctx.user.click(screen.getByRole('button', { name: /Sessiyanı bitir/i }));
    const confirm = await screen.findByRole('dialog', { name: 'Sessiya bitirilsin?' });
    await ctx.user.click(within(confirm).getByRole('button', { name: /Sessiyanı bitir/i }));
    await waitFor(() => expect(platformDb.sessions[0]?.endedAt).not.toBeNull());

    const [end, extend] = platformDb.audit as unknown as PlatformAuditRow[];
    expect(formatPlatformAuditDetail(extend!, t)).toBe(
      '+15 dəq · cəmi 45 dəq · müştəri panelindən',
    );
    expect(formatPlatformAuditDetail(end!, t)).toBe('1 dəq · müştəri panelindən bitirildi');
    expect(formatPlatformAuditDetail(end!, i18n.getFixedT('en'))).toBe(
      '1 min · ended from the customer panel',
    );
  });

  test('R2-1: platform-route rows keep their words (P:768, P:774)', () => {
    const base = { action: 'imp_extend', mode: 'A' } as unknown as PlatformAuditRow;
    const extend = {
      ...base,
      diff: [
        { field: 'extendedMinutes', old: null, new: 15 },
        { field: 'totalMinutes', old: null, new: 45 },
      ],
    };
    const end = {
      ...base,
      action: 'imp_end',
      diff: [{ field: 'durationMinutes', old: null, new: 3 }],
    };
    expect(formatPlatformAuditDetail(extend, t)).toBe('+15 dəq · cəmi 45 dəq');
    expect(formatPlatformAuditDetail(end, t)).toBe('3 dəq');
  });

  test('R2-3: licence use «N% dolu» is a whole percent (P:996, P:604)', async () => {
    // The seed's 6 active farms over a total limit of 11 = 5455 basis points: «55% dolu», not «54,6% dolu».
    const ctx = await signIn();
    await ctx.user.click(screen.getByRole('link', { name: /Lisenziya & tarif/i }));
    // the KPI card re-renders when the statistics read settles: query both texts inside one waitFor (full-run race)
    await waitFor(() => {
      expect(screen.getByText('6 / 11')).toBeInTheDocument();
      expect(screen.getByText('55% dolu')).toBeInTheDocument();
    });
  });
});
