import { screen } from '@testing-library/react';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// LT «Audit jurnalı» (owner 2026-12-20, docs/inventory/drafts/lt-audit.md AUD-1 .. AUD-2): the page subtitle repeated the
// immutable-journal line of the card head; the head line stays.
vi.setConfig({ testTimeout: 30_000 });

test('AUD-1, AUD-2: no page subtitle, the immutable line stays', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.audit);
  expect(
    await screen.findByRole('heading', { level: 1, name: 'Audit jurnalı' }),
  ).toBeInTheDocument();
  expect(
    screen.getByText('Dəyişməz jurnal — qeydlər silinmir, yalnız əlavə olunur'),
  ).toBeInTheDocument();
  expect(screen.queryByText('Dəyişməz əməliyyat izi')).toBeNull();
});
