import { screen, waitFor, within } from '@testing-library/react';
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
    // As «Müştəri panelinə keç» opens it (PlatformLayout `onEnterTenant`).
    useSessionStore.getState().startSession(entryToken, { platformEntry: true });

    const { user, router } = renderApp('/');
    const barText = await screen.findByText(/Shoomla dəstək/i);
    expect(barText).toHaveTextContent(/Elçin Rəhimov/i);
    expect(barText).toHaveTextContent('A · auditli');

    await user.click(screen.getByRole('button', { name: /\+15 dəq/i }));
    await waitFor(() => {
      expect(platformDb.sessions[0]?.extensionCount).toBe(1);
      expect(screen.getByRole('button', { name: /Sessiyanı bitir/i })).toBeEnabled();
    });

    await user.click(screen.getByRole('button', { name: /Sessiyanı bitir/i }));
    const confirm = await screen.findByRole('dialog', { name: 'Sessiya bitirilsin?' });
    await user.click(within(confirm).getByRole('button', { name: /Sessiyanı bitir/i }));
    await waitFor(() => {
      expect(router.state.location.pathname).toMatch(/^\/platform/);
    });
  });

  test('ending a support session from tenant app clears the live-session banner on return to /platform', async () => {
    const { user, router } = renderApp('/platform/login');
    await user.type(await screen.findByLabelText(/E-poçt/i), 'admin@shoomla.az');
    await user.type(screen.getByLabelText(/Şifrə/i), MOCK_PASSWORD);
    await user.click(screen.getByRole('button', { name: /Daxil ol/i }));
    await screen.findByText('Elçin Rəhimov');

    // Open customer profile and start a support session
    await user.click(screen.getByRole('link', { name: /Müştərilər/i }));
    await user.click(await screen.findByRole('button', { name: /Şəfa Bağları MMC/i }));
    await user.click(await screen.findByRole('button', { name: /Profilə daxil ol/i }));
    const sessDialog = await screen.findByRole('dialog');
    await user.type(
      within(sessDialog).getByLabelText(/^Səbəb/i),
      'Yığım qeydlərinin dəstək yoxlaması',
    );
    await user.click(within(sessDialog).getByRole('button', { name: /Sessiyanı başlat/i }));

    // Enter tenant panel from the live banner
    await user.click(await screen.findByRole('button', { name: /Müştəri panelinə keç/i }));
    await screen.findByText(/Shoomla dəstək/i);

    // End session from tenant support bar -> back to /platform without stale banner
    await user.click(screen.getByRole('button', { name: /Sessiyanı bitir/i }));
    const confirm = await screen.findByRole('dialog', { name: 'Sessiya bitirilsin?' });
    await user.click(within(confirm).getByRole('button', { name: /Sessiyanı bitir/i }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/platform');
    });
    await screen.findByRole('heading', { name: 'İcmal' });
    expect(screen.queryByText(/Aktiv sessiya:/i)).not.toBeInTheDocument();
  });
});
