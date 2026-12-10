import { screen, waitFor, within } from '@testing-library/react';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { renderApp } from './renderApp';

async function signInPlatform() {
  const ctx = renderApp('/platform/login');
  await ctx.user.type(await screen.findByLabelText(/E-poçt/i), 'admin@shoomla.az');
  await ctx.user.type(screen.getByLabelText(/Şifrə/i), MOCK_PASSWORD);
  await ctx.user.click(screen.getByRole('button', { name: /Daxil ol/i }));
  await screen.findByText('Elçin Rəhimov');
  return ctx;
}

describe('SA5 — Licences, Sessions and Platform Audit views', () => {
  test('renders Licences view with 3 KPIs and inline Dəyiş modal, Sessions history with EXPIRED/ENDED, and Audit filters', async () => {
    const { user } = await signInPlatform();

    // 1. Lisenziya (LIC2b: «tarif» gone, Q733 / Q748)
    await user.click(screen.getByRole('link', { name: /^Lisenziya$/i }));
    expect(await screen.findByText(/Bağ istifadəsi/i)).toBeInTheDocument();
    expect(screen.getByText(/7 gündə bitən/i)).toBeInTheDocument();
    expect(screen.getByText(/Limiti dolan/i)).toBeInTheDocument();
    expect(screen.getByText('Xaçmaz Aqro')).toBeInTheDocument();

    // Open the farm limit dialog for the first row (LIC2b B-16: «Dəyiş» became «Ödəniş» + «Limit», Q746 a)
    await user.click(screen.getAllByRole('button', { name: 'Limit' })[0]!);
    const licDialog = await screen.findByRole('dialog');
    await user.click(within(licDialog).getByRole('button', { name: /Ləğv et/i }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // 2. Sessiyalar
    await user.click(screen.getByRole('link', { name: /Sessiyalar/i }));
    expect(await screen.findByText(/Aktiv sessiya yoxdur/i)).toBeInTheDocument();
    // History = the journal's imp_* rows (SI-10, P:1019-1020): the seed's expiry and end rows.
    expect(screen.getByText('Sessiya vaxtı bitdi')).toBeInTheDocument();
    expect(screen.getByText('Sessiya bitdi')).toBeInTheDocument();

    // 3. Platforma auditi
    await user.click(screen.getByRole('link', { name: /Platforma auditi/i }));
    expect(await screen.findByText(/Bütün super admin əməliyyatları/i)).toBeInTheDocument();
    expect(await screen.findByText('Zaqatala Qoz-Fındıq')).toBeInTheDocument();

    // Filter by "Yalnız səssiz (B)"
    await user.selectOptions(screen.getByLabelText(/Əməliyyat filtri/i), 'SILENT_B');
    await waitFor(() => {
      expect(screen.queryByText('Zaqatala Qoz-Fındıq')).not.toBeInTheDocument();
    });
    // The B session's start and expiry rows.
    expect(screen.getAllByText('Xaçmaz Aqro')).toHaveLength(2);
  });
});
