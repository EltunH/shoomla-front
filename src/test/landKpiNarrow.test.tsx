import { screen } from '@testing-library/react';
import i18n from 'i18next';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// F-B12-4 gate G-2 (docs/inventory/land-kpi-narrow.md I-2): the tree KPI value groups thousands with a plain space
// like the prototype `thou` (P:8847), so it wraps inside a narrow card instead of running out of it.
const t = i18n.t.bind(i18n);

test('gate G-2: the tree KPI value has a breaking space between the thousands', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  // The label renders before the land data: wait for the value, or a loaded machine reads the empty card (flaky under
  // the pre-push load, session 33).
  await screen.findByText('15 446');
  const label = await screen.findByText(t('land.kpi.trees'));
  const value = label.closest('div')?.parentElement?.querySelector('p');
  expect(value?.textContent).toBe('15 446');
});

// Was owner Q119 a «Ağac (tutum)» while the figure was the capacity; since S3 LF2 the figure is the planted live trees
// (owner N4 a, Q394 b), so the label is the prototype's «Ümumi ağac» (P:759-775) and the ledger header «Ağac».
test('LF2 L-1: the tree KPI label is «Ümumi ağac» / «Total trees», the ledger header «Ağac»', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  await screen.findByText('15 446');
  expect(screen.getAllByText('Ümumi ağac')).toHaveLength(1);
  expect(screen.getByRole('columnheader', { name: 'Ağac' })).toBeInTheDocument();
  expect(screen.queryByText('Ağac (tutum)')).not.toBeInTheDocument();
  expect(i18n.getFixedT('en')('land.kpi.trees')).toBe('Total trees');
});
