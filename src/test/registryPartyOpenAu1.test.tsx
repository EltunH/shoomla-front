// Group AU, slice AU1 (audit AR-07, AR-08; inventory docs/inventory/drafts/registry-party-open-au1.md O-1 .. O-12,
// B-1 .. B-13): on the desktop table every text cell opens the party detail, the phone link dials and stops the click,
// the balance, status and action cells do not open it (P:9789-9806, P:9783-9788); on the phone card a click anywhere
// opens it, «Redaktə» and the active switch do not (P:2833, P:10068). The name stays the keyboard button.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

const t = i18n.t.bind(i18n);
type Tab = 'customers' | 'suppliers' | 'landowners';

async function openList(tab: Tab, email = 'sahib@shoomla.az', name = 'Bakı Marketləri ASC') {
  signInAs(email);
  const rendered = renderApp(ROUTES.registryTab(tab));
  const table = await screen.findByRole('table');
  await within(table).findByRole('button', { name });
  return { ...rendered, table };
}

const rowOf = (table: HTMLElement, name: string) =>
  within(table).getByRole('button', { name }).closest('tr')!;
/** The phone card of a party: the `li` around its name (both layouts render in jsdom; CSS hides one). */
const cardOf = (name: string) =>
  screen
    .getAllByRole('button', { name: new RegExp(`^${name}`) })
    .map((button) => button.closest('li'))
    .find(Boolean)!;
const detail = (name: string) => screen.queryByRole('dialog', { name });
async function expectOpensAndClose(
  user: ReturnType<typeof renderApp>['user'],
  target: Element,
  name: string,
) {
  await user.click(target);
  const dialog = await screen.findByRole('dialog', { name });
  await user.click(within(dialog).getAllByRole('button', { name: t('common.actions.close') })[0]!);
  await waitFor(() => expect(detail(name)).not.toBeInTheDocument());
}

test('B-1 .. B-4 (O-1 .. O-4): the Ad, Növ, Telefon (off the link), Ünvan, VÖEN and Qeyd cells open the detail', async () => {
  const { user, table } = await openList('customers');
  const cells = [...rowOf(table, 'Bakı Marketləri ASC').querySelectorAll('td')];
  // Customer columns: Ad, Növ, Telefon, Ünvan, VÖEN, Qeyd, Balans, Status, actions.
  for (const index of [0, 1, 2, 3, 4, 5]) {
    await expectOpensAndClose(user, cells[index]!, 'Bakı Marketləri ASC');
  }
});

test('B-3 (O-3): the phone link keeps `tel:` and does not open the detail', async () => {
  const { table } = await openList('customers');
  const link = within(rowOf(table, 'Bakı Marketləri ASC')).getByRole('link', {
    name: '+994 12 555 10 20',
  });
  expect(link).toHaveAttribute('href', expect.stringMatching(/^tel:/));
  // jsdom cannot dial: the browser default is held, the React click still runs.
  link.addEventListener('click', (event) => event.preventDefault());
  fireEvent.click(link);
  await new Promise((resolve) => setTimeout(resolve, 200));
  expect(detail('Bakı Marketləri ASC')).not.toBeInTheDocument();
});

test('B-5 B-6 (O-5, O-6): the balance, status and action cells do not open the detail', async () => {
  const { user, table } = await openList('customers');
  const cells = [...rowOf(table, 'Bakı Marketləri ASC').querySelectorAll('td')];
  for (const index of [6, 7, 8]) await user.click(cells[index]!);
  await new Promise((resolve) => setTimeout(resolve, 200));
  expect(detail('Bakı Marketləri ASC')).not.toBeInTheDocument();
});

test('O-7: the six text cells show the pointer, the balance, status and action cells do not', async () => {
  const { table } = await openList('customers');
  const cells = [...rowOf(table, 'Bakı Marketləri ASC').querySelectorAll('td')];
  expect(cells.slice(0, 6).every((cell) => cell.classList.contains('cursor-pointer'))).toBe(true);
  expect(cells.slice(6).some((cell) => cell.classList.contains('cursor-pointer'))).toBe(false);
});

test('B-13: a double click on a cell opens one detail', async () => {
  const { table } = await openList('customers');
  // Two clicks without a pointerdown in between: jsdom has no overlay, so `user.dblClick` would press on the cell
  // under the open modal and close it (a browser presses on the overlay: live au1-app-1280 «T double click»).
  const cell = rowOf(table, 'Bakı Marketləri ASC').querySelectorAll('td')[3]!;
  fireEvent.click(cell);
  fireEvent.click(cell);
  expect(await screen.findByRole('dialog', { name: 'Bakı Marketləri ASC' })).toBeInTheDocument();
  expect(screen.getAllByRole('dialog')).toHaveLength(1);
});

test('B-8 (O-8): the phone card opens the detail from the balance, the status pill and the card body', async () => {
  const { user } = await openList('customers');
  const card = cardOf('Bakı Marketləri ASC');
  await expectOpensAndClose(user, within(card).getByText('12 400 ₼'), 'Bakı Marketləri ASC');
  await expectOpensAndClose(
    user,
    within(card).getByText(t('common.status.active')),
    'Bakı Marketləri ASC',
  );
  await expectOpensAndClose(user, card, 'Bakı Marketləri ASC');
});

test('B-9, O-10: «Redaktə» opens the edit form only; the switch opens its confirm only', async () => {
  const { user } = await openList('customers');
  const card = cardOf('Bakı Marketləri ASC');
  await user.click(within(card).getByRole('button', { name: t('registry.cardEdit') }));
  expect(
    await screen.findByRole('dialog', { name: /Bakı Marketləri ASC|Redaktə/ }),
  ).toBeInTheDocument();
  expect(screen.getAllByRole('dialog')).toHaveLength(1);
  expect(within(screen.getByRole('dialog')).queryByText(t('registry.related.title'))).toBeNull();
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  await user.click(within(card).getByRole('switch'));
  const confirm = await screen.findByRole('dialog', {
    name: t('registry.deactivate.title', { name: 'Bakı Marketləri ASC' }),
  });
  // A click inside the confirm (rendered from the card) does not reach the card either.
  await user.click(within(confirm).getByRole('button', { name: t('common.actions.cancel') }));
  await new Promise((resolve) => setTimeout(resolve, 200));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('B-10 (O-11): Torpaq sahibləri, a cell and the card open the landowner detail', async () => {
  const { user, table } = await openList('landowners', 'sahib@shoomla.az', 'Quba Bələdiyyəsi');
  const cells = [...rowOf(table, 'Quba Bələdiyyəsi').querySelectorAll('td')];
  // Landowner columns: Ad, Telefon, Ünvan, VÖEN, Qeyd, Balans, ...: the Ünvan cell.
  await expectOpensAndClose(user, cells[2]!, 'Quba Bələdiyyəsi');
  await expectOpensAndClose(user, cardOf('Quba Bələdiyyəsi'), 'Quba Bələdiyyəsi');
});

// The app's read-only role is the Viewer: the Mühasib writes parties here (`registry/permissions.ts:6`, G-17).
test('B-11 (O-12): the Viewer (read only) opens the detail from a cell and the card', async () => {
  const { user, table } = await openList('customers', 'baxis@shoomla.az');
  const cells = [...rowOf(table, 'Bakı Marketləri ASC').querySelectorAll('td')];
  await expectOpensAndClose(user, cells[4]!, 'Bakı Marketləri ASC');
  await expectOpensAndClose(user, cardOf('Bakı Marketləri ASC'), 'Bakı Marketləri ASC');
});

test('O-12: «Bütün bağlar» opens the detail from a cell', async () => {
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(ROUTES.registryTab('suppliers'));
  const table = await screen.findByRole('table');
  const name = await waitFor(() => table.querySelector<HTMLButtonElement>('tbody tr td button')!);
  // The «Bütün bağlar» name carries « · {bağ}»; the dialog is named by the party alone.
  const party = name.textContent.split(' · ')[0]!;
  // The Ünvan cell of the first supplier row.
  await user.click(name.closest('tr')!.querySelectorAll('td')[3]!);
  expect(await screen.findByRole('dialog', { name: party })).toBeInTheDocument();
});
