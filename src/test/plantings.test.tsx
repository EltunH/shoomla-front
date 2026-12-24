import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';
import { BASE_TERMS } from './terms';

const t = i18n.t.bind(i18n);
const findList = () =>
  screen.findByRole('heading', { name: t('plantings.list.title', BASE_TERMS) });

test('lists the parcels of the orchard with their variety names', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.plantings);
  await findList();

  // The product names come from their own read, which can land after the list (seen under the pre-commit load).
  expect(await screen.findByRole('heading', { name: 'Alma' })).toBeInTheDocument();
  expect(screen.getByText('Golden · Fuji · Rozblov')).toBeInTheDocument();
  expect(screen.getByText('Cresthaven · Redhaven')).toBeInTheDocument();
  // Area from the land parcel, two decimals like the prototype list.
  expect(screen.getByText('3,88 ha')).toBeInTheDocument();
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
    within(panel).getByText(t('plantings.card.treesBadge', { count: 150 })),
  ).toBeInTheDocument();
  await user.click(within(panel).getByRole('button', { name: t('plantings.card.loss') }));

  const dialog = await screen.findByRole('dialog', { name: t('plantings.lossDialog.title') });
  await user.type(
    within(dialog).getByLabelText(t('plantings.lossDialog.qty'), { exact: false }),
    '10',
  );
  await user.click(within(dialog).getByRole('button', { name: t('plantings.lossDialog.submit') }));

  expect(
    await within(panel).findByText(t('plantings.card.treesBadge', { count: 160 })),
  ).toBeInTheDocument();
});

test('a second variety in a planted row needs a tree count (backend R-15)', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.plantings}?parcel=f1k2`);
  const panel = await screen.findByRole('region', { name: 'Alma · 2-ci kvartal' });
  await user.click(
    within(panel).getByRole('button', { name: t('plantings.panel.addHere', BASE_TERMS) }),
  );

  const drawer = await screen.findByRole('dialog', { name: t('plantings.drawer.newTitle') });
  // Search picker (prototype `mkSel`): focus opens the list, a click picks.
  await user.click(within(drawer).getByLabelText(t('plantings.drawer.variety'), { exact: false }));
  await user.click(await within(drawer).findByRole('option', { name: 'Fuji' }));
  await user.type(within(drawer).getByLabelText(t('plantings.drawer.fromRow')), '1');
  await user.type(within(drawer).getByLabelText(t('plantings.drawer.toRow')), '3');
  // Golden on rows 1-3: the needCnt banner asks for a count and the save stays grey (P:13393-13396, P:13427).
  const save = within(drawer).getByRole('button', { name: t('plantings.drawer.create') });
  expect(
    await within(drawer).findByText(t('plantings.drawer.checks.rowLabel', { rows: '1–3' })),
  ).toBeInTheDocument();
  expect(save).toBeDisabled();

  await user.type(within(drawer).getByLabelText(t('plantings.drawer.treesPerRow')), '4');
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  expect(await within(panel).findByText(/Golden · Gala · Fuji|Fuji/)).toBeInTheDocument();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('the land detail records a planting for its parcel and lists the varieties', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(ROUTES.parcel('f1k4'));
  expect(await screen.findByText('Cresthaven, Redhaven')).toBeInTheDocument();
  await user.click(await screen.findByRole('button', { name: t('land.detail.addPlanting') }));

  const drawer = await screen.findByRole('dialog', { name: t('plantings.drawer.newTitle') });
  const parcel = within(drawer).getByLabelText(t('plantings.drawer.parcel', BASE_TERMS), {
    exact: false,
  });
  expect(parcel).toHaveDisplayValue('Şaftalı bağı · 1-ci kvartal');
});

test('viewers read plantings but get no write buttons', async () => {
  signInAs('baxis@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.plantings}?parcel=f1k1`);
  const panel = await screen.findByRole('region', { name: 'Alma · 1-ci kvartal' });
  expect(screen.queryByRole('button', { name: t('plantings.add') })).not.toBeInTheDocument();
  expect(
    within(panel).queryByRole('button', { name: t('plantings.panel.addHere', BASE_TERMS) }),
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
  // Orchard × variety maya from GET /v1/finance/maya, 4 decimals (BW8j5: the finance mock's records; the young
  // harvest is the pending key beside the DTO, BR-64).
  // Golden 5 t (gate BG3 G-26: the golden data's harvest, also in the finance records).
  expect(await within(panel).findByText('0,2845 ₼/kq')).toBeInTheDocument();
  expect(within(panel).getByText('5 t (+120 cavan)')).toBeInTheDocument();

  const [appleClose] = within(panel).getAllByRole('button', { name: t('plantings.season.close') });
  await user.click(appleClose!);
  const dialog = await screen.findByRole('dialog', {
    name: t('plantings.closeDialog.title', { name: 'Quba Bağı · Alma' }),
  });
  // The backend's checks show on open (AN-140): Fuji, Gala and Rozblov are not done, so the reason is required and the
  // save stays grey until it holds 3 characters (P:14505).
  const submit = within(dialog).getByRole('button', { name: t('plantings.closeDialog.submit') });
  expect(
    await within(dialog).findByText(
      t('plantings.closeDialog.checks.varietiesOpen', { names: 'Fuji, Gala, Rozblov' }),
    ),
  ).toBeInTheDocument();
  expect(submit).toBeDisabled();

  await user.type(within(dialog).getByRole('textbox'), 'Yığım bitdi');
  await waitFor(() => expect(submit).toBeEnabled());
  await user.click(submit);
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
  expect(await within(panel).findByText('0,2845 ₼/kq')).toBeInTheDocument();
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
  // The free places load first (AN-31); then the save is live.
  const submit = within(dialog).getByRole('button', { name: t('plantings.replantDialog.submit') });
  await waitFor(() => expect(submit).toBeEnabled());
  await user.click(submit);
  expect(await screen.findByText(t('plantings.replantDialog.done'))).toBeInTheDocument();
  await waitFor(() => expect(replantButtons()).toHaveLength(1));

  await user.click(replantButtons()[0]!);
  dialog = await screen.findByRole('dialog', {
    name: t('plantings.replantDialog.title', { variety: 'Rozblov' }),
  });
  // Rozblov's rows are full: the dialog opens blocked (AN-31 read on open, PL-31).
  expect(await within(dialog).findByText(t('plantings.replantDialog.blocked'))).toBeInTheDocument();
  await user.click(within(dialog).getByRole('button', { name: t('plantings.replantDialog.fill') }));
  expect(await screen.findByText(t('plantings.replantDialog.filled'))).toBeInTheDocument();
  await waitFor(() => expect(replantButtons()).toHaveLength(0));
  // Both losses now carry the «yeri doldurulub» stamp from the backend.
  expect(within(panel).getAllByText(/→ yeri doldurulub/)).toHaveLength(2);
});

// S4 (owner rule 2026-11-09): one request per click on a busy machine, a spinner while it runs.

test('S4 RB-21: «İtkini qeyd et» is busy and the dialog cannot be cancelled while it runs; one POST', async () => {
  const posts = recordRequests('POST', /\/losses$/);
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.plantings}?parcel=f1k1`);
  const panel = await screen.findByRole('region', { name: 'Alma · 1-ci kvartal' });
  await user.click(within(panel).getByRole('button', { name: /Fuji/ }));
  await user.click(within(panel).getByRole('button', { name: t('plantings.card.loss') }));
  const dialog = await screen.findByRole('dialog', { name: t('plantings.lossDialog.title') });
  await user.type(
    within(dialog).getByLabelText(t('plantings.lossDialog.qty'), { exact: false }),
    '10',
  );
  const submit = within(dialog).getByRole('button', { name: t('plantings.lossDialog.submit') });
  await slowDoubleClick(submit);
  expect(submit).toHaveAttribute('aria-busy', 'true');
  expect(
    within(dialog).getByRole('button', { name: t('plantings.lossDialog.cancel') }),
  ).toBeDisabled();
  expect(
    await within(panel).findByText(t('plantings.card.treesBadge', { count: 160 })),
  ).toBeInTheDocument();
  expect(posts).toHaveLength(1);
});
