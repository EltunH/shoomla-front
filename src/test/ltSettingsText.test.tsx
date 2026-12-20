import { screen, within } from '@testing-library/react';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// LT «settings» (owner 2026-12-20, docs/inventory/drafts/lt-settings.md SET-1 .. SET-4): the login subtitle repeated
// the title, the export drawer's description and the ««İxrac et» faylı yükləyir» instruction are gone, the CSV format
// line moved into the «i» of the count box (its backend-stage sentence dropped).
vi.setConfig({ testTimeout: 30_000 });

test('SET-1: the login page has no subtitle under «Daxil olun»', async () => {
  renderApp(ROUTES.login);
  expect(await screen.findByRole('heading', { level: 1, name: 'Daxil olun' })).toBeInTheDocument();
  expect(screen.getByLabelText('E-poçt')).toBeInTheDocument();
  expect(screen.queryByText('Hesabınıza giriş edin')).toBeNull();
});

test('SET-2 .. SET-4: the export drawer keeps the count, the CSV line sits in the «i»', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=write-offs`);
  await screen.findAllByText('Quruma');
  await user.click(screen.getByTitle('Ziyan jurnalını CSV kimi yüklə — filtrə tabedir'));
  const dialog = await screen.findByRole('dialog', { name: 'Hesabat ixracı' });
  const drawer = within(dialog);
  const count = await drawer.findByText(
    /^Ziyan jurnalı \(filtrə tabe\) — Quba Bağı \(yuxarıda seçilmiş bağ\) · \d+ sətir\.$/,
  );
  expect(drawer.queryByText('Sistem mövcud datadan hesabatı özü çıxarır')).toBeNull();
  expect(drawer.queryByText(/Fayl CSV UTF-8/)).toBeNull();
  await user.click(within(count).getByRole('button', { name: 'İzah' }));
  const tips = await screen.findAllByRole('dialog');
  const tip = tips.find((item) => item !== dialog);
  expect(tip).toHaveTextContent('Fayl CSV UTF-8 (BOM) formatındadır — Excel birbaşa açır.');
  expect(tip).not.toHaveTextContent('backend');
});
