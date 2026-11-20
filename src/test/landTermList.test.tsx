import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { ALL_FARMS } from '@/features/farm-scope';
import { FARM_SETTINGS } from '@/mocks/fixtures';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// S3 F1a2 (inventory docs/inventory/drafts/land-term-list-f1a2.md, owner Q128 / Q134 a / Q140 a): the land list,
// detail, row card, sort finder, impact dialog and plantings season card texts carry the orchard's own terms with no
// case ending. Seed: Quba f1 base terms, Şamaxı f2 «Parsel» / «Blok» (f2k2 one group of 115 m, no sections; f2k3
// section plantings); free text «Sahə Lotu» on f1 by Q132 b where the seed has the state only on Quba.
vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) =>
  (text ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
type User = ReturnType<typeof renderApp>['user'];

const open = (path: string, selection = 'f2', login = 'sahib@shoomla.az') => {
  useFarmScopeStore.setState({ selection });
  signInAs(login);
  return renderApp(path);
};
/** Runs `body` with the f1 level-2 term set to the free text «Sahə Lotu» (Q132 b). */
async function withLotTerm(body: () => Promise<void>) {
  const term = FARM_SETTINGS.f1!.terminologyL2;
  FARM_SETTINGS.f1!.terminologyL2 = 'Sahə Lotu';
  try {
    await body();
  } finally {
    FARM_SETTINGS.f1!.terminologyL2 = term;
  }
}
async function primary(user: User, drawer: HTMLElement, name: string) {
  const button = within(drawer).getByRole('button', { name });
  await waitFor(() => expect(button).toBeEnabled());
  await new Promise((resolve) => setTimeout(resolve, 450));
  await user.click(button);
}
const next = (user: User, drawer: HTMLElement) => primary(user, drawer, 'Növbəti');

test('I-1: the list subtitle names the term: «parsel» on Şamaxı, «kvartal» on Quba', async () => {
  open(MODULE_PATHS.orchards);
  expect(await screen.findByText('Bağlar, parsel siyahısı və sahələr')).toBeInTheDocument();
});

test('I-1: Quba reads «Bağlar, kvartal siyahısı və sahələr»', async () => {
  open(MODULE_PATHS.orchards, 'f1');
  expect(await screen.findByText('Bağlar, kvartal siyahısı və sahələr')).toBeInTheDocument();
});

test('I-2: «Bütün bağlar» names the base term', async () => {
  open(MODULE_PATHS.orchards, ALL_FARMS, 'teskilat@shoomla.az');
  expect(
    await screen.findByText(
      'Bütün bağlar seçilib — bütün bağların cəmi, yalnız baxış. Kvartal əlavə etmək və dəyişmək üçün yuxarıdan bir bağ seçin.',
    ),
  ).toBeInTheDocument();
});

test('I-5, I-6: the Şamaxı detail without sections reads «Blok bölgüsü yoxdur · 115 m»', async () => {
  open(ROUTES.parcel('f2k2'));
  expect(await screen.findByText('Blok bölgüsü yoxdur · 115 m')).toBeInTheDocument();
  expect(document.body.textContent).not.toMatch(/Seksiyasız|Bölgüsüz/);
});

test('I-6: the Şamaxı detail with two row groups reads «… və blok sayı»', async () => {
  open(ROUTES.parcel('f2k4'));
  expect(
    await screen.findByText('Cərgə qrupları — hər qrupun öz uzunluğu və blok sayı'),
  ).toBeInTheDocument();
});

test('I-7, I-8 (G-10): the Şamaxı row card names «blok», not «seksiya»', async () => {
  open(`${ROUTES.parcel('f2k2')}?row=1`);
  const card = await screen.findByTestId('row-card');
  expect(
    await within(card).findByText(
      'Blok bölgüsü yoxdur — cərgə tam 115 m boyunca, texnika dönüşü üçün boşluq yoxdur',
    ),
  ).toBeInTheDocument();
  expect(plain(card.textContent)).toContain('— hər blok üzrə sortlar və ağac sayı');
  expect(plain(card.textContent)).not.toMatch(/seksiya/i);
});

test('I-9: the Şamaxı sort finder asks «hansı parsel, hansı cərgələr»', async () => {
  const { user } = open(MODULE_PATHS.orchards);
  await user.click(await screen.findByRole('button', { name: 'Filtr' }));
  const root = await screen.findByRole('region', { name: 'Sort tapıcı' });
  expect(within(root).getByText('— sort seçin: hansı parsel, hansı cərgələr')).toBeVisible();
});

test('I-10: the impact dialog of a row cut names the free-text term', async () => {
  await withLotTerm(async () => {
    // BW8e3: f1k3 to 25 rows, a pure clip (f1k1's Fuji has a loss: its cut is a block now, owner Q525 a).
    const { user } = open(ROUTES.parcel('f1k3'), 'f1');
    await user.click(await screen.findByRole('button', { name: 'Redaktə' }));
    const drawer = await screen.findByRole('dialog');
    await next(user, drawer);
    const rows = within(drawer).getByLabelText(/^Cərgə sayı/);
    await user.clear(rows);
    await user.type(rows, '25');
    await next(user, drawer);
    await next(user, drawer);
    await primary(user, drawer, 'Yadda saxla');
    const modal = await screen.findByRole('dialog', { name: t('land.impact.title') });
    expect(
      within(modal).getByText(
        /^Bu sahə lotu qısalır: Fuji əkməsinin bütün cərgələri \(30–44-ci cərgələr\) silinən/,
      ),
    ).toBeInTheDocument();
    expect(plain(modal.textContent)).not.toMatch(/kvartal/i);
  });
});

test('I-11: a section-target planting on Şamaxı reads «blok» (BW8e3: a block, owner Q525 a)', async () => {
  const { user } = open(ROUTES.parcel('f2k3'));
  await user.click(await screen.findByRole('button', { name: 'Redaktə' }));
  const drawer = await screen.findByRole('dialog');
  await next(user, drawer);
  await next(user, drawer);
  await user.click(within(drawer).getByLabelText('Blok bölgüsü var'));
  await next(user, drawer);
  await primary(user, drawer, 'Yadda saxla');
  const modal = await screen.findByRole('dialog', { name: t('land.impact.blockedTitle') });
  expect(
    within(modal).getAllByText(/hədəf blok artıq yoxdur .* blok bölgüsü dəyişdirilmir\.$/).length,
  ).toBeGreaterThan(0);
  expect(plain(modal.textContent)).not.toMatch(/seksiya|kvartal/i);
});

test('I-12 .. I-15: the season card of Quba with the free term «Sahə Lotu»', async () => {
  await withLotTerm(async () => {
    const { user } = open(MODULE_PATHS.plantings, 'f1');
    await user.click(await screen.findByRole('button', { name: t('plantings.season.manage') }));
    const panel = await screen.findByRole('region', { name: t('plantings.season.panelTitle') });
    const toggle = await within(panel).findByRole('button', {
      name: /^▸ Sahə Lotu: 3 · 1 cavan — 41\s₼ sərmayə/,
    });
    expect(within(toggle).getByText('· cavan sahə lotu üzrə yığım var')).toBeInTheDocument();
    expect(plain(panel.textContent)).toContain(' · cavan sahə lotu üzrə +120 kq (sərmayə)');
    await user.click(toggle);
    expect(
      within(panel).getByText(
        /^120 kq yığım var — cavan sahə lotu üzrə ilk yığım: məhsuldar sayılsın\?/,
      ),
    ).toBeInTheDocument();
    expect(plain(panel.textContent)).not.toMatch(/kvartal/i);
  });
});

test('en: the Şamaxı detail reads «No Blok split», the subtitle «Parsel list»', async () => {
  await i18n.changeLanguage('en');
  try {
    open(ROUTES.parcel('f2k2'));
    expect(await screen.findByText('No Blok split · 115 m')).toBeInTheDocument();
    expect(screen.getByText('Orchards, Parsel list and areas')).toBeInTheDocument();
  } finally {
    await i18n.changeLanguage('az');
  }
});
