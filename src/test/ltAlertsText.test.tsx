import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// LT «Xəbərdarlıqlar» (owner 2026-12-20, docs/inventory/drafts/lt-alerts.md ALT-1 .. ALT-3): the page subtitle and the
// list head hint go, the period's scope moves into the «i» beside its label.
vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);

test('ALT-1 .. ALT-3: no subtitle and no head hint; the period scope sits in the «i» of its label', async () => {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.alerts);
  expect(
    await screen.findByRole('heading', { level: 1, name: 'Xəbərdarlıqlar' }),
  ).toBeInTheDocument();
  await screen.findByText(/^\d+ aktiv siqnal$/);
  expect(screen.queryByText(/Bütün modullardan aktiv siqnallar/)).toBeNull();
  expect(screen.queryByText(/sətrə klik aid səhifəyə aparır/)).toBeNull();
  await user.click(await screen.findByRole('button', { name: /^Sahə · \d+$/ }));
  const label = await screen.findByText(/^Norma-altı siqnalların dövrü/);
  expect(screen.queryByText(/norma-altı siqnallara təsir edir/)).toBeNull();
  await user.click(within(label.parentElement!).getByRole('button', { name: t('common.explain') }));
  expect(
    within(await screen.findByRole('dialog')).getByText('Yalnız norma-altı siqnallara təsir edir'),
  ).toBeInTheDocument();
});
