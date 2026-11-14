import { act, screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { apiError, page } from '@/mocks/respond';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// F-B12-3 (docs/inventory/drafts/land-detail-switch.md): a detail URL the active orchard does not hold shows that
// orchard's list (prototype `selKvL` P:10599-10600), the URL stays, so a switch back reopens the detail.
const t = i18n.t.bind(i18n);
const detailHeading = () => screen.findByRole('heading', { name: /1-ci kvartal · Alma/ });
const switchTo = (selection: string) =>
  act(() => {
    useFarmScopeStore.setState({ selection });
  });

beforeEach(() => {
  useFarmScopeStore.setState({ selection: 'f4' });
  signInAs('sezon@shoomla.az');
});

test('B-1, B-3: switching to another orchard shows its list, switching back reopens the detail', async () => {
  const view = renderApp(ROUTES.parcel('f4k1'));
  await detailHeading();

  switchTo('f5');
  expect(await screen.findByRole('table')).toBeInTheDocument();
  expect(screen.queryByText(t('common.states.errorTitle'))).not.toBeInTheDocument();
  expect(view.router.state.location.pathname).toBe(ROUTES.parcel('f4k1'));

  switchTo('f4');
  expect(await detailHeading()).toBeInTheDocument();
});

test('B-2: switching to an orchard without parcels shows its empty card', async () => {
  renderApp(ROUTES.parcel('f4k1'));
  await detailHeading();
  server.use(
    http.get(`${env.apiBaseUrl}/v1/parcels`, () => page([], { page: 1, limit: 25, total: 0 })),
  );

  switchTo('f5');
  expect(await screen.findByText(t('land.empty.title', { term: 'parsel' }))).toBeInTheDocument();
});

test('B-4: a parcel id that does not exist shows the orchard list, not an error', async () => {
  renderApp(ROUTES.parcel('nope'));
  expect(await screen.findByRole('table')).toBeInTheDocument();
  expect(screen.queryByText(t('common.states.errorTitle'))).not.toBeInTheDocument();
});

test('B-5: another failure keeps the error state with a retry', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/parcels/:id`, () => apiError(503, 'UNAVAILABLE', 'down')),
  );
  renderApp(ROUTES.parcel('f4k1'));
  const retry = await screen.findByRole('button', { name: t('common.actions.retry') });
  expect(retry).toBeInTheDocument();
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
});

test('B-9: an archived parcel id shows the orchard list (prototype `kvArch`)', async () => {
  db.parcels.find((parcel) => parcel.id === 'f4k1')!.status = 'ARCHIVED';
  const view = renderApp(ROUTES.parcel('f4k1'));
  const table = await screen.findByRole('table');
  expect(view.router.state.location.pathname).toBe(MODULE_PATHS.orchards);
  expect(table.querySelector(`a[href="${ROUTES.parcel('f4k1')}"]`)).toBeNull();
  expect(screen.queryByRole('heading', { name: /1-ci kvartal · Alma/ })).not.toBeInTheDocument();
});

test('B-10: archiving from the detail still shows the done toast and lands on the list', async () => {
  const view = renderApp(ROUTES.parcel('f4k1'));
  await view.user.click(await screen.findByRole('button', { name: t('land.detail.delete') }));
  const dialog = await screen.findByRole('dialog');
  await view.user.type(within(dialog).getByRole('textbox'), 'sınaq');
  await view.user.click(within(dialog).getByRole('button', { name: t('land.archive.confirm') }));

  expect(
    await screen.findByText(t('land.archive.done', { name: 'Alma bağı · 1-ci kvartal' })),
  ).toBeInTheDocument();
  expect(view.router.state.location.pathname).toBe(MODULE_PATHS.orchards);
  expect(view.router.state.historyAction).toBe('REPLACE');
});

test('gate G-1: the archive answer after the detail unmounted still shows the toast', async () => {
  // In the browser the refetched ARCHIVED parcel unmounts the detail (and the dialog) before the mutation succeeds;
  // here the PATCH is held while a switch to another orchard unmounts it, then released.
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  server.use(
    http.patch(`${env.apiBaseUrl}/v1/parcels/:id`, async () => {
      await held; // then no answer: the seeded PATCH handler answers
    }),
  );
  const view = renderApp(ROUTES.parcel('f4k1'));
  await view.user.click(await screen.findByRole('button', { name: t('land.detail.delete') }));
  const dialog = await screen.findByRole('dialog');
  await view.user.type(within(dialog).getByRole('textbox'), 'sınaq');
  await view.user.click(within(dialog).getByRole('button', { name: t('land.archive.confirm') }));
  switchTo('f5');
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  release();

  expect(
    await screen.findByText(t('land.archive.done', { name: 'Alma bağı · 1-ci kvartal' })),
  ).toBeInTheDocument();
  // The switch keeps the detail URL (B-1); back on the parcel's orchard the ARCHIVED parcel goes to the list (B-9).
  expect(view.router.state.location.pathname).toBe(ROUTES.parcel('f4k1'));
  switchTo('f4');
  await waitFor(() => expect(view.router.state.location.pathname).toBe(MODULE_PATHS.orchards));
});

test('gate G-5: leaving the detail while the archive runs keeps the page the user went to', async () => {
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  server.use(
    http.patch(`${env.apiBaseUrl}/v1/parcels/:id`, async () => {
      await held; // then no answer: the seeded PATCH handler answers
    }),
  );
  const view = renderApp(ROUTES.parcel('f4k1'));
  await view.user.click(await screen.findByRole('button', { name: t('land.detail.delete') }));
  const dialog = await screen.findByRole('dialog');
  await view.user.type(within(dialog).getByRole('textbox'), 'sınaq');
  await view.user.click(within(dialog).getByRole('button', { name: t('land.archive.confirm') }));
  await act(() => view.router.navigate(MODULE_PATHS.finance));
  release();

  expect(
    await screen.findByText(t('land.archive.done', { name: 'Alma bağı · 1-ci kvartal' })),
  ).toBeInTheDocument();
  expect(view.router.state.location.pathname).toBe(MODULE_PATHS.finance);
});
