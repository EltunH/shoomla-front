import { act, screen, waitFor, within } from '@testing-library/react';
import { delay, http } from 'msw';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { apiError } from '@/mocks/respond';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// S3 B13b (docs/inventory/land-all-detail.md): the kvartal detail under «Bütün bağlar», view only (OQ-2 c); every
// word and name from the parcel's own orchard (prototype `selKvL` P:10598-10600).
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const openAll = (parcelId: string, login = 'sahib@shoomla.az') => {
  useFarmScopeStore.setState({ selection: 'all' });
  signInAs(login);
  return renderApp(ROUTES.parcel(parcelId));
};
const switchTo = (selection: string) =>
  act(() => {
    useFarmScopeStore.setState({ selection });
  });
const heading = (name: RegExp) => screen.findByRole('heading', { name });
const WRITE_BUTTONS = [
  'land.detail.addPlanting',
  'land.detail.edit',
  'land.detail.delete',
] as const;

test('B-1, B-2: the detail opens with the orchard in the breadcrumb, no write button and the view-only note', async () => {
  openAll('f1k1');
  expect(await heading(/1-ci kvartal · Alma/)).toBeInTheDocument();
  const crumb = screen.getByRole('navigation', { name: t('land.detail.breadcrumb') });
  expect(within(crumb).getByRole('link', { name: 'Quba Bağı' })).toBeInTheDocument();
  expect(within(crumb).getByRole('link', { name: 'Alma bağı' })).toBeInTheDocument();
  for (const key of WRITE_BUTTONS)
    expect(screen.queryByRole('button', { name: t(key) })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /əlavə et/ })).not.toBeInTheDocument();
  expect(
    screen.getByText(
      t('land.allFarmsViewOnly', {
        term: 'kvartal',
        Term: 'Kvartal',
        term3: 'seksiya',
        Term3: 'Seksiya',
      }),
    ),
  ).toBeInTheDocument();
  expect(screen.queryByText(t('common.readOnlyRole'))).not.toBeInTheDocument();
  expect(screen.queryByText(/detalını açmaq üçün/)).not.toBeInTheDocument();
});

test('B-3: a parcel of a «parsel» orchard speaks that orchard’s words', async () => {
  openAll('f2k1');
  expect(await heading(/1-ci parsel · Üzüm/)).toBeInTheDocument();
  const crumb = screen.getByRole('navigation', { name: t('land.detail.breadcrumb') });
  expect(within(crumb).getByRole('link', { name: 'Şamaxı Bağı' })).toBeInTheDocument();
  expect(within(crumb).getByText('1-ci parsel')).toBeInTheDocument();
  // Level 3 of Şamaxı is «Blok»: the attribute label and the section text.
  expect(await screen.findByText('Blok', { selector: 'dt' })).toBeInTheDocument();
  expect(screen.queryByText('Seksiya', { selector: 'dt' })).not.toBeInTheDocument();
  expect(screen.getByText(/^2 blok · /)).toBeInTheDocument();
});

test('B-4: «Sortlar» is read from the parcel’s orchard', async () => {
  openAll('f1k1');
  await heading(/1-ci kvartal · Alma/);
  const label = await screen.findByText(t('land.detail.varieties'), { selector: 'dt' });
  await waitFor(() => expect(label.nextElementSibling).not.toHaveTextContent(/^—$/));
});

test('B-5: the lakes card lists the lakes of every orchard in scope', async () => {
  openAll('f2k1');
  await heading(/1-ci parsel · Üzüm/);
  // Şamaxı has no lake of its own; the two are Quba's.
  expect(await screen.findByText('Göl №1')).toBeInTheDocument();
  expect(screen.getByText('Göl №2')).toBeInTheDocument();
});

test('B-6: the breadcrumb orchard goes to the list of every orchard', async () => {
  const view = openAll('f1k1');
  await heading(/1-ci kvartal · Alma/);
  await view.user.click(screen.getByRole('link', { name: 'Quba Bağı' }));
  const table = await screen.findByRole('table');
  expect(view.router.state.location.pathname).toBe(MODULE_PATHS.orchards);
  expect(await within(table).findAllByRole('rowheader')).toHaveLength(2);
});

test('B-7: an unknown id shows the list of every orchard, the URL stays, no note about a detail', async () => {
  const view = openAll('nope');
  const table = await screen.findByRole('table');
  expect(await within(table).findAllByRole('rowheader')).toHaveLength(2);
  expect(view.router.state.location.pathname).toBe(ROUTES.parcel('nope'));
  expect(screen.queryByText(t('common.states.errorTitle'))).not.toBeInTheDocument();
  expect(screen.queryByText(/detalını açmaq üçün/)).not.toBeInTheDocument();
});

test('B-8: a parcel of an orchard the user does not hold is unknown', async () => {
  // f4k1 belongs to «Sezon Bağı», not one of sahib@'s orchards.
  const view = openAll('f4k1');
  expect(await screen.findByRole('table')).toBeInTheDocument();
  expect(view.router.state.location.pathname).toBe(ROUTES.parcel('f4k1'));
  expect(screen.queryByRole('heading', { name: /1-ci kvartal · Alma/ })).not.toBeInTheDocument();
});

test('B-9: an archived id goes to the list at /orchards', async () => {
  db.parcels.find((parcel) => parcel.id === 'f1k1')!.status = 'ARCHIVED';
  const view = openAll('f1k1');
  await screen.findByRole('table');
  expect(view.router.state.location.pathname).toBe(MODULE_PATHS.orchards);
  expect(screen.queryByRole('heading', { name: /1-ci kvartal · Alma/ })).not.toBeInTheDocument();
});

test('B-10: another failure of the parcel read is an error with a retry that reads again', async () => {
  server.use(
    http.get(`${v1}/parcels/:id`, () => apiError(503, 'UNAVAILABLE', 'down'), { once: true }),
    http.get(`${v1}/parcels/:id`, () => apiError(503, 'UNAVAILABLE', 'down'), { once: true }),
    http.get(`${v1}/parcels/:id`, () => apiError(503, 'UNAVAILABLE', 'down'), { once: true }),
  );
  const view = openAll('f1k1');
  const retry = await screen.findByRole(
    'button',
    { name: t('common.actions.retry') },
    { timeout: 8000 },
  );
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  await view.user.click(retry);
  expect(await heading(/1-ci kvartal · Alma/)).toBeInTheDocument();
}, 15_000);

test('B-11: choosing the parcel’s orchard gives the write buttons; another orchard its list; back again the view-only detail', async () => {
  openAll('f1k1');
  await heading(/1-ci kvartal · Alma/);

  switchTo('f1');
  expect(await screen.findByRole('button', { name: t('land.detail.edit') })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: t('land.detail.delete') })).toBeInTheDocument();
  expect(
    screen.queryByText(
      t('land.allFarmsViewOnly', {
        term: 'kvartal',
        Term: 'Kvartal',
        term3: 'seksiya',
        Term3: 'Seksiya',
      }),
    ),
  ).not.toBeInTheDocument();

  switchTo('f2');
  expect(await screen.findByRole('table')).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: /1-ci kvartal · Alma/ })).not.toBeInTheDocument();

  switchTo('all');
  expect(await heading(/1-ci kvartal · Alma/)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: t('land.detail.edit') })).not.toBeInTheDocument();
});

test('B-12: a view role sees the detail without the writer’s note', async () => {
  openAll('f1k1', 'baxis@shoomla.az');
  expect(await heading(/1-ci kvartal · Alma/)).toBeInTheDocument();
  expect(
    screen.queryByText(
      t('land.allFarmsViewOnly', {
        term: 'kvartal',
        Term: 'Kvartal',
        term3: 'seksiya',
        Term3: 'Seksiya',
      }),
    ),
  ).not.toBeInTheDocument();
  for (const key of WRITE_BUTTONS)
    expect(screen.queryByRole('button', { name: t(key) })).not.toBeInTheDocument();
  // The read-only banner sits under the page header on every view of the module (P:285-287).
  expect(screen.getByText(t('common.readOnlyRole'))).toBeInTheDocument();
});

test('B-16: the read-only banner also shows on the detail of one orchard', async () => {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('baxis@shoomla.az');
  renderApp(ROUTES.parcel('f1k1'));
  expect(await heading(/1-ci kvartal · Alma/)).toBeInTheDocument();
  expect(screen.getByText(t('common.readOnlyRole'))).toBeInTheDocument();
});

test('B-13 (owner LND-27): Aqronom reads the detail, view only, with the read-only banner', async () => {
  const view = openAll('f1k1', 'aqronom@shoomla.az');
  expect(await heading(/1-ci kvartal · Alma/)).toBeInTheDocument();
  expect(view.router.state.location.pathname).toBe(ROUTES.parcel('f1k1'));
  expect(screen.getByText(t('common.readOnlyRole'))).toBeInTheDocument();
  for (const key of WRITE_BUTTONS)
    expect(screen.queryByRole('button', { name: t(key) })).not.toBeInTheDocument();
});

test('B-14: while the orchard’s words and fruit names are on their way the detail waits, no base word, no «—»', async () => {
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  server.use(
    http.get(`${v1}/farm-settings`, async ({ request }) => {
      if (new URL(request.url).searchParams.get('farmId') === 'f2') await held;
    }),
    http.get(`${v1}/products`, async ({ request }) => {
      if (new URL(request.url).searchParams.get('farmId') === 'f2') await held;
    }),
  );
  openAll('f2k1');
  // The parcel itself answers at once; give the page time to draw what it has.
  await delay(400);
  expect(screen.queryByRole('heading', { name: /1-ci kvartal/ })).not.toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: /· —/ })).not.toBeInTheDocument();
  release();
  expect(await heading(/1-ci parsel · Üzüm/)).toBeInTheDocument();
});

test('B-15: a parcel archived under its own orchard is not served from the «Bütün bağlar» cache', async () => {
  const view = openAll('f1k4');
  await screen.findByRole('navigation', { name: t('land.detail.breadcrumb') });

  switchTo('f1');
  await view.user.click(await screen.findByRole('button', { name: t('land.detail.delete') }));
  const dialog = await screen.findByRole('dialog');
  await view.user.type(within(dialog).getByRole('textbox'), 'sınaq');
  await view.user.click(within(dialog).getByRole('button', { name: t('land.archive.confirm') }));
  await waitFor(() => expect(view.router.state.location.pathname).toBe(MODULE_PATHS.orchards));

  switchTo('all');
  await act(() => view.router.navigate(ROUTES.parcel('f1k4')));
  await waitFor(() => expect(view.router.state.location.pathname).toBe(MODULE_PATHS.orchards));
  expect(
    screen.queryByRole('navigation', { name: t('land.detail.breadcrumb') }),
  ).not.toBeInTheDocument();
});

test.each([
  ['«Bütün bağlar»', 'all'],
  ['its own orchard', 'f2'],
])(
  'gate G-1: the words of the orchard fail under %s: the detail shows with the base word',
  async (_, selection) => {
    server.use(
      http.get(`${v1}/farm-settings`, ({ request }) => {
        if (new URL(request.url).searchParams.get('farmId') === 'f2')
          return apiError(503, 'UNAVAILABLE', 'down');
      }),
    );
    useFarmScopeStore.setState({ selection });
    signInAs('sahib@shoomla.az');
    renderApp(ROUTES.parcel('f2k1'));
    expect(
      await screen.findByRole('heading', { name: /1-ci kvartal · Üzüm/ }, { timeout: 9000 }),
    ).toBeInTheDocument();
    // It stays: no fall back into the skeleton when the failed read is tried again.
    await delay(1500);
    expect(screen.getByRole('heading', { name: /1-ci kvartal · Üzüm/ })).toBeInTheDocument();
  },
  15_000,
);

test('gate G-2: an archived kvartal is not drawn from the «Bütün bağlar» cache while the read runs', async () => {
  const view = openAll('f1k4');
  await screen.findByRole('navigation', { name: t('land.detail.breadcrumb') });
  switchTo('f1');
  await view.user.click(await screen.findByRole('button', { name: t('land.detail.delete') }));
  const dialog = await screen.findByRole('dialog');
  await view.user.type(within(dialog).getByRole('textbox'), 'sınaq');
  await view.user.click(within(dialog).getByRole('button', { name: t('land.archive.confirm') }));
  await waitFor(() => expect(view.router.state.location.pathname).toBe(MODULE_PATHS.orchards));

  server.use(
    http.get(`${v1}/parcels/:id`, async () => {
      await delay(400); // then the seeded handler answers
    }),
  );
  switchTo('all');
  await act(() => view.router.navigate(ROUTES.parcel('f1k4')));
  expect(
    screen.queryByRole('navigation', { name: t('land.detail.breadcrumb') }),
  ).not.toBeInTheDocument();
  await waitFor(() => expect(view.router.state.location.pathname).toBe(MODULE_PATHS.orchards));
});

test('gate G-8: after a failed words read the next detail of that orchard waits again', async () => {
  let failing = true;
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  server.use(
    http.get(`${v1}/farm-settings`, async ({ request }) => {
      if (new URL(request.url).searchParams.get('farmId') !== 'f2') return undefined;
      if (failing) return apiError(503, 'UNAVAILABLE', 'down');
      await held; // then the seeded handler answers
      return undefined;
    }),
  );
  const view = openAll('f2k1');
  await screen.findByRole('heading', { name: /1-ci kvartal · Üzüm/ }, { timeout: 9000 });

  failing = false;
  await act(() => view.router.navigate(ROUTES.parcel('f2k2')));
  await delay(600);
  expect(screen.queryByRole('heading', { name: /2-ci kvartal/ })).not.toBeInTheDocument();
  release();
  expect(await heading(/2-ci parsel · Üzüm/)).toBeInTheDocument();
}, 20_000);
