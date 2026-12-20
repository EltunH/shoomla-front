import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// LT «Əkmələr & Mövsümlər» (owner 2026-12-20, docs/inventory/drafts/lt-plantings.md LTP-1 .. LTP-3): the page
// subtitle goes, the «Sezonlar» rule and the row-map note move into the «i» beside their titles.
const t = i18n.t.bind(i18n);

/** Opens the «i» that sits beside `element` (same parent) and returns the open toggletip. */
async function openTip(user: ReturnType<typeof renderApp>['user'], element: HTMLElement) {
  await user.click(
    within(element.parentElement!).getByRole('button', { name: t('common.explain') }),
  );
  return within(await screen.findByRole('dialog'));
}

test('LTP-1: the page has no subtitle under «Əkmələr»', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.plantings);
  await screen.findByRole('button', { name: t('plantings.season.manage') });
  // The key is gone with the text, so the old az text is matched as written.
  expect(screen.queryByText('Çoxillik əkmələr və illik məhsul mövsümləri')).toBeNull();
});

test('LTP-2: the «Sezonlar» rule sits in the «i» of the panel title', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.plantings);
  await user.click(await screen.findByRole('button', { name: t('plantings.season.manage') }));
  const panel = await screen.findByRole('region', { name: t('plantings.season.panelTitle') });
  const heading = within(panel).getByRole('heading', { name: t('plantings.season.panelTitle') });
  expect(within(panel).queryByText(t('plantings.season.panelNote'))).toBeNull();
  const tip = await openTip(user, heading);
  expect(tip.getByText(t('plantings.season.panelNote'))).toBeInTheDocument();
});

test('LTP-3: the row-map note sits in the «i» of the row-map title', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.plantings}?parcel=f1k1`);
  const panel = await screen.findByRole('region', { name: 'Alma · 1-ci kvartal' });
  await user.click(within(panel).getByRole('button', { name: t('plantings.panel.tabs.rowMap') }));
  const title = await within(panel).findByText(t('plantings.rowMap.title'));
  // The legend follows the data: wait for it before asserting the note is gone.
  await within(panel).findByText(t('plantings.rowMap.legend', { count: 16, rows: '60–75' }));
  expect(within(panel).queryByText(t('plantings.rowMap.noteMixed'))).toBeNull();
  const tip = await openTip(user, title);
  expect(tip.getByText(t('plantings.rowMap.noteMixed'))).toBeInTheDocument();
});
