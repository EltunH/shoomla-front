import { screen, waitFor } from '@testing-library/react';
import { useSessionStore } from '@/features/auth';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { platformDb } from '@/mocks/platform';
import { renderApp } from './renderApp';

describe('SA6 — Tenant-side Super Admin integration (suspended login + support banner)', () => {
  test('suspended organisation shows red card with reason after correct password (BR-177)', async () => {
    // Suspend org-1 in platformDb
    const org1 = platformDb.orgs.find((o) => o.id === 'org-1')!;
    org1.status = 'SUSPENDED';
    org1.statusReason = 'Lisenziya ödənişi gecikib';

    const { user, router } = renderApp('/login');
    await user.type(await screen.findByLabelText(/E-poçt/i), 'sahib@shoomla.az');
    await user.type(screen.getByLabelText(/Şifrə|Parol/i), MOCK_PASSWORD);
    await user.click(screen.getByRole('button', { name: /Daxil ol/i }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/Hesabınız dondurulub/i);
    expect(alert).toHaveTextContent(/Məlumatlarınız silinmir/i);
    expect(alert).toHaveTextContent(/Lisenziya ödənişi gecikib/i);
    expect(router.state.location.pathname).toBe('/login');
  });

  test('org-entry session shows amber support bar with +15 min and end returning to /platform (BR-162)', async () => {
    const now = Date.now();
    const sessionId = 'ps-live-sa6';
    const entryToken = 'mock-entry-sa6-token';
    platformDb.sessions.unshift({
      sessionId,
      orgId: 'org-1',
      orgName: 'Şəfa Bağları MMC',
      platformAdminId: 'pa-1',
      platformAdminName: 'Elçin Rəhimov',
      mode: 'A',
      reason: 'Müştəri ilə birlikdə test yoxlaması',
      startedAt: new Date(now).toISOString(),
      expiresAt: new Date(now + 30 * 60_000).toISOString(),
      maxExpiresAt: new Date(now + 120 * 60_000).toISOString(),
      endedAt: null,
      extensionCount: 0,
    });
    platformDb.entryTokens.set(entryToken, sessionId);
    useSessionStore.getState().startSession(entryToken);

    const { user, router } = renderApp('/');
    const barText = await screen.findByText(/Shoomla dəstək/i);
    expect(barText).toHaveTextContent(/Elçin Rəhimov/i);
    expect(barText).toHaveTextContent(/Auditli \(A\)/i);

    await user.click(screen.getByRole('button', { name: /\+15 dəq/i }));
    await waitFor(() => {
      expect(platformDb.sessions[0]?.extensionCount).toBe(1);
      expect(screen.getByRole('button', { name: /Sessiyanı bitir/i })).toBeEnabled();
    });

    await user.click(screen.getByRole('button', { name: /Sessiyanı bitir/i }));
    await waitFor(() => {
      expect(router.state.location.pathname).toMatch(/^\/platform/);
    });
  });
});
