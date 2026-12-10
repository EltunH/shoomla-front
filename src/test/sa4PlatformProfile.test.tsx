import { screen, waitFor, within } from '@testing-library/react';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { renderApp } from './renderApp';

async function openOrgProfile(orgId = 'org-1') {
  const ctx = renderApp('/platform/login');
  await ctx.user.type(await screen.findByLabelText(/E-poçt/i), 'admin@shoomla.az');
  await ctx.user.type(screen.getByLabelText(/Şifrə/i), MOCK_PASSWORD);
  await ctx.user.click(screen.getByRole('button', { name: /Daxil ol/i }));
  await screen.findByText('Elçin Rəhimov');
  await ctx.router.navigate(`/platform/customers/${orgId}`);
  return ctx;
}

describe('SA4 — Platform Customer Profile (/platform/customers/:orgId)', () => {
  test('shows header, 7 tabs, adds internal note, updates licence (checks R-51), changes status, and starts session', async () => {
    const { user } = await openOrgProfile('org-1');

    expect(await screen.findByRole('heading', { name: 'Şəfa Bağları MMC' })).toBeInTheDocument();
    for (const tab of [
      'Xülasə',
      'Bağlar',
      'İstifadəçilər',
      'Aktivlik',
      'Lisenziya',
      'Qeydlər',
      'Platforma tarixçəsi',
    ]) {
      expect(screen.getByRole('tab', { name: tab })).toBeInTheDocument();
    }

    // Bağlar tab
    await user.click(screen.getByRole('tab', { name: 'Bağlar' }));
    expect(await screen.findByText('Quba Bağları')).toBeInTheDocument();
    expect(screen.getByText('Qusar Sahəsi')).toBeInTheDocument();

    // İstifadəçilər tab: active users only, so no «Linki yenilə» (SA-19; the pending case is in agv3SaPartB1)
    await user.click(screen.getByRole('tab', { name: 'İstifadəçilər' }));
    expect(await screen.findByText('owner@shoomla.az')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Linki yenilə/i })).toBeNull();

    // Qeydlər tab + add note
    await user.click(screen.getByRole('tab', { name: 'Qeydlər' }));
    await user.type(
      await screen.findByLabelText(/Yeni daxili qeyd/i),
      'Zəng edildi, müqavilə razılaşdırıldı',
    );
    await user.click(screen.getByRole('button', { name: /Qeyd əlavə et/i }));
    expect(await screen.findByText('Zəng edildi, müqavilə razılaşdırıldı')).toBeInTheDocument();

    // Farm limit dialog (LIC2a3 A-21): R-51 refusal when farmLimit < activeFarms (2)
    await user.click(screen.getByRole('tab', { name: 'Lisenziya' }));
    await user.click(await screen.findByRole('button', { name: 'Limiti dəyiş' }));
    const licDialog = await screen.findByRole('dialog');
    const limitInput = within(licDialog).getByLabelText(/Bağ limiti/i);
    await user.clear(limitInput);
    await user.type(limitInput, '1');
    await user.type(within(licDialog).getByLabelText(/Səbəb/i), 'Limit azaltma sınağı');
    await user.click(within(licDialog).getByRole('button', { name: /Yadda saxla/i }));
    expect(await within(licDialog).findByRole('alert')).toHaveTextContent(/aktiv bağ/i);

    // Fix limit to 6 and save
    await user.clear(limitInput);
    await user.type(limitInput, '6');
    await user.click(within(licDialog).getByRole('button', { name: /Yadda saxla/i }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // Status modal: change to TRIAL with reason >= 5
    await user.click(screen.getByRole('button', { name: 'Dondur' }));
    const statusDialog = await screen.findByRole('dialog');
    await user.selectOptions(within(statusDialog).getByLabelText(/Yeni status/i), 'TRIAL');
    // LIC2c2 C-10 (Q737 a): «Sınaq bitir» is required with TRIAL.
    await user.type(within(statusDialog).getByLabelText(/Sınaq bitir/i), '2099-12-31');
    await user.type(
      within(statusDialog).getByLabelText(/Səbəb/i),
      'Pilot uzadılması təsdiq edildi',
    );
    await user.click(within(statusDialog).getByRole('button', { name: 'Sınağa keçir' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(await screen.findByText('Sınaq')).toBeInTheDocument();

    // Enter session modal (Mode A with reason >= 10)
    await user.click(screen.getByRole('button', { name: /Profilə daxil ol/i }));
    const sessDialog = await screen.findByRole('dialog');
    await user.type(
      within(sessDialog).getByLabelText(/^Səbəb/i),
      'Yığım qeydlərinin dəstək yoxlaması',
    );
    await user.click(within(sessDialog).getByRole('button', { name: /Sessiyanı başlat/i }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(await screen.findByRole('status')).toHaveTextContent(/Aktiv sessiya: Şəfa Bağları MMC/);
  });
});
