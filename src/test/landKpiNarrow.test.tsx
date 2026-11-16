import { screen } from '@testing-library/react';
import i18n from 'i18next';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// F-B12-4 gate G-2 (docs/inventory/land-kpi-narrow.md I-2): the tree KPI value groups thousands with a plain space
// like the prototype `thou` (P:8847), so it wraps inside a narrow card instead of running out of it.
const t = i18n.t.bind(i18n);

test('gate G-2: the tree KPI value has a breaking space between the thousands', async () => {
  signInAs('sezon@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  // The label renders before the land data: wait for the value, or a loaded machine reads the empty card (flaky under
  // the pre-push load, session 33).
  await screen.findByText('25 080');
  // The ledger column header has the same words (owner Q119 a): the KPI label is the one outside the table.
  const label = (await screen.findAllByText(t('land.kpi.capacity'))).find(
    (element) => !element.closest('[role="table"]'),
  );
  const value = label?.closest('div')?.parentElement?.querySelector('p');
  expect(value?.textContent).toBe('25 080');
});

// Owner Q119 a / Q105 c (2026-11-14, docs/inventory/drafts/land-kpi-label.md): the shorter KPI label keeps the KPI row
// at the prototype height in the narrow bands; the «tutum» explanation stays in the hint.
test('Q119 a B-1, B-2: the tree KPI label is «Ağac (tutum)» / «Trees (capacity)»', async () => {
  signInAs('sezon@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  await screen.findByText('25 080');
  // Two on the page: the KPI card and the ledger column header (same words, owner choice).
  expect(screen.getAllByText('Ağac (tutum)')).toHaveLength(2);
  expect(screen.queryByText('Ümumi ağac (tutum)')).not.toBeInTheDocument();
  expect(i18n.getFixedT('en')('land.kpi.capacity')).toBe('Trees (capacity)');
});
