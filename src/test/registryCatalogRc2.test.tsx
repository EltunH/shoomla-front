// S3 RC2 (audit AR-02 part 1, inventory docs/inventory/drafts/registry-catalog-losses-rc2.md): the «İtki səbəbləri»
// tab on the RC1 catalogue frame: nav and route, the per-orchard list (base rows with a switch and no pencil, user rows
// with both), no detail, roles, phone cards and «Bütün bağlar». Built on the «Tövsiyəm» line of the open owner
// questions Q210 .. Q215 (all a) and the frame answers Q200 a, Q201 a, Q202 a, Q271 a (docs/questions/registry-catalog-rc.md).
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { STAMP } from '@/mocks/fixtures';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

const t = i18n.t.bind(i18n);
const lossesPath = ROUTES.registryTab('losses');
const BASE = [
  'Quruma',
  'Məhsuldar deyil — çıxarıldı',
  'Zərərverici / xəstəlik',
  'Mexaniki zədə',
  'Şaxta / dolu',
];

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
const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => within(tr).queryAllByRole('cell')[0]?.textContent === name) as HTMLElement;

let next = 0;
/** A user reason of one orchard, as the backend stores it (no system key). */
const userLossReason = (farmId: string, name: string, active = true) => ({
  id: `lr-test-${String((next += 1))}`,
  createdAt: STAMP,
  farmId,
  name,
  systemKey: null,
  active,
  updatedAt: STAMP,
});

/** Quba: «Külək» (on) and «Dolu» (off); Şamaxı: «Sel» (its own). */
function seedUserReasons() {
  db.lossReasons = [
    ...db.lossReasons,
    userLossReason('f1', 'Külək'),
    userLossReason('f1', 'Dolu', false),
    userLossReason('f2', 'Sel'),
  ];
}

describe('step 1: nav and route', () => {
  test('I-1: the sub-nav lists «İtki səbəbləri» after «Vahidlər» (P:7138), active on its route', async () => {
    signInAs('sahib@shoomla.az');
    renderApp(lossesPath);
    const nav = await screen.findByRole('navigation', { name: t('shell.mainNav') });
    const links = within(nav)
      .getAllByRole('link')
      .filter((link) => link.getAttribute('href')?.startsWith('/registry/'))
      .map((link) => link.textContent);
    // RC7 «Maliyyə kateqoriyaları» follows, then the Sahib's RS3a «Sistem girişi & Rollar», then RS4a «Tənzimləmələr».
    expect(links.slice(-6, -3)).toEqual(['Materiallar', 'Vahidlər', 'İtki səbəbləri']);
    const link = within(nav).getByRole('link', { name: 'İtki səbəbləri' });
    expect(link).toHaveAttribute('href', lossesPath);
    expect(link).toHaveAttribute('aria-current', 'page');
  });

  test('I-1: the phone «Bölmə» select lists «Vahidlər», «İtki səbəbləri» before «Materiallar» (registryTabs order)', async () => {
    signInAs('sahib@shoomla.az');
    const { user, router } = renderApp(ROUTES.registryTab('units'));
    const select = await screen.findByLabelText(t('registry.sectionSelect'));
    expect(
      [...(select as HTMLSelectElement).options].map((option) => option.value).slice(-7, -4),
    ).toEqual(['units', 'losses', 'materials']);
    await user.selectOptions(select, 'losses');
    await waitFor(() => expect(router.state.location.pathname).toBe(lossesPath));
  });

  test('I-1: /registry/losses opens the tab (no redirect): title, «Reyestr · 5 qeyd», primary «Yeni səbəb»', async () => {
    signInAs('sahib@shoomla.az');
    const { router } = renderApp(lossesPath);
    expect(await screen.findByRole('heading', { name: 'İtki səbəbləri' })).toBeInTheDocument();
    expect(await screen.findByText(t('registry.subtitle', { count: 5 }))).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(lossesPath);
    expect(screen.getByRole('button', { name: 'Yeni səbəb' })).toBeInTheDocument();
    // I-26: no import / export on this tab (P:9410-9424).
    expect(screen.queryByRole('button', { name: t('registry.import') })).toBeNull();
    expect(screen.queryByRole('button', { name: t('registry.export') })).toBeNull();
    // A per-orchard tab with an orchard chosen: no banner.
    expect(screen.queryByText(/Bütün bağlar — yalnız baxış/)).toBeNull();
  });
});

describe('step 2: list', () => {
  test('I-3, I-4, I-5, I-6: columns, the five base rows «baza» with a switch and no pencil, then user rows', async () => {
    seedUserReasons();
    signInAs('sahib@shoomla.az');
    renderApp(lossesPath);
    const table = await screen.findByRole('table');
    await waitFor(async () => expect(await names()).toEqual([...BASE, 'Külək', 'Dolu']));
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((th) => th.textContent),
    ).toEqual(['Səbəb', 'Mənbə', 'Status', t('registry.columns.actions')]);
    const rows = await tableRows();
    expect(rows.map((cells) => cells[1])).toEqual([
      'baza',
      'baza',
      'baza',
      'baza',
      'baza',
      'istifadəçi əlavəsi',
      'istifadəçi əlavəsi',
    ]);
    // Base rows: switch, empty action cell (P:10048-10049).
    expect(within(rowOf(table, 'Quruma')).getByRole('switch')).toBeChecked();
    expect(within(rowOf(table, 'Quruma')).getByRole('switch')).toHaveAttribute(
      'title',
      t('registry.activeHint'),
    );
    expect(within(rowOf(table, 'Quruma')).queryByRole('button', { name: /Redaktə et/ })).toBeNull();
    // A user row: switch + pencil (P:9635).
    expect(within(rowOf(table, 'Külək')).getByRole('switch')).toBeChecked();
    expect(
      within(rowOf(table, 'Külək')).getByRole('button', {
        name: `${t('common.actions.edit')}: Külək`,
      }),
    ).toBeInTheDocument();
    // I-9: a switched-off reason is dimmed with the off title (P:9739, P:10053).
    expect(rowOf(table, 'Dolu')).toHaveClass('opacity-50');
    expect(within(rowOf(table, 'Dolu')).getByRole('switch')).toHaveAttribute(
      'title',
      t('registry.inactiveHint'),
    );
    expect(screen.getByText(t('registry.subtitle', { count: 7 }))).toBeInTheDocument();
  });

  test('I-2: the list is per orchard: Şamaxı shows the base rows and its own reason only', async () => {
    seedUserReasons();
    useFarmScopeStore.setState({ selection: 'f2' });
    signInAs('sahib@shoomla.az');
    renderApp(lossesPath);
    await waitFor(async () => expect(await names()).toEqual([...BASE, 'Sel']));
  });

  test('I-7: no detail: cells are plain text (not a button), a click opens nothing (P:10026)', async () => {
    seedUserReasons();
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(lossesPath);
    const table = await screen.findByRole('table');
    await waitFor(async () => expect(await names()).toContain('Külək'));
    expect(within(table).queryByRole('button', { name: 'Quruma' })).toBeNull();
    const cell = within(rowOf(table, 'Quruma')).getAllByRole('cell')[0]!;
    expect(cell).not.toHaveClass('cursor-pointer');
    expect(cell).not.toHaveClass('font-semibold');
    await user.click(cell);
    await user.click(within(rowOf(table, 'Külək')).getAllByRole('cell')[1]!);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('I-25 (Q271 a): phone cards «name», «Mənbə», pill; a switch on every card, «Redaktə» on user cards only', async () => {
    seedUserReasons();
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(lossesPath);
    const list = await screen.findByRole('list', { name: t('registry.catalog.cardsLabel') });
    await waitFor(() => expect(within(list).getAllByRole('listitem')).toHaveLength(7));
    const cards = within(list).getAllByRole('listitem');
    const [quruma] = cards;
    expect(quruma).toHaveTextContent('Quruma');
    expect(within(quruma!).getByText('baza')).toBeInTheDocument();
    expect(within(quruma!).getByText(t('common.status.active'))).toBeInTheDocument();
    expect(within(quruma!).getByRole('switch')).toBeInTheDocument();
    expect(within(quruma!).queryByRole('button', { name: t('registry.cardEdit') })).toBeNull();
    const kulek = cards[5]!;
    expect(within(kulek).getByText('istifadəçi əlavəsi')).toBeInTheDocument();
    expect(within(kulek).getByRole('button', { name: t('registry.cardEdit') })).toBeInTheDocument();
    expect(cards[6]).toHaveTextContent(t('common.status.inactive'));
    // A card click opens nothing: the name is text, not a button (P:10066-10068).
    expect(within(quruma!).queryByRole('button', { name: /Quruma/ })).toBeNull();
    await user.click(within(quruma!).getByText('Quruma'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('search and sort run on the frame: «basa» 0, «istifadəçi» 2; «Səbəb» asc in az order', async () => {
    seedUserReasons();
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(lossesPath);
    await waitFor(async () => expect(await names()).toHaveLength(7));
    const search = screen.getByRole('searchbox', { name: t('registry.searchLabel') });
    await user.type(search, 'istifadəçi');
    await waitFor(async () => expect(await names()).toEqual(['Külək', 'Dolu']));
    await user.clear(search);
    await user.type(search, 'basa');
    expect(await screen.findByText(t('registry.noMatches'))).toBeInTheDocument();
    await user.clear(search);
    await user.click(screen.getByRole('button', { name: /^Səbəb/ }));
    const asc = [...BASE, 'Külək', 'Dolu'].sort((a, b) => a.localeCompare(b, 'az'));
    await waitFor(async () => expect(await names()).toEqual(asc));
  });

  test('a failed list shows the error with a retry', async () => {
    server.use(
      http.get(`${env.apiBaseUrl}/v1/loss-reasons`, () =>
        HttpResponse.json({ error: { code: 'UNAVAILABLE', message: 'down' } }, { status: 503 }),
      ),
    );
    signInAs('sahib@shoomla.az');
    renderApp(lossesPath);
    expect(
      await screen.findByRole('button', { name: t('common.actions.retry') }),
    ).toBeInTheDocument();
  });
});

describe('step 3: roles and «Bütün bağlar»', () => {
  test('I-24 (Q201 a): the Accountant and the Viewer read «Səbəb · Mənbə»: no switch, no pencil, no primary, banner', async () => {
    for (const email of ['muhasib@shoomla.az', 'baxis@shoomla.az']) {
      signInAs(email);
      renderApp(lossesPath);
      const table = await screen.findByRole('table');
      await waitFor(async () => expect(await names()).toEqual(BASE));
      expect(
        within(table)
          .getAllByRole('columnheader')
          .map((th) => th.textContent),
      ).toEqual(['Səbəb', 'Mənbə']);
      expect(screen.queryByRole('switch')).toBeNull();
      expect(screen.queryByRole('button', { name: 'Yeni səbəb' })).toBeNull();
      expect(screen.getByText(t('common.readOnlyRole'))).toBeInTheDocument();
      cleanup();
    }
  });

  test('I-20, I-21, I-22 (Q200 a, Q210 a): «Bütün bağlar» merges the orchards by name, view only, status as text', async () => {
    db.lossReasons = [
      ...db.lossReasons.map((row) =>
        // «Mexaniki zədə» off in both orchards → «deaktiv»; «Quruma» off in Quba only → still «aktiv» in the merge.
        // BW8b2: system rows by their backend key (the stored name is English).
        row.systemKey === 'MECHANICAL_DAMAGE' ||
        (row.systemKey === 'DRIED_OUT' && row.farmId === 'f1')
          ? { ...row, active: false }
          : row,
      ),
      userLossReason('f1', 'Dolu test'),
      userLossReason('f2', 'Şamaxı səbəbi'),
      userLossReason('f2', 'Dolu test'),
    ];
    useFarmScopeStore.setState({ selection: 'all' });
    signInAs('sahib@shoomla.az');
    renderApp(lossesPath);
    const table = await screen.findByRole('table');
    await waitFor(async () =>
      expect(await names()).toEqual([...BASE, 'Dolu test', 'Şamaxı səbəbi']),
    );
    expect(screen.getByText(t('registry.subtitle', { count: 7 }))).toBeInTheDocument();
    expect(screen.getByText(/Bütün bağlar — yalnız baxış/)).toBeInTheDocument();
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((th) => th.textContent),
    ).toEqual(['Səbəb', 'Mənbə', 'Status']);
    const rows = await tableRows();
    expect(rows.map((cells) => cells[2])).toEqual([
      'aktiv',
      'aktiv',
      'aktiv',
      'deaktiv',
      'aktiv',
      'aktiv',
      'aktiv',
    ]);
    expect(rows[5]?.[1]).toBe('istifadəçi əlavəsi');
    expect(screen.queryByRole('switch')).toBeNull();
    expect(within(table).queryByRole('button', { name: /Redaktə et/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Yeni səbəb' })).toBeNull();
  });
});
