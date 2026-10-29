import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

const t = i18n.t.bind(i18n);
const findList = () => screen.findByRole('heading', { name: t('plantings.list.title') });

test('lists the parcels of the orchard with their variety names; KPIs wait for the backend', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.plantings);
  await findList();

  expect(screen.getByRole('heading', { name: 'Alma' })).toBeInTheDocument();
  expect(screen.getByText('Golden · Fuji · Rozblov')).toBeInTheDocument();
  expect(screen.getByText('Cresthaven · Redhaven')).toBeInTheDocument();
  // Area from the land parcel, two decimals like the prototype list.
  expect(screen.getByText('3,88 ha')).toBeInTheDocument();
  // No rollup in the backend yet: the KPI values are «—» placeholders, never a frontend sum.
  expect(screen.getByText(t('plantings.kpi.trees'))).toBeInTheDocument();
  expect(screen.queryByText('15 616')).not.toBeInTheDocument();
  // Open season from GET /v1/seasons.
  expect(await screen.findByText('Quba Bağı · Alma · 01.01.2026 → açıq')).toBeInTheDocument();
});

test('opens a parcel, shows its plantings and records a loss', async () => {
  signInAs('sahib@shoomla.az');
  const { user, router } = renderApp(MODULE_PATHS.plantings);
  await findList();
  await user.click(screen.getAllByRole('button', { name: '1-ci kvartal' })[0]!);
  expect(router.state.location.search).toBe('?parcel=f1k1');

  const panel = await screen.findByRole('region', { name: 'Alma · 1-ci kvartal' });
  // Fuji carries the seeded loss of 150 trees (1 120 planted).
  await user.click(within(panel).getByRole('button', { name: /Fuji/ }));
  expect(
    within(panel).getByText(t('plantings.card.lossBadge', { count: 150 })),
  ).toBeInTheDocument();
  await user.click(within(panel).getByRole('button', { name: t('plantings.card.loss') }));

  const dialog = await screen.findByRole('dialog', { name: t('plantings.lossDialog.title') });
  await user.type(
    within(dialog).getByLabelText(t('plantings.lossDialog.qty'), { exact: false }),
    '10',
  );
  await user.click(within(dialog).getByRole('button', { name: t('plantings.lossDialog.submit') }));

  expect(
    await within(panel).findByText(t('plantings.card.lossBadge', { count: 160 })),
  ).toBeInTheDocument();
});

test('a second variety in a planted row needs a tree count (backend R-15)', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.plantings}?parcel=f1k2`);
  const panel = await screen.findByRole('region', { name: 'Alma · 2-ci kvartal' });
  await user.click(within(panel).getByRole('button', { name: t('plantings.panel.addHere') }));

  const drawer = await screen.findByRole('dialog', { name: t('plantings.drawer.newTitle') });
  // Search picker (prototype `mkSel`): focus opens the list, a click picks.
  await user.click(within(drawer).getByLabelText(t('plantings.drawer.variety'), { exact: false }));
  await user.click(await within(drawer).findByRole('option', { name: 'Fuji' }));
  await user.type(within(drawer).getByLabelText(t('plantings.drawer.fromRow')), '1');
  await user.type(within(drawer).getByLabelText(t('plantings.drawer.toRow')), '3');
  await user.click(within(drawer).getByRole('button', { name: t('plantings.drawer.create') }));
  expect(
    await within(drawer).findByText(t('plantings.drawer.errors.needCount', { rows: '1, 2, 3' })),
  ).toBeInTheDocument();

  await user.type(within(drawer).getByLabelText(t('plantings.drawer.treesPerRow')), '4');
  await user.click(within(drawer).getByRole('button', { name: t('plantings.drawer.create') }));
  expect(await within(panel).findByText(/Golden · Gala · Fuji|Fuji/)).toBeInTheDocument();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('the land detail records a planting for its parcel and lists the varieties', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(ROUTES.parcel('f1k4'));
  expect(await screen.findByText('Cresthaven, Redhaven')).toBeInTheDocument();
  await user.click(await screen.findByRole('button', { name: t('land.detail.addPlanting') }));

  const drawer = await screen.findByRole('dialog', { name: t('plantings.drawer.newTitle') });
  const parcel = within(drawer).getByLabelText(t('plantings.drawer.parcel'), { exact: false });
  expect(parcel).toHaveDisplayValue('Şaftalı bağı · 1-ci kvartal');
});

test('viewers read plantings but get no write buttons', async () => {
  signInAs('baxis@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.plantings}?parcel=f1k1`);
  const panel = await screen.findByRole('region', { name: 'Alma · 1-ci kvartal' });
  expect(screen.queryByRole('button', { name: t('plantings.add') })).not.toBeInTheDocument();
  expect(
    within(panel).queryByRole('button', { name: t('plantings.panel.addHere') }),
  ).not.toBeInTheDocument();
  await user.click(within(panel).getByRole('button', { name: /Golden/ }));
  expect(
    within(panel).queryByRole('button', { name: t('plantings.card.loss') }),
  ).not.toBeInTheDocument();
});

const openSeasons = async (user: ReturnType<typeof renderApp>['user']) => {
  await user.click(await screen.findByRole('button', { name: t('plantings.season.manage') }));
  return screen.findByRole('region', { name: t('plantings.season.panelTitle') });
};

test('the Sahib closes a season: backend warnings make the reason required', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.plantings);
  const panel = await openSeasons(user);
  // Orchard × variety maya from GET /v1/finance/maya, 4 decimals (backend golden data).
  expect(await within(panel).findByText('0,1601 ₼/kq')).toBeInTheDocument();
  expect(within(panel).getByText('5 000 kq (+120 cavan)')).toBeInTheDocument();

  const [appleClose] = within(panel).getAllByRole('button', { name: t('plantings.season.close') });
  await user.click(appleClose!);
  const dialog = await screen.findByRole('dialog', {
    name: t('plantings.closeDialog.title', { name: 'Quba Bağı · Alma' }),
  });
  await user.click(within(dialog).getByRole('button', { name: t('plantings.closeDialog.submit') }));
  // Gala and Rozblov are planted but have no harvest: the backend answers R-07a-checks.
  expect(
    await within(dialog).findByText(t('plantings.closeDialog.warnings.UNFINISHED_VARIETY')),
  ).toBeInTheDocument();
  await user.click(within(dialog).getByRole('button', { name: t('plantings.closeDialog.submit') }));
  expect(await within(dialog).findByText(t('validation.reasonTooShort'))).toBeInTheDocument();

  await user.type(within(dialog).getByRole('textbox'), 'Yığım bitdi');
  await user.click(within(dialog).getByRole('button', { name: t('plantings.closeDialog.submit') }));
  expect(await screen.findByText(t('plantings.closeDialog.done'))).toBeInTheDocument();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(
    await within(panel).findByRole('button', {
      name: `▸ ${t('plantings.season.archive', { count: 2 })}`,
    }),
  ).toBeInTheDocument();
});

test('the Sahib reopens the last closed season; the next one is removed', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.plantings);
  const panel = await openSeasons(user);
  await user.click(
    within(panel).getByRole('button', { name: `▸ ${t('plantings.season.archive', { count: 1 })}` }),
  );
  await user.click(within(panel).getByRole('button', { name: t('plantings.season.reopen') }));

  const dialog = await screen.findByRole('dialog', {
    name: t('plantings.reopenDialog.title', { name: 'Quba Bağı · Alma' }),
  });
  expect(within(dialog).getByText(/01\.01\.2025 → 31\.12\.2025/)).toBeInTheDocument();
  await user.type(within(dialog).getByRole('textbox'), 'Səhv bağlanıb');
  await user.click(
    within(dialog).getByRole('button', { name: t('plantings.reopenDialog.submit') }),
  );

  expect(await screen.findByText('Quba Bağı · Alma · 01.01.2025 → açıq')).toBeInTheDocument();
});

test('a manager reads the season panel but cannot close or reopen', async () => {
  signInAs('menecer@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.plantings);
  const panel = await openSeasons(user);
  expect(await within(panel).findByText('0,1601 ₼/kq')).toBeInTheDocument();
  expect(
    within(panel).queryByRole('button', { name: t('plantings.season.close') }),
  ).not.toBeInTheDocument();
});

test('replants a loss from the history; full rows offer the «yeri doldurulub» mark', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.plantings}?parcel=f1k1&tab=history`);
  const panel = await screen.findByRole('region', { name: 'Alma · 1-ci kvartal' });
  const replantButtons = () =>
    within(panel).queryAllByRole('button', { name: t('plantings.history.replant') });
  // Each planting's losses load with its card: Fuji (e2) first, then Rozblov (e3).
  await waitFor(() => expect(replantButtons()).toHaveLength(2));

  await user.click(replantButtons()[0]!);
  let dialog = await screen.findByRole('dialog', {
    name: t('plantings.replantDialog.title', { variety: 'Fuji' }),
  });
  await user.click(
    within(dialog).getByRole('button', { name: t('plantings.replantDialog.submit') }),
  );
  expect(await screen.findByText(t('plantings.replantDialog.done'))).toBeInTheDocument();
  await waitFor(() => expect(replantButtons()).toHaveLength(1));

  await user.click(replantButtons()[0]!);
  dialog = await screen.findByRole('dialog', {
    name: t('plantings.replantDialog.title', { variety: 'Rozblov' }),
  });
  await user.click(
    within(dialog).getByRole('button', { name: t('plantings.replantDialog.submit') }),
  );
  expect(await within(dialog).findByText(t('plantings.replantDialog.blocked'))).toBeInTheDocument();
  await user.click(within(dialog).getByRole('button', { name: t('plantings.replantDialog.fill') }));
  expect(await screen.findByText(t('plantings.replantDialog.filled'))).toBeInTheDocument();
  await waitFor(() => expect(replantButtons()).toHaveLength(0));
  // Both losses now carry the «yeri doldurulub» stamp from the backend.
  expect(within(panel).getAllByText(/→ yeri doldurulub/)).toHaveLength(2);
});
