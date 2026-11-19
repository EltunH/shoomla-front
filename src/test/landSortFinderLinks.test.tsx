import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, screen, waitFor, within } from '@testing-library/react';
import { delay, http } from 'msw';
import i18n from 'i18next';
import { createSessionBridge } from '@/features/auth';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { landKeys } from '@/features/land';
import { useSortFinderStore } from '@/features/land/store/useSortFinderStore';
import { useDeletePlantingMutation } from '@/features/plantings/api/usePlantingMutations';
import { db } from '@/mocks/db';
import { apiError } from '@/mocks/respond';
import { configureApiAuth, createQueryClient } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// S3 B14b (docs/inventory/land-sort-finder-links.md): the sort finder hit as a link, the panel on the kvartal detail,
// «Bütün bağlar» (the read with `farmId=all`, AN-22, BW8a), the archived hit, words, roles, keyboard.
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const FINDER = `${v1}/parcels/variety-finder`;

const open = (path: string, selection = 'f1', login = 'sahib@shoomla.az') => {
  useFarmScopeStore.setState({ selection });
  signInAs(login);
  return renderApp(path);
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
const hitLink = (root: HTMLElement, name: RegExp) => within(root).findByRole('link', { name });
const crumb = () => screen.findByRole('navigation', { name: t('land.detail.breadcrumb') });
const heading = (name: RegExp) => screen.findByRole('heading', { name });
const before = (first: Node, second: Node) =>
  Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);
/** The panel open with `variety` picked before the page renders (the store is the session state). */
const picked = (variety: string | null) => useSortFinderStore.setState({ open: true, variety });

test('B-1: «Filtr» on the kvartal detail is a live button with no «Tezliklə», and no panel until it is clicked', async () => {
  open(ROUTES.parcel('f1k1'));
  await heading(/1-ci kvartal · Alma/);
  const button = await filtr();
  expect(button).toBeEnabled();
  expect(button).toHaveAttribute('aria-expanded', 'false');
  expect(button.closest('[title]')).toBeNull();
  expect(screen.queryByRole('region', { name: 'Sort tapıcı' })).not.toBeInTheDocument();
});

test('B-2: on the detail the panel opens above the breadcrumb with the orchard’s sorts', async () => {
  const { user } = open(ROUTES.parcel('f1k1'));
  await user.click(await filtr());
  const root = await panel();
  await chip(root, 'Golden');
  expect(chipNames(root)).toEqual(['Golden', 'Fuji', 'Rozblov', 'Gala', 'Cresthaven', 'Redhaven']);
  expect(before(root, await crumb())).toBe(true);
  expect(await filtr()).toHaveAttribute('aria-controls', root.id);
});

test('B-3, B-4: a hit opens its kvartal with the panel and the sort kept; the same hit again stays there', async () => {
  picked('Fuji');
  const { user, router } = open(MODULE_PATHS.orchards);
  const link = await hitLink(await panel(), /Alma bağı · 1-ci kvartal/);
  expect(link).toHaveAttribute('href', ROUTES.parcel('f1k1'));
  await user.click(link);
  await heading(/1-ci kvartal · Alma/);
  expect(router.state.location.pathname).toBe(ROUTES.parcel('f1k1'));
  const root = await panel();
  await chip(root, 'Fuji');
  expect(pressed(root)).toEqual(['Fuji']);
  expect(hits(root)).toEqual([
    'Alma bağı · 1-ci kvartal | cərgə 62–75 · 14 cərgə',
    'Alma bağı · 3-cü kvartal | cərgə 30–44 · 15 cərgə',
  ]);
  expect(before(root, await crumb())).toBe(true);
  expect(await filtr('Filtr: Fuji')).toHaveAttribute('aria-expanded', 'true');
  await user.click(await hitLink(root, /Alma bağı · 1-ci kvartal/));
  expect(router.state.location.pathname).toBe(ROUTES.parcel('f1k1'));
  expect(await heading(/1-ci kvartal · Alma/)).toBeInTheDocument();
});

test('B-5, B-6: another hit on a detail opens that kvartal; a double click opens it once', async () => {
  picked('Fuji');
  const { user, router } = open(ROUTES.parcel('f1k1'));
  await user.dblClick(await hitLink(await panel(), /Alma bağı · 3-cü kvartal/));
  expect(await heading(/3-cü kvartal · Alma/)).toBeInTheDocument();
  expect(router.state.location.pathname).toBe(ROUTES.parcel('f1k3'));
  expect(pressed(await panel())).toEqual(['Fuji']);
});

test('B-7, B-8, B-9: on the detail a chip unpicks, «Filtr» closes and «Təmizlə ×» clears; the detail stays', async () => {
  picked('Fuji');
  const { user, router } = open(ROUTES.parcel('f1k1'));
  const root = await panel();
  await within(root).findByRole('list');
  await user.click(await chip(root, 'Fuji'));
  expect(within(root).queryByRole('list')).not.toBeInTheDocument();
  expect(await filtr()).toHaveAttribute('aria-expanded', 'true');
  await user.click(await chip(root, 'Gala'));
  await user.click(await filtr('Filtr: Gala'));
  expect(screen.queryByRole('region', { name: 'Sort tapıcı' })).not.toBeInTheDocument();
  expect(await filtr('Filtr: Gala')).toHaveAttribute('aria-expanded', 'false');
  await user.click(await filtr('Filtr: Gala'));
  await user.click(within(await panel()).getByRole('button', { name: 'Təmizlə ×' }));
  expect(screen.queryByRole('region', { name: 'Sort tapıcı' })).not.toBeInTheDocument();
  expect(await filtr()).toBeInTheDocument();
  expect(router.state.location.pathname).toBe(ROUTES.parcel('f1k1'));
  expect(await heading(/1-ci kvartal · Alma/)).toBeInTheDocument();
});

test('B-10: the breadcrumb back to the list keeps the panel and the sort', async () => {
  picked('Fuji');
  const { user } = open(ROUTES.parcel('f1k1'));
  await user.click(within(await crumb()).getByRole('link', { name: 'Quba Bağı' }));
  await screen.findByRole('table');
  const root = await panel();
  await chip(root, 'Fuji');
  expect(pressed(root)).toEqual(['Fuji']);
  expect(await filtr('Filtr: Fuji')).toBeInTheDocument();
});

test('B-11: an orchard switch on the detail shows the new orchard’s list with the panel; back, the detail again', async () => {
  picked('Fuji');
  open(ROUTES.parcel('f1k1'));
  await heading(/1-ci kvartal · Alma/);
  act(() => {
    useFarmScopeStore.setState({ selection: 'f2' });
  });
  await screen.findByRole('table');
  const next = await panel();
  await chip(next, 'Mədrəsə');
  expect(await within(next).findByText('Bu sort seçilmiş bağda tapılmadı.')).toBeInTheDocument();
  expect(await filtr('Filtr: Fuji')).toBeInTheDocument();
  act(() => {
    useFarmScopeStore.setState({ selection: 'f1' });
  });
  expect(await heading(/1-ci kvartal · Alma/)).toBeInTheDocument();
  expect(before(await panel(), await crumb())).toBe(true);
});

/** Seed S-2: f1k4 («Şaftalı bağı · 1-ci kvartal»: Cresthaven, Redhaven) archived, with the rest of Quba active. */
const archiveF1k4 = () => {
  const parcel = db.parcels.find((item) => item.id === 'f1k4');
  if (!parcel) throw new Error('no f1k4');
  parcel.status = 'ARCHIVED';
};

test('B-12: an archived hit is listed; clicked on the list nothing opens and the panel stays', async () => {
  archiveF1k4();
  picked('Cresthaven');
  const { user, router } = open(MODULE_PATHS.orchards);
  const root = await panel();
  const link = await hitLink(root, /Şaftalı bağı · 1-ci kvartal/);
  await user.click(link);
  expect(router.state.location.pathname).toBe(MODULE_PATHS.orchards);
  expect(await screen.findByRole('table')).toBeInTheDocument();
  expect(pressed(await panel())).toEqual(['Cresthaven']);
  expect(screen.queryByRole('navigation', { name: t('land.detail.breadcrumb') })).toBeNull();
});

test('B-13: an archived hit clicked on a detail shows the list, panel and sort kept', async () => {
  archiveF1k4();
  picked('Cresthaven');
  const { user, router } = open(ROUTES.parcel('f1k1'));
  await heading(/1-ci kvartal · Alma/);
  await user.click(await hitLink(await panel(), /Şaftalı bağı · 1-ci kvartal/));
  await screen.findByRole('table');
  expect(router.state.location.pathname).toBe(MODULE_PATHS.orchards);
  const root = await panel();
  await chip(root, 'Cresthaven');
  expect(pressed(root)).toEqual(['Cresthaven']);
  expect(await filtr('Filtr: Cresthaven')).toBeInTheDocument();
});

test('B-14: «Bütün bağlar» reads the sorts of every orchard once, with `farmId=all` (BW8a, Q446 a), one chip per name', async () => {
  const asked: string[] = [];
  server.use(
    http.get(FINDER, ({ request }) => {
      asked.push(new URL(request.url).search);
      return undefined;
    }),
  );
  const { user } = open(MODULE_PATHS.orchards, 'all');
  const button = await filtr();
  expect(button).toBeEnabled();
  expect(button.closest('[title]')).toBeNull();
  await user.click(button);
  const root = await panel();
  await chip(root, 'Golden');
  expect(chipNames(root)).toEqual([
    'Golden',
    'Fuji',
    'Rozblov',
    'Gala',
    'Cresthaven',
    'Redhaven',
    'Mədrəsə',
    'Bayanşirə',
  ]);
  expect(asked).toEqual(['?farmId=all']);
  // Above the KPI row, as under one orchard.
  expect(before(root, await screen.findByTestId('tenure-own'))).toBe(true);
});

test('B-15: «Bütün bağlar» hits carry the orchard name (Q111 a), each in its orchard’s word', async () => {
  picked('Golden');
  open(MODULE_PATHS.orchards, 'all');
  const root = await panel();
  await within(root).findByRole('list');
  await waitFor(() => expect(hits(root)).toHaveLength(4));
  expect(hits(root).map((hit) => hit.split(' | ')[0])).toEqual([
    'Quba Bağı · Alma bağı · 1-ci kvartal',
    'Quba Bağı · Alma bağı · 2-ci kvartal',
    'Quba Bağı · Alma bağı · 3-cü kvartal',
    'Şamaxı Bağı · Alma bağı · 1-ci parsel',
  ]);
  expect(await hitLink(root, /Şamaxı Bağı · Alma bağı · 1-ci parsel/)).toHaveAttribute(
    'href',
    ROUTES.parcel('f2k3'),
  );
});

test('B-16: under «Bütün bağlar» a hit of another orchard opens its detail, view only, scope and panel kept', async () => {
  picked('Golden');
  const { user } = open(ROUTES.parcel('f1k1'), 'all');
  await heading(/1-ci kvartal · Alma/);
  await user.click(await hitLink(await panel(), /Şamaxı Bağı · Alma bağı · 1-ci parsel/));
  expect(await heading(/1-ci parsel · Alma/)).toBeInTheDocument();
  expect(within(await crumb()).getByRole('link', { name: 'Şamaxı Bağı' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: t('land.detail.edit') })).not.toBeInTheDocument();
  expect(useFarmScopeStore.getState().selection).toBe('all');
  const root = await panel();
  expect(pressed(root)).toEqual(['Golden']);
  expect(before(root, await crumb())).toBe(true);
});

test('B-17: under «Bütün bağlar» an orchard whose kvartals are all archived is out of the finder', async () => {
  for (const parcel of db.parcels) if (parcel.farmId === 'f2') parcel.status = 'ARCHIVED';
  picked('Golden');
  open(MODULE_PATHS.orchards, 'all');
  const root = await panel();
  await chip(root, 'Golden');
  expect(chipNames(root)).toEqual(['Golden', 'Fuji', 'Rozblov', 'Gala', 'Cresthaven', 'Redhaven']);
  await waitFor(() => expect(hits(root)).toHaveLength(3));
  expect(hits(root).every((hit) => hit.startsWith('Quba Bağı · '))).toBe(true);
});

test('B-18, B-19: under one orchard a hit has no orchard name and speaks that orchard’s word', async () => {
  picked('Golden');
  open(MODULE_PATHS.orchards, 'f2');
  const root = await panel();
  const link = await hitLink(root, /Alma bağı · 1-ci parsel/);
  expect(link).toHaveAttribute('href', ROUTES.parcel('f2k3'));
  expect(hits(root).map((hit) => hit.split(' | ')[0])).toEqual(['Alma bağı · 1-ci parsel']);
  expect(within(root).getByText('— sort seçin: hansı parsel, hansı cərgələr')).toBeVisible();
});

test('B-20: another module and back keeps the panel and the sort', async () => {
  picked('Gala');
  const { router } = open(MODULE_PATHS.orchards);
  await chip(await panel(), 'Gala');
  await act(() => router.navigate(MODULE_PATHS.registry));
  await waitFor(() =>
    expect(screen.queryByRole('region', { name: 'Sort tapıcı' })).not.toBeInTheDocument(),
  );
  await act(() => router.navigate(MODULE_PATHS.orchards));
  const root = await panel();
  await chip(root, 'Gala');
  expect(pressed(root)).toEqual(['Gala']);
  expect(await filtr('Filtr: Gala')).toBeInTheDocument();
});

test('B-21: a Viewer opens a hit; the read-only banner stays above the panel', async () => {
  picked('Fuji');
  const { user } = open(MODULE_PATHS.orchards, 'f1', 'baxis@shoomla.az');
  await user.click(await hitLink(await panel(), /Alma bağı · 1-ci kvartal/));
  expect(await heading(/1-ci kvartal · Alma/)).toBeInTheDocument();
  const root = await panel();
  expect(before(screen.getByText(t('common.readOnlyRole')), root)).toBe(true);
  expect(before(root, await crumb())).toBe(true);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('B-22 (owner LND-27): for an Aqronom the hits are links, as its ledger rows', async () => {
  picked('Fuji');
  open(MODULE_PATHS.orchards, 'f1', 'aqronom@shoomla.az');
  const root = await panel();
  await within(root).findByRole('list');
  expect(hits(root)).toEqual([
    'Alma bağı · 1-ci kvartal | cərgə 62–75 · 14 cərgə',
    'Alma bağı · 3-cü kvartal | cərgə 30–44 · 15 cərgə',
  ]);
  expect(within(root).getAllByRole('link')).toHaveLength(2);
});

test('B-24: Tab after the last chip reaches the first hit, and Enter opens it', async () => {
  picked('Fuji');
  const { user, router } = open(MODULE_PATHS.orchards);
  const root = await panel();
  const first = await hitLink(root, /Alma bağı · 1-ci kvartal/);
  (await chip(root, 'Redhaven')).focus();
  await user.tab();
  expect(first).toHaveFocus();
  await user.keyboard('{Enter}');
  expect(await heading(/1-ci kvartal · Alma/)).toBeInTheDocument();
  expect(router.state.location.pathname).toBe(ROUTES.parcel('f1k1'));
});

test('gate G-4: after a hit opens the detail the focus is on that hit again, not lost to the page', async () => {
  picked('Fuji');
  const { user } = open(MODULE_PATHS.orchards);
  (await hitLink(await panel(), /Alma bağı · 3-cü kvartal/)).focus();
  await user.keyboard('{Enter}');
  await heading(/3-cü kvartal · Alma/);
  await waitFor(async () =>
    expect(await hitLink(await panel(), /Alma bağı · 3-cü kvartal/)).toHaveFocus(),
  );
});

test('gate G-4: a hit does not take the focus from a chip the user works with', async () => {
  picked('Fuji');
  const { user } = open(MODULE_PATHS.orchards);
  await user.click(await hitLink(await panel(), /Alma bağı · 3-cü kvartal/));
  await heading(/3-cü kvartal · Alma/);
  const root = await panel();
  await user.click(await chip(root, 'Gala'));
  await user.click(await chip(root, 'Fuji'));
  await hitLink(root, /Alma bağı · 3-cü kvartal/);
  expect(await chip(root, 'Fuji')).toHaveFocus();
});

test('gate G-7: the opening hit takes the focus once; drawn again with the focus on the page body, it leaves it', async () => {
  picked('Fuji');
  const { user } = open(MODULE_PATHS.orchards);
  await user.click(await hitLink(await panel(), /Alma bağı · 3-cü kvartal/));
  await heading(/3-cü kvartal · Alma/);
  const root = await panel();
  await waitFor(async () => expect(await hitLink(root, /Alma bağı · 3-cü kvartal/)).toHaveFocus());
  // A browser that does not focus a button on click (Safari): the focus is on the body while the chips are used.
  const active = document.activeElement;
  if (active instanceof HTMLElement) active.blur();
  act(() => useSortFinderStore.getState().pick('Gala'));
  await within(root).findByRole('link', { name: /Alma bağı · 2-ci kvartal/ });
  act(() => useSortFinderStore.getState().pick('Fuji'));
  await hitLink(root, /Alma bağı · 3-cü kvartal/);
  await act(() => new Promise((resolve) => setTimeout(resolve, 100)));
  expect(document.body).toHaveFocus();
});

test('gate G-7: coming back in the history does not move the focus to the hit', async () => {
  picked('Fuji');
  const { user, router } = open(MODULE_PATHS.orchards);
  await user.click(await hitLink(await panel(), /Alma bağı · 3-cü kvartal/));
  await heading(/3-cü kvartal · Alma/);
  await act(() => router.navigate(MODULE_PATHS.registry));
  await waitFor(() =>
    expect(screen.queryByRole('region', { name: 'Sort tapıcı' })).not.toBeInTheDocument(),
  );
  await act(() => router.navigate(-1));
  await heading(/3-cü kvartal · Alma/);
  await hitLink(await panel(), /Alma bağı · 3-cü kvartal/);
  await act(() => new Promise((resolve) => setTimeout(resolve, 100)));
  expect(document.body).toHaveFocus();
});

test('B-25: under «Bütün bağlar» a failed read is an error inside the panel; the retry brings the chips', async () => {
  server.use(http.get(FINDER, () => apiError(500, 'UNKNOWN', 'down'), { once: true }));
  const { user } = open(MODULE_PATHS.orchards, 'all');
  await user.click(await filtr());
  const root = await panel();
  const alert = await within(root).findByRole('alert');
  expect(chips(root)).toEqual([]);
  expect(await screen.findByRole('table')).toBeInTheDocument();
  await user.click(within(alert).getByRole('button', { name: t('common.actions.retry') }));
  expect(await chip(root, 'Mədrəsə')).toBeInTheDocument();
  expect(within(root).queryByRole('alert')).not.toBeInTheDocument();
});

test('B-26: a hit of another orchard waits for that orchard’s word: never the base word first', async () => {
  server.use(
    http.get(`${v1}/farm-settings`, async ({ request }) => {
      if (new URL(request.url).searchParams.get('farmId') === 'f2') await delay(300);
      return undefined;
    }),
  );
  picked('Golden');
  // The detail of a Quba kvartal: nothing else on the page reads Şamaxı's words.
  open(ROUTES.parcel('f1k1'), 'all');
  const root = await panel();
  await waitFor(() => expect(hits(root).length).toBeGreaterThanOrEqual(3));
  expect(within(root).queryByText(/Şamaxı Bağı · Alma bağı · 1-ci kvartal/)).toBeNull();
  expect(await hitLink(root, /Şamaxı Bağı · Alma bağı · 1-ci parsel/)).toBeInTheDocument();
  expect(within(root).queryByText(/— bağı/)).toBeNull();
});

test('the «Bütün bağlar» finder reads sit under the organisation key, so a parcel write of any orchard refreshes them', () => {
  const org = landKeys.org();
  expect(landKeys.varietyFinder(null, null).slice(0, org.length)).toEqual([...org]);
  expect(landKeys.varietyFinder(null, 'Fuji').slice(0, org.length)).toEqual([...org]);
});

test('a planting write of one orchard marks the «Bütün bağlar» finder reads stale', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const client = createQueryClient();
  const key = landKeys.varietyFinder(null, 'Golden');
  client.setQueryData(key, { varieties: [], hits: [] });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useDeletePlantingMutation('f1'), { wrapper });
  await act(async () => {
    await result.current.mutateAsync('e10').catch(() => undefined);
  });
  await waitFor(() => expect(client.getQueryState(key)?.isInvalidated).toBe(true));
});
