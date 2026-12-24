import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// S3 B12a (docs/inventory/drafts/land-list-b12a.md): KPI «Bağ», tenure split, fruit group totals.
const t = i18n.t.bind(i18n);
const findTable = () => screen.findByRole('table');
const kpiValue = async (label: string) => {
  const card = (
    await screen.findByText(label, { selector: 'span:not([role="columnheader"])' })
  ).closest('div')?.parentElement;
  if (!card) throw new Error(`no KPI card ${label}`);
  return within(card).getByText(/./, { selector: 'p' }).textContent;
};

test('B-1: Quba Bağı shows «Bağ 1» and the tenure split from the rollup, no «tezliklə» card', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  expect(await screen.findByText('Mülkiyyət 48% · İcarə 52%')).toBeInTheDocument();
  expect(await kpiValue('Bağ')).toBe('1');
  const own = screen.getByTestId('tenure-own');
  expect(own).toHaveStyle({ width: '48%' });
  expect(screen.getByTestId('tenure-lease')).toHaveStyle({ width: '52%' });
  const kpiRow = own.closest('.grid');
  if (!(kpiRow instanceof HTMLElement)) throw new Error('no KPI grid');
  expect(within(kpiRow).queryByText(t('common.soon'))).not.toBeInTheDocument();
});

test('B-2, B-11: Şamaxı Bağı splits 22 / 78 and its group totals use the word «parsel»', async () => {
  useFarmScopeStore.setState({ selection: 'f2' });
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  expect(await screen.findByText('Mülkiyyət 22% · İcarə 78%')).toBeInTheDocument();
  const table = await findTable();
  expect(await within(table).findByText('2 parsel · 7,5 ha · 25 072 ağac')).toBeInTheDocument();
  expect(within(table).getByText('2 parsel · 2,1 ha · 1 350 ağac')).toBeInTheDocument();
});

test('B-3: an orchard with no parcel shows a zero KPI row and a «—» split (no area, BR-186), not an error', async () => {
  signInAs('yeni@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  expect(
    await within((await screen.findByText(t('land.kpi.tenure'))).parentElement!).findByText('—'),
  ).toBeInTheDocument();
  expect(await kpiValue('Bağ')).toBe('0');
  expect(await kpiValue('Kvartal')).toBe('0');
  expect(screen.getByText('0,0 ha')).toBeInTheDocument();
  expect(screen.queryByTestId('tenure-own')).not.toBeInTheDocument();
  expect(screen.queryByText(t('common.errors.notFound'))).not.toBeInTheDocument();
});

test('B-3 (gate G-1): on an orchard with no parcel the empty card comes before the KPI row (P:496, P:759)', async () => {
  signInAs('yeni@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const split = await within(
    (await screen.findByText(t('land.kpi.tenure'))).parentElement!,
  ).findByText('—');
  const empty = await screen.findByText(t('land.empty.title', { term: 'kvartal' }));
  expect(empty.compareDocumentPosition(split) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

test('B-4: an all-owned orchard prints the backend 100 / 0 as given', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/farms/:id`, () =>
      HttpResponse.json({
        // `FarmResponseDTO` (BW8e1) + the mock's KPI extras.
        data: {
          id: 'f1',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
          name: 'Quba Bağı',
          location: null,
          status: 'ACTIVE',
          parcelCount: 4,
          areaM2: 111_200,
          treeCount: 15_616,
          liveTreeCount: 15_446,
          ownedAreaM2: 111_200,
          leasedAreaM2: 0,
          orchardCount: 1,
          ownedPercent: 100,
          leasedPercent: 0,
        },
      }),
    ),
  );
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  expect(await screen.findByText('Mülkiyyət 100% · İcarə 0%')).toBeInTheDocument();
  expect(screen.getByTestId('tenure-lease')).toHaveStyle({ width: '0%' });
});

test('B-10: Quba fruit group headers carry the backend group totals', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const table = await findTable();
  expect(await within(table).findByText('3 kvartal · 9,7 ha · 14 526 ağac')).toBeInTheDocument();
  expect(within(table).getByText('1 kvartal · 1,4 ha · 920 ağac')).toBeInTheDocument();
  // The orchard summary stays beside the orchard name.
  expect(within(table).getByText('4 kvartal · 11,1 ha · 15 446 ağac')).toBeInTheDocument();
});

test('B-7: Aqronom sees the group totals, the KPI row and the orchard summary (owner LND-27)', async () => {
  signInAs('aqronom@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const table = await findTable();
  expect(await within(table).findByText('3 kvartal · 9,7 ha · 14 526 ağac')).toBeInTheDocument();
  expect(await within(table).findByText('4 kvartal · 11,1 ha · 15 446 ağac')).toBeInTheDocument();
  expect(await screen.findByText('Mülkiyyət 48% · İcarə 52%')).toBeInTheDocument();
});

test('B-6: Baxış sees the KPI «Bağ», the split and the group totals as Sahib', async () => {
  signInAs('baxis@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  expect(await screen.findByText('Mülkiyyət 48% · İcarə 52%')).toBeInTheDocument();
  expect(await kpiValue('Bağ')).toBe('1');
  expect(
    await within(await findTable()).findByText('1 kvartal · 1,4 ha · 920 ağac'),
  ).toBeInTheDocument();
});

test('B-26: a failed group totals read leaves the headers without a summary and keeps the list', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/parcels/groups`, () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'boom' } }, { status: 500 }),
    ),
  );
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const table = await findTable();
  expect(within(table).getByRole('link', { name: '3-cü kvartal' })).toBeInTheDocument();
  // The orchard summary (rollup) arrives; the group summaries never do.
  expect(await within(table).findByText('4 kvartal · 11,1 ha · 15 446 ağac')).toBeInTheDocument();
  expect(within(table).queryByText(/3 kvartal · /)).not.toBeInTheDocument();
});
