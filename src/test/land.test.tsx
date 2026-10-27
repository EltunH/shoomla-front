import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

const t = i18n.t.bind(i18n);
// jsdom renders both the desktop table and the phone cards; assertions target the table.
const findTable = () => screen.findByRole('table');

test('lists the parcels of the selected orchard grouped by fruit, with backend figures', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const table = await findTable();

  expect(within(table).getByRole('columnheader', { name: 'Alma bağı' })).toBeInTheDocument();
  expect(within(table).getByRole('columnheader', { name: 'Şaftalı bağı' })).toBeInTheDocument();
  expect(within(table).getByRole('link', { name: '3-cü kvartal' })).toBeInTheDocument();
  // Şamaxı Bağı (f2) grows grapes; nothing of it belongs to the first orchard's list.
  expect(within(table).queryByText('Üzüm bağı')).not.toBeInTheDocument();
  // KPI row comes from the farm rollup: 4 parcels, 11,1 ha, 15 616 trees capacity.
  expect(await screen.findByText('11,1 ha')).toBeInTheDocument();
  expect(screen.getByText('15 616')).toBeInTheDocument();
});

test('creates a parcel through the wizard and opens it', async () => {
  signInAs('sahib@shoomla.az');
  const { user, router } = renderApp(MODULE_PATHS.orchards);
  await findTable();
  await user.click(screen.getByRole('button', { name: t('land.add', { term: 'Kvartal' }) }));

  const drawer = await screen.findByRole('dialog');
  await user.selectOptions(
    within(drawer).getByLabelText(t('land.wizard.product'), { exact: false }),
    'Alma',
  );
  await user.click(within(drawer).getByRole('button', { name: t('land.wizard.next') }));
  await user.type(within(drawer).getByLabelText(t('land.wizard.rowCount'), { exact: false }), '20');
  await user.type(within(drawer).getByLabelText(t('land.wizard.length'), { exact: false }), '150');
  await user.click(within(drawer).getByRole('button', { name: t('land.wizard.next') }));
  await user.click(
    within(drawer).getByRole('button', { name: t('land.wizard.create', { term: 'Kvartal' }) }),
  );

  // The new Alma parcel is appended after the three existing ones.
  expect(await screen.findByRole('heading', { name: /4-cü kvartal · Alma/ })).toBeInTheDocument();
  expect(router.state.location.pathname).toMatch(/^\/orchards\/prc-/);
});

test('client validation stops an empty start point on the first step', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.orchards);
  await findTable();
  await user.click(screen.getByRole('button', { name: t('land.add', { term: 'Kvartal' }) }));
  const drawer = await screen.findByRole('dialog');
  await user.clear(within(drawer).getByLabelText(t('land.wizard.startPoint'), { exact: false }));
  await user.click(within(drawer).getByRole('button', { name: t('land.wizard.next') }));

  expect(await within(drawer).findByText(t('validation.startPoint'))).toBeInTheDocument();
});

test('a backend R-29 rejection is shown on the rows step', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.orchards);
  await findTable();
  await user.click(screen.getByRole('button', { name: t('land.add', { term: 'Kvartal' }) }));
  const drawer = await screen.findByRole('dialog');
  await user.selectOptions(
    within(drawer).getByLabelText(t('land.wizard.product'), { exact: false }),
    'Alma',
  );
  await user.click(within(drawer).getByRole('button', { name: t('land.wizard.next') }));
  await user.type(within(drawer).getByLabelText(t('land.wizard.rowCount'), { exact: false }), '10');
  // 100 trees at 3 m need at least 300 m; the backend rejects 150 m (rule R-29).
  await user.type(
    within(drawer).getByLabelText(t('land.wizard.treesPerRow'), { exact: false }),
    '100',
  );
  await user.type(within(drawer).getByLabelText(t('land.wizard.length'), { exact: false }), '150');
  await user.click(within(drawer).getByRole('button', { name: t('land.wizard.next') }));
  await user.click(
    within(drawer).getByRole('button', { name: t('land.wizard.create', { term: 'Kvartal' }) }),
  );

  expect(await within(drawer).findByText(t('land.errors.rowLength'))).toBeInTheDocument();
  expect(
    within(drawer).getByLabelText(t('land.wizard.length'), { exact: false }),
  ).toBeInTheDocument();
});

test('the parcel detail shows attributes and row groups with the section split', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(ROUTES.parcel('f1k1'));

  expect(await screen.findByRole('heading', { name: /1-ci kvartal · Alma/ })).toBeInTheDocument();
  expect(screen.getByText('3,9 ha · tutum 5 880 ağac · 84 cərgə')).toBeInTheDocument();
  expect(await screen.findByText('Cərgə 1–84')).toBeInTheDocument();
  expect(screen.getByText('2-ci seksiya · 105 m · 35 ağac')).toBeInTheDocument();
});

test('archiving moves a parcel to the archive and it can be restored', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(ROUTES.parcel('f1k2'));
  await user.click(await screen.findByRole('button', { name: t('land.detail.archive') }));
  const dialog = await screen.findByRole('dialog');
  await user.click(within(dialog).getByRole('button', { name: t('land.archive.confirm') }));

  const archive = await screen.findByText(t('land.archived.title', { count: 1 }));
  expect(
    within(await findTable()).queryByRole('link', { name: '2-ci kvartal' }),
  ).not.toBeInTheDocument();
  await user.click(archive);
  await user.click(screen.getByRole('button', { name: t('land.archived.restore') }));
  expect(
    await within(await findTable()).findByRole('link', { name: '2-ci kvartal' }),
  ).toBeInTheDocument();
});

test('an agronomist sees the list only: no detail links, no write buttons, no rollup', async () => {
  signInAs('aqronom@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const table = await findTable();

  expect(within(table).getAllByText('1-ci kvartal')).toHaveLength(2);
  expect(within(table).queryByRole('link')).not.toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: t('land.add', { term: 'Kvartal' }) }),
  ).not.toBeInTheDocument();
  expect(screen.queryByText(t('land.kpi.area'))).not.toBeInTheDocument();
});
