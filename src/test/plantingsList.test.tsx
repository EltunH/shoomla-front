import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { db } from '@/mocks/db';
import { server } from './server';
import { BASE_TERMS, PARSEL_TERMS } from './terms';

// «Kvartallar» list rows and the KPI cards (docs/inventory/plantings-parcel-list.md, behaviour table; ids I-n).
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const kpi = (label: string) => screen.findByRole('group', { name: label });
const rowOf = (name: string, index = 0) =>
  screen.getAllByRole('button', { name })[index]!.closest('li')!;
const openList = async (farm: string = 'f1', { rows = true, email = 'sahib@shoomla.az' } = {}) => {
  signInAs(email);
  useFarmScopeStore.setState({ selection: farm });
  const app = renderApp(MODULE_PATHS.plantings);
  await screen.findByRole('heading', {
    name: t('plantings.list.title', farm === 'f2' ? PARSEL_TERMS : BASE_TERMS),
  });
  if (rows) await screen.findAllByRole('button', { name: /(kvartal|parsel)$/ });
  return app;
};
const KPI_ZERO = {
  plantedAreaM2: 0,
  plantedParcelCount: 0,
  liveTrees: 0,
  varietyCount: 0,
  harvestMatureGram: 0,
  harvestYoungGram: 0,
};

test('I-4..I-7: the KPI cards show the backend figures of one orchard', async () => {
  await openList('f1');
  const area = await kpi(t('plantings.kpi.area'));
  expect(await within(area).findByText('11,1 ha')).toBeInTheDocument();
  expect(within(area).getByText('4 kvartal')).toBeInTheDocument();
  const trees = await kpi(t('plantings.kpi.trees'));
  expect(within(trees).getByText('15 446')).toBeInTheDocument();
  expect(within(trees).getByText('6 sort')).toBeInTheDocument();
  const harvest = await kpi(t('plantings.kpi.harvest'));
  expect(within(harvest).getByText('10 t')).toBeInTheDocument();
  expect(within(harvest).getByText('mayaya girən · +120 kq cavan')).toBeInTheDocument();
  for (const card of [area, trees, harvest]) {
    expect(within(card).queryByText(t('common.soon'))).not.toBeInTheDocument();
  }
});

test('I-6 / I-7: no mature harvest is «—»; a young harvest joins the sub-line', async () => {
  await openList('f2');
  const harvest = await kpi(t('plantings.kpi.harvest'));
  expect(await within(harvest).findByText('—')).toBeInTheDocument();
  // Only f2k3 (young) harvested: the seed state gate G-11 asked for.
  expect(within(harvest).getByText('mayaya girən · +50 kq cavan')).toBeInTheDocument();
  // f2k4 has no planting: 3 of 4 parcels count; the sub-line names the orchard's term (owner Q128, F2a I-2).
  expect(within(await kpi(t('plantings.kpi.area'))).getByText('3 parsel')).toBeInTheDocument();
});

test('I-9: «Bütün bağlar» shows one total over every orchard; a variety name counts once', async () => {
  await openList(ALL_FARMS);
  const area = await kpi(t('plantings.kpi.area'));
  expect(await within(area).findByText('20,1 ha')).toBeInTheDocument();
  expect(within(area).getByText('7 kvartal')).toBeInTheDocument();
  const trees = await kpi(t('plantings.kpi.trees'));
  expect(within(trees).getByText('41 868')).toBeInTheDocument();
  expect(within(trees).getByText('8 sort')).toBeInTheDocument();
});

test('I-8 / I-23: an orchard without parcels says «Kvartal tapılmadı.» and the KPIs are zero', async () => {
  server.use(
    http.get(`${v1}/parcels`, () =>
      HttpResponse.json({ data: [], meta: { page: 1, limit: 100, total: 0, totalCapped: false } }),
    ),
    http.get(`${v1}/plantings/kpis`, () => HttpResponse.json({ data: KPI_ZERO })),
  );
  await openList('f1', { rows: false });
  expect(await screen.findByText(t('plantings.list.noResults', BASE_TERMS))).toBeInTheDocument();
  const area = await kpi(t('plantings.kpi.area'));
  expect(await within(area).findByText('0,0 ha')).toBeInTheDocument();
  expect(within(area).getByText('0 kvartal')).toBeInTheDocument();
  const trees = await kpi(t('plantings.kpi.trees'));
  expect(within(trees).getByText('0')).toBeInTheDocument();
  expect(within(trees).getByText('0 sort')).toBeInTheDocument();
  const harvest = await kpi(t('plantings.kpi.harvest'));
  expect(within(harvest).getByText('—')).toBeInTheDocument();
  expect(within(harvest).getByText('mayaya girən')).toBeInTheDocument();
});

test('gate G-11: the seed orchard «Test Bağı» has no parcel: «Kvartal tapılmadı.», zero KPIs', async () => {
  await openList('f3', { rows: false, email: 'yeni@shoomla.az' });
  expect(await screen.findByText(t('plantings.list.noResults', BASE_TERMS))).toBeInTheDocument();
  const area = await kpi(t('plantings.kpi.area'));
  expect(await within(area).findByText('0,0 ha')).toBeInTheDocument();
  expect(within(area).getByText('0 kvartal')).toBeInTheDocument();
});

test('I-24: a failed KPI read shows an error with retry and keeps the list', async () => {
  let calls = 0;
  server.use(
    http.get(`${v1}/plantings/kpis`, () => {
      calls += 1;
      return calls === 1
        ? HttpResponse.json({ error: { code: 'INTERNAL', message: 'down' } }, { status: 500 })
        : HttpResponse.json({ data: { ...KPI_ZERO, liveTrees: 7 } });
    }),
  );
  const { user } = await openList('f1');
  const retry = await screen.findByRole('button', { name: t('common.actions.retry') });
  expect(screen.getAllByRole('button', { name: '1-ci kvartal' }).length).toBeGreaterThan(0);
  await user.click(retry);
  expect(within(await kpi(t('plantings.kpi.trees'))).getByText('7')).toBeInTheDocument();
});

test('I-12..I-17: a row shows live trees, the maturity chip and this season harvest', async () => {
  await openList('f1');
  await waitFor(() =>
    expect(within(rowOf('1-ci kvartal')).getByText('5 710 ağac')).toBeInTheDocument(),
  );
  const mature = rowOf('1-ci kvartal');
  expect(within(mature).getByText(t('plantings.panel.maturity.MATURE'))).toBeInTheDocument();
  // 3 000 kq Golden + 1 000 kq Fuji, the finance work facts (gate BG3 G-26).
  expect(within(mature).getByText('4 t')).toBeInTheDocument();
  const young = rowOf('2-ci kvartal');
  expect(within(young).getByText('6 000 ağac')).toBeInTheDocument();
  expect(within(young).getByText('cavan · 2027')).toBeInTheDocument();
  expect(within(young).getByText('+120 kq cavan')).toBeInTheDocument();
  expect(within(mature).queryByText(t('common.soon'))).not.toBeInTheDocument();
});

test('I-13 / I-15 / I-17 / I-18: a parcel without planting shows «—» trees, the «—» chip and «+ Əkmə», no yield', async () => {
  const { user, router } = await openList('f2');
  // f2 has «2-ci parsel» under Alma (no planting, listed first) and under Üzüm.
  const empty = rowOf('2-ci parsel', 0);
  await waitFor(() => expect(within(empty).getAllByText('—')).toHaveLength(2));
  // L-18: «+ Əkmə» opens the drawer on this parcel; the row underneath does not open the panel (P:16676).
  await user.click(within(empty).getByRole('button', { name: t('plantings.list.addPlanting') }));
  const drawer = await screen.findByRole('dialog', { name: t('plantings.drawer.newTitle') });
  expect(
    within(drawer).getByLabelText(t('plantings.drawer.parcel', PARSEL_TERMS), { exact: false }),
  ).toHaveDisplayValue(/2-ci parsel/);
  expect(router.state.location.search).toBe('');
});

test('I-22: the search ignores case and spaces and finds «əkmə yoxdur»; the KPIs stay', async () => {
  const { user } = await openList('f1');
  const box = screen.getByPlaceholderText(t('plantings.list.searchPlaceholder', BASE_TERMS));
  await user.type(box, 'FUJI');
  expect(
    screen.getAllByRole('button', { name: /kvartal$/ }).map((item) => item.textContent),
  ).toEqual(['1-ci kvartal', '3-cü kvartal']);
  await user.clear(box);
  await user.type(box, '  fuji  ');
  expect(screen.getAllByRole('button', { name: /kvartal$/ })).toHaveLength(2);
  // The prototype searches «name product varieties» as one text, so a query may span them.
  await user.clear(box);
  await user.type(box, '1-ci kvartal alma');
  expect(screen.getAllByRole('button', { name: /kvartal$/ })).toHaveLength(1);
  await user.clear(box);
  await user.type(box, 'zzz');
  expect(screen.getByText(t('plantings.list.noResults', BASE_TERMS))).toBeInTheDocument();
  expect(within(await kpi(t('plantings.kpi.trees'))).getByText('15 446')).toBeInTheDocument();
  await user.clear(box);
  expect(screen.getAllByRole('button', { name: /kvartal$/ })).toHaveLength(4);
  cleanup();

  const second = await openList('f2');
  await second.user.type(
    screen.getByPlaceholderText(t('plantings.list.searchPlaceholder', PARSEL_TERMS)),
    'ƏKMƏ',
  );
  expect(
    screen.getAllByRole('button', { name: /parsel$/ }).map((item) => item.textContent),
  ).toEqual(['2-ci parsel']);
});

test('I-24: a failed summary read keeps the rows with «—» and offers retry', async () => {
  server.use(
    http.get(`${v1}/plantings/parcel-summary`, () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'down' } }, { status: 500 }),
    ),
  );
  await openList('f1');
  expect(
    await screen.findByRole('button', { name: t('common.actions.retry') }),
  ).toBeInTheDocument();
  expect(within(rowOf('1-ci kvartal')).queryByText(/ağac$/)).not.toBeInTheDocument();
});

test('I-12 / I-14 in «Bütün bağlar»: rows carry trees and the chip, no «+ Əkmə» (OQ-2 c)', async () => {
  await openList(ALL_FARMS);
  await screen.findByRole('heading', { name: 'Quba Bağı · Alma' });
  await waitFor(() =>
    expect(within(rowOf('1-ci kvartal')).getByText('5 710 ağac')).toBeInTheDocument(),
  );
  expect(
    screen.queryByRole('button', { name: t('plantings.list.addPlanting') }),
  ).not.toBeInTheDocument();
});

test('edge set: Escape keeps the search text, like the prototype text input (P:1075)', async () => {
  await openList('f1');
  // A `type="search"` field is cleared by Escape in Chromium; the prototype field is a plain text input.
  const box = screen.getByRole('textbox', { name: t('plantings.list.searchLabel', BASE_TERMS) });
  expect(box).toHaveAttribute('placeholder', t('plantings.list.searchPlaceholder', BASE_TERMS));
});

test('edge set: a double click on a row opens and closes the panel on desktop (P:16677)', async () => {
  const { user, router } = await openList('f1');
  await user.dblClick(screen.getAllByRole('button', { name: '1-ci kvartal' })[0]!);
  await waitFor(() => expect(router.state.location.search).toBe(''));
  expect(screen.queryByRole('region', { name: 'Alma · 1-ci kvartal' })).not.toBeInTheDocument();
});

test('gate G-1: one orchard lists its product groups by name, like «Bütün bağlar» (P:16681)', async () => {
  await openList('f2');
  // The catalogue has Üzüm before Alma; the prototype sorts «Alma» first.
  const groups = screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent);
  expect(groups).toEqual(['Alma', 'Üzüm']);
});

test('gate G-2: «Bütün bağlar» shows a failed summary read with retry', async () => {
  server.use(
    http.get(`${v1}/plantings/parcel-summary`, () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'down' } }, { status: 500 }),
    ),
  );
  await openList(ALL_FARMS);
  expect(
    (await screen.findAllByRole('button', { name: t('common.actions.retry') })).length,
  ).toBeGreaterThan(0);
});

test('gate G-3: the search text stays across an orchard switch and leaving the screen (P:9022)', async () => {
  const { user, router } = await openList('f1');
  await user.type(
    screen.getByPlaceholderText(t('plantings.list.searchPlaceholder', BASE_TERMS)),
    'fuji',
  );
  useFarmScopeStore.setState({ selection: 'f2' });
  await waitFor(() =>
    expect(
      screen.getByPlaceholderText(t('plantings.list.searchPlaceholder', PARSEL_TERMS)),
    ).toHaveValue('fuji'),
  );
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  await screen.findByRole('heading', { name: 'Quba Bağı · Alma' });
  expect(
    screen.getByPlaceholderText(t('plantings.list.searchPlaceholder', BASE_TERMS)),
  ).toHaveValue('fuji');
  useFarmScopeStore.setState({ selection: 'f1' });
  await router.navigate(MODULE_PATHS.materials);
  await waitFor(() =>
    expect(
      screen.queryByPlaceholderText(t('plantings.list.searchPlaceholder', BASE_TERMS)),
    ).not.toBeInTheDocument(),
  );
  await router.navigate(MODULE_PATHS.plantings);
  expect(
    await screen.findByPlaceholderText(t('plantings.list.searchPlaceholder', BASE_TERMS)),
  ).toHaveValue('fuji');
});

const archive = (parcelId: string) => {
  const parcel = db.parcels.find((item) => item.id === parcelId)!;
  parcel.status = 'ARCHIVED';
};

test('gate G-4 / OQ-27 b: an archived kvartal stays in the list and in the KPIs (P:16680)', async () => {
  archive('f1k3');
  await openList('f1');
  expect(
    screen.getAllByRole('button', { name: /kvartal$/ }).map((item) => item.textContent),
  ).toEqual(['1-ci kvartal', '2-ci kvartal', '3-cü kvartal', '1-ci kvartal']);
  const area = await kpi(t('plantings.kpi.area'));
  expect(await within(area).findByText('11,1 ha')).toBeInTheDocument();
  expect(within(area).getByText('4 kvartal')).toBeInTheDocument();
  cleanup();

  await openList(ALL_FARMS);
  await screen.findByRole('heading', { name: 'Quba Bağı · Alma' });
  expect(screen.getByRole('button', { name: '3-cü kvartal' })).toBeInTheDocument();
});

test('OQ-28 a: an archived empty kvartal shows the «—» chip but no «+ Əkmə»', async () => {
  archive('f2k4');
  await openList('f2');
  const empty = rowOf('2-ci parsel', 0);
  expect(within(empty).getByText(t('plantings.list.noPlanting'))).toBeInTheDocument();
  expect(
    within(empty).queryByRole('button', { name: t('plantings.list.addPlanting') }),
  ).not.toBeInTheDocument();
});

const openPanelOf = async (parcelId: string, name: string) => {
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection: 'f1' });
  const app = renderApp(`${MODULE_PATHS.plantings}?parcel=${parcelId}`);
  return { ...app, panel: await screen.findByRole('region', { name }) };
};

test('closeout G-12 / G-14, OQ-29 a: an archived parcel panel is view only', async () => {
  archive('f1k3');
  const { user, panel } = await openPanelOf('f1k3', 'Alma · 3-cü kvartal');
  expect(
    within(panel).queryByRole('button', { name: t('plantings.panel.addHere', BASE_TERMS) }),
  ).not.toBeInTheDocument();
  await user.click(within(panel).getByRole('button', { name: /Golden/ }));
  for (const name of [
    t('plantings.card.edit'),
    t('plantings.card.loss'),
    t('plantings.card.delete'),
  ]) {
    expect(within(panel).queryByRole('button', { name })).not.toBeInTheDocument();
  }
});

test('closeout G-13: the move targets leave archived parcels out (P:13615)', async () => {
  archive('f1k3');
  const { user, panel } = await openPanelOf('f1k1', 'Alma · 1-ci kvartal');
  await user.click(within(panel).getByRole('button', { name: /Fuji/ }));
  await user.click(within(panel).getByRole('button', { name: t('plantings.card.loss') }));
  const dialog = await screen.findByRole('dialog', { name: t('plantings.lossDialog.title') });
  await user.click(
    within(dialog).getByRole('button', { name: t('plantings.lossDialog.modeMove') }),
  );
  const target = within(dialog).getByLabelText(t('plantings.lossDialog.target', BASE_TERMS), {
    exact: false,
  });
  const options = within(target)
    .getAllByRole('option')
    .map((item) => item.textContent);
  expect(options).not.toContain('Alma · 3-cü kvartal');
  expect(options).toContain('Alma · 2-ci kvartal');
});
