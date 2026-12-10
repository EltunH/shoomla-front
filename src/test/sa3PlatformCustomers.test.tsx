import { screen, waitFor, within } from '@testing-library/react';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { renderApp } from './renderApp';

async function openCustomers() {
  const ctx = renderApp('/platform/login');
  await ctx.user.type(await screen.findByLabelText(/E-poçt/i), 'admin@shoomla.az');
  await ctx.user.type(screen.getByLabelText(/Şifrə/i), MOCK_PASSWORD);
  await ctx.user.click(screen.getByRole('button', { name: /Daxil ol/i }));
  await screen.findByText('Elçin Rəhimov');
  await ctx.user.click(screen.getByRole('link', { name: /Müştərilər/i }));
  return ctx;
}

describe('SA3 — Platform Customers (/platform/customers)', () => {
  // Crop filter and sort: agv3SaPartA.test.tsx «crop filter …» and «sort by name …» (SA-35).
  test('filters by status chip and search, navigates to profile, and creates a new customer with invite link', async () => {
    const { user, router } = await openCustomers();

    // All 4 seeded customers shown
    expect(await screen.findByText('Şəfa Bağları MMC')).toBeInTheDocument();
    expect(screen.getByText('Xaçmaz Aqro')).toBeInTheDocument();
    expect(screen.getByText('Göyçay Nar Təsərrüfatı')).toBeInTheDocument();
    expect(screen.getByText('Zaqatala Qoz-Fındıq')).toBeInTheDocument();

    // Filter by Sınaq chip
    await user.click(screen.getByRole('button', { name: /Sınaq/i }));
    await waitFor(() => {
      expect(screen.queryByText('Şəfa Bağları MMC')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Göyçay Nar Təsərrüfatı')).toBeInTheDocument();

    // Back to Hamısı and search by region
    await user.click(screen.getByRole('button', { name: /Hamısı/i }));
    const search = screen.getByPlaceholderText(/Ad, sahib, rayon/i);
    await user.type(search, 'Quba');
    await waitFor(() => {
      expect(screen.queryByText('Xaçmaz Aqro')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Şəfa Bağları MMC')).toBeInTheDocument();
    await user.clear(search);
    await screen.findByText('Xaçmaz Aqro');

    // Create a new customer via modal
    await user.click(screen.getByRole('button', { name: /Yeni müştəri/i }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(/Təsərrüfat adı/i), 'Lənkəran Sitrus MMC');
    await user.type(within(dialog).getByLabelText(/Sahibin adı/i), 'Samir Kərimov');
    await user.type(within(dialog).getByLabelText(/Sahibin e-poçtu/i), 'samir@lenkeransitrus.az');
    await user.type(within(dialog).getByLabelText(/Telefon/i), '+994 50 777 11 22');
    await user.type(within(dialog).getByLabelText(/Rayon/i), 'Lənkəran');
    await user.click(within(dialog).getByRole('button', { name: /Yarat/i }));

    // One-time invite link displayed after 201
    expect(await within(dialog).findByText(/Birdəfəlik dəvət linki/i)).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: /Linki kopyala/i })).toBeInTheDocument();
    // The one-time link asks before closing (SA-20).
    await user.click(within(dialog).getByText('Bağla'));
    const ask = await screen.findByRole('dialog', { name: /Bağlansın\?/ });
    await user.click(within(ask).getByRole('button', { name: /Bəli, bağla/i }));

    // Newly created customer appears in list and clicking opens its profile
    const newRowBtn = await screen.findByRole('button', { name: /Lənkəran Sitrus MMC/i });
    await user.click(newRowBtn);
    await waitFor(() => {
      expect(router.state.location.pathname).toMatch(/^\/platform\/customers\//);
    });
  });

  test('clicking anywhere on a customer row navigates to its platform profile', async () => {
    const { user, router } = await openCustomers();
    const cropCell = await screen.findByText('Alma, Armud, Şaftalı');
    await user.click(cropCell);
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/platform/customers/org-1');
    });
  });
});
