// S3 RC4 (audit AR-02 part 1, inventory docs/inventory/drafts/registry-catalog-varieties-rc4.md): the «Sortlar» tab on
// the RC1 catalogue frame: nav and route, the per-orchard variety list (full name, product, ripen, keep), the «Rəng»
// palette cell, the switch and the base-row pencil, roles, «Bütün bağlar» and the phone cards. Built on the «Tövsiyəm»
// line of the open owner questions Q225 .. Q235 (Q233 b: no import / export here) and the frame answers Q200 a, Q201 a,
// Q202 a, Q271 a (docs/questions/registry-catalog-rc.md).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

const t = i18n.t.bind(i18n);
const varietiesPath = ROUTES.registryTab('varieties');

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
const PALETTE = [
  '#16a34a',
  '#65a30d',
  '#0d9488',
  '#0ea5e9',
  '#2563eb',
  '#7c3aed',
  '#c026d3',
  '#db2777',
  '#ef4444',
  '#f97316',
  '#f59e0b',
  '#475569',
];

/** Quba (f1) as the seed holds it: the orchard's base sorts in the prototype's seed order (P:7095-7110). */
const QUBA = [
  ['Golden Delicious', 'Alma', 'Payız', '6-8'],
  ['Fuji', 'Alma', 'Payız', '7-9'],
  ['Gala', 'Alma', 'Yay sonu', '4-6'],
  ['Rozblov', 'Alma', 'Payız', '—'],
  ['Cresthaven', 'Şaftalı', 'Yay sonu', '—'],
  ['Redhaven', 'Şaftalı', 'Yay', '—'],
  ['Elegant Lady', 'Şaftalı', 'Yay sonu', '—'],
  ['Konfrans', 'Armud', 'Payız', '4-6'],
  ['Gülöyşə', 'Nar', 'Payız', '2-4'],
];

async function openVarieties(email = 'sahib@shoomla.az') {
  signInAs(email);
  const rendered = renderApp(varietiesPath);
  const table = await screen.findByRole('table');
  await waitFor(() => expect(rowOf(table, 'Fuji')).toBeTruthy());
  return { ...rendered, table };
}

describe('step 1: nav and route', () => {
  test('V-1: the sub-nav lists «Sortlar» after «Məhsullar» (P:8614), active on its route', async () => {
    signInAs('sahib@shoomla.az');
    renderApp(varietiesPath);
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
    expect(within(nav).getByRole('link', { name: 'Sortlar' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  test('V-1, V-2 (Q233 b, built in BF1c): title, «Reyestr · 9 qeyd», primary «Yeni sort», import / export', async () => {
    signInAs('sahib@shoomla.az');
    renderApp(varietiesPath);
    expect(await screen.findByRole('heading', { name: 'Sortlar' })).toBeInTheDocument();
    expect(await screen.findByText(t('registry.subtitle', { count: 9 }))).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Yeni sort' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: t('registry.import') })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: t('registry.export') })).toBeInTheDocument();
  });

  test('V-1: the phone «Bölmə» select lists «varieties» after «products»', async () => {
    signInAs('sahib@shoomla.az');
    renderApp(varietiesPath);
    const select = await screen.findByLabelText(t('registry.sectionSelect'));
    expect(
      [...(select as HTMLSelectElement).options].map((option) => option.value).slice(-10, -4),
    ).toEqual(['products', 'varieties', 'tasks', 'units', 'losses', 'materials']);
  });
});

describe('step 2: list', () => {
  test('V-3, V-4 (Q225 a): columns; the orchard rows with the full name, product, ripen, keep', async () => {
    const { table } = await openVarieties();
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((th) => th.textContent),
    ).toEqual([
      'Sort',
      'Məhsul',
      'Yetişmə',
      'Saxlama (ay)',
      'Rəng',
      'Status',
      t('registry.columns.actions'),
    ]);
    expect((await tableRows()).map((cells) => cells.slice(0, 4))).toEqual(QUBA);
  });

  test('V-9, V-10: the palette cell has 12 swatches titled by hex; the ring is on the current colour, none outside the palette', async () => {
    const { table } = await openVarieties();
    const palette = within(rowOf(table, 'Fuji')).getByRole('group', {
      name: t('registry.catalog.varieties.palette', { name: 'Fuji' }),
    });
    const swatches = within(palette).getAllByRole('button');
    expect(swatches.map((swatch) => swatch.getAttribute('title'))).toEqual(PALETTE);
    expect(within(palette).getByRole('button', { pressed: true })).toHaveAttribute(
      'title',
      '#f59e0b',
    );
    expect(
      within(rowOf(table, 'Golden Delicious')).getByRole('button', { pressed: true }),
    ).toHaveAttribute('title', '#16a34a');
    // Redhaven #e11d48 (P:7950) is not a palette colour: no ring.
    expect(within(rowOf(table, 'Redhaven')).queryByRole('button', { pressed: true })).toBeNull();
  });

  test('V-14, V-17: every row has the switch and the pencil (base rows too: ripen / keep, P:9730)', async () => {
    const { table } = await openVarieties();
    for (const [name] of QUBA) {
      const row = rowOf(table, name!);
      expect(within(row).getByRole('switch')).toBeChecked();
      expect(within(row).getByRole('button', { name: `Redaktə et: ${name!}` })).toBeVisible();
    }
  });

  test('V-14: Şamaxı: the switched-off «Bayanşirə» is dimmed with its switch off', async () => {
    useFarmScopeStore.setState({ selection: 'f2' });
    signInAs('sahib@shoomla.az');
    renderApp(varietiesPath);
    const table = await screen.findByRole('table');
    await waitFor(() => expect(rowOf(table, 'Bayanşirə')).toBeTruthy());
    expect((await tableRows()).map((cells) => cells.slice(0, 4))).toEqual([
      ['Golden Delicious', 'Alma', 'Payız', '6-8'],
      ['Mədrəsə', 'Üzüm', 'Payız', '—'],
      ['Bayanşirə', 'Üzüm', 'Payız', '—'],
    ]);
    expect(within(rowOf(table, 'Bayanşirə')).getByRole('switch')).not.toBeChecked();
    expect(rowOf(table, 'Bayanşirə').className).toContain('opacity');
  });

  test('V-8: search and the column sort run on the cell texts', async () => {
    const { user, table } = await openVarieties();
    await user.type(screen.getByRole('searchbox', { name: t('registry.searchLabel') }), 'yay');
    await waitFor(async () =>
      expect((await tableRows()).map((cells) => cells[0])).toEqual([
        'Gala',
        'Cresthaven',
        'Redhaven',
        'Elegant Lady',
      ]),
    );
    await user.clear(screen.getByRole('searchbox', { name: t('registry.searchLabel') }));
    await user.click(within(table).getByRole('button', { name: 'Məhsul' }));
    await waitFor(async () =>
      expect((await tableRows()).map((cells) => cells[1])).toEqual([
        'Alma',
        'Alma',
        'Alma',
        'Alma',
        'Armud',
        'Nar',
        'Şaftalı',
        'Şaftalı',
        'Şaftalı',
      ]),
    );
  });
});

describe('step 3: roles, «Bütün bağlar», phone', () => {
  test.each(['muhasib@shoomla.az', 'baxis@shoomla.az'])(
    'V-13, B-32 (%s): read role: the fixed columns, «Rəng» empty, status «aktiv», no switch, no pencil, no «+»',
    async (email) => {
      const { table } = await openVarieties(email);
      expect(
        within(table)
          .getAllByRole('columnheader')
          .map((th) => th.textContent),
      ).toEqual(['Sort', 'Məhsul', 'Yetişmə', 'Saxlama (ay)', 'Rəng', 'Status']);
      expect((await tableRows())[1]).toEqual(['Fuji', 'Alma', 'Payız', '7-9', '', 'aktiv']);
      expect(within(table).queryByRole('switch')).toBeNull();
      expect(within(table).queryByRole('button', { name: /Redaktə et/ })).toBeNull();
      expect(within(table).queryByRole('group')).toBeNull();
      expect(screen.queryByRole('button', { name: 'Yeni sort' })).toBeNull();
    },
  );

  test('V-31 (Q227 a, Q200 a): «Bütün bağlar»: rows merged by name, a colour dot, status text, no switch / pencil / «+»', async () => {
    useFarmScopeStore.setState({ selection: 'all' });
    const { table } = await openVarieties('teskilat@shoomla.az');
    expect((await tableRows()).map((cells) => cells.slice(0, 4))).toEqual([
      ['Golden Delicious', 'Alma', 'Payız', '6-8'],
      ['Fuji', 'Alma', 'Payız', '7-9'],
    ]);
    expect(within(rowOf(table, 'Fuji')).getByRole('img', { name: '#f59e0b' })).toBeVisible();
    expect(within(rowOf(table, 'Fuji')).getAllByRole('cell')[5]).toHaveTextContent('aktiv');
    expect(within(table).queryByRole('switch')).toBeNull();
    expect(within(table).queryByRole('group')).toBeNull();
    expect(within(table).queryByRole('button', { name: /Redaktə et/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Yeni sort' })).toBeNull();
  });

  test('V-32 (Q271 a): phone cards: name, «product · ripen · keep» without «—», pill, switch, «Redaktə» on base cards', async () => {
    await openVarieties();
    const cards = within(screen.getByRole('list', { name: t('registry.catalog.cardsLabel') }))
      .getAllByRole('listitem')
      .map((card) => card);
    expect(cards).toHaveLength(9);
    expect(cards[0]).toHaveTextContent('Golden DeliciousAlma · Payız · 6-8Aktiv');
    expect(cards[3]).toHaveTextContent(/^RozblovAlma · PayızAktiv/);
    expect(within(cards[0]!).getByRole('switch')).toBeChecked();
    expect(within(cards[0]!).getByRole('button', { name: t('registry.cardEdit') })).toBeVisible();
    expect(within(cards[0]!).queryByRole('group')).toBeNull();
  });
});
