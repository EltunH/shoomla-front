// Group NT slice NT1, row NT-10 (gate AG G-6; docs/inventory/drafts/nt-gate-nits.md): the view-only role banner is the
// prototype's one shell banner (P:285-287, measured `scripts/parity/nt/out/nt1-proto-1280.txt` «B»: centred, gap 8px,
// pad 9px 12px, border #e2e8f0, bg #f8fafc, radius 10, 12.5px #475569, eye 15px #64748b, margin -6px 0 14px) on every
// module, not only on Aqronomluq.
import { screen } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

vi.setConfig({ testTimeout: 20_000 });
const t = i18n.t.bind(i18n);

const PAGES = [
  ['Bağlar & Torpaq', MODULE_PATHS.orchards],
  ['kvartal detail', ROUTES.parcel('f1k1')],
  ['Əkmələr', MODULE_PATHS.plantings],
  ['Sahə işləri', MODULE_PATHS.fieldWork],
  ['Materiallar', MODULE_PATHS.materials],
  ['Maliyyə', MODULE_PATHS.finance],
  ['Aqronomluq', MODULE_PATHS.agronomy],
  ['Suvarma', MODULE_PATHS.irrigation],
  ['Reyestr müştərilər', ROUTES.registryTab('customers')],
  ['Reyestr məhsullar', ROUTES.registryTab('products')],
] as const;

test.each(PAGES)('baxis@ on %s: the banner has the P:286 frame', async (_name, path) => {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('baxis@shoomla.az');
  renderApp(path);
  const text = await screen.findByText(t('common.readOnlyRole'), {}, { timeout: 10_000 });
  const banner = text.parentElement!;
  for (const name of [
    'items-center',
    'px-3',
    'py-[9px]',
    'border-border',
    'bg-canvas',
    'text-ink-3',
    'text-compact',
    '-mt-1.5',
    'mb-[14px]',
  ])
    expect(banner).toHaveClass(name);
  expect(banner).not.toHaveClass('items-start');
  expect(banner.querySelector('svg')).toHaveClass('size-[15px]', 'text-muted');
});
