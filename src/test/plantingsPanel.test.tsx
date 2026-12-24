import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { db } from '@/mocks/db';
import { withCounts } from '@/mocks/plantings';
import { page } from '@/mocks/respond';
import { env } from '@/shared/config/env';
import { server } from './server';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { BASE_TERMS, PARSEL_TERMS } from './terms';

// Parcel panel and loss dialog of «Əkmələr» (docs/inventory/plantings-parcel-panel.md, plantings-loss-dialog.md).
const t = i18n.t.bind(i18n);
const openPanel = async (parcelId: string, name: string, tab = '') => {
  const app = renderApp(`${MODULE_PATHS.plantings}?parcel=${parcelId}${tab}`);
  const panel = await screen.findByRole('region', { name });
  return { ...app, panel };
};

test('the panel header shows live trees, maturity and this season harvest from the backend', async () => {
  signInAs('sahib@shoomla.az');
  const { panel } = await openPanel('f1k1', 'Alma · 1-ci kvartal');
  expect(await within(panel).findByText(t('plantings.panel.maturity.MATURE'))).toBeInTheDocument();
  // 3 000 kq Golden + 1 000 kq Fuji (the finance work facts, gate BG3 G-26): tons from 1 000 kq (owner OQ-15).
  expect(within(panel).getAllByText('4 t').length).toBeGreaterThan(0);
  expect(within(panel).getByText(/3,88 ha · .+ ağac · 3 sort/)).toBeInTheDocument();
  // Variety yield on the variety row, colour square before the name.
  expect(within(panel).getByText('3 t')).toBeInTheDocument();
});

test('a young parcel shows «cavan · year» and its harvest as young', async () => {
  signInAs('sahib@shoomla.az');
  const { panel } = await openPanel('f1k2', 'Alma · 2-ci kvartal');
  expect(await within(panel).findByText('cavan · 2027')).toBeInTheDocument();
  expect(within(panel).getByText('+120 kq cavan')).toBeInTheDocument();
});

test('a parcel without planting has no tabs and no extra text', async () => {
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection: 'f2' });
  const { panel } = await openPanel('f2k4', 'Alma · 2-ci parsel');
  // f2k4: 10 rows of 100 m and 10 of 60 m, rows 4 m apart (two lengths since gate D3 G-10).
  expect(within(panel).getByText('0,64 ha · — · əkmə yoxdur')).toBeInTheDocument();
  expect(
    within(panel).queryByRole('button', { name: t('plantings.panel.tabs.varieties') }),
  ).not.toBeInTheDocument();
});

/** The planting list with the age figures the backend does not send yet (b2.md R-1): the card shows them once they come. */
function serveAges() {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/plantings`, () => {
      const rows = db.plantings.flatMap((record) => {
        const parcel = db.parcels.find((item) => item.id === record.parcelId);
        if (parcel?.farmId !== 'f1') return [];
        const currentAge = new Date().getFullYear() - Number(record.plantDate.slice(0, 4));
        const full = withCounts(record, parcel, db.losses);
        return [{ ...full, currentAge, lifeStage: 'PEAK', lifePercent: 32 }];
      });
      return page(rows, { page: 1, limit: 100, total: rows.length });
    }),
  );
}

test('the expanded card shows current age, area, section and the life stage', async () => {
  serveAges();
  signInAs('sahib@shoomla.az');
  const { user, panel } = await openPanel('f1k1', 'Alma · 1-ci kvartal');
  await user.click(within(panel).getByRole('button', { name: /Golden/ }));
  const age = new Date().getFullYear() - 2018;
  expect(within(panel).getByText(t('plantings.card.years', { count: age }))).toBeInTheDocument();
  expect(
    within(panel).getByText(t('plantings.card.lifeStandard', { age, life: 25, product: 'Alma' })),
  ).toBeInTheDocument();
  expect(within(panel).getByText(t('plantings.card.stages.PEAK'))).toBeInTheDocument();
  // Whole-row plantings have no «Seksiya» line (P:1137).
  expect(
    within(panel).queryByText(t('plantings.card.section', BASE_TERMS)),
  ).not.toBeInTheDocument();
});

test('the row map tab draws the parcel rows and the legend', async () => {
  signInAs('sahib@shoomla.az');
  const { user, panel } = await openPanel('f1k1', 'Alma · 1-ci kvartal');
  await user.click(within(panel).getByRole('button', { name: t('plantings.panel.tabs.rowMap') }));
  expect(
    within(panel).getByText(t('plantings.rowMap.summary', { rows: 84, count: 3 })),
  ).toBeInTheDocument();
  expect(
    within(panel).getByText(t('plantings.rowMap.legend', { count: 16, rows: '60–75' })),
  ).toBeInTheDocument();
  // The strip note sits in the «i» beside the title (LT, ltPlantingsText.test.tsx).
  expect(within(panel).queryByText(t('plantings.rowMap.noteMixed'))).toBeNull();
  expect(within(panel).getByTitle('Fuji · cərgə 60–75')).toBeInTheDocument();
});

test('Tarixçə lists the season cards of a planting', async () => {
  signInAs('sahib@shoomla.az');
  const { panel } = await openPanel('f1k1', 'Alma · 1-ci kvartal', '&tab=history');
  expect(await within(panel).findByText('2024')).toBeInTheDocument();
  expect(within(panel).getByText('6 t')).toBeInTheDocument();
  expect(within(panel).getByText(t('plantings.history.noCost'))).toBeInTheDocument();
  expect(within(panel).getByText(t('plantings.history.pending'))).toBeInTheDocument();
});

test('delete: blocked by work entries, allowed otherwise with a confirm', async () => {
  signInAs('sahib@shoomla.az');
  const { user, panel } = await openPanel('f1k4', 'Şaftalı · 1-ci kvartal');
  await user.click(within(panel).getByRole('button', { name: /Cresthaven/ }));
  await user.click(within(panel).getByRole('button', { name: t('plantings.card.delete') }));
  const dialog = await screen.findByRole('dialog', { name: t('plantings.deleteDialog.title') });
  expect(await within(dialog).findByText(/iş qeydi var/)).toBeInTheDocument();
  // Grey but clickable, so the click can say why (P:13565, plantingDelete.test.tsx I-6).
  expect(
    within(dialog).getByRole('button', { name: t('plantings.deleteDialog.confirm') }),
  ).toHaveAttribute('aria-disabled', 'true');
});

test('a section planting shows its section; without work entries the delete goes through the confirm', async () => {
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection: 'f2' });
  const { user, panel } = await openPanel('f2k3', 'Alma · 1-ci parsel');
  const golden = () => within(panel).queryAllByRole('button', { name: /Golden/ });
  expect(golden()).toHaveLength(2);
  await user.click(golden()[1]!);
  expect(
    within(panel).getByText(
      t('plantings.card.onlySection', { ordinal: '2-ci', n: 2, ...PARSEL_TERMS }),
    ),
  ).toBeInTheDocument();
  await user.click(within(panel).getByRole('button', { name: t('plantings.card.delete') }));
  const dialog = await screen.findByRole('dialog', { name: t('plantings.deleteDialog.title') });
  await waitFor(() =>
    expect(
      within(dialog).getByRole('button', { name: t('plantings.deleteDialog.confirm') }),
    ).toBeEnabled(),
  );
  await user.click(
    within(dialog).getByRole('button', { name: t('plantings.deleteDialog.confirm') }),
  );
  expect(await screen.findByText(t('plantings.deleteDialog.done'))).toBeInTheDocument();
  await waitFor(() => expect(golden()).toHaveLength(1));
});

test('loss dialog checks rows and live trees while typing; the save stays grey until valid', async () => {
  signInAs('sahib@shoomla.az');
  const { user, panel } = await openPanel('f1k1', 'Alma · 1-ci kvartal');
  await user.click(within(panel).getByRole('button', { name: /Fuji/ }));
  await user.click(within(panel).getByRole('button', { name: t('plantings.card.loss') }));
  const dialog = await screen.findByRole('dialog', { name: t('plantings.lossDialog.title') });
  const save = within(dialog).getByRole('button', { name: t('plantings.lossDialog.submit') });
  expect(save).toBeDisabled();
  expect(within(dialog).getByText('Alma bağı · 1-ci kvartal')).toBeInTheDocument();

  const rows = within(dialog).getByLabelText(t('plantings.lossDialog.rowSpan'), { exact: false });
  await user.type(rows, '5');
  expect(
    within(dialog).getByText(t('plantings.lossDialog.rowOutside', { rows: '60–75' })),
  ).toBeInTheDocument();
  await user.clear(rows);
  await user.type(rows, '60-62');
  expect(
    await within(dialog).findByText(/Cərgə 60–62: bu əkmə qeydində hazırda ~/),
  ).toBeInTheDocument();

  const qty = within(dialog).getByLabelText(t('plantings.lossDialog.qty'), { exact: false });
  await user.type(qty, '99999');
  expect(within(dialog).getByText(/Seçilən cərgə\(lər\)də hazırda ~/)).toBeInTheDocument();
  expect(save).toBeDisabled();
  await user.clear(qty);
  await user.type(qty, '5');
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  expect(await screen.findByText(t('plantings.lossDialog.done'))).toBeInTheDocument();
});

test('move mode records a move: not a loss; the badge counts the trees gone (no split yet, b2.md R-1)', async () => {
  signInAs('sahib@shoomla.az');
  const { user, panel } = await openPanel('f1k1', 'Alma · 1-ci kvartal');
  await user.click(within(panel).getByRole('button', { name: /Fuji/ }));
  await user.click(within(panel).getByRole('button', { name: t('plantings.card.loss') }));
  const dialog = await screen.findByRole('dialog', { name: t('plantings.lossDialog.title') });
  await user.click(
    within(dialog).getByRole('button', { name: t('plantings.lossDialog.modeMove') }),
  );
  expect(within(dialog).queryByLabelText(t('plantings.lossDialog.reason'))).not.toBeInTheDocument();
  expect(
    within(dialog).getByText(t('plantings.lossDialog.moveInfo', BASE_TERMS)),
  ).toBeInTheDocument();

  await user.type(within(dialog).getByLabelText(t('plantings.lossDialog.qtyMove')), '10');
  await user.selectOptions(
    within(dialog).getByLabelText(t('plantings.lossDialog.target', BASE_TERMS), { exact: false }),
    'Alma · 2-ci kvartal',
  );
  expect(
    within(dialog).getByText(/Yeni yer: Alma bağı · 2-ci kvartal — cərgə 1–60/),
  ).toBeInTheDocument();
  const targetRows = within(dialog).getByLabelText(t('plantings.lossDialog.targetRows'), {
    exact: false,
  });
  await user.type(targetRows, '999');
  expect(
    within(dialog).getByText(t('plantings.lossDialog.targetRowsBad', BASE_TERMS)),
  ).toBeInTheDocument();
  await user.clear(targetRows);
  await user.type(targetRows, '3-4');
  await user.click(
    within(dialog).getByRole('button', { name: t('plantings.lossDialog.submitMove') }),
  );
  expect(
    await screen.findByText(t('plantings.lossDialog.doneMove', { count: 10 })),
  ).toBeInTheDocument();
  expect(await within(panel).findByText('− 160 ağac')).toBeInTheDocument();
});

test('a typed reason joins the farm catalogue for the next loss', async () => {
  signInAs('sahib@shoomla.az');
  const { user, panel } = await openPanel('f1k1', 'Alma · 1-ci kvartal');
  await user.click(within(panel).getByRole('button', { name: /Golden/ }));
  await user.click(within(panel).getByRole('button', { name: t('plantings.card.loss') }));
  let dialog = await screen.findByRole('dialog', { name: t('plantings.lossDialog.title') });
  const reason = within(dialog).getByLabelText(t('plantings.lossDialog.reason'));
  await waitFor(() => expect(reason).toBeEnabled());
  await user.selectOptions(reason, t('plantings.lossDialog.otherReason'));
  await user.type(
    within(dialog).getByPlaceholderText(t('plantings.lossDialog.otherReasonPlaceholder')),
    'Su basması',
  );
  await user.type(within(dialog).getByLabelText(t('plantings.lossDialog.qty')), '2');
  await user.click(within(dialog).getByRole('button', { name: t('plantings.lossDialog.submit') }));
  expect(await screen.findByText(t('plantings.lossDialog.done'))).toBeInTheDocument();

  await user.click(within(panel).getByRole('button', { name: t('plantings.card.loss') }));
  dialog = await screen.findByRole('dialog', { name: t('plantings.lossDialog.title') });
  expect(await within(dialog).findByRole('option', { name: 'Su basması' })).toBeInTheDocument();
});

test('the season panel shows variety marks, windows and parcel maturity; the Sahib resets a year', async () => {
  // The «window ended» marks follow the mock's today: pin the day the expected counts were read on.
  vi.useFakeTimers({ now: new Date('2026-12-11T12:00:00'), toFake: ['Date'] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.plantings);
  await user.click(await screen.findByRole('button', { name: t('plantings.season.manage') }));
  const panel = await screen.findByRole('region', { name: t('plantings.season.panelTitle') });
  expect(await within(panel).findByText('✓ bitdi · 25.09.2026')).toBeInTheDocument();
  expect(within(panel).getByText('25.09–08.10')).toBeInTheDocument();
  expect(within(panel).getByText(t('plantings.season.state.windowEnded'))).toBeInTheDocument();
  expect(within(panel).getAllByText(t('plantings.season.windowUnset')).length).toBeGreaterThan(0);
  expect(within(panel).getByText(/açıq · 1\/4 sort bitdi/)).toBeInTheDocument();
  // BW8j5: the carry out is the pending `deferredAmount` beside `/finance/maya` (BR-64), the finance mock's model.
  expect(within(panel).getByText(/−226\s₼ növbəti sezona/)).toBeInTheDocument();

  const toggle = within(panel).getByRole('button', {
    name: /Kvartal: 3 · 1 cavan — 41\s₼ sərmayə/,
  });
  await user.click(toggle);
  expect(within(panel).getByText(t('plantings.season.parcels.MANUAL'))).toBeInTheDocument();
  await user.click(
    within(panel).getByRole('button', { name: t('plantings.season.parcels.reset') }),
  );
  expect(
    await within(panel).findByRole('button', { name: /Kvartal: 3 · hamısı məhsuldar/ }),
  ).toBeInTheDocument();
});

test('the season archive shows who closed it, the reason and the suspect chip', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.plantings);
  await user.click(await screen.findByRole('button', { name: t('plantings.season.manage') }));
  const panel = await screen.findByRole('region', { name: t('plantings.season.panelTitle') });
  await user.click(
    await within(panel).findByRole('button', {
      name: `▸ ${t('plantings.season.archive', { count: 1 })}`,
    }),
  );
  expect(within(panel).getByText(/bağladı: Elçin Şəfa · 03\.01\.2026/)).toBeInTheDocument();
  expect(within(panel).getByText(t('plantings.season.suspect'))).toBeInTheDocument();
  expect(within(panel).getByText(/səbəb: Gala yığılmadı/)).toBeInTheDocument();
  expect(within(panel).getByRole('link', { name: t('plantings.season.viewMaya') })).toHaveAttribute(
    'href',
    `${MODULE_PATHS.finance}?tab=cost-price`,
  );
});

test('«Bütün bağlar» lists every orchard «farm · product» and opens a panel read only', async () => {
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  const { user, router } = renderApp(MODULE_PATHS.plantings);
  expect(await screen.findByRole('heading', { name: 'Quba Bağı · Alma' })).toBeInTheDocument();
  expect(await screen.findByRole('heading', { name: 'Şamaxı Bağı · Üzüm' })).toBeInTheDocument();
  await user.click(screen.getAllByRole('button', { name: '1-ci kvartal' })[0]!);
  expect(router.state.location.search).toBe('?farm=f1&parcel=f1k1');
  const panel = await screen.findByRole('region', { name: 'Alma · 1-ci kvartal' });
  await user.click(within(panel).getByRole('button', { name: /Golden/ }));
  expect(
    within(panel).queryByRole('button', { name: t('plantings.card.loss') }),
  ).not.toBeInTheDocument();
  expect(
    within(panel).queryByRole('button', { name: t('plantings.panel.addHere', BASE_TERMS) }),
  ).not.toBeInTheDocument();
  // Seasons of both orchards in one strip; no close in the merged view.
  expect(await screen.findByText(/Şamaxı Bağı · Üzüm · 01\.01\.2026 → açıq/)).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: t('plantings.season.manage') }));
  const seasons = await screen.findByRole('region', { name: t('plantings.season.panelTitle') });
  expect(
    within(seasons).queryByRole('button', { name: t('plantings.season.close') }),
  ).not.toBeInTheDocument();
});

test('gate G-2 / G-5: the loss badge groups thousands; an open card stays open across tabs', async () => {
  signInAs('sahib@shoomla.az');
  const { user, panel } = await openPanel('f1k1', 'Alma · 1-ci kvartal');
  await user.click(within(panel).getByRole('button', { name: /Golden/ }));
  await user.click(within(panel).getByRole('button', { name: t('plantings.card.loss') }));
  const dialog = await screen.findByRole('dialog', { name: t('plantings.lossDialog.title') });
  await user.type(within(dialog).getByLabelText(t('plantings.lossDialog.qty')), '1200');
  const save = within(dialog).getByRole('button', { name: t('plantings.lossDialog.submit') });
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  expect(await within(panel).findByText('− 1 200 ağac')).toBeInTheDocument();

  await user.click(within(panel).getByRole('button', { name: t('plantings.panel.tabs.history') }));
  await user.click(
    within(panel).getByRole('button', { name: t('plantings.panel.tabs.varieties') }),
  );
  expect(within(panel).getByRole('button', { name: /Golden/ })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
});

test('gate loss G-2: a custom reason under 3 characters says why the save is off', async () => {
  signInAs('sahib@shoomla.az');
  const { user, panel } = await openPanel('f1k1', 'Alma · 1-ci kvartal');
  await user.click(within(panel).getByRole('button', { name: /Fuji/ }));
  await user.click(within(panel).getByRole('button', { name: t('plantings.card.loss') }));
  const dialog = await screen.findByRole('dialog', { name: t('plantings.lossDialog.title') });
  const reason = within(dialog).getByLabelText(t('plantings.lossDialog.reason'));
  await waitFor(() => expect(reason).toBeEnabled());
  await user.selectOptions(reason, t('plantings.lossDialog.otherReason'));
  await user.type(
    within(dialog).getByPlaceholderText(t('plantings.lossDialog.otherReasonPlaceholder')),
    'Su',
  );
  expect(within(dialog).getByText(t('validation.reasonTooShort'))).toBeInTheDocument();
});

test('gate G-4: clearing the maturity year goes back to automatic, with the toast', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.plantings);
  await user.click(await screen.findByRole('button', { name: t('plantings.season.manage') }));
  const panel = await screen.findByRole('region', { name: t('plantings.season.panelTitle') });
  await user.click(await within(panel).findByRole('button', { name: /Kvartal: 3/ }));
  const manual = within(panel).getByDisplayValue('2027');
  await user.clear(manual);
  await user.tab();
  expect(await screen.findByText(t('plantings.season.parcels.saved'))).toBeInTheDocument();
  expect(
    await within(panel).findByRole('button', { name: /Kvartal: 3 · hamısı məhsuldar/ }),
  ).toBeInTheDocument();
});

test('closeout G-7: without an open season the strip and «İdarə et ›» are hidden', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/seasons`, () =>
      HttpResponse.json({ data: [], meta: { page: 1, limit: 20, total: 0, totalCapped: false } }),
    ),
  );
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.plantings);
  await screen.findByRole('heading', { name: t('plantings.list.title', BASE_TERMS) });
  await waitFor(() =>
    expect(
      screen.queryByRole('button', { name: t('plantings.season.manage') }),
    ).not.toBeInTheDocument(),
  );
});

test('closeout G-14: «Bütün bağlar» groups are product first in the DOM, so Tab follows the screen', async () => {
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  renderApp(MODULE_PATHS.plantings);
  await screen.findByRole('heading', { name: 'Şamaxı Bağı · Üzüm' });
  const titles = screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent);
  expect(titles).toEqual([
    'Quba Bağı · Alma',
    'Şamaxı Bağı · Alma',
    'Quba Bağı · Şaftalı',
    'Şamaxı Bağı · Üzüm',
  ]);
});

const cleanupAll = () => cleanup();

// Round 3 G-17: two-row pages, so later parcels sit past page 1; the real handler answers each page.
const splitParcelPages = () =>
  server.use(
    http.get(`${env.apiBaseUrl}/v1/parcels`, ({ request }) => {
      const url = new URL(request.url);
      if (url.searchParams.get('limit') === '2') return undefined;
      url.searchParams.set('limit', '2');
      return fetch(url, { headers: request.headers });
    }),
  );

test('round 3 G-17: «Bütün bağlar» lists parcels past the first page', async () => {
  splitParcelPages();
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  renderApp(MODULE_PATHS.plantings);
  expect(await screen.findByRole('heading', { name: 'Quba Bağı · Şaftalı' })).toBeInTheDocument();
  expect(await screen.findByRole('heading', { name: 'Şamaxı Bağı · Alma' })).toBeInTheDocument();
});

test('round 3 G-18 / G-19: «Bütün bağlar» says «Kvartal tapılmadı.» when nothing is there or matches; a failed read retries', async () => {
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  const { user } = renderApp(MODULE_PATHS.plantings);
  await screen.findByRole('heading', { name: 'Quba Bağı · Alma' });
  await user.type(
    screen.getByPlaceholderText(t('plantings.list.searchPlaceholder', BASE_TERMS)),
    'zzz',
  );
  expect(screen.getByText(t('plantings.list.noResults', BASE_TERMS))).toBeInTheDocument();
  cleanupAll();

  server.use(
    http.get(`${env.apiBaseUrl}/v1/parcels`, () =>
      HttpResponse.json({ data: [], meta: { page: 1, limit: 100, total: 0, totalCapped: false } }),
    ),
  );
  renderApp(MODULE_PATHS.plantings);
  expect(await screen.findByText(t('plantings.list.noResults', BASE_TERMS))).toBeInTheDocument();
  cleanupAll();

  server.use(
    http.get(`${env.apiBaseUrl}/v1/parcels`, () =>
      HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'gone' } }, { status: 404 }),
    ),
  );
  renderApp(MODULE_PATHS.plantings);
  expect(
    await screen.findByRole('button', { name: t('common.actions.retry') }),
  ).toBeInTheDocument();
});

const openMaturity = async () => {
  const { user } = renderApp(MODULE_PATHS.plantings);
  await user.click(await screen.findByRole('button', { name: t('plantings.season.manage') }));
  const panel = await screen.findByRole('region', { name: t('plantings.season.panelTitle') });
  await user.click(await within(panel).findByRole('button', { name: /Kvartal: 3/ }));
  return { user, panel };
};

test('round 4 G-22: an unchanged manual year («2027.5» on 2027) saves nothing (P:7290)', async () => {
  signInAs('sahib@shoomla.az');
  const { user, panel } = await openMaturity();
  const manual = within(panel).getByDisplayValue('2027');
  await user.click(manual);
  await user.tab();
  await user.clear(manual);
  await user.type(manual, '2027.5');
  await user.tab();
  expect(within(panel).getByDisplayValue('2027')).toBeInTheDocument();
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(screen.queryByText(t('plantings.season.parcels.saved'))).not.toBeInTheDocument();
});

test('round 5 G-25: leaving an automatic year unchanged saves nothing; «2020.5» makes it manual', async () => {
  signInAs('sahib@shoomla.az');
  const { user, panel } = await openMaturity();
  // f1k1 is automatic: earliest plant year 2018 + 2.
  const automatic = within(panel).getByDisplayValue('2020');
  await user.click(automatic);
  await user.tab();
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(screen.queryByText(t('plantings.season.parcels.saved'))).not.toBeInTheDocument();
  expect(within(panel).getAllByText(t('plantings.season.parcels.MANUAL'))).toHaveLength(1);

  await user.clear(automatic);
  await user.type(automatic, '2020.5');
  await user.tab();
  expect(await screen.findByText(t('plantings.season.parcels.saved'))).toBeInTheDocument();
  await waitFor(() =>
    expect(within(panel).getAllByText(t('plantings.season.parcels.MANUAL'))).toHaveLength(2),
  );
});

test('round 5 G-27: an invalid year on a manual row goes back to automatic and the field shows it', async () => {
  signInAs('sahib@shoomla.az');
  const { user, panel } = await openMaturity();
  const field = within(panel).getByDisplayValue('2020');
  await user.clear(field);
  await user.type(field, '2020.5');
  await user.tab();
  await waitFor(() =>
    expect(within(panel).getAllByText(t('plantings.season.parcels.MANUAL'))).toHaveLength(2),
  );
  const manual = within(panel).getAllByDisplayValue('2020')[0]!;
  await user.clear(manual);
  await user.type(manual, '2');
  await user.tab();
  await waitFor(() =>
    expect(within(panel).getAllByText(t('plantings.season.parcels.MANUAL'))).toHaveLength(1),
  );
  expect(within(panel).getByDisplayValue('2020')).toBeInTheDocument();
});

test.each(['products', 'plantings'])(
  'round 5 G-26: a failed %s read of one orchard shows the error once, keeps the rest, does not loop',
  async (path) => {
    let calls = 0;
    server.use(
      http.get(`${env.apiBaseUrl}/v1/${path}`, ({ request }) => {
        if (new URL(request.url).searchParams.get('farmId') !== 'f2') return undefined;
        calls += 1;
        return HttpResponse.json(
          { error: { code: 'NOT_FOUND', message: 'gone' } },
          { status: 404 },
        );
      }),
    );
    signInAs('sahib@shoomla.az');
    useFarmScopeStore.setState({ selection: ALL_FARMS });
    renderApp(MODULE_PATHS.plantings);
    expect(await screen.findByRole('heading', { name: 'Quba Bağı · Alma' })).toBeInTheDocument();
    expect(
      screen.getAllByRole('button', { name: t('common.actions.retry') }).length,
    ).toBeGreaterThan(0);
    const settled = calls;
    await new Promise((resolve) => setTimeout(resolve, 1000));
    expect(calls).toBe(settled);
    expect(calls).toBeLessThan(6);
  },
);

test('round 4 G-24: one orchard failing shows the error and keeps the other orchard listed', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/parcels`, ({ request }) =>
      new URL(request.url).searchParams.get('farmId') === 'f2'
        ? HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'gone' } }, { status: 404 })
        : undefined,
    ),
  );
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  renderApp(MODULE_PATHS.plantings);
  expect(
    await screen.findByRole('button', { name: t('common.actions.retry') }),
  ).toBeInTheDocument();
  expect(await screen.findByRole('heading', { name: 'Quba Bağı · Alma' })).toBeInTheDocument();
});
