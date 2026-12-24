import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { FARM_SETTINGS } from '@/mocks/fixtures';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// S3 F1a3 (inventory docs/inventory/drafts/fieldwork-term-texts-f1a3.md, gate fieldwork-b19-b20 G-11, owner Q128 /
// Q134 a / Q140 a): the journal head, the parcel filter, the search, the split note, the grouped detail line and the
// `fw` file header carry the orchard's level-2 term with no case ending. Seed: Quba f1 base term, Şamaxı f2 «Parsel»;
// Sİ-010 is a Quba line split over two parcels (free text «Sahə Lotu» on f1 by Q132 b).
vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) =>
  (text ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();

async function openJournal(selection: string, email = 'sahib@shoomla.az') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  const app = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
  if (clear) await app.user.click(clear);
  return app;
}
const rowOf = (docNo: string) => screen.getByText(docNo).closest('tr')!;

test('I-1 .. I-3: the Şamaxı journal names «Parsel» in the head, the filter and the search', async () => {
  await openJournal('f2');
  expect(await screen.findByRole('columnheader', { name: 'Parsel' })).toBeInTheDocument();
  expect(screen.queryByRole('columnheader', { name: 'Kvartal' })).not.toBeInTheDocument();
  const select = screen.getByRole('combobox', { name: 'Parsel: hamısı' });
  expect(within(select).getAllByRole('option')[0]).toHaveTextContent('Parsel: hamısı');
  expect(
    screen.getByRole('searchbox', { name: 'axtar: sənəd №, iş, parsel, briqada…' }),
  ).toHaveAttribute('placeholder', 'axtar: sənəd №, iş, parsel, briqada…');
});

test('I-1 .. I-3: Quba reads «Kvartal», «Kvartal: hamısı», «… kvartal …»', async () => {
  await openJournal('f1');
  expect(await screen.findByRole('columnheader', { name: 'Kvartal' })).toBeInTheDocument();
  expect(screen.getByRole('combobox', { name: 'Kvartal: hamısı' })).toBeInTheDocument();
  expect(
    screen.getByRole('searchbox', { name: 'axtar: sənəd №, iş, kvartal, briqada…' }),
  ).toBeInTheDocument();
});

test('I-7: «Bütün bağlar» names the base term', async () => {
  await openJournal(ALL_FARMS, 'teskilat@shoomla.az');
  expect(await screen.findByRole('columnheader', { name: 'Kvartal' })).toBeInTheDocument();
  expect(screen.getByRole('combobox', { name: 'Kvartal: hamısı' })).toBeInTheDocument();
});

test('I-4, I-5: the split note names the plan, the grouped detail line the free-text term', async () => {
  const term = FARM_SETTINGS.f1!.terminologyL2;
  FARM_SETTINGS.f1!.terminologyL2 = 'Sahə Lotu';
  try {
    const { user } = await openJournal('f1');
    const row = await waitFor(() => rowOf('Sİ-010'));
    expect(plain(row.textContent)).toContain('planın cəmi 135 ₼');
    await user.click(
      within(row).getByRole('button', {
        name: t('fieldWork.journal.viewEntry', { docNo: 'Sİ-010' }),
      }),
    );
    const detail = await screen.findByRole('dialog', { name: /Sİ-010/ });
    expect(
      within(detail).getByText(
        'Bu iş həmin gün 2 sahə lotu arasında bölünüb — bu sahə lotu üzrə əmək payı: 67,50 ₼',
      ),
    ).toBeInTheDocument();
  } finally {
    FARM_SETTINGS.f1!.terminologyL2 = term;
  }
});

test('en: the Şamaxı journal head and filter read «Parsel», «Parsel: all»', async () => {
  await i18n.changeLanguage('en');
  try {
    await openJournal('f2');
    expect(await screen.findByRole('columnheader', { name: 'Parsel' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Parsel: all' })).toBeInTheDocument();
  } finally {
    await i18n.changeLanguage('az');
  }
});
