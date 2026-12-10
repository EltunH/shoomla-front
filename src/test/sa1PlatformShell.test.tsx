import { screen, waitFor, within } from '@testing-library/react';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { renderApp } from './renderApp';

describe('SA1 — Platform auth, shell, nav and live session banner', () => {
  test('unauthenticated visit to /platform redirects to /platform/login', async () => {
    const { router } = renderApp('/platform');

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/platform/login');
    });
    expect(await screen.findByText('Shoomla · Platforma')).toBeInTheDocument();
    expect(screen.getByLabelText(/E-poçt/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Şifrə/i)).toBeInTheDocument();
  });

  test('invalid credentials show error; valid credentials open /platform with 5 nav items and logout works', async () => {
    const { user, router } = renderApp('/platform/login');

    await user.type(await screen.findByLabelText(/E-poçt/i), 'admin@shoomla.az');
    await user.type(screen.getByLabelText(/Şifrə/i), 'WrongPass1!');
    await user.click(screen.getByRole('button', { name: /Daxil ol/i }));

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/platform/login');

    const passInput = screen.getByLabelText(/Şifrə/i);
    await user.clear(passInput);
    await user.type(passInput, MOCK_PASSWORD);
    await user.click(screen.getByRole('button', { name: /Daxil ol/i }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/platform');
    });
    expect(await screen.findByText('Elçin Rəhimov')).toBeInTheDocument();
    for (const label of [
      'İcmal',
      'Müştərilər',
      'Lisenziya & tarif',
      'Sessiyalar',
      'Platforma auditi',
    ]) {
      expect(screen.getByRole('link', { name: new RegExp(label, 'i') })).toBeInTheDocument();
    }

    await user.click(screen.getByRole('button', { name: /Çıxış/i }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/platform/login');
    });
  });

  test('live session banner renders countdown, extends +15 min, and ends session', async () => {
    const { user, queryClient } = renderApp('/platform/login');
    await user.type(await screen.findByLabelText(/E-poçt/i), 'admin@shoomla.az');
    await user.type(screen.getByLabelText(/Şifrə/i), MOCK_PASSWORD);
    await user.click(screen.getByRole('button', { name: /Daxil ol/i }));
    await screen.findByText('Elçin Rəhimov');

    // Start a live session directly via the platform mock API to verify banner lifecycle in SA1.
    const { platformKeys, usePlatformAuthStore } = await import('@/features/platform');
    const token = usePlatformAuthStore.getState().accessToken;
    expect(token).toBeTruthy();

    const { env } = await import('@/shared/config/env');
    const startRes = await fetch(`${env.apiBaseUrl}/v1/platform/organizations/org-1/session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token ?? ''}`,
      },
      body: JSON.stringify({ mode: 'A', reason: 'Müştəri ilə birlikdə yığım yoxlaması' }),
    });
    expect(startRes.status).toBe(201);

    await queryClient.invalidateQueries({ queryKey: platformKeys.session });

    const banner = await screen.findByText(/Aktiv sessiya: Şəfa Bağları MMC/i);
    expect(banner).toHaveTextContent(/qalan \d{2}:\d{2}/);

    await user.click(screen.getByRole('button', { name: /\+15 dəq/i }));
    await waitFor(() => {
      expect(screen.getByText(/Aktiv sessiya: Şəfa Bağları MMC/i)).toHaveTextContent(
        /qalan 4[45]:\d{2}/,
      );
    });

    await user.click(screen.getByRole('button', { name: /Sessiyanı bitir/i }));
    const confirm = await screen.findByRole('dialog', { name: 'Sessiya bitirilsin?' });
    await user.click(within(confirm).getByRole('button', { name: /Sessiyanı bitir/i }));
    await waitFor(() => {
      expect(screen.queryByText(/Aktiv sessiya:/i)).not.toBeInTheDocument();
    });
  });
});
