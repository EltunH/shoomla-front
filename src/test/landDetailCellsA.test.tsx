import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { LAKES } from '@/mocks/fixtures';
import { env } from '@/shared/config/env';
import { formatDateTime } from '@/shared/lib/format';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { serveRequestedParcelKeys } from './requestedParcelKeys';
import { server } from './server';

// The density is asked of the backend (request R-2 of slice B1); the cell shows it when it comes.
beforeEach(serveRequestedParcelKeys);

// S3 B15a (docs/inventory/drafts/land-detail-cells-b15a.md): the kvartal detail field grid cells «Sıxlıq · bar ili»,
// «Su mənbəyi», «Bu sezon su», «Yaradan» and the lease basis (LND-05, LND-16; P:545-564, P:10680-10705). Every
// figure from the backend (AN-127, AN-44, AN-132, AN-179, AN-180, AN-181), the app only formats.
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const open = (parcelId: string, { login = 'sahib@shoomla.az', selection = 'f1' } = {}) => {
  useFarmScopeStore.setState({ selection });
  signInAs(login);
  return renderApp(ROUTES.parcel(parcelId));
};
const ready = () => screen.findByText(t('land.detail.size'), { selector: 'dt' });
const labels = () => screen.getAllByRole('term').map((item) => item.textContent);
const cell = async (label: string) => {
  const term = await screen.findByText(label, { selector: 'dt' });
  const value = term.nextElementSibling;
  if (!(value instanceof HTMLElement)) throw new Error(`no value for ${label}`);
  return value;
};
const valueOf = async (label: string, text: string | RegExp) =>
  waitFor(async () => expect(await cell(label)).toHaveTextContent(text));
const DENSITY = 'Sıxlıq · bar ili';
const WATER = 'Su mənbəyi';
const SEASON = 'Bu sezon su';
const CREATOR = 'Yaradan';
const LEASE = 'İcarə şərtləri';

test('B-1: an owned kvartal with plantings: the cells in the prototype order, density and bearing year, «Yaradan —»', async () => {
  open('f1k1');
  await ready();
  await valueOf(DENSITY, '~1 515 ağac/ha · bar ili: 2020');
  expect(labels()).toEqual([
    'Sortlar',
    'Ölçü',
    'Seksiya',
    'Aralıq',
    DENSITY,
    'Mülkiyyət',
    'Başlanğıc nöqtəsi',
    WATER,
    'Suvarma',
    CREATOR,
  ]);
  await valueOf(CREATOR, /^—$/);
});

test('B-2: a kvartal with no planting reads «bar ili: əkmə yoxdur»', async () => {
  open('f2k4', { selection: 'f2' });
  await ready();
  await valueOf(DENSITY, '~1 250 ağac/ha · bar ili: əkmə yoxdur');
});

test('B-3: the bearing year the Sahib set wins', async () => {
  db.maturityOverrides.set('f1k1', 2021);
  open('f1k1');
  await valueOf(DENSITY, '~1 515 ağac/ha · bar ili: 2021');
});

test('B-4: no density from the backend reads «—»', async () => {
  db.parcels.find((parcel) => parcel.id === 'f1k1')!.treeSpacingCm = 0;
  open('f1k1');
  await valueOf(DENSITY, '— · bar ili: 2020');
});

test('B-5: «Yaradan» shows who created the kvartal and when', async () => {
  const at = '2026-07-06T11:05:00.000Z';
  db.parcels.find((parcel) => parcel.id === 'f1k1')!.createdBy = { name: 'Elçin Şəfa', at };
  open('f1k1');
  await valueOf(CREATOR, `Elçin Şəfa · ${formatDateTime(at)}`);
});

test('B-6: «Su mənbəyi» lists the own lake and every lake serving the kvartal; none hides the cell', async () => {
  open('f1k1');
  await valueOf(WATER, /^Göl №1, Göl №2$/);
});

test('B-6: a kvartal served by a lake that is not its own', async () => {
  open('f1k3');
  await valueOf(WATER, /^Göl №2$/);
});

test('B-6: an archived lake is left out, and a kvartal with no lake has no cell', async () => {
  const lake = LAKES[1]!;
  Object.assign(lake, { archived: true });
  try {
    open('f1k3');
    await ready();
    await valueOf(DENSITY, /bar ili/);
    expect(screen.queryByText(WATER, { selector: 'dt' })).not.toBeInTheDocument();
  } finally {
    Object.assign(lake, { archived: false });
  }
});

test('B-7: «Bu sezon su» shows the hours and the count since the season start', async () => {
  open('f1k2');
  const value = await cell(SEASON);
  await waitFor(() => expect(value).toHaveTextContent('4 saat1 suvarma · sezon 01.01.2026-dən'));
  // … Başlanğıc nöqtəsi, İcarə şərtləri, Su mənbəyi, Bu sezon su, Suvarma, Yaradan (P:552-564).
  expect(labels().slice(-6)).toEqual([
    'Başlanğıc nöqtəsi',
    LEASE,
    WATER,
    SEASON,
    'Suvarma',
    CREATOR,
  ]);
});

test('B-7: hours round to one decimal with a comma', async () => {
  const entry = db.workEntries.find((item) => item.id === 'we-12')!;
  entry.water = { ...entry.water!, hoursMilli: 2_540 };
  open('f1k2');
  await valueOf(SEASON, /^2,5 saat/);
});

test('B-8: no irrigation this season, a cancelled one or one before the season start: no cell', async () => {
  open('f1k1');
  await ready();
  await valueOf(DENSITY, /bar ili/);
  expect(screen.queryByText(SEASON, { selector: 'dt' })).not.toBeInTheDocument();
});

test('B-8: a cancelled irrigation is left out', async () => {
  db.workEntries.find((item) => item.id === 'we-12')!.status = 'CANCELLED';
  open('f1k2');
  await ready();
  await valueOf(DENSITY, /bar ili/);
  expect(screen.queryByText(SEASON, { selector: 'dt' })).not.toBeInTheDocument();
});

test('B-8: an irrigation dated before the season start is left out', async () => {
  db.workEntries.find((item) => item.id === 'we-12')!.businessDate = '2025-12-31';
  open('f1k2');
  await ready();
  await valueOf(DENSITY, /bar ili/);
  expect(screen.queryByText(SEASON, { selector: 'dt' })).not.toBeInTheDocument();
});

test('B-9: «Bu sezon su» opens the irrigation module for a role that has it (Q115 b)', async () => {
  const { user, router } = open('f1k2');
  const link = await screen.findByRole('link', { name: /4 saat/ });
  expect(link).toHaveAttribute('title', 'Göllər bölməsinə keç');
  expect(link).toHaveClass('block', 'w-fit', 'text-start');
  await user.click(link);
  await waitFor(() => expect(router.state.location.pathname).toBe(MODULE_PATHS.irrigation));
});

test('B-9: for Mühasib, without the irrigation module, «Bu sezon su» is plain text (Q115 b)', async () => {
  open('f1k2', { login: 'muhasib@shoomla.az' });
  await valueOf(SEASON, /4 saat/);
  expect(screen.queryByRole('link', { name: /4 saat/ })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /4 saat/ })).not.toBeInTheDocument();
});

test('B-10: a lease on the system area: «illik ≈ {manat} (sistem {ha} ha)»', async () => {
  open('f1k2');
  await valueOf(
    LEASE,
    /^120 ₼\/ha\/il · illik ≈ 475 ₼ \(sistem 3,96 ha\) · İllik · müqavilə: 1 Mart 2021 → 1 Mart 2031$/,
  );
});

test('B-11: a contract area more than 2 % off: the contract basis and the warning box', async () => {
  open('f2k1', { selection: 'f2' });
  await valueOf(LEASE, /^95 ₼\/ha\/il · illik ≈ 532 ₼ \(müqavilə 5,6 ha\) · İllik · müqavilə: /);
  const box = await screen.findByText(
    'Müqavilədəki sahə (5,6 ha) sistemin hesabladığından (5,33 ha) fərqlidir — icarə müqavilə ilə hesablanır; cərgə/uzunluq məlumatını və ya müqaviləni yoxlayın.',
  );
  expect(box).toHaveClass('mt-1.5', 'text-[12px]', 'rounded-lg', 'border', 'px-2.5', 'py-[7px]');
  expect(box.closest('dd')).not.toBeNull();
});

test('B-12: exactly 2 % off: the contract basis, no box', async () => {
  db.tenures.set('f1k2', { ...db.tenures.get('f1k2')!, contractAreaM2: 40_392 });
  open('f1k2');
  await valueOf(LEASE, /\(müqavilə 4,04 ha\)/);
  expect(screen.queryByText(/^Müqavilədəki sahə/)).not.toBeInTheDocument();
});

test.each([
  [12_050, '120,5'],
  [12_025, '120,25'],
  [120_000, '1 200'],
])('B-13: a fee of %i qəpik reads «%s ₼/ha/il»', async (fee, text) => {
  db.tenures.set('f1k2', { ...db.tenures.get('f1k2')!, leaseFee: fee });
  open('f1k2');
  await valueOf(LEASE, new RegExp(`^${text} ₼/ha/il · illik ≈ `));
});

test('B-14: no fee: «— haqq qeyd olunmayıb», no annual part', async () => {
  open('f2k2', { selection: 'f2' });
  await valueOf(LEASE, /^— haqq qeyd olunmayıb · — · müqavilə: 10 Yanvar 2022 → 10 Yanvar 2027$/);
});

test('B-15: a failed lease-schedule read leaves the annual part and the box out', async () => {
  server.use(
    http.get(`${v1}/parcels/:id/lease-schedule`, () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'down' } }, { status: 500 }),
    ),
  );
  open('f2k1', { selection: 'f2' });
  await valueOf(LEASE, /^95 ₼\/ha\/il · İllik · müqavilə: /);
  expect(screen.queryByText(/^Müqavilədəki sahə/)).not.toBeInTheDocument();
});

test('B-16: an owned kvartal has no lease cell', async () => {
  open('f1k1');
  await ready();
  await valueOf(DENSITY, /bar ili/);
  expect(screen.queryByText(LEASE, { selector: 'dt' })).not.toBeInTheDocument();
});

test.each(['baxis@shoomla.az', 'muhasib@shoomla.az', 'aqronom@shoomla.az'])(
  'B-18: %s sees every cell',
  async (login) => {
    open('f1k2', { login });
    await valueOf(DENSITY, '~1 515 ağac/ha · bar ili: 2027');
    await valueOf(WATER, /^Göl №1$/);
    await valueOf(SEASON, /4 saat/);
    // FX2 (backend cdf4568, C 2.1): the Aqronom reads no finance, so its lease cell has no money.
    await valueOf(
      LEASE,
      login === 'aqronom@shoomla.az' ? /^müqavilə: / : /illik ≈ 475 ₼ \(sistem 3,96 ha\)/,
    );
    await valueOf(CREATOR, /^—$/);
  },
);

test('B-18: «Bütün bağlar» shows the cells of the parcel’s orchard', async () => {
  open('f2k1', { selection: 'all' });
  await valueOf(DENSITY, /^~3 333 ağac\/ha · bar ili: /);
  expect(await screen.findByText(/^Müqavilədəki sahə \(5,6 ha\)/)).toBeInTheDocument();
  const crumb = screen.getByRole('navigation', { name: t('land.detail.breadcrumb') });
  expect(within(crumb).getByRole('link', { name: 'Şamaxı Bağı' })).toBeInTheDocument();
});
