import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// LT3 Maya + Sərmayə (owner 2026-12-20, docs/inventory/drafts/lt3-finance-text.md LT3-19 .. LT3-36): formulas and
// definitions move into the «i» beside their title, the click instructions and the «Niyə ayrılır?» card go, counts,
// warnings and the «pick a farm» line stay.
const t = i18n.t.bind(i18n);
const terms = { term: 'kvartal', Term: 'Kvartal' };

function open(tab: 'cost-price' | 'capex', selection: string = 'f1') {
  useFarmScopeStore.setState({ selection });
  signInAs('sahib@shoomla.az');
  return renderApp(`${MODULE_PATHS.finance}?tab=${tab}`);
}

/** Opens the «i» that sits beside `element` (same parent) and returns the open toggletip. */
async function openTip(user: ReturnType<typeof open>['user'], element: HTMLElement) {
  await user.click(
    within(element.parentElement!).getByRole('button', { name: t('common.explain') }),
  );
  return within(await screen.findByRole('dialog'));
}

test('LT3-19: the Maya formula sits in the «i» beside the section title', async () => {
  const { user } = open('cost-price');
  const title = await screen.findByRole('heading', { name: t('finance.maya.title') });
  const tip = await openTip(user, title);
  expect(tip.getByText(t('finance.maya.mayaHint', terms))).toBeInTheDocument();
});

test('LT3-21, LT3-22: the parcel count stays, the click instructions go', async () => {
  const { user } = open('cost-price');
  const count = await screen.findByText(/^— \d+ kvartal$/);
  expect(count).toBeVisible();
  expect(screen.queryByText(/sətrə bas/)).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Alma bağı · Kvartal 1' }));
  // The opened row shows its variety rows; wait for them before asserting the hint is gone.
  await screen.findAllByRole('cell');
  expect(screen.queryByText(/Sort sətrinə basanda/)).toBeNull();
});

test('LT3-25: the forecast note is in the «i» beside the toggle, not under it', async () => {
  const { user } = open('cost-price');
  const toggle = await screen.findByRole('button', { name: t('finance.maya.forecast') });
  await user.click(toggle);
  await screen.findAllByRole('textbox', { name: /gözlənilən ton$/ });
  expect(screen.queryByText(t('finance.maya.fc.note'))).toBeNull();
  const tip = await openTip(user, toggle);
  expect(tip.getByText(t('finance.maya.fc.note'))).toBeInTheDocument();
});

test('LT3-28, LT3-29: «PUL HARA GEDİB» alone, its scope in an «i», no bar hint', async () => {
  const { user } = open('cost-price');
  const label = await screen.findByText(t('finance.maya.explain.barsLabel'));
  expect(screen.queryByText(/bara bas/)).toBeNull();
  expect(screen.queryByText(/seçimə tabe/)).toBeNull();
  const tip = await openTip(user, label);
  expect(tip.getByText(t('finance.maya.explain.barsScope'))).toBeInTheDocument();
});

test('LT3-33, LT3-35, LT3-36: capex definitions in the «i», no «Niyə ayrılır?» card', async () => {
  const { user } = open('capex');
  const initial = await screen.findByRole('heading', { name: t('finance.capex.initial') });
  await screen.findByText(t('finance.capex.initialEmpty'));
  expect(screen.queryByText(t('finance.capex.initialSub'))).toBeNull();
  expect(screen.queryByText(t('finance.capex.recordedSub'))).toBeNull();
  expect(screen.queryByText(t('finance.capex.whyText'))).toBeNull();
  expect(screen.queryByText('Niyə ayrılır?')).toBeNull();
  const initialTip = await openTip(user, initial);
  expect(initialTip.getByText(t('finance.capex.initialSub'))).toBeInTheDocument();
  await user.keyboard('{Escape}');
  const recorded = screen.getByRole('heading', { name: t('finance.capex.recorded') });
  const recordedTip = await openTip(user, recorded);
  expect(recordedTip.getByText(t('finance.capex.recordedSub'))).toBeInTheDocument();
  expect(recordedTip.getByText(t('finance.capex.whyText'))).toBeInTheDocument();
});

test('LT3-34: on «Bütün bağlar» the «pick a farm» line stays visible', async () => {
  open('capex', ALL_FARMS);
  expect(await screen.findByText(t('finance.capex.initialSubAll'))).toBeVisible();
});
