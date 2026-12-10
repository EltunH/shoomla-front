import { screen, waitFor } from '@testing-library/react';
import { platformApi } from '@/features/platform/api/platformApi';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { renderApp } from './renderApp';

// LIC4 (gate lic2-group part B): the export fallback file names of DOC3 BR-165 when the server sends no
// Content-Disposition name, and the İcmal KPI grid as the prototype's `repeat(auto-fit,minmax(150px,1fr))` gap 10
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

describe('LIC4 export fallback names (BR-165)', () => {
  /** The names of the files the page saves (the Blob link of `saveText`). */
  const saved: string[] = [];
  beforeEach(() => {
    saved.length = 0;
    URL.createObjectURL = vi.fn(() => 'blob:mock');
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      saved.push(this.download);
    });
  });
  afterEach(() => vi.restoreAllMocks());

  test.each([
    ['/platform/audit', 'shoomla-platforma-auditi.csv'],
    ['/platform/customers', 'shoomla-musteriler.csv'],
  ])('%s saves %s when the server sends no file name', async (path, name) => {
    vi.spyOn(platformApi, 'exportCsv').mockResolvedValue({
      fileName: null,
      content: new ArrayBuffer(1),
    });
    const { user } = await signIn(path);
    await user.click(await screen.findByRole('button', { name: /CSV/ }));
    await waitFor(() => expect(saved).toEqual([name]));
  });
});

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
