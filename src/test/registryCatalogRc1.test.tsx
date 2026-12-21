// S3 RC1 (audit AR-02 part 1, inventory docs/inventory/drafts/registry-catalog-frame-units-rc1.md): the catalogue
// frame of the Registry (sub-nav group «Kataloq», phone «Bölmə», tab route, list with search / sort / status switch /
// pencil / phone cards, roles, «Bütün bağlar») and the «Vahidlər» tab. Built on the «Tövsiyəm» line of the open owner
// questions Q198 .. Q209 (docs/questions/registry-catalog-rc.md); Q204 (unit pickers) is deferred.
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

const t = i18n.t.bind(i18n);
const unitsPath = ROUTES.registryTab('units');

/** The text of every cell of every body row of the units table. */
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
const names = async () => (await tableRows()).map((cells) => cells[0]);
// One unit catalogue (owner Q204 a): the backend's system rows by their labels (Q449 a, long names Q346 b) in the map
// order («dəst» last, OA9, Q496 a), then the user rows by creation (src/mocks/units.ts).
const SEED_NAMES = [
  'Ədəd',
  'metr',
  'Kiloqram',
  'litr',
  'cərgə',
  'Hektar',
  'Ton',
  'Manat',
  'dəst',
  'test',
  'QA-Qutu',
  'QA-S Ağac',
  'QA-S Yeşik',
  'cüt',
  'Bağlama',
];

describe('step 1: nav and route', () => {
  test('I-1, I-2: the sub-nav has the «Kataloq» head with «Vahidlər» under «Tərəflər» (Q198 a: built tabs only)', async () => {
    signInAs('sahib@shoomla.az');
    renderApp(unitsPath);
    const nav = await screen.findByRole('navigation', { name: t('shell.mainNav') });
    const head = within(nav).getByText(t('registry.groups.catalog'));
    expect(head).toBeInTheDocument();
    const link = within(nav).getByRole('link', { name: t('registry.catalog.tabs.units') });
    expect(link).toHaveAttribute('href', unitsPath);
    // Active item of the open tab (P:8614).
    expect(link).toHaveAttribute('aria-current', 'page');
    // Part 2 heads are listed as they are built (Q198 a): «Sistem» since RS3a, «Tənzimləmələr» since RS4a.
    // One «Sistem» head: the sidebar group (owner 2026-12-20); this sub-nav's own head (P:8613) reads
    // «Giriş və tənzimləmə» since owner Q751 c (2026-12-21).
    expect(within(nav).getAllByText('Sistem')).toHaveLength(1);
    expect(within(nav).getByText('Giriş və tənzimləmə')).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'Tənzimləmələr' })).toBeInTheDocument();
  });

  test('I-4: the phone «Bölmə» select lists the parties, then the built catalogue tabs (registryTabs order, Q199 a)', async () => {
    signInAs('sahib@shoomla.az');
    const { user, router } = renderApp(ROUTES.registryTab('customers'));
    const select = await screen.findByLabelText(t('registry.sectionSelect'));
    expect([...(select as HTMLSelectElement).options].map((option) => option.value)).toEqual([
      'customers',
      'suppliers',
      'landowners',
      // S3 RS1a: «İşçilər» after the parties (P:7137).
      'staff',
      'products',
      'varieties',
      'tasks',
      'units',
      'losses',
      'materials',
      'workers',
      'categories',
      // S3 RS3a: the Sahib's «Sistem girişi & Rollar» last (P:7137, owner Q322 a).
      'users',
      // S3 RS4a: «Tənzimləmələr» for every Registry reader (owner Q340 b).
      'config',
    ]);
    await user.selectOptions(select, 'units');
    await waitFor(() => expect(router.state.location.pathname).toBe(unitsPath));
    expect(
      await screen.findByRole('heading', { name: t('registry.catalog.tabs.units') }),
    ).toBeInTheDocument();
  });

  test('I-5, I-6: /registry/units opens the units tab (no redirect), subtitle «Reyestr · N qeyd»', async () => {
    signInAs('sahib@shoomla.az');
    const { router } = renderApp(unitsPath);
    expect(await screen.findByRole('heading', { name: 'Vahidlər' })).toBeInTheDocument();
    expect(
      await screen.findByText(t('registry.subtitle', { count: SEED_NAMES.length })),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(unitsPath);
  });

  test('I-38: the Aqronom and the Operator have no Reyestr nav (P:7864-7869)', async () => {
    for (const email of ['aqronom@shoomla.az', 'operator@shoomla.az']) {
      signInAs(email);
      renderApp(ROUTES.registryTab('customers'));
      const nav = await screen.findByRole('navigation', { name: t('shell.mainNav') });
      expect(within(nav).queryByText(t('registry.catalog.tabs.units'))).toBeNull();
      cleanup();
    }
  });
});

describe('step 2: list', () => {
  test('I-43, I-44, I-45: columns, base rows without switch / pencil, user rows with both (Sahib)', async () => {
    signInAs('sahib@shoomla.az');
    renderApp(unitsPath);
    const table = await screen.findByRole('table');
    await waitFor(async () => expect(await names()).toEqual(SEED_NAMES));
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((th) => th.textContent),
    ).toEqual(['Vahid', 'Tip', 'Qısaltma', 'Status', t('registry.columns.actions')]);
    const rows = await tableRows();
    expect(rows[0]?.slice(0, 3)).toEqual(['Ədəd', 'Say', 'əd']);
    expect(rows[1]?.slice(0, 3)).toEqual(['metr', '—', 'metr']);
    expect(rows[7]?.slice(0, 3)).toEqual(['Manat', 'Pul', '₼']);
    expect(rows[9]?.slice(0, 3)).toEqual(['test', 'İstifadəçi əlavəsi', 'tst']);
    const row = (name: string) =>
      within(table)
        .getAllByRole('row')
        .find((tr) => within(tr).queryAllByRole('cell')[0]?.textContent === name)!;
    expect(within(row('Kiloqram')).queryByRole('switch')).toBeNull();
    expect(within(row('Kiloqram')).queryByRole('button', { name: /Redaktə et/ })).toBeNull();
    expect(within(row('test')).getByRole('switch')).toBeChecked();
    expect(within(row('test')).getByRole('switch')).toHaveAttribute(
      'title',
      t('registry.activeHint'),
    );
    expect(
      within(row('test')).getByRole('button', { name: `${t('common.actions.edit')}: test` }),
    ).toBeInTheDocument();
    // The switched-off seed unit is dimmed (P:10053).
    expect(row('Bağlama')).toHaveClass('opacity-50');
    expect(within(row('Bağlama')).getByRole('switch')).toHaveAttribute(
      'title',
      t('registry.inactiveHint'),
    );
    // Header primary «Yeni vahid» (P:16758), no import / export on units (I-9).
    expect(screen.getByRole('button', { name: 'Yeni vahid' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: t('registry.import') })).toBeNull();
    expect(screen.queryByRole('button', { name: t('registry.export') })).toBeNull();
    // No banner on units (organisation-wide list) and no read-only banner for Sahib.
    expect(screen.queryByText(t('common.readOnlyRole'))).toBeNull();
  });

  test('I-24, I-61: phone cards: name, sub line, pill; «Redaktə» only on a user row', async () => {
    signInAs('sahib@shoomla.az');
    renderApp(unitsPath);
    const list = await screen.findByRole('list', { name: t('registry.catalog.cardsLabel') });
    const cards = within(list).getAllByRole('listitem');
    expect(cards).toHaveLength(SEED_NAMES.length);
    const [kg, testCard] = [cards[2], cards[9]];
    expect(kg).toHaveTextContent('Kiloqram');
    expect(kg).toHaveTextContent('Çəki · kq');
    expect(within(kg!).getByText(t('common.status.active'))).toBeInTheDocument();
    expect(within(kg!).queryByRole('button', { name: t('registry.cardEdit') })).toBeNull();
    expect(within(testCard!).getByText('İstifadəçi əlavəsi · tst')).toBeInTheDocument();
    expect(
      within(testCard!).getByRole('button', { name: t('registry.cardEdit') }),
    ).toBeInTheDocument();
    expect(cards.at(-1)).toHaveTextContent(t('common.status.inactive'));
  });

  test('I-12, I-13, I-6: search by the prototype rule over the shown cells; the subtitle keeps the total', async () => {
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(unitsPath);
    await screen.findByRole('table');
    const search = screen.getByRole('searchbox', { name: t('registry.searchLabel') });
    const cases: [string, number][] = [
      ['kq', 1],
      ['KQ', 1],
      ['Kq', 1],
      ['çəki', 2],
      // No İ/I folding (P:17104): «ÇƏKİ» lower-cases to «çəki̇».
      ['ÇƏKİ', 0],
      // OA9 (owner Q496 a): «dəst» is a system unit, so six user rows read «İstifadəçi əlavəsi».
      ['İstifadəçi', 6],
      ['tst', 1],
      [' test ', 1],
      ['   ', SEED_NAMES.length],
    ];
    for (const [query, count] of cases) {
      await user.clear(search);
      await user.type(search, query);
      if (count === 0) {
        expect(await screen.findByText(t('registry.noMatches'))).toBeInTheDocument();
      } else {
        await waitFor(async () => expect(await names()).toHaveLength(count));
      }
      expect(
        screen.getByText(t('registry.subtitle', { count: SEED_NAMES.length })),
      ).toBeInTheDocument();
    }
  });

  test('I-12: «Təmizlə» shows only for a query with text (spaces only: none, P:2831) and empties it', async () => {
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(unitsPath);
    await screen.findByRole('table');
    const search = screen.getByRole('searchbox', { name: t('registry.searchLabel') });
    await user.type(search, '   ');
    expect(screen.queryByRole('button', { name: t('common.actions.clear') })).toBeNull();
    await user.type(search, 'kilo');
    await user.click(screen.getByRole('button', { name: t('common.actions.clear') }));
    expect(search).toHaveValue('');
    await waitFor(async () => expect(await names()).toHaveLength(SEED_NAMES.length));
  });

  test('I-16: sort asc → desc → off on «Vahid» (az collation), «Status» compares as empty', async () => {
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(unitsPath);
    await screen.findByRole('table');
    const header = (label: string) => screen.getByRole('button', { name: new RegExp(`^${label}`) });
    await user.click(header('Vahid'));
    const asc = [...SEED_NAMES].sort((a, b) => a.localeCompare(b, 'az'));
    await waitFor(async () => expect(await names()).toEqual(asc));
    expect(header('Vahid')).toHaveTextContent('Vahid ↑');
    await user.click(header('Vahid'));
    await waitFor(async () => expect(await names()).toEqual([...asc].reverse()));
    await user.click(header('Vahid'));
    await waitFor(async () => expect(await names()).toEqual(SEED_NAMES));
    await user.click(header('Status'));
    await waitFor(async () => expect(await names()).toEqual(SEED_NAMES));
  });

  test('a failed list shows the error with a retry', async () => {
    server.use(
      http.get(`${env.apiBaseUrl}/v1/units`, () =>
        HttpResponse.json({ error: { code: 'UNAVAILABLE', message: 'down' } }, { status: 503 }),
      ),
    );
    signInAs('sahib@shoomla.az');
    renderApp(unitsPath);
    expect(
      await screen.findByRole('button', { name: t('common.actions.retry') }),
    ).toBeInTheDocument();
  });
});

describe('step 5: roles and «Bütün bağlar»', () => {
  test('I-18, I-38, I-10 (Q201 a): the Accountant and the Viewer read: three columns, no switch, no primary, banner', async () => {
    for (const email of ['muhasib@shoomla.az', 'baxis@shoomla.az']) {
      signInAs(email);
      renderApp(unitsPath);
      const table = await screen.findByRole('table');
      await waitFor(async () => expect(await names()).toHaveLength(SEED_NAMES.length));
      expect(
        within(table)
          .getAllByRole('columnheader')
          .map((th) => th.textContent),
      ).toEqual(['Vahid', 'Tip', 'Qısaltma']);
      expect(within(table).queryByRole('switch')).toBeNull();
      expect(screen.queryByRole('button', { name: 'Yeni vahid' })).toBeNull();
      expect(screen.queryByRole('button', { name: t('registry.cardEdit') })).toBeNull();
      expect(screen.getByText(t('common.readOnlyRole'))).toBeInTheDocument();
      cleanup();
    }
  });

  test('I-39, I-60, I-42 (Q200 a): «Bütün bağlar» is view only on units too: the same rows, status as text, no banner', async () => {
    useFarmScopeStore.setState({ selection: 'all' });
    signInAs('teskilat@shoomla.az');
    const { user } = renderApp(unitsPath);
    const table = await screen.findByRole('table');
    await waitFor(async () => expect(await names()).toEqual(SEED_NAMES));
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((th) => th.textContent),
    ).toEqual(['Vahid', 'Tip', 'Qısaltma', 'Status']);
    expect(within(table).queryByRole('switch')).toBeNull();
    const rows = await tableRows();
    expect(rows[0]?.[3]).toBe('');
    expect(rows[9]?.[3]).toBe(t('registry.catalog.statusText.active'));
    expect(rows.at(-1)?.[3]).toBe(t('registry.catalog.statusText.inactive'));
    expect(screen.queryByRole('button', { name: 'Yeni vahid' })).toBeNull();
    expect(screen.queryByText(/Bütün bağlar — yalnız baxış/)).toBeNull();
    // The detail opens without buttons.
    await user.click(within(table).getByRole('button', { name: 'test' }));
    const dialog = await screen.findByRole('dialog', { name: 'test' });
    expect(within(dialog).queryByRole('button', { name: t('common.actions.edit') })).toBeNull();
  });
});
