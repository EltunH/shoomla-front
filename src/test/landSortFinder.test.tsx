import { act, screen, waitFor, within } from '@testing-library/react';
import { delay, http } from 'msw';
import i18n from 'i18next';
import { useSessionStore } from '@/features/auth';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { landKeys } from '@/features/land';
import { useSortFinderStore } from '@/features/land/store/useSortFinderStore';
import { db } from '@/mocks/db';
import { apiError } from '@/mocks/respond';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// S3 B14a (docs/inventory/land-sort-finder.md): the sort finder «Filtr» on the land list of one orchard. Every chip
// and hit is the backend's answer (AN-19, mocked); the app formats the row runs.
const t = i18n.t.bind(i18n);
const FINDER = `${env.apiBaseUrl}/v1/parcels/variety-finder`;

const open = (login = 'sahib@shoomla.az', selection = 'f1') => {
  useFarmScopeStore.setState({ selection });
  signInAs(login);
  return renderApp(MODULE_PATHS.orchards);
};
const filtr = (name: string | RegExp = 'Filtr') => screen.findByRole('button', { name });
const panel = () => screen.findByRole('region', { name: 'Sort tapıcı' });
const chips = (root: HTMLElement) =>
  within(root)
    .queryAllByRole('button')
    .filter((button) => button.hasAttribute('aria-pressed'));
const chipNames = (root: HTMLElement) => chips(root).map((chip) => chip.textContent);
const pressed = (root: HTMLElement) =>
  chips(root)
    .filter((chip) => chip.getAttribute('aria-pressed') === 'true')
    .map((chip) => chip.textContent);
const chip = (root: HTMLElement, name: string) => within(root).findByRole('button', { name });
const hits = (root: HTMLElement) =>
  within(root)
    .queryAllByRole('listitem')
    .map((item) => [...item.querySelectorAll('span')].map((part) => part.textContent).join(' | '));
/** Opens the list and the panel, and waits for the chips. */
async function openPanel(login?: string, selection?: string) {
  const view = open(login, selection);
  await view.user.click(await filtr());
  const root = await panel();
  return { ...view, root };
}

test('B-1: «Filtr» is a live button with no «Tezliklə», and no panel until it is clicked', async () => {
  open();
  const button = await filtr();
  expect(button).toBeEnabled();
  expect(button).toHaveAttribute('aria-expanded', 'false');
  expect(button.closest('[title]')).toBeNull();
  await screen.findByRole('table');
  expect(screen.queryByRole('region', { name: 'Sort tapıcı' })).not.toBeInTheDocument();
});

test('B-2: a click opens the panel above the KPI row with the orchard’s sorts, none picked', async () => {
  const { root } = await openPanel();
  await chip(root, 'Golden');
  expect(chipNames(root)).toEqual(['Golden', 'Fuji', 'Rozblov', 'Gala', 'Cresthaven', 'Redhaven']);
  expect(pressed(root)).toEqual([]);
  expect(within(root).getByText('— sort seçin: hansı kvartal, hansı cərgələr')).toBeVisible();
  expect((await chip(root, 'Fuji')).firstElementChild).toHaveStyle({
    backgroundColor: 'rgb(245, 158, 11)',
  });
  expect(within(root).queryByRole('list')).not.toBeInTheDocument();
  expect(within(root).queryByText('Bu sort seçilmiş bağda tapılmadı.')).not.toBeInTheDocument();
  const button = await filtr();
  expect(button).toHaveAttribute('aria-expanded', 'true');
  expect(button).toHaveAttribute('aria-controls', root.id);
  // Under the terminology row, before the KPI row (P:504 before P:524).
  const kpi = await screen.findByTestId('tenure-own');
  expect(root.compareDocumentPosition(kpi) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  const term = screen.getByText(t('land.terminology'));
  expect(term.compareDocumentPosition(root) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

test('B-3, B-25, B-27: a picked sort names the button and lists its kvartals and live rows; the ledger stays', async () => {
  const { user, root } = await openPanel();
  const table = await screen.findByRole('table');
  const before = table.innerHTML;
  await user.click(await chip(root, 'Fuji'));
  expect(pressed(root)).toEqual(['Fuji']);
  expect(await filtr('Filtr: Fuji')).toHaveAttribute('aria-expanded', 'true');
  await within(root).findByRole('list');
  // Rows 60-61 of «1-ci kvartal» lost every Fuji tree (seed loss ls-e2-1): out (Q112 default a).
  expect(hits(root)).toEqual([
    'Alma bağı · 1-ci kvartal | cərgə 62–75 · 14 cərgə',
    'Alma bağı · 3-cü kvartal | cərgə 30–44 · 15 cərgə',
  ]);
  expect(table.innerHTML).toBe(before);
});

test('B-3: runs of rows are joined with «, » and a single row stands alone', async () => {
  const { user, root } = await openPanel();
  await user.click(await chip(root, 'Rozblov'));
  await within(root).findByRole('list');
  // Row 10 lost 20 trees (seed loss ls-e3-1), not all of them: it stays.
  expect(hits(root)).toEqual(['Alma bağı · 1-ci kvartal | cərgə 10, 20, 30, 40 · 4 cərgə']);
});

test('B-4: the same chip again unpicks it', async () => {
  const { user, root } = await openPanel();
  await user.click(await chip(root, 'Fuji'));
  await within(root).findByRole('list');
  await user.click(await chip(root, 'Fuji'));
  expect(pressed(root)).toEqual([]);
  expect(within(root).queryByRole('list')).not.toBeInTheDocument();
  expect(await filtr()).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Filtr: Fuji' })).not.toBeInTheDocument();
});

test('B-5: a double click on a chip picks and unpicks it', async () => {
  const { user, root } = await openPanel();
  await user.dblClick(await chip(root, 'Gala'));
  expect(pressed(root)).toEqual([]);
  expect(await filtr()).toBeInTheDocument();
  expect(within(root).queryByRole('list')).not.toBeInTheDocument();
});

test('B-6: another chip replaces the pick, and a slow first answer never shows under it', async () => {
  server.use(
    http.get(FINDER, async ({ request }) => {
      // Only the «Fuji» read is slow; the rest falls through to the mock.
      if (new URL(request.url).searchParams.get('variety') === 'Fuji') await delay(300);
      return undefined;
    }),
  );
  const { user, root } = await openPanel();
  await user.click(await chip(root, 'Fuji'));
  await user.click(await chip(root, 'Gala'));
  expect(pressed(root)).toEqual(['Gala']);
  await within(root).findByRole('list');
  expect(hits(root)).toEqual(['Alma bağı · 2-ci kvartal | cərgə 45–60 · 16 cərgə']);
  await act(() => new Promise((resolve) => setTimeout(resolve, 400)));
  expect(hits(root)).toEqual(['Alma bağı · 2-ci kvartal | cərgə 45–60 · 16 cərgə']);
  expect(await filtr('Filtr: Gala')).toBeInTheDocument();
});

test('B-7, B-8: Escape and a click outside leave the panel open', async () => {
  const { user, root } = await openPanel();
  await user.click(await chip(root, 'Fuji'));
  await user.keyboard('{Escape}');
  await user.click(screen.getByRole('heading', { level: 1 }));
  expect(root).toBeInTheDocument();
  expect(pressed(root)).toEqual(['Fuji']);
});

test('B-9: «Filtr» closes the panel and keeps the sort; reopened, the sort is still picked', async () => {
  const { user, root } = await openPanel();
  await user.click(await chip(root, 'Gala'));
  await user.click(await filtr('Filtr: Gala'));
  expect(screen.queryByRole('region', { name: 'Sort tapıcı' })).not.toBeInTheDocument();
  const button = await filtr('Filtr: Gala');
  expect(button).toHaveAttribute('aria-expanded', 'false');
  await user.click(button);
  const again = await panel();
  await chip(again, 'Gala');
  expect(pressed(again)).toEqual(['Gala']);
  await within(again).findByRole('list');
  expect(hits(again)).toEqual(['Alma bağı · 2-ci kvartal | cərgə 45–60 · 16 cərgə']);
});

test('B-10: a double click on «Filtr» leaves the panel as it was', async () => {
  const { user } = open();
  await user.dblClick(await filtr());
  expect(screen.queryByRole('region', { name: 'Sort tapıcı' })).not.toBeInTheDocument();
  await user.click(await filtr());
  await panel();
  await user.dblClick(await filtr());
  expect(await panel()).toBeInTheDocument();
});

test('B-11: «Təmizlə ×» clears the sort and closes the panel', async () => {
  const { user, root } = await openPanel();
  await user.click(await chip(root, 'Fuji'));
  await user.click(within(root).getByRole('button', { name: 'Təmizlə ×' }));
  expect(screen.queryByRole('region', { name: 'Sort tapıcı' })).not.toBeInTheDocument();
  expect(await filtr()).toHaveAttribute('aria-expanded', 'false');
  await user.click(await filtr());
  const again = await panel();
  await chip(again, 'Fuji');
  expect(pressed(again)).toEqual([]);
});

test('B-14: a picked sort survives an orchard switch; an orchard without it says so', async () => {
  const { user, root } = await openPanel();
  await user.click(await chip(root, 'Fuji'));
  await within(root).findByRole('list');
  act(() => {
    useFarmScopeStore.setState({ selection: 'f2' });
  });
  const next = await panel();
  await chip(next, 'Mədrəsə');
  expect(chipNames(next)).toEqual(['Mədrəsə', 'Bayanşirə', 'Golden']);
  expect(pressed(next)).toEqual([]);
  expect(await within(next).findByText('Bu sort seçilmiş bağda tapılmadı.')).toBeInTheDocument();
  expect(hits(next)).toEqual([]);
  expect(await filtr('Filtr: Fuji')).toBeInTheDocument();
});

test('B-15: an empty orchard shows the panel under its card with the head only', async () => {
  const { user } = open('yeni@shoomla.az', 'f3');
  const card = await screen.findByText(
    t('land.empty.text', { term: 'kvartal', Term: 'Kvartal', term3: 'seksiya', Term3: 'Seksiya' }),
  );
  await user.click(await filtr());
  const root = await panel();
  expect(card.compareDocumentPosition(root) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  await waitFor(() => expect(within(root).queryByRole('status')).not.toBeInTheDocument());
  expect(chips(root)).toEqual([]);
  expect(within(root).queryByText('Bu sort seçilmiş bağda tapılmadı.')).not.toBeInTheDocument();
  expect(within(root).getByRole('button', { name: 'Təmizlə ×' })).toBeInTheDocument();
});

test('B-15: an empty orchard with a sort picked before says the sort is not there', async () => {
  useSortFinderStore.setState({ open: true, variety: 'Fuji' });
  open('yeni@shoomla.az', 'f3');
  const root = await panel();
  expect(await within(root).findByText('Bu sort seçilmiş bağda tapılmadı.')).toBeInTheDocument();
  expect(chips(root)).toEqual([]);
  expect(await filtr('Filtr: Fuji')).toBeInTheDocument();
});

test('B-26: while the sorts load the panel shows a skeleton and the page stays usable', async () => {
  server.use(
    http.get(FINDER, async () => {
      await delay(300);
      return undefined;
    }),
  );
  const { root } = await openPanel();
  expect(within(root).getByRole('status')).toBeInTheDocument();
  expect(await screen.findByRole('table')).toBeInTheDocument();
  expect(await chip(root, 'Golden')).toBeInTheDocument();
  expect(within(root).queryByRole('status')).not.toBeInTheDocument();
});

test('B-26: a failed sorts read is an error inside the panel; «Yenidən cəhd et» reads again', async () => {
  server.use(http.get(FINDER, () => apiError(500, 'UNKNOWN', 'down'), { once: true }));
  const { user, root } = await openPanel();
  const alert = await within(root).findByRole('alert');
  expect(chips(root)).toEqual([]);
  expect(await screen.findByRole('table')).toBeInTheDocument();
  expect(await filtr()).toBeEnabled();
  await user.click(within(alert).getByRole('button', { name: t('common.actions.retry') }));
  expect(await chip(root, 'Golden')).toBeInTheDocument();
  expect(within(root).queryByRole('alert')).not.toBeInTheDocument();
});

test('B-26: a failed hits read keeps the chips; the retry brings the hits', async () => {
  const { user, root } = await openPanel();
  await chip(root, 'Fuji');
  server.use(http.get(FINDER, () => apiError(500, 'UNKNOWN', 'down'), { once: true }));
  await user.click(await chip(root, 'Fuji'));
  const alert = await within(root).findByRole('alert');
  expect(pressed(root)).toEqual(['Fuji']);
  expect(within(root).queryByText('Bu sort seçilmiş bağda tapılmadı.')).not.toBeInTheDocument();
  await user.click(within(alert).getByRole('button', { name: t('common.actions.retry') }));
  await within(root).findByRole('list');
  expect(hits(root)).toHaveLength(2);
  expect(within(root).queryByRole('alert')).not.toBeInTheDocument();
});

test('B-26: a panel closed on a failed read reads again when it is reopened (second visit)', async () => {
  server.use(http.get(FINDER, () => apiError(500, 'UNKNOWN', 'down'), { once: true }));
  const { user, root } = await openPanel();
  await within(root).findByRole('alert');
  await user.click(await filtr());
  await user.click(await filtr());
  const again = await panel();
  expect(await chip(again, 'Golden')).toBeInTheDocument();
  expect(within(again).queryByRole('alert')).not.toBeInTheDocument();
});

test('B-26: hits that failed for one sort do not stand under another, and recover when picked again', async () => {
  const { user, root } = await openPanel();
  await chip(root, 'Fuji');
  server.use(http.get(FINDER, () => apiError(500, 'UNKNOWN', 'down'), { once: true }));
  await user.click(await chip(root, 'Fuji'));
  await within(root).findByRole('alert');
  await user.click(await chip(root, 'Gala'));
  await within(root).findByRole('list');
  expect(within(root).queryByRole('alert')).not.toBeInTheDocument();
  expect(hits(root)).toEqual(['Alma bağı · 2-ci kvartal | cərgə 45–60 · 16 cərgə']);
  await user.click(await chip(root, 'Fuji'));
  await waitFor(() => expect(hits(root)).toHaveLength(2));
  expect(within(root).queryByRole('alert')).not.toBeInTheDocument();
});

test('I-15: a sign-out forgets the sort and the open panel', async () => {
  const { user, root } = await openPanel();
  await user.click(await chip(root, 'Fuji'));
  act(() => useSessionStore.getState().endSession());
  expect(useSortFinderStore.getState()).toMatchObject({ open: false, variety: null });
});

test('a parcel or planting write of the orchard marks the finder reads stale (their keys sit under the parcels key)', () => {
  const parcels = landKeys.parcels('f1');
  expect(landKeys.varietyFinder('f1', null).slice(0, parcels.length)).toEqual([...parcels]);
  expect(landKeys.varietyFinder('f1', 'Fuji').slice(0, parcels.length)).toEqual([...parcels]);
});

test('gate G-1: an orchard whose kvartals are all archived is out of the finder scope: no chip, no hit', async () => {
  // `bagIdsL` skips an orchard without an active kvartal (P:10596), so its archived sorts are no chips (P:10833).
  for (const parcel of db.parcels) if (parcel.farmId === 'f1') parcel.status = 'ARCHIVED';
  useSortFinderStore.setState({ open: true, variety: 'Fuji' });
  open();
  const root = await panel();
  expect(await within(root).findByText('Bu sort seçilmiş bağda tapılmadı.')).toBeInTheDocument();
  expect(chips(root)).toEqual([]);
  expect(hits(root)).toEqual([]);
});
