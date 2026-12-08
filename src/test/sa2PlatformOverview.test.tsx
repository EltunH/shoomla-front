import { screen, waitFor } from '@testing-library/react';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { renderApp } from './renderApp';

async function signInPlatform(path = '/platform') {
  const ctx = renderApp('/platform/login');
  await ctx.user.type(await screen.findByLabelText(/E-poçt/i), 'admin@shoomla.az');
  await ctx.user.type(screen.getByLabelText(/Şifrə/i), MOCK_PASSWORD);
  await ctx.user.click(screen.getByRole('button', { name: /Daxil ol/i }));
  await screen.findByText('Elçin Rəhimov');
  if (path !== '/platform') {
    await ctx.router.navigate(path);
  }
  return ctx;
}

describe('SA2 — Platform Overview (/platform)', () => {
  test('renders 6 non-revenue KPIs, alerts list navigating to customer profile, crop bars and crop table with total', async () => {
    const { user, router } = await signInPlatform('/platform');

    // 6 KPIs (no monthly revenue per Q723 c)
    expect(await screen.findByText(/2 aktiv · 1 sınaq · 1 dondurulub/i)).toBeInTheDocument();
    expect(screen.queryByText(/Aylıq gəlir/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Lisenziya istifadəsi/i)).toBeInTheDocument();
    expect(screen.getByText('6 / 11')).toBeInTheDocument();

    // Alerts section (RED / AMBER / BLUE)
    expect(screen.getByText(/Diqqət tələb edir/i)).toBeInTheDocument();
    const suspendedBtn = screen.getByRole('button', {
      name: /Zaqatala Qoz-Fındıq.*Hesab dondurulub/i,
    });
    expect(suspendedBtn).toBeInTheDocument();

    // Crop sections
    expect(screen.getByText(/Məhsul üzrə sahə/i)).toBeInTheDocument();
    expect(screen.getByText(/Məhsul üzrə göstəricilər/i)).toBeInTheDocument();
    expect(screen.getAllByText('Fındıq').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Alma').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Cəmi')).toBeInTheDocument();

    // Clicking an alert opens that customer's profile
    await user.click(suspendedBtn);
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/platform/customers/org-4');
    });
  });
});
