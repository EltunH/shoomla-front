import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { env } from '@/shared/config/env';
import { server } from './server';
import i18n, { type ParseKeys } from 'i18next';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { db } from '@/mocks/db';
import { renderApp, signInAs } from './renderApp';
import { serveRequestedParcelKeys } from './requestedParcelKeys';
import { delayOtherReads, holdRequests, recordRequests, slowDoubleClick } from './requests';

const t = i18n.t.bind(i18n);
// Quba's base terms in the texts that carry them (owner Q128, S3 F1a1).
const BASE_TERMS = { Term: 'Kvartal', term: 'kvartal', Term3: 'Seksiya', term3: 'seksiya' };
// jsdom renders both the desktop table and the phone cards; assertions target the table.
const findTable = () => screen.findByRole('table');

test('lists the parcels of the selected orchard grouped by fruit, with backend figures', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const table = await findTable();

  // The group header name also carries its totals once they arrive (S3 B12a).
  expect(within(table).getByRole('columnheader', { name: /^Alma bağı/ })).toBeInTheDocument();
  expect(within(table).getByRole('columnheader', { name: /^Şaftalı bağı/ })).toBeInTheDocument();
  expect(within(table).getByRole('link', { name: '3-cü kvartal' })).toBeInTheDocument();
  // Şamaxı Bağı (f2) grows grapes; nothing of it belongs to the first orchard's list.
  expect(within(table).queryByText('Üzüm bağı')).not.toBeInTheDocument();
  // KPI row comes from the farm rollup: 4 parcels, 11,1 ha, 15 446 planted live trees (S3 LF2).
  expect(await screen.findByText('11,1 ha')).toBeInTheDocument();
  expect(screen.getByText('15 446')).toBeInTheDocument();
});

type User = ReturnType<typeof renderApp>['user'];

// Every wizard step waits out the 400 ms click lock, so a full walk takes a few seconds under a loaded runner.
vi.setConfig({ testTimeout: 20_000 });

/**
 * The wizard's primary waits for the backend preview (grey until then, P:16662) and ignores a second click inside its
 * 400 ms lock (P:14786); a test click waits for both.
 */
async function clickPrimary(user: User, drawer: HTMLElement, name: string) {
  const button = within(drawer).getByRole('button', { name });
  await waitFor(() => expect(button).toBeEnabled());
  await new Promise((resolve) => setTimeout(resolve, 450));
  await user.click(button);
}

const next = (user: User, drawer: HTMLElement) => clickPrimary(user, drawer, t('land.wizard.next'));
const field = (drawer: HTMLElement, key: ParseKeys) =>
  within(drawer).getByLabelText(t(key), { exact: false });

/** Opens the create wizard, picks «Alma» and fills one row group. */
async function startParcel(rows = '20', length = '150') {
  signInAs('sahib@shoomla.az');
  const view = renderApp(MODULE_PATHS.orchards);
  await findTable();
  await view.user.click(screen.getByRole('button', { name: t('land.add', { term: 'Kvartal' }) }));
  const drawer = await screen.findByRole('dialog');
  // Search picker (prototype `mkSel`): focus opens the list, a click picks.
  await view.user.click(field(drawer, 'land.wizard.product'));
  await view.user.click(await within(drawer).findByRole('option', { name: 'Alma' }));
  await next(view.user, drawer);
  await view.user.type(field(drawer, 'land.wizard.rowCount'), rows);
  if (length) await view.user.type(field(drawer, 'land.wizard.length'), length);
  return { ...view, drawer };
}

test('creates a parcel through the wizard and opens it', async () => {
  const { user, drawer, router } = await startParcel();
  await next(user, drawer);
  await next(user, drawer);
  await clickPrimary(user, drawer, t('land.wizard.create', BASE_TERMS));

  // The new Alma parcel is appended after the three existing ones.
  expect(await screen.findByRole('heading', { name: /4-cü kvartal · Alma/ })).toBeInTheDocument();
  expect(router.state.location.pathname).toMatch(/^\/orchards\/prc-/);
  // The backend's history note (AN-133, P:13113) under the creation event of the timeline: 20 × 150 m × 2,2 m.
  await user.click(await screen.findByRole('button', { name: /^Tarixçə 1 hadisə/ }));
  expect(await screen.findByText('20 cərgə · 0,66 ha · seksiyasız')).toBeInTheDocument();
});

test('the wizard shows the prototype texts and the backend figures while typing', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.orchards);
  await findTable();
  await user.click(screen.getByRole('button', { name: t('land.add', { term: 'Kvartal' }) }));
  const drawer = await screen.findByRole('dialog');

  // Label, density and position come from the preview (AN-15, AN-127).
  expect(
    await within(drawer).findByText('Addım 1 / 4 · Alma bağı · 4-cü kvartal — Quba Bağı'),
  ).toBeInTheDocument();
  expect(within(drawer).getByText(/~1.515 ağac\/ha/)).toBeInTheDocument();
  expect(
    within(drawer).getByRole('option', { name: '4-ci — sona (standart)' }),
  ).toBeInTheDocument();
  expect(within(drawer).getByRole('option', { name: 'Göl №1 (Kanal / çay)' })).toBeInTheDocument();
  expect(within(drawer).getByText(/Elçin Şəfa · Sahib — yadda saxlananda/)).toBeInTheDocument();
  // No «×» clear in the fruit picker (P:5389).
  expect(within(drawer).queryByRole('button', { name: t('common.actions.clear') })).toBeNull();

  await next(user, drawer);
  await user.type(field(drawer, 'land.wizard.rowCount'), '20');
  await user.type(field(drawer, 'land.wizard.length'), '150');
  expect(await within(drawer).findByText('Cərgə 1–20')).toBeInTheDocument();
  expect(within(drawer).getByText('≈ 50 ağac/cərgə')).toBeInTheDocument();
  // 20 × 150 m × 2,2 m = 0,66 ha; 20 × 50 trees.
  expect(await within(drawer).findByText('0,66 ha')).toBeInTheDocument();
  expect(within(drawer).getByText(/^1.000$/)).toBeInTheDocument();
});

test('a half-filled row group blocks «Növbəti» and says what is missing (owner OQ-22 b)', async () => {
  const { user, drawer } = await startParcel('5', '');

  const length = field(drawer, 'land.wizard.length');
  await waitFor(() => expect(length).toHaveAttribute('aria-invalid', 'true'));
  expect(within(drawer).getByText(t('validation.required'))).toBeInTheDocument();
  expect(within(drawer).getByRole('button', { name: t('land.wizard.next') })).toBeDisabled();

  // A tree count is enough: the length is derived then (AN-21).
  await user.type(field(drawer, 'land.wizard.treesPerRow'), '40');
  await waitFor(() => expect(length).toHaveAttribute('aria-invalid', 'false'));
});

test('a «Bağ» change keeps the fruit by name (P:13067, I-143)', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.orchards);
  await findTable();
  await user.click(screen.getByRole('button', { name: t('land.add', { term: 'Kvartal' }) }));
  const drawer = await screen.findByRole('dialog');
  await within(drawer).findByText('Addım 1 / 4 · Alma bağı · 4-cü kvartal — Quba Bağı');

  await user.selectOptions(within(drawer).getByLabelText(t('land.wizard.farm')), 'Şamaxı Bağı');

  expect(
    await within(drawer).findByText(/Alma bağı · \d+-\S+ kvartal — Şamaxı Bağı/),
  ).toBeInTheDocument();
});

test('an empty start point keeps «Növbəti» grey with the message', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.orchards);
  await findTable();
  await user.click(screen.getByRole('button', { name: t('land.add', { term: 'Kvartal' }) }));
  const drawer = await screen.findByRole('dialog');
  await user.clear(field(drawer, 'land.wizard.startPoint'));

  expect(await within(drawer).findByText(t('validation.startPoint'))).toBeInTheDocument();
  expect(within(drawer).getByRole('button', { name: t('land.wizard.next') })).toBeDisabled();
});

test('R-29 shows under the group while typing and blocks «Növbəti»', async () => {
  // 100 trees at 3 m need at least 300 m; the backend preview flags 150 m (rule R-29).
  const { user, drawer } = await startParcel('10', '150');
  await user.type(field(drawer, 'land.wizard.treesPerRow'), '100');

  expect(
    await within(drawer).findByText(
      t('land.wizard.lengthTooShort', { gap: '3', trees: '100', min: '300', length: '150' }),
    ),
  ).toBeInTheDocument();
  expect(within(drawer).getByRole('button', { name: t('land.wizard.next') })).toBeDisabled();
});

test('a row group without a length takes the backend length from its trees (AN-21)', async () => {
  const { user, drawer } = await startParcel('20', '');
  await user.type(field(drawer, 'land.wizard.treesPerRow'), '50');
  // The auto length is the placeholder: 50 trees × 3 m.
  await waitFor(() =>
    expect(field(drawer, 'land.wizard.length')).toHaveAttribute('placeholder', '150'),
  );
  await next(user, drawer);
  await next(user, drawer);
  await clickPrimary(user, drawer, t('land.wizard.create', BASE_TERMS));

  expect(await screen.findByRole('heading', { name: /4-cü kvartal · Alma/ })).toBeInTheDocument();
});

test('the section sum blocks «Növbəti» on step 3 until it matches the longest row', async () => {
  const { user, drawer } = await startParcel('20', '150');
  await next(user, drawer);
  await user.click(within(drawer).getByLabelText(t('land.wizard.hasSections', BASE_TERMS)));

  // Default 105 + 105 = 210 m against a 150 m row.
  expect(
    await within(drawer).findByText(t('land.wizard.sumRule', { sum: '210', longest: '150' })),
  ).toBeInTheDocument();
  expect(within(drawer).getByRole('button', { name: t('land.wizard.next') })).toBeDisabled();
  await user.click(within(drawer).getByRole('button', { name: t('land.wizard.autoSplit') }));
  expect(
    await within(drawer).findByText(t('land.wizard.sumRule', { sum: '150', longest: '150' })),
  ).toBeInTheDocument();
  await waitFor(() =>
    expect(within(drawer).getByRole('button', { name: t('land.wizard.next') })).toBeEnabled(),
  );
});

test('the section sum passes within 0,5 m of the longest row (P:12955)', async () => {
  const { user, drawer } = await startParcel('20', '150');
  await next(user, drawer);
  await user.click(within(drawer).getByLabelText(t('land.wizard.hasSections', BASE_TERMS)));
  const second = within(drawer).getByLabelText('2-ci seksiya');
  const button = within(drawer).getByRole('button', { name: t('land.wizard.next') });

  await user.clear(second);
  await user.type(second, '44,7');
  expect(
    await within(drawer).findByText(t('land.wizard.sumRule', { sum: '149,7', longest: '150' })),
  ).toBeInTheDocument();
  await waitFor(() => expect(button).toBeEnabled());
  await user.clear(second);
  await user.type(second, '44,4');
  expect(
    await within(drawer).findByText(t('land.wizard.sumRule', { sum: '149,4', longest: '150' })),
  ).toBeInTheDocument();
  await waitFor(() => expect(button).toBeDisabled());
});

test.each(['1e3', '0x10', 'Infinity'])(
  '«Cərgə arası» «%s» is not a number: message and «Növbəti» grey (owner OQ-19 a)',
  async (text) => {
    const { user, drawer } = await openWizardFromList();
    const spacing = field(drawer, 'land.wizard.rowSpacing');
    await user.clear(spacing);
    await user.type(spacing, text);

    expect(await within(drawer).findByText(t('validation.positiveNumber'))).toBeInTheDocument();
    expect(within(drawer).getByRole('button', { name: t('land.wizard.next') })).toBeDisabled();
  },
);

/** Step 4 of a new parcel with one row group. */
async function startMaterial(rows = '20', length = '150') {
  const view = await startParcel(rows, length);
  await next(view.user, view.drawer);
  await next(view.user, view.drawer);
  await within(view.drawer).findByText(t('land.wizard.totalsTitle'));
  return view;
}
const totalsOf = (drawer: HTMLElement) => {
  const totals = within(drawer).getByText(t('land.wizard.totalsTitle')).parentElement;
  if (!totals) throw new Error('no totals');
  return totals;
};
const postQuantity = (drawer: HTMLElement) =>
  within(drawer).getByLabelText(t('land.wizard.lineQuantity', { name: 'Parsinka (stolba)' }));

test('a cleared norm quantity counts 0, not the norm (P:13008)', async () => {
  const { user, drawer } = await startMaterial();
  expect(within(totalsOf(drawer)).getByText('300 ədəd')).toBeInTheDocument();

  await user.clear(postQuantity(drawer));
  expect(await within(drawer).findByText('≈ 0 ədəd/cərgə')).toBeInTheDocument();
  expect(within(totalsOf(drawer)).queryByText('Parsinka (stolba)')).toBeNull();
});

test('a fractional norm quantity is counted in whole units (P:13048, P:13160)', async () => {
  const { user, drawer } = await startMaterial('15');
  await user.clear(postQuantity(drawer));
  await user.type(postQuantity(drawer), '20,5');

  expect(await within(totalsOf(drawer)).findByText('21 ədəd')).toBeInTheDocument();
  expect(within(drawer).getByText('≈ 1,4 ədəd/cərgə')).toBeInTheDocument();
});

test('step 4 number fields say when the text is not a number and block the create', async () => {
  const { user, drawer } = await startMaterial();
  const wire = field(drawer, 'land.wizard.wireRows');
  const create = within(drawer).getByRole('button', { name: t('land.wizard.create', BASE_TERMS) });

  await user.clear(wire);
  await user.type(wire, 'abc');
  expect(await within(drawer).findByText(t('validation.nonNegativeNumber'))).toBeInTheDocument();
  await waitFor(() => expect(create).toBeDisabled());

  // «2,5» wire rows count 2, like the prototype's parseInt (P:7936): 20 × 150 m × 2.
  await user.clear(wire);
  await user.type(wire, '2,5');
  expect(await within(totalsOf(drawer)).findByText('6 000 metr')).toBeInTheDocument();
  expect(within(drawer).queryByText(t('validation.nonNegativeNumber'))).toBeNull();

  await user.clear(postQuantity(drawer));
  await user.type(postQuantity(drawer), 'abc');
  expect(await within(drawer).findByText(t('validation.nonNegativeNumber'))).toBeInTheDocument();
  await waitFor(() => expect(create).toBeDisabled());
});

test('a «0» in a number field is selected on focus, so typing replaces it (P:8395-8397)', async () => {
  const { user, drawer } = await startMaterial();
  const cables = field(drawer, 'land.wizard.cablesPerRow');
  await user.clear(cables);
  await user.type(cables, '0');
  await user.click(field(drawer, 'land.wizard.wireRows'));

  await user.click(cables);
  await user.keyboard('2');
  expect(cables).toHaveValue('2');
});

test('step 4 shows the trellis norms from the backend and saves them as field stock', async () => {
  const { user, drawer } = await startParcel('20', '150');
  await next(user, drawer);
  await next(user, drawer);

  // 20 rows × 150 m: 15 posts and 300 m of wire (2 rows) per row.
  const totals = (await within(drawer).findByText(t('land.wizard.totalsTitle'))).parentElement;
  if (!totals) throw new Error('no totals');
  expect(within(totals).getByText('300 ədəd')).toBeInTheDocument();
  expect(within(totals).getByText('6 000 metr')).toBeInTheDocument();
  expect(within(drawer).getAllByText('≈ 15 ədəd/cərgə')).toHaveLength(1);

  // An interval past the group's rows is an error and the create stays grey (P:13055).
  const [split] = within(drawer).getAllByRole('button', { name: t('land.wizard.splitOn') });
  if (!split) throw new Error('no split');
  await user.click(split);
  const to = within(drawer).getByLabelText(t('land.wizard.intervalTo', { n: 1 }));
  await user.clear(to);
  await user.type(to, '25');
  expect(
    await within(drawer).findByText(t('land.wizard.intervalError', { from: 1, to: 20 })),
  ).toBeInTheDocument();
  expect(
    within(drawer).getByRole('button', { name: t('land.wizard.create', BASE_TERMS) }),
  ).toBeDisabled();
  await user.click(within(drawer).getByRole('button', { name: t('land.wizard.splitOff') }));

  await clickPrimary(user, drawer, t('land.wizard.create', BASE_TERMS));
  expect(await screen.findByRole('heading', { name: /4-cü kvartal · Alma/ })).toBeInTheDocument();
  // Six norm lines, one stock «sahədə» record each (AN-128); the seed's f1k1 and f2k4 field material is not the new
  // parcel's.
  expect(
    db.fieldMaterials.filter((item) => item.parcelId !== 'f1k1' && item.parcelId !== 'f2k4'),
  ).toHaveLength(6);
});

test('«Materialsız keç» turns every norm off and «Normaları geri qaytar» brings them back', async () => {
  const { user, drawer } = await startParcel('20', '150');
  await next(user, drawer);
  await next(user, drawer);
  await within(drawer).findByText('300 ədəd');

  await user.click(within(drawer).getByRole('button', { name: t('land.wizard.materialSkip') }));
  await waitFor(() => expect(within(drawer).queryByText('300 ədəd')).toBeNull());
  await user.click(within(drawer).getByRole('button', { name: t('land.wizard.materialRestore') }));
  expect(await within(drawer).findByText('300 ədəd')).toBeInTheDocument();
});

test('a fast double click on «Növbəti» at step 3 lands on step 4 and saves nothing', async () => {
  const { user, drawer } = await startParcel('20', '150');
  await next(user, drawer);
  const button = within(drawer).getByRole('button', { name: t('land.wizard.next') });
  await waitFor(() => expect(button).toBeEnabled());
  await new Promise((resolve) => setTimeout(resolve, 450));
  await user.dblClick(button);

  expect(
    await within(drawer).findByRole('button', { name: t('land.wizard.create', BASE_TERMS) }),
  ).toBeInTheDocument();
  await new Promise((resolve) => setTimeout(resolve, 600));
  expect(screen.queryByRole('heading', { name: /4-cü kvartal · Alma/ })).toBeNull();
  expect(screen.getByRole('dialog')).toBeInTheDocument();
});

test('Escape closes the untouched wizard (owner Q717 a, was OQ-18 b; the changed one asks: ob9bLandClose W1)', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.orchards);
  await findTable();
  await user.click(screen.getByRole('button', { name: t('land.add', { term: 'Kvartal' }) }));
  await screen.findByRole('dialog');
  await user.keyboard('{Escape}');

  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});

// The rows card lists every row since S3 B16a (src/test/landRowList.test.tsx); the section split is the row card's.
test('the parcel detail shows attributes and one line per row', async () => {
  serveRequestedParcelKeys();
  signInAs('sahib@shoomla.az');
  renderApp(ROUTES.parcel('f1k1'));

  expect(await screen.findByRole('heading', { name: /1-ci kvartal · Alma/ })).toBeInTheDocument();
  expect(screen.getByText('3,9 ha · 5 710 ağac · tutum ≈5 880 · 84 cərgə')).toBeInTheDocument();
  expect(await screen.findAllByTestId('row-line')).toHaveLength(84);
});

test('archiving moves a parcel to the archive and it can be restored', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(ROUTES.parcel('f1k2'));
  await user.click(await screen.findByRole('button', { name: t('land.detail.delete') }));
  const dialog = await screen.findByRole('dialog');
  await user.type(within(dialog).getByRole('textbox'), 'sınaq');
  await user.click(within(dialog).getByRole('button', { name: t('land.archive.confirm') }));

  const archive = await screen.findByText(t('land.archived.title', { count: 1, term: 'kvartal' }));
  expect(
    within(await findTable()).queryByRole('link', { name: '2-ci kvartal' }),
  ).not.toBeInTheDocument();
  await user.click(archive);
  await user.click(screen.getByRole('button', { name: t('land.archived.restore') }));
  // Owner rule 2026-10-29: the restore is confirmed first; cancel leaves the parcel in the archive.
  const restoreTitle = t('land.archived.restoreTitle', { label: '2-ci kvartal' });
  await user.click(
    within(await screen.findByRole('dialog', { name: restoreTitle })).getByRole('button', {
      name: t('common.actions.cancel'),
    }),
  );
  await waitFor(() =>
    expect(screen.queryByRole('dialog', { name: restoreTitle })).not.toBeInTheDocument(),
  );
  expect(
    screen.getByText(t('land.archived.title', { count: 1, term: 'kvartal' })),
  ).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: t('land.archived.restore') }));
  await user.click(
    within(await screen.findByRole('dialog', { name: restoreTitle })).getByRole('button', {
      name: t('land.archived.restore'),
    }),
  );
  expect(
    await within(await findTable()).findByRole('link', { name: '2-ci kvartal' }),
  ).toBeInTheDocument();
});

test('an agronomist reads the list, the detail links and the rollup, with no write button (owner LND-27)', async () => {
  signInAs('aqronom@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const table = await findTable();

  expect(within(table).getAllByRole('link', { name: '1-ci kvartal' })).toHaveLength(2);
  expect(
    screen.queryByRole('button', { name: t('land.add', { term: 'Kvartal' }) }),
  ).not.toBeInTheDocument();
  expect(await screen.findByText(t('land.kpi.area'))).toBeInTheDocument();
});

const openWizardFromList = async () => {
  signInAs('sahib@shoomla.az');
  const view = renderApp(MODULE_PATHS.orchards);
  await findTable();
  await view.user.click(screen.getByRole('button', { name: t('land.add', { term: 'Kvartal' }) }));
  return { ...view, drawer: await screen.findByRole('dialog') };
};

test('the list shows the tenure of each parcel', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const table = await findTable();
  // f1k2 and f1k3 are leased, f1k1 and the peach parcel are owned.
  expect(
    within(table).getAllByText(t('land.tenure.types.LEASE'), { selector: '[role="cell"] > span' }),
  ).toHaveLength(2);
  expect(
    within(table).getAllByText(t('land.tenure.types.OWNED'), { selector: '[role="cell"] > span' }),
  ).toHaveLength(2);
});

test('the parcel card shows tenure, landowner and the backend lease amount', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(ROUTES.parcel('f1k2'));

  expect(await screen.findByText('İcarə — Quba Bələdiyyəsi')).toBeInTheDocument();
  expect(
    await screen.findByText(
      '120 ₼/ha/il · illik ≈ 475 ₼ (sistem 3,96 ha) · İllik · müqavilə: 1 Mart 2021 → 1 Mart 2031',
    ),
  ).toBeInTheDocument();
});

/** The keys of `ParcelTenureResponseDTO` the stubbed f1k3 cards below do not vary (BW8e2). */
const F1K3_CARD = {
  parcelId: 'f1k3',
  farmId: 'f1',
  ownerName: 'Quba Bələdiyyəsi',
  areaM2: 18_392,
  contractAreaM2: null,
  areaBasis: 'SYSTEM',
  contractAreaDiff: false,
};

test('the lease expiry notice comes from the backend banner', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/parcels/f1k3/tenure`, () =>
      HttpResponse.json({
        data: {
          ...F1K3_CARD,
          tenure: 'LEASE',
          ownerPartyId: 'pty-l-01',
          leaseFee: 11_000,
          leasePay: 'ANNUAL',
          contractNo: null,
          leaseStart: '2016-11-15',
          leaseEnd: '2026-11-15',
          remainingDays: 19,
          banner: 'EXPIRING',
          updatedAt: '2026-09-24T08:00:00.000Z',
        },
      }),
    ),
  );
  signInAs('sahib@shoomla.az');
  renderApp(ROUTES.parcel('f1k3'));

  // LND-04: the long date of the prototype's `dateAz` (P:10677, P:7974).
  const notice = await screen.findByText(
    'İcarə müqaviləsi 19 günə bitir (15 Noyabr 2026) — yeniləməni planlaşdırın.',
  );
  // Gate LND-04 G-2, G-3: one calendar-clock icon in an orange box, not the amber callout (P:565-570).
  const box = notice.closest('[data-lease-notice]');
  expect(box).not.toBeNull();
  expect(box?.querySelectorAll('svg')).toHaveLength(1);
});

test('LND-04: an expired lease says so with the long date (P:10676)', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/parcels/f1k3/tenure`, () =>
      HttpResponse.json({
        data: {
          ...F1K3_CARD,
          tenure: 'LEASE',
          ownerPartyId: 'pty-l-01',
          leaseFee: 11_000,
          leasePay: 'ANNUAL',
          contractNo: null,
          leaseStart: '2016-11-15',
          leaseEnd: '2026-10-15',
          remainingDays: -24,
          banner: 'EXPIRED',
          updatedAt: '2026-09-24T08:00:00.000Z',
        },
      }),
    ),
  );
  signInAs('sahib@shoomla.az');
  renderApp(ROUTES.parcel('f1k3'));
  expect(
    await screen.findByText('İcarə müqaviləsinin vaxtı keçib (15 Oktyabr 2026) — yenilənməlidir.'),
  ).toBeInTheDocument();
});

// LND-04 (audit; map wiki/prototype/Land Tenure Archive Logic.md §2): the term is always printed, «—» for a missing
// date, dates in the long form (P:10692).
test.each([
  ['2021-03-01', '2031-03-01', 'ANNUAL', 'İllik · müqavilə: 1 Mart 2021 → 1 Mart 2031'],
  [null, '2031-03-01', 'ANNUAL', 'İllik · müqavilə: — → 1 Mart 2031'],
  ['2021-03-01', null, 'ANNUAL', 'İllik · müqavilə: 1 Mart 2021 → —'],
  // Gate LND-04 G-1: no pay schedule prints «—» (`leasePay || '—'`, P:10693).
  [null, null, null, '— · müqavilə: — → —'],
])('LND-04: the term of a lease %s → %s, pay %s', async (leaseStart, leaseEnd, leasePay, term) => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/parcels/f1k3/tenure`, () =>
      HttpResponse.json({
        data: {
          ...F1K3_CARD,
          tenure: 'LEASE',
          ownerPartyId: 'pty-l-01',
          leaseFee: 11_000,
          leasePay,
          contractNo: null,
          leaseStart,
          leaseEnd,
          remainingDays: null,
          banner: null,
          updatedAt: '2026-09-24T08:00:00.000Z',
        },
      }),
    ),
  );
  signInAs('sahib@shoomla.az');
  renderApp(ROUTES.parcel('f1k3'));
  expect(await screen.findByText(new RegExp(`· ${term}$`))).toBeInTheDocument();
});

test('a leased parcel needs a landowner before leaving the first step', async () => {
  const { user, drawer } = await openWizardFromList();
  await user.selectOptions(field(drawer, 'land.wizard.tenure'), 'LEASE');

  // Grey at once, but no message before the user has been in the field (P:5417-5421).
  expect(within(drawer).getByRole('button', { name: t('land.wizard.next') })).toBeDisabled();
  expect(within(drawer).queryByText(t('validation.required'))).toBeNull();
  await user.click(field(drawer, 'land.wizard.owner'));
  await user.tab();
  expect(await within(drawer).findByText(t('validation.required'))).toBeInTheDocument();
});

test('lease values hidden by «Mülkiyyət» do not block the first step (P:13057)', async () => {
  const { user, drawer } = await openWizardFromList();
  await user.selectOptions(field(drawer, 'land.wizard.tenure'), 'LEASE');
  await user.type(field(drawer, 'land.wizard.leaseFee'), 'abc');
  await user.type(field(drawer, 'land.wizard.leaseStart'), '2026-05-01');
  await user.type(field(drawer, 'land.wizard.leaseEnd'), '2026-01-01');
  expect(await within(drawer).findByText(t('validation.dateOrder'))).toBeInTheDocument();
  expect(within(drawer).getByRole('button', { name: t('land.wizard.next') })).toBeDisabled();

  await user.selectOptions(field(drawer, 'land.wizard.tenure'), 'OWNED');
  await waitFor(() =>
    expect(within(drawer).getByRole('button', { name: t('land.wizard.next') })).toBeEnabled(),
  );
});

test('creates a leased parcel with its landowner', async () => {
  const { user, drawer } = await openWizardFromList();
  await user.selectOptions(field(drawer, 'land.wizard.tenure'), 'LEASE');
  await user.selectOptions(field(drawer, 'land.wizard.owner'), 'Quba Bələdiyyəsi');
  await user.type(field(drawer, 'land.wizard.leaseFee'), '100');
  await next(user, drawer);
  await user.type(field(drawer, 'land.wizard.rowCount'), '10');
  await user.type(field(drawer, 'land.wizard.length'), '100');
  await next(user, drawer);
  await next(user, drawer);
  await clickPrimary(user, drawer, t('land.wizard.create', BASE_TERMS));

  expect(await screen.findByText('İcarə — Quba Bələdiyyəsi')).toBeInTheDocument();
});

test('a share lease keeps its fee and schedule (owner OQ-8 a, AN-129)', async () => {
  const { user, drawer } = await openWizardFromList();
  await user.selectOptions(field(drawer, 'land.wizard.tenure'), 'SHARE_LEASE');
  await user.selectOptions(field(drawer, 'land.wizard.owner'), 'Quba Bələdiyyəsi');
  await user.type(field(drawer, 'land.wizard.leaseFee'), '100');
  expect(field(drawer, 'land.wizard.leasePay')).toBeInTheDocument();
  await next(user, drawer);
  await user.type(field(drawer, 'land.wizard.rowCount'), '10');
  await user.type(field(drawer, 'land.wizard.length'), '100');
  await next(user, drawer);
  await next(user, drawer);
  await clickPrimary(user, drawer, t('land.wizard.create', BASE_TERMS));

  expect(await screen.findByText('İcarə (pai) — Quba Bələdiyyəsi')).toBeInTheDocument();
  expect(await screen.findByText(/^100 ₼\/ha\/il/)).toBeInTheDocument();
});

test('«+ Yeni torpaq sahibi…» adds a landowner in the Registry and picks it', async () => {
  const { user, drawer } = await openWizardFromList();
  await user.selectOptions(field(drawer, 'land.wizard.tenure'), 'LEASE');
  await user.selectOptions(field(drawer, 'land.wizard.owner'), t('land.wizard.ownerNew'));
  const dialog = await screen.findByRole('dialog', {
    name: t('registry.form.newTitle.LANDOWNER'),
  });
  await user.type(
    within(dialog).getByLabelText(t('registry.form.name'), { exact: false }),
    'Rəşid Məmmədov',
  );
  await user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));

  await waitFor(() =>
    expect(field(drawer, 'land.wizard.owner')).toHaveDisplayValue('Rəşid Məmmədov'),
  );
});

test('a tenure rejected after the parcel was saved is reported as a partial save', async () => {
  server.use(
    http.patch(`${env.apiBaseUrl}/v1/parcels/f1k1/tenure`, () =>
      HttpResponse.json(
        { error: { code: 'VALIDATION', message: 'fee too high', details: { field: 'leaseFee' } } },
        { status: 422 },
      ),
    ),
  );
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(ROUTES.parcel('f1k1'));
  await user.click(await screen.findByRole('button', { name: t('land.detail.edit') }));
  const drawer = await screen.findByRole('dialog');
  expect(within(drawer).getByText(t('land.wizard.editTitle', BASE_TERMS))).toBeInTheDocument();
  expect(within(drawer).getByText(/Yaradan: — \(demo qeyd\)/)).toBeInTheDocument();
  await user.selectOptions(field(drawer, 'land.wizard.tenure'), 'LEASE');
  await user.selectOptions(field(drawer, 'land.wizard.owner'), 'Quba Bələdiyyəsi');
  await next(user, drawer);
  await next(user, drawer);
  await next(user, drawer);
  expect(within(drawer).getByText(/Redaktədə materiallar dəyişdirilmir/)).toBeInTheDocument();
  await clickPrimary(user, drawer, t('common.actions.save'));

  expect(
    await within(drawer).findByText(t('land.wizard.tenurePartial', BASE_TERMS)),
  ).toBeInTheDocument();
  expect(within(drawer).getByText('fee too high')).toBeInTheDocument();
});

// BW8e3: the backend's 423 R-19 `{blocks, clips}` and one «Razıyam» (`applyImpact`, owner Q525 a). f1k1 to 80 rows
// clips Golden only: to 50 the cut would reach Fuji, whose loss makes it a block.
test('an edit that cuts planted rows asks per planting first (L-23, AN-18)', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(ROUTES.parcel('f1k1'));
  await user.click(await screen.findByRole('button', { name: t('land.detail.edit') }));
  const drawer = await screen.findByRole('dialog');
  await next(user, drawer);
  const rows = field(drawer, 'land.wizard.rowCount');
  await user.clear(rows);
  await user.type(rows, '80');
  await next(user, drawer);
  await next(user, drawer);
  await clickPrimary(user, drawer, t('common.actions.save'));

  const modal = await screen.findByRole('dialog', { name: t('land.impact.title') });
  // Golden's last range 76–84 loses rows 81–84.
  expect(
    within(modal).getByText(/^Bu kvartal qısalır: Golden əkməsindən 81–84-ci cərgələr ÇIXARILACAQ/),
  ).toBeInTheDocument();
  await user.click(within(modal).getByRole('button', { name: t('land.impact.cancel') }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog', { name: t('land.impact.title') })).toBeNull(),
  );
  expect(db.plantings.find((planting) => planting.id === 'e1')?.rowRanges.at(-1)?.toRow).toBe(84);

  await clickPrimary(user, drawer, t('common.actions.save'));
  await user.click(
    within(await screen.findByRole('dialog', { name: t('land.impact.title') })).getByRole(
      'button',
      {
        name: t('land.impact.apply'),
      },
    ),
  );
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(db.plantings.find((planting) => planting.id === 'e1')?.rowRanges.at(-1)?.toRow).toBe(80);
  expect(db.parcels.find((parcel) => parcel.id === 'f1k1')?.rowCount).toBe(80);
  expect(db.parcelHistory.get('f1k1')?.[0]?.note).toBe('cərgə 84 → 80 · qruplar 84×210 → 80×210');
});

test('a double click on «Razıyam» sends the edit once', async () => {
  const patches: string[] = [];
  const onRequest = ({ request }: { request: Request }) => {
    if (request.method === 'PATCH' && new URL(request.url).pathname.endsWith('/parcels/f1k1')) {
      patches.push(request.url);
    }
  };
  server.events.on('request:start', onRequest);
  try {
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(ROUTES.parcel('f1k1'));
    await user.click(await screen.findByRole('button', { name: t('land.detail.edit') }));
    const drawer = await screen.findByRole('dialog');
    await next(user, drawer);
    const rows = field(drawer, 'land.wizard.rowCount');
    await user.clear(rows);
    await user.type(rows, '80');
    await next(user, drawer);
    await next(user, drawer);
    await clickPrimary(user, drawer, t('common.actions.save'));
    const modal = await screen.findByRole('dialog', { name: t('land.impact.title') });

    // Two clicks before React renders the pending state (a fast double click in the browser).
    const apply = within(modal).getByRole('button', { name: t('land.impact.apply') });
    fireEvent.click(apply);
    fireEvent.click(apply);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    // The first PATCH answers 423 with the impact, the «Razıyam» one saves.
    expect(patches).toHaveLength(2);
  } finally {
    server.events.removeListener('request:start', onRequest);
  }
});

test('wizard on a slow machine: a second save or «Razıyam» while one is in flight sends nothing (2026-11-09)', async () => {
  const patches: string[] = [];
  const onRequest = ({ request }: { request: Request }) => {
    if (request.method === 'PATCH' && new URL(request.url).pathname.endsWith('/parcels/f1k1')) {
      patches.push(request.url);
    }
  };
  server.events.on('request:start', onRequest);
  try {
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(ROUTES.parcel('f1k1'));
    await user.click(await screen.findByRole('button', { name: t('land.detail.edit') }));
    const drawer = await screen.findByRole('dialog');
    await next(user, drawer);
    const rows = field(drawer, 'land.wizard.rowCount');
    await user.clear(rows);
    await user.type(rows, '80');
    await next(user, drawer);
    await next(user, drawer);
    // Every clock read is 500 ms later: the clicks are further apart than the 400 ms prototype lock.
    let now = Date.now();
    const clock = vi.spyOn(Date, 'now').mockImplementation(() => (now += 500));
    try {
      const save = within(drawer).getByRole('button', { name: t('common.actions.save') });
      fireEvent.click(save);
      fireEvent.click(save);
      const modal = await screen.findByRole('dialog', { name: t('land.impact.title') });
      const apply = within(modal).getByRole('button', { name: t('land.impact.apply') });
      fireEvent.click(apply);
      fireEvent.click(apply);
    } finally {
      clock.mockRestore();
    }
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    // One PATCH answers 423 with the impact, one «Razıyam» PATCH saves.
    expect(patches).toHaveLength(2);
  } finally {
    server.events.removeListener('request:start', onRequest);
  }
});

test('land detail: the material note is the prototype sticky-note box, not the warning callout (LND-04 gate G-7, P:578-583)', async () => {
  db.parcels.find((parcel) => parcel.id === 'f1k1')!.materialNote =
    'Damcı xətti 2-ci cərgədə dəyişilib';
  signInAs('sahib@shoomla.az');
  renderApp(ROUTES.parcel('f1k1'));
  const note = await screen.findByText('Damcı xətti 2-ci cərgədə dəyişilib');
  const box = note.closest('[data-material-note]');
  expect(box).not.toBeNull();
  expect(box?.querySelector('svg.lucide-sticky-note')).not.toBeNull();
  expect(box).not.toHaveAttribute('role', 'alert');
});

test('land detail: the row groups block starts 13px under the note with a rule (land note gate G-1, P:602)', async () => {
  const parcel = db.parcels.find((item) => item.id === 'f1k1')!;
  parcel.materialNote = 'Qeyd';
  parcel.rowGroups = [
    { rowCount: 40, lengthCm: 21_000 },
    { rowCount: 44, lengthCm: 19_000 },
  ];
  signInAs('sahib@shoomla.az');
  renderApp(ROUTES.parcel('f1k1'));
  const groups = (
    await screen.findByText(
      i18n.t('land.detail.rowGroups', {
        term: 'kvartal',
        Term: 'Kvartal',
        term3: 'seksiya',
        Term3: 'Seksiya',
      }),
    )
  ).parentElement!;
  expect(groups).toHaveAttribute('data-row-groups');
  expect(groups).toHaveClass('-mt-px', 'border-t', 'border-divider', 'pt-3');
});

test('land detail: a parcel without a material note shows no note box (land note gate G-3, P:578)', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(ROUTES.parcel('f1k1'));
  await screen.findByText(i18n.t('land.detail.startPoint'));
  expect(document.querySelector('[data-material-note]')).toBeNull();
});

test('LND-28: several row groups: section text «Kəsiklər … · qruplar üzrə a / b seksiya», full caption, green chips with the section count (P:10671-10674, P:601-610)', async () => {
  const parcel = db.parcels.find((item) => item.id === 'f1k1')!;
  Object.assign(parcel, {
    rowGroups: [
      { rowCount: 2, lengthCm: 11_800 },
      { rowCount: 50, lengthCm: 30_500 },
    ],
    sectionLengthsCm: [10_000, 10_000, 10_000, 10_000],
    sectionGapCm: 0,
  });
  signInAs('sahib@shoomla.az');
  renderApp(ROUTES.parcel('f1k1'));
  // clipSegs (P:7231): 118 m spans 2 sections, 305 m spans 4.
  expect(
    await screen.findByText('Kəsiklər 100 + 100 + 100 + 100 m · qruplar üzrə 2 / 4 seksiya'),
  ).toBeInTheDocument();
  expect(
    screen.getByText('Cərgə qrupları — hər qrupun öz uzunluğu və seksiya sayı'),
  ).toBeInTheDocument();
  const chip = screen.getByText('50 cərgə × 305 m · 4 seksiya');
  expect(chip).toHaveClass('bg-brand-50', 'border-brand-100', 'text-brand-800');
});

test('LND-28: several row groups without sections: «Seksiya bölgüsü yoxdur · {longest} m (ən uzun)» (F1a2 I-5) (P:10671)', async () => {
  serveRequestedParcelKeys();
  const parcel = db.parcels.find((item) => item.id === 'f1k1')!;
  Object.assign(parcel, {
    rowGroups: [
      { rowCount: 2, lengthCm: 11_800 },
      { rowCount: 50, lengthCm: 15_300 },
    ],
    sectionLengthsCm: null,
    // The backend's longest row (AN-138).
    rowLengthCm: 15_300,
  });
  signInAs('sahib@shoomla.az');
  renderApp(ROUTES.parcel('f1k1'));
  expect(await screen.findByText('Seksiya bölgüsü yoxdur · 153 m (ən uzun)')).toBeInTheDocument();
  expect(screen.getByText('50 cərgə × 153 m')).toBeInTheDocument();
});

describe('LND-28 round 1 (land row groups gate G-1..G-4)', () => {
  const setGroups = (lengths: number[], sections: number[] | null, gapCm = 0) =>
    Object.assign(
      db.parcels.find((item) => item.id === 'f1k1')!,
      {
        rowGroups: lengths.map((lengthCm, index) => ({ rowCount: index + 1, lengthCm })),
        sectionLengthsCm: sections,
        sectionGapCm: gapCm,
        rowLengthCm: Math.max(...lengths),
      },
    );

  test('a gap, a group shorter than one section, the 1 cm tolerance of clipSegs (P:7231, P:10673-10674)', async () => {
    // 200,01 m over 100 m sections spans 2 (rem ≤ 0,01 m stops), 50 m spans 1.
    setGroups([20_001, 5_000], [10_000, 10_000, 10_000], 600);
    signInAs('sahib@shoomla.az');
    renderApp(ROUTES.parcel('f1k1'));
    expect(
      await screen.findByText(
        'Kəsiklər 100 + 100 + 100 m · qruplar üzrə 2 / 1 seksiya · ara boşluq 6 m',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('2 cərgə × 50 m · 1 seksiya')).toBeInTheDocument();
  });

  test('without the backend counts the cuts show without them, not the one-group text (G-4)', async () => {
    setGroups([11_800, 30_500], [10_000, 10_000, 10_000, 10_000]);
    const parcel = db.parcels.find((item) => item.id === 'f1k1')!;
    signInAs('sahib@shoomla.az');
    server.use(
      http.get(`${env.apiBaseUrl}/v1/parcels/f1k1`, () =>
        HttpResponse.json({ data: { ...parcel, groupSectionCounts: null, tenure: 'OWNED' } }),
      ),
    );
    renderApp(ROUTES.parcel('f1k1'));
    expect(await screen.findByText('Kəsiklər 100 + 100 + 100 + 100 m')).toBeInTheDocument();
  });

  test('a tenant term: the text and chips use it (P:8829-8840)', async () => {
    const { FARM_SETTINGS } = await import('@/mocks/fixtures');
    const term = FARM_SETTINGS.f1!.terminologyL3;
    FARM_SETTINGS.f1!.terminologyL3 = 'Blok';
    try {
      setGroups([11_800, 30_500], [10_000, 10_000, 10_000, 10_000]);
      signInAs('sahib@shoomla.az');
      renderApp(ROUTES.parcel('f1k1'));
      expect(
        await screen.findByText('Kəsiklər 100 + 100 + 100 + 100 m · qruplar üzrə 2 / 4 blok'),
      ).toBeInTheDocument();
      expect(screen.getByText('2 cərgə × 305 m · 4 blok')).toBeInTheDocument();
    } finally {
      FARM_SETTINGS.f1!.terminologyL3 = term;
    }
  });
});

// S4 (owner rule 2026-11-09): one request per click on a busy machine, a spinner while it runs.
describe('S4 request buttons', () => {
  test('RB-10: «Arxivə göndər» sends one PATCH, busy, the dialog cannot be cancelled meanwhile', async () => {
    const patches = recordRequests('PATCH', '/parcels/f1k2');
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(ROUTES.parcel('f1k2'));
    await user.click(await screen.findByRole('button', { name: t('land.detail.delete') }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByRole('textbox'), 'sınaq');
    const confirm = within(dialog).getByRole('button', { name: t('land.archive.confirm') });
    await slowDoubleClick(confirm);
    expect(confirm).toHaveAttribute('aria-busy', 'true');
    expect(within(dialog).getByRole('button', { name: t('land.archive.cancel') })).toBeDisabled();
    expect(
      await screen.findByText(t('land.archived.title', { count: 1, term: 'kvartal' })),
    ).toBeInTheDocument();
    expect(patches).toHaveLength(1);
  });

  test('RB-11: the restore confirm sends one PATCH', async () => {
    db.parcels.find((parcel) => parcel.id === 'f1k2')!.status = 'ARCHIVED';
    const patches = recordRequests('PATCH', '/parcels/f1k2');
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(MODULE_PATHS.orchards);
    await user.click(
      await screen.findByText(t('land.archived.title', { count: 1, term: 'kvartal' })),
    );
    await user.click(screen.getByRole('button', { name: t('land.archived.restore') }));
    const dialog = await screen.findByRole('dialog', {
      name: t('land.archived.restoreTitle', { label: '2-ci kvartal' }),
    });
    const confirm = within(dialog).getByRole('button', { name: t('land.archived.restore') });
    // Held, not timed: since gate NT G-3 the restore no longer waits for the list refetches.
    const release = holdRequests('patch', '/v1/parcels/f1k2');
    await slowDoubleClick(confirm);
    expect(confirm).toHaveAttribute('aria-busy', 'true');
    release();
    expect(
      await screen.findByText(t('land.archived.restored', { name: 'Alma bağı · 2-ci kvartal' })),
    ).toBeInTheDocument();
    expect(patches).toHaveLength(1);
  });

  // MX-1 (docs/inventory/drafts/mx-mutate-remount.md): the parcel list lands before the other refetches the restore
  // awaits, the row and its dialog leave the archive; the toast still comes.
  test('MX-1: the restored toast comes when the archive list refetch lands first', async () => {
    db.parcels.find((parcel) => parcel.id === 'f1k2')!.status = 'ARCHIVED';
    const start = delayOtherReads(/\/v1\/parcels$/);
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(MODULE_PATHS.orchards);
    await user.click(
      await screen.findByText(t('land.archived.title', { count: 1, term: 'kvartal' })),
    );
    await user.click(screen.getByRole('button', { name: t('land.archived.restore') }));
    const dialog = await screen.findByRole('dialog', {
      name: t('land.archived.restoreTitle', { label: '2-ci kvartal' }),
    });
    start();
    await user.click(within(dialog).getByRole('button', { name: t('land.archived.restore') }));
    await waitFor(() => expect(screen.queryByTestId('archived-row')).toBeNull());
    expect(
      await screen.findByText(
        t('land.archived.restored', { name: 'Alma bağı · 2-ci kvartal' }),
        {},
        { timeout: 5_000 },
      ),
    ).toBeInTheDocument();
  });

  test('RB-12, RB-13: the wizard save and «Razıyam» show the spinner and lock cancel while they run', async () => {
    const patches = recordRequests('PATCH', '/parcels/f1k1');
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(ROUTES.parcel('f1k1'));
    await user.click(await screen.findByRole('button', { name: t('land.detail.edit') }));
    const drawer = await screen.findByRole('dialog');
    await next(user, drawer);
    const rows = field(drawer, 'land.wizard.rowCount');
    await user.clear(rows);
    await user.type(rows, '80');
    await next(user, drawer);
    await next(user, drawer);
    const save = within(drawer).getByRole('button', { name: t('common.actions.save') });
    // The answers are held while the busy state is read, so a fast mock cannot end it first (flake under load).
    const releaseSave = holdRequests('patch', '/v1/parcels/f1k1');
    await slowDoubleClick(save);
    expect(save).toHaveAttribute('aria-busy', 'true');
    expect(within(drawer).getByRole('button', { name: t('common.actions.cancel') })).toBeDisabled();
    // Gate G-7: «Geri» would leave the last step mid-save.
    expect(within(drawer).getByRole('button', { name: t('land.wizard.back') })).toBeDisabled();
    releaseSave();
    const modal = await screen.findByRole('dialog', { name: t('land.impact.title') });
    const apply = within(modal).getByRole('button', { name: t('land.impact.apply') });
    const releaseApply = holdRequests('patch', '/v1/parcels/f1k1');
    await slowDoubleClick(apply);
    expect(apply).toHaveAttribute('aria-busy', 'true');
    expect(within(modal).getByRole('button', { name: t('land.impact.cancel') })).toBeDisabled();
    releaseApply();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(patches).toHaveLength(2);
  });
});
