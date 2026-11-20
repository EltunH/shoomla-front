// S3 RP3 (audit AR-03, inventory docs/inventory/drafts/registry-allfarms-rp3.md): with «Bütün bağlar» the party lists
// merge every orchard of the user, read only, rows «{name} · {orchard}» (P:9627, P:9792-9803, P:2682-2687, owner OQ-2 c);
// the backend list without `farmId` (AN-5).
import { act, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

const t = i18n.t.bind(i18n);
const rowNames = (table: HTMLElement) =>
  within(table)
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0]?.textContent);
// The Callout's box and its text wrapper both carry the text: the first is the box.
const banner = async () =>
  (
    await screen.findAllByText(
      (_, node) =>
        node?.tagName === 'DIV' &&
        node.textContent === t('registry.allFarmsBanner').replace(/<\/?strong>/g, ''),
    )
  )[0];

beforeEach(() => {
  useFarmScopeStore.setState({ selection: 'all' });
});

test('I-2, I-5, I-6, I-12: the merged list: banner, «{name} · {orchard}» rows, no status or action column, no create', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(ROUTES.registryTab('customers'));
  expect(await banner()).toBeInTheDocument();
  const table = await screen.findByRole('table');
  await waitFor(() =>
    // By name across orchards, as the backend lists them (owner Q507 a, BW8c1).
    expect(rowNames(table)).toEqual([
      'Aaf Meyvə MMC · Quba Bağı',
      'Araz Market ASC · Quba Bağı',
      'Bakı Marketləri ASC · Quba Bağı',
      'Bakı Marketləri ASC · Şamaxı Bağı',
      'Fermer Kooperativi · Quba Bağı',
      'Gənclik Şərab MMC · Şamaxı Bağı',
      'Şərab Zavodu №2 · Şamaxı Bağı',
    ]),
  );
  expect(within(table).queryByText(t('registry.columns.status'))).toBeNull();
  expect(within(table).queryByRole('switch')).toBeNull();
  expect(screen.queryByRole('button', { name: t('registry.form.newTitle.CUSTOMER') })).toBeNull();
  // The old notice «Bütün bağlar seçilib. Tərəflər bağa məxsusdur — …» is gone.
  expect(screen.queryByText(/Bütün bağlar seçilib/)).toBeNull();
});

test('I-8, I-18: the same name on two orchards: two rows, each with its own balance', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(ROUTES.registryTab('customers'));
  const table = await screen.findByRole('table');
  const row = async (name: string) =>
    (await within(table).findByRole('button', { name })).closest('tr') as HTMLElement;
  expect(await row('Bakı Marketləri ASC · Şamaxı Bağı')).toHaveTextContent(
    t('registry.balance.none'),
  );
  expect(await row('Bakı Marketləri ASC · Quba Bağı')).not.toHaveTextContent(
    t('registry.balance.none'),
  );
});

test('I-3: the search also matches the orchard name', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(ROUTES.registryTab('customers'));
  await screen.findByRole('table');
  await user.type(screen.getByRole('searchbox', { name: t('registry.searchLabel') }), 'Şamaxı');
  await waitFor(() =>
    expect(rowNames(screen.getByRole('table'))).toEqual([
      'Bakı Marketləri ASC · Şamaxı Bağı',
      'Gənclik Şərab MMC · Şamaxı Bağı',
      'Şərab Zavodu №2 · Şamaxı Bağı',
    ]),
  );
});

test('I-10: a row opens the detail with its orchard and no buttons', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(ROUTES.registryTab('customers'));
  const table = await screen.findByRole('table');
  await user.click(
    await within(table).findByRole('button', { name: 'Bakı Marketləri ASC · Şamaxı Bağı' }),
  );
  const dialog = await screen.findByRole('dialog', { name: 'Bakı Marketləri ASC' });
  expect(dialog).toHaveTextContent(t('registry.detail.farmNote', { farm: 'Şamaxı Bağı' }));
  expect(within(dialog).queryByRole('button', { name: t('common.actions.edit') })).toBeNull();
  expect(within(dialog).queryByRole('button', { name: t('common.actions.delete') })).toBeNull();
});

test('I-9: an inactive party is not dimmed in «Bütün bağlar»', async () => {
  db.parties = db.parties.map((party) =>
    party.id === 'pty-c-06' ? { ...party, active: false } : party,
  );
  signInAs('sahib@shoomla.az');
  renderApp(ROUTES.registryTab('customers'));
  const table = await screen.findByRole('table');
  const row = (
    await within(table).findByRole('button', { name: 'Araz Market ASC · Quba Bağı' })
  ).closest('tr');
  expect(row).not.toHaveClass('opacity-50');
});

test('I-16: back to one orchard: its list with status and actions', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(ROUTES.registryTab('customers'));
  await screen.findByRole('button', { name: 'Bakı Marketləri ASC · Quba Bağı' });
  act(() => {
    useFarmScopeStore.setState({ selection: 'f1' });
  });
  // The list refetches under the orchard's key: read the new table, not the old one.
  await waitFor(() =>
    expect(
      within(screen.getByRole('table')).getByRole('button', { name: 'Bakı Marketləri ASC' }),
    ).toBeInTheDocument(),
  );
  expect(within(screen.getByRole('table')).getAllByRole('switch').length).toBeGreaterThan(0);
});

test('I-17, I-20: teskilat@ sees only its own orchards (none of Quba / Şamaxı): the empty state', async () => {
  signInAs('teskilat@shoomla.az');
  renderApp(ROUTES.registryTab('customers'));
  expect(await screen.findByText(t('registry.empty'))).toBeInTheDocument();
  expect(screen.queryByText(/Quba Bağı/)).toBeNull();
});

test('I-15: a Viewer gets the list and both banners', async () => {
  signInAs('baxis@shoomla.az');
  renderApp(ROUTES.registryTab('customers'));
  expect(await banner()).toBeInTheDocument();
  expect(screen.getByText(t('common.readOnlyRole'))).toBeInTheDocument();
  expect(
    await within(await screen.findByRole('table')).findByRole('button', {
      name: 'Gənclik Şərab MMC · Şamaxı Bağı',
    }),
  ).toBeInTheDocument();
});

test('I-2: the banner box is the prototype frame: 12px text, #eef2f6 border (P:2683-2686; gate G-13)', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(ROUTES.registryTab('customers'));
  expect(await banner()).toHaveClass('text-label', 'border-[#eef2f6]');
});
