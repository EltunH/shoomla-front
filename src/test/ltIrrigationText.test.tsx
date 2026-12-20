import { screen } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// LT «Suvarma & Göllər» (owner 2026-12-20, docs/inventory/drafts/lt-irrigation.md IRT-1): the page subtitle that
// repeats the tabs goes; the title and the tabs stay.
const t = i18n.t.bind(i18n);

test('IRT-1: the head has the title and the tabs, no subtitle', async () => {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.irrigation);
  const heading = await screen.findByRole('heading', { name: t('shell.nav.irrigation') });
  expect(screen.getAllByRole('tab')).toHaveLength(3);
  expect(screen.queryByText(/ölçü saatla/)).toBeNull();
  expect(heading.parentElement!.querySelector('p')).toBeNull();
});
