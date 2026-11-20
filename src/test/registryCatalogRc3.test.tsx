// S3 RC3 (audit AR-02 part 1, inventory docs/inventory/drafts/registry-catalog-products-rc3.md): the «Məhsullar» tab on
// the RC1 catalogue frame: nav and route, the per-orchard product list (category, unit, the live «Sortlar» of the
// backend), the category chip strip (filter, counts, pencil / × / «Yeni kateqoriya» for a writer), roles, «Bütün
// bağlar» and the phone cards. Built on the «Tövsiyəm» line of the open owner questions Q216 .. Q224 (all a) and the
// frame answers Q200 a, Q201 a, Q202 a, Q271 a (docs/questions/registry-catalog-rc.md).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

const t = i18n.t.bind(i18n);
const productsPath = ROUTES.registryTab('products');

const tableRows = async () => {
  const table = await screen.findByRole('table');
  return within(table)
    .getAllByRole('row')
    .slice(1)
    .map((row) =>
      within(row)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    );
};
const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => within(tr).queryAllByRole('cell')[0]?.textContent === name) as HTMLElement;
const chipStrip = () => screen.findByRole('group', { name: 'Kateqoriyalar' });
const chipNames = async () =>
  within(await chipStrip())
    .getAllByRole('button')
    .map((button) => button.getAttribute('aria-label') ?? button.textContent);

/**
 * Quba (f1) as the seed holds it: four base products, «Fındıq» (user) and «Heyva» (user, switched off). BW8b2: the
 * system rows in the label map's order (AN-202), «Vahid» the short of the product's unit of «Vahidlər» (Q224 b).
 */
const QUBA = [
  ['Alma', 'Meyvə', 'kq', 'Golden, Fuji, Gala, Rozblov'],
  ['Armud', 'Meyvə', '—', 'Konfrans'],
  ['Şaftalı', 'Meyvə', '—', 'Cresthaven, Redhaven, Elegant Lady'],
  ['Nar', 'Meyvə', 'kq', 'Gülöyşə'],
  ['Fındıq', 'Meyvə', 'kq', '—'],
  ['Heyva', 'Meyvə', '—', '—'],
];

describe('step 1: nav and route', () => {
  test('P-1: the sub-nav lists «Məhsullar» first among the catalogue tabs (P:8614), active on its route', async () => {
    signInAs('sahib@shoomla.az');
    renderApp(productsPath);
    const nav = await screen.findByRole('navigation', { name: t('shell.mainNav') });
    const links = within(nav)
      .getAllByRole('link')
      .filter((link) => link.getAttribute('href')?.startsWith('/registry/'))
      .map((link) => link.textContent);
    // RC7 «Maliyyə kateqoriyaları» follows, then the Sahib's RS3a «Sistem girişi & Rollar», then RS4a «Tənzimləmələr».
    expect(links.slice(-9, -3)).toEqual([
      'Məhsullar',
      'Sortlar',
      'Əməliyyatlar',
      'Materiallar',
      'Vahidlər',
      'İtki səbəbləri',
    ]);
    expect(within(nav).getByRole('link', { name: 'Məhsullar' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  test('P-1: /registry/products: title, «Reyestr · 6 qeyd», primary «Yeni məhsul», no import / export', async () => {
    signInAs('sahib@shoomla.az');
    const { router } = renderApp(productsPath);
    expect(await screen.findByRole('heading', { name: 'Məhsullar' })).toBeInTheDocument();
    expect(await screen.findByText(t('registry.subtitle', { count: 6 }))).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(productsPath);
    expect(screen.getByRole('button', { name: 'Yeni məhsul' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: t('registry.import') })).toBeNull();
    expect(screen.queryByRole('button', { name: t('registry.export') })).toBeNull();
  });

  test('P-1: the phone «Bölmə» select lists «products» before «units»', async () => {
    signInAs('sahib@shoomla.az');
    renderApp(productsPath);
    const select = await screen.findByLabelText(t('registry.sectionSelect'));
    expect(
      [...(select as HTMLSelectElement).options].map((option) => option.value).slice(-10, -4),
    ).toEqual(['products', 'varieties', 'tasks', 'units', 'losses', 'materials']);
  });
});

describe('step 2: list', () => {
  test('P-2, P-3, P-4 (Q216 a, Q217 a): columns; the orchard rows from the backend with category, unit, live sorts', async () => {
    signInAs('sahib@shoomla.az');
    renderApp(productsPath);
    const table = await screen.findByRole('table');
    await waitFor(async () => expect((await tableRows()).map((cells) => cells[0])).toHaveLength(6));
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((th) => th.textContent),
    ).toEqual([
      'Məhsul',
      'Kateqoriya',
      'Vahid',
      'Sortlar',
      'Status',
      t('registry.columns.actions'),
    ]);
    expect((await tableRows()).map((cells) => cells.slice(0, 4))).toEqual(QUBA);
  });

  test('P-6: base rows have the switch and no pencil; user rows both; the switched-off «Heyva» is dimmed', async () => {
    signInAs('sahib@shoomla.az');
    renderApp(productsPath);
    const table = await screen.findByRole('table');
    await waitFor(() => expect(rowOf(table, 'Heyva')).toBeTruthy());
    for (const name of ['Alma', 'Şaftalı', 'Nar', 'Armud']) {
      expect(within(rowOf(table, name)).getByRole('switch')).toBeChecked();
      expect(within(rowOf(table, name)).queryByRole('button', { name: /Redaktə et/ })).toBeNull();
    }
    expect(within(rowOf(table, 'Fındıq')).getByRole('switch')).toBeChecked();
    expect(
      within(rowOf(table, 'Fındıq')).getByRole('button', { name: /Redaktə et/ }),
    ).toBeVisible();
    expect(within(rowOf(table, 'Heyva')).getByRole('switch')).not.toBeChecked();
    expect(rowOf(table, 'Heyva').className).toContain('opacity');
  });

  test('P-4: a switched-off variety leaves the «Sortlar» cell (Şamaxı: Üzüm «Mədrəsə», Bayanşirə is off)', async () => {
    useFarmScopeStore.setState({ selection: 'f2' });
    signInAs('sahib@shoomla.az');
    renderApp(productsPath);
    await waitFor(async () =>
      expect((await tableRows()).map((cells) => cells.slice(0, 4))).toEqual([
        ['Alma', 'Meyvə', 'kq', 'Golden'],
        ['Üzüm', 'Meyvə', 'kq', 'Mədrəsə'],
      ]),
    );
  });
});

describe('step 3: category chips', () => {
  test('P-8, P-9, P-11, P-12, P-13: caption, «Hamısı · 6» on, «Meyvə · 6», the empty user category with pencil and ×, «Yeni kateqoriya»', async () => {
    signInAs('sahib@shoomla.az');
    renderApp(productsPath);
    const strip = await chipStrip();
    expect(within(strip).getByText('Kateqoriyalar')).toBeInTheDocument();
    await waitFor(async () =>
      expect(await chipNames()).toEqual([
        'Hamısı · 6',
        'Meyvə · 6',
        'Sirf test ucun · 0',
        'Adı dəyiş: Sirf test ucun',
        'Sil: Sirf test ucun',
        'Yeni kateqoriya',
      ]),
    );
    expect(within(strip).getByRole('button', { name: 'Hamısı · 6' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(strip).getByRole('button', { name: 'Meyvə · 6' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(
      within(strip).getByRole('button', { name: 'Adı dəyiş: Sirf test ucun' }),
    ).toHaveAttribute('title', 'Adı dəyiş — bütün məhsullara yayılır');
    expect(within(strip).getByRole('button', { name: 'Sil: Sirf test ucun' })).toHaveAttribute(
      'title',
      'Sil',
    );
  });

  test('P-10: a chip filters the rows and the subtitle; the same chip again clears; «Hamısı» clears; 0 rows → the no-match text', async () => {
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(productsPath);
    const strip = await chipStrip();
    await waitFor(() =>
      expect(within(strip).getByRole('button', { name: 'Meyvə · 6' })).toBeVisible(),
    );
    await user.click(within(strip).getByRole('button', { name: 'Meyvə · 6' }));
    expect(within(strip).getByRole('button', { name: 'Meyvə · 6' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(strip).getByRole('button', { name: 'Hamısı · 6' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(await tableRows()).toHaveLength(6);
    await user.click(within(strip).getByRole('button', { name: 'Meyvə · 6' }));
    expect(within(strip).getByRole('button', { name: 'Hamısı · 6' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.click(within(strip).getByRole('button', { name: 'Sirf test ucun · 0' }));
    expect(await screen.findByText(t('registry.subtitle', { count: 0 }))).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.getByText(t('registry.noMatches'))).toBeInTheDocument();
    await user.click(within(strip).getByRole('button', { name: 'Hamısı · 6' }));
    expect(await screen.findByText(t('registry.subtitle', { count: 6 }))).toBeInTheDocument();
    expect(await tableRows()).toHaveLength(6);
  });
});

describe('step 4: roles, «Bütün bağlar», phone', () => {
  test.each(['muhasib@shoomla.az', 'baxis@shoomla.az'])(
    'P-34: %s reads: base columns only, no primary, chips without pencil / × / «Yeni kateqoriya», the filter works',
    async (email) => {
      signInAs(email);
      const { user } = renderApp(productsPath);
      const table = await screen.findByRole('table');
      await waitFor(() => expect(rowOf(table, 'Alma')).toBeTruthy());
      expect(
        within(table)
          .getAllByRole('columnheader')
          .map((th) => th.textContent),
      ).toEqual(['Məhsul', 'Kateqoriya', 'Vahid', 'Sortlar']);
      expect(screen.queryByRole('button', { name: 'Yeni məhsul' })).toBeNull();
      expect(await chipNames()).toEqual(['Hamısı · 6', 'Meyvə · 6', 'Sirf test ucun · 0']);
      const strip = await chipStrip();
      await user.click(within(strip).getByRole('button', { name: 'Sirf test ucun · 0' }));
      expect(await screen.findByText(t('registry.subtitle', { count: 0 }))).toBeInTheDocument();
    },
  );

  test('P-33 (Q200 a, Q221 a, Q273 a): «Bütün bağlar» merges the rows by name; chips over them; view only: no primary, no chip writes, status text', async () => {
    useFarmScopeStore.setState({ selection: 'all' });
    signInAs('teskilat@shoomla.az');
    renderApp(productsPath);
    await waitFor(async () =>
      expect((await tableRows()).map((cells) => cells.slice(0, 4))).toEqual([
        ['Alma', 'Meyvə', 'kq', 'Golden, Fuji'],
        ['Armud', 'Meyvə', '—', '—'],
        ['Şaftalı', 'Meyvə', '—', '—'],
        ['Gilas', 'Çəyirdəkli meyvə', 'kq', '—'],
        ['Qoz-fındıq', 'Qərzəkli', 'kq', '—'],
        ['Albalı', 'Çəyirdəkli meyvə', 'kq', '—'],
      ]),
    );
    expect((await tableRows())[0]?.[4]).toBe('aktiv');
    expect(screen.queryByRole('button', { name: 'Yeni məhsul' })).toBeNull();
    expect(await chipNames()).toEqual([
      'Hamısı · 6',
      'Meyvə · 3',
      'Çəyirdəkli meyvə · 2',
      'Qərzəkli · 1',
      'Sirf test ucun · 0',
    ]);
  });

  test('P-35 (Q271 a): phone cards: name, then category · unit · sorts without «—»; «Redaktə» only on user cards', async () => {
    signInAs('sahib@shoomla.az');
    renderApp(productsPath);
    const cards = await screen.findByRole('list', { name: t('registry.catalog.cardsLabel') });
    await waitFor(() => expect(within(cards).getAllByRole('listitem')).toHaveLength(6));
    const [alma, , , , findiq] = within(cards).getAllByRole('listitem');
    expect(alma).toHaveTextContent('AlmaMeyvə · kq · Golden, Fuji, Gala, Rozblov');
    expect(
      within(alma as HTMLElement).queryByRole('button', { name: t('registry.cardEdit') }),
    ).toBeNull();
    expect(findiq).toHaveTextContent('FındıqMeyvə · kq');
    expect(
      within(findiq as HTMLElement).getByRole('button', { name: t('registry.cardEdit') }),
    ).toBeInTheDocument();
  });
});
