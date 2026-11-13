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
  const label = await screen.findByText(t('land.kpi.capacity'));
  const value = label.closest('div')?.parentElement?.querySelector('p');
  expect(value?.textContent).toBe('25 080');
});
