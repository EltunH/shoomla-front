import { screen } from '@testing-library/react';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { renderApp } from './renderApp';

// LIC4 (gate lic2-group part B): the İcmal KPI grid as the prototype's `repeat(auto-fit,minmax(150px,1fr))` gap 10
// (Super Admin P:89, B-6). jsdom has no layout: the grid line pins the classes; the widths are the live run's
// (scripts/parity/lic/lic4-live.mjs).

vi.setConfig({ testTimeout: 40_000 });

async function signIn(path: string) {
  const ctx = renderApp('/platform/login');
  await ctx.user.type(await screen.findByLabelText(/E-poçt/i), 'admin@shoomla.az');
  await ctx.user.type(screen.getByLabelText(/Şifrə/i), MOCK_PASSWORD);
  await ctx.user.click(screen.getByRole('button', { name: /Daxil ol/i }));
  await screen.findByText('Elçin Rəhimov');
  await ctx.router.navigate(path);
  return ctx;
}

describe('LIC4 İcmal KPI grid (B-6, P:89)', () => {
  test('auto-fit columns of min 150 px, gap 10, no sm / lg column counts', async () => {
    await signIn('/platform');
    const label = await screen.findByText('Bu ay daxil olan');
    const grid = label.parentElement!.parentElement!.parentElement!;
    expect(grid.children).toHaveLength(7);
    expect(grid).toHaveClass('grid', 'grid-cols-[repeat(auto-fit,minmax(150px,1fr))]', 'gap-2.5');
    expect(grid.className).not.toMatch(/(sm|lg):grid-cols-/);
  });
});
