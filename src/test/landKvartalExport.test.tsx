import { cleanup, screen, waitFor, within } from '@testing-library/react';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { FARM_SETTINGS } from '@/mocks/fixtures';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';

// S3 B20c (audit LND-01, AN-156): the «Bağlar & Torpaq» header «İxrac» and the kvartal list CSV (inventory
// docs/inventory/drafts/land-export-kvartal-b20c.md, map wiki/prototype/Land Orchards Logic.md §9, P:14254-14256).
// Owner Q132 b: the orchard's own term in the option, hint, file header and file name; Q128: phrased without a case
// ending on the term («{term} siyahısı»); Q133 a: irrigation and tenure as the parcel detail shows them.
const DRAWER = 'Hesabat ixracı';
const head = (term: string) =>
  `"Bağ";"${term}";"Məhsul";"Sahə (ha)";"Cərgə";"Ağac (əkilmiş)";"Tutum (ağac)";"Sortlar";"Suvarma";"İstifadə";"Torpaq sahibi";"Müqavilə sahəsi (ha)";"İcarə haqqı (₼/ha)";"Status"`;
const QUBA = [
  '"Quba Bağı";"1-ci kvartal";"Alma";"3,88";"84";"5710";"5880";"Golden, Fuji, Rozblov";"Damla";"Mülkiyyət";"";"";"";"aktiv"',
  '"Quba Bağı";"2-ci kvartal";"Alma";"3,96";"60";"6000";"6000";"Golden, Gala";"Damla";"İcarə";"Quba Bələdiyyəsi";"";"120";"aktiv"',
  '"Quba Bağı";"3-cü kvartal";"Alma";"1,84";"44";"2816";"2816";"Golden, Fuji";"Su çəni (traktor)";"İcarə";"Quba Bələdiyyəsi";"";"110";"aktiv"',
  '"Quba Bağı";"1-ci kvartal";"Şaftalı";"1,44";"40";"920";"920";"Cresthaven, Redhaven";"Damla";"Mülkiyyət";"";"";"";"aktiv"',
];
const label = (term: string) => `${term} siyahısı (sahə, ağac, sort, torpaq sahibi, icarə)`;

const saved: { name: string; text: string }[] = [];
beforeEach(() => {
  saved.length = 0;
  URL.createObjectURL = vi.fn((blob: Blob) => {
    void blob
      .arrayBuffer()
      .then((bytes) =>
        saved.push({ name: '', text: new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes) }),
      );
    return 'blob:mock';
  });
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    saved.push({ name: this.download, text: '' });
  });
});

async function openLand(email = 'sahib@shoomla.az', path: string = MODULE_PATHS.orchards) {
  signInAs(email);
  const view = renderApp(path);
  await screen.findByRole('heading', { name: 'Bağlar & Torpaq' });
  return view;
}

async function openExport(view: Awaited<ReturnType<typeof openLand>>) {
  const button = await screen.findByRole('button', { name: 'İxrac' });
  expect(button).toHaveAttribute('title', 'Bu tabın hesabatını CSV kimi çıxar');
  await view.user.click(button);
  return within(await screen.findByRole('dialog', { name: DRAWER }));
}

type Drawer = Awaited<ReturnType<typeof openExport>>;
async function download(drawer: Drawer, user: Awaited<ReturnType<typeof openLand>>['user']) {
  await drawer.findByText(/ · \d+ sətir\./);
  await user.click(drawer.getByRole('button', { name: 'İxrac et' }));
  await waitFor(() => expect(saved.find((item) => item.text)).toBeDefined());
  return {
    name: saved.find((item) => item.name)?.name,
    lines: saved
      .find((item) => item.text)!
      .text.slice(1)
      .split('\r\n'),
  };
}

const headerButtons = () =>
  screen
    .getAllByRole('button')
    .map((button) => button.textContent)
    .filter((text) => ['Filtr', 'İxrac', 'Kvartal əlavə et', 'Parsel əlavə et'].includes(text));

test('B-1, B-2, I-1 .. I-12, I-19: «İxrac» between «Filtr» and «Kvartal əlavə et» downloads the Quba kvartal list', async () => {
  const view = await openLand();
  expect(headerButtons()).toEqual(['Filtr', 'İxrac', 'Kvartal əlavə et']);
  // I-19: on a phone «İxrac» keeps its width like the prototype's (P:275), only «Filtr» grows.
  expect(screen.getByRole('button', { name: 'İxrac' })).toHaveClass('max-md:grow-0!');
  const drawer = await openExport(view);
  const type = drawer.getByRole('combobox', { name: 'Hesabat tipi' });
  expect(type).toHaveValue('kvartal');
  expect(within(type).getByRole('option', { name: label('Kvartal') })).toBeInTheDocument();
  expect(
    await drawer.findByText(
      `${label('Kvartal')} — Quba Bağı (yuxarıda seçilmiş bağ) · 4 sətir. «İxrac et» faylı yükləyir.`,
    ),
  ).toBeVisible();
  const { name, lines } = await download(drawer, view.user);
  expect(name).toBe(`agri-kvartal-siyahisi-${todayIso()}.csv`);
  expect(lines).toEqual([head('Kvartal'), ...QUBA]);
  expect(await screen.findByText('CSV yükləndi — Excel-də açılır')).toBeVisible();
  await waitFor(() => expect(screen.queryByRole('dialog', { name: DRAWER })).toBeNull());
});

test('B-3, I-2, I-3: from the kvartal detail the file is the whole orchard', async () => {
  const view = await openLand('sahib@shoomla.az', ROUTES.parcel('f1k3'));
  await screen.findByText('Su çəni (traktor)');
  expect(headerButtons()).toEqual(['Filtr', 'İxrac', 'Kvartal əlavə et']);
  const drawer = await openExport(view);
  expect(await drawer.findByText(/Quba Bağı \(yuxarıda seçilmiş bağ\) · 4 sətir\./)).toBeVisible();
  const { lines } = await download(drawer, view.user);
  expect(lines).toEqual([head('Kvartal'), ...QUBA]);
});

test('B-5, B-7, B-8, I-7, I-12: an archived kvartal is «arxiv» after the active ones; contract area and fee with a comma', async () => {
  db.parcels = db.parcels.map((parcel) =>
    parcel.id === 'f1k1' ? { ...parcel, status: 'ARCHIVED' } : parcel,
  );
  const lease = db.tenures.get('f1k2')!;
  db.tenures.set('f1k2', { ...lease, contractAreaM2: 49_000, leaseFee: 12_050 });
  const view = await openLand();
  const { lines } = await download(await openExport(view), view.user);
  expect(lines).toEqual([
    head('Kvartal'),
    '"Quba Bağı";"2-ci kvartal";"Alma";"3,96";"60";"6000";"6000";"Golden, Gala";"Damla";"İcarə";"Quba Bələdiyyəsi";"4,9";"120,5";"aktiv"',
    QUBA[2],
    QUBA[3],
    QUBA[0]!.replace('"aktiv"', '"arxiv"'),
  ]);
});

test('F1c I-8 (gate fieldwork-b19-b20 G-16): a kvartal with 0 rows leaves «Cərgə» blank (kv.rows || empty, P:14256)', async () => {
  db.parcels = db.parcels.map((parcel) =>
    parcel.id === 'f1k1' ? { ...parcel, rowCount: 0 } : parcel,
  );
  const view = await openLand();
  const { lines } = await download(await openExport(view), view.user);
  expect(lines[1]!.split(';')[4]).toBe('""');
});

test('B-13, I-14 (Q132 b): Şamaxı Bağı names its level 2 «Parsel» in the option, hint, header, values and file name', async () => {
  useFarmScopeStore.setState({ selection: 'f2' });
  const view = await openLand();
  // The term comes with the farm settings read.
  await screen.findByRole('button', { name: 'Parsel əlavə et' });
  expect(headerButtons()).toEqual(['Filtr', 'İxrac', 'Parsel əlavə et']);
  const drawer = await openExport(view);
  expect(
    await drawer.findByText(
      `${label('Parsel')} — Şamaxı Bağı (yuxarıda seçilmiş bağ) · 4 sətir. «İxrac et» faylı yükləyir.`,
    ),
  ).toBeVisible();
  const { name, lines } = await download(drawer, view.user);
  expect(name).toBe(`agri-parsel-siyahisi-${todayIso()}.csv`);
  expect(lines[0]).toBe(head('Parsel'));
  expect(lines).toContain(
    '"Şamaxı Bağı";"1-ci parsel";"Üzüm";"5,33";"130";"17680";"17680";"Mədrəsə";"Damla";"İcarə";"Şamaxı Bələdiyyəsi";"5,6";"95";"aktiv"',
  );
  expect(lines).toContain(
    '"Şamaxı Bağı";"2-ci parsel";"Üzüm";"2,21";"96";"7392";"7392";"Bayanşirə";"Damla";"İcarə (pai)";"Vüqar Nəsibov";"";"";"aktiv"',
  );
  expect(lines).toContain(
    '"Şamaxı Bağı";"2-ci parsel";"Alma";"0,64";"20";"0";"800";"";"Damla";"Mülkiyyət";"";"";"";"aktiv"',
  );
});

test('Q132 b: a free-text term the owner typed is written as typed; the file name is its plain-letter slug', async () => {
  const term = FARM_SETTINGS.f1!.terminologyL2;
  FARM_SETTINGS.f1!.terminologyL2 = 'Sahə Lotu';
  try {
    const view = await openLand();
    const drawer = await openExport(view);
    expect(
      within(drawer.getByRole('combobox')).getByRole('option', { name: label('Sahə Lotu') }),
    ).toBeInTheDocument();
    const { name, lines } = await download(drawer, view.user);
    expect(name).toBe(`agri-sahe-lotu-siyahisi-${todayIso()}.csv`);
    expect(lines[0]).toBe(head('Sahə Lotu'));
    expect(lines[3]).toBe(QUBA[2]!.replace('3-cü kvartal', '3-cü sahə lotu'));
  } finally {
    FARM_SETTINGS.f1!.terminologyL2 = term;
  }
});

test('B-4: «Bütün bağlar» lists every orchard under the base term, each row in its own orchard term', async () => {
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  const view = await openLand();
  const drawer = await openExport(view);
  expect(
    await drawer.findByText(
      `${label('Kvartal')} — bütün bağlar · 8 sətir. «İxrac et» faylı yükləyir.`,
    ),
  ).toBeVisible();
  const { name, lines } = await download(drawer, view.user);
  expect(name).toBe(`agri-kvartal-siyahisi-${todayIso()}.csv`);
  expect(lines[0]).toBe(head('Kvartal'));
  expect(lines.slice(1, 5)).toEqual(QUBA);
  expect(lines.slice(5).map((line) => line.split(';')[1])).toEqual([
    '"1-ci parsel"',
    '"2-ci parsel"',
    '"1-ci parsel"',
    '"2-ci parsel"',
  ]);
});

test('B-4: teskilat@ «Bütün bağlar» counts the archived Böyük Bağ parcel too', async () => {
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  const view = await openLand('teskilat@shoomla.az');
  const { lines } = await download(await openExport(view), view.user);
  expect(lines).toHaveLength(38 + 44 + 1);
  expect(lines.filter((line) => line.endsWith('"arxiv"'))).toHaveLength(1);
});

test('B-6: an orchard with no kvartal gives «0 sətir» and a header-only file', async () => {
  const view = await openLand('yeni@shoomla.az');
  const drawer = await openExport(view);
  expect(await drawer.findByText(/Test Bağı \(yuxarıda seçilmiş bağ\) · 0 sətir\./)).toBeVisible();
  const { lines } = await download(drawer, view.user);
  expect(lines).toEqual([head('Kvartal')]);
});

test('B-10, B-11, I-13, I-15: Aqronom gets 13 columns without the fee; Mühasib and Baxış get 14', async () => {
  const cases: [string, number][] = [
    ['aqronom@shoomla.az', 13],
    ['muhasib@shoomla.az', 14],
    ['baxis@shoomla.az', 14],
  ];
  for (const [email, columns] of cases) {
    saved.length = 0;
    const view = await openLand(email);
    expect(headerButtons()).toEqual(['Filtr', 'İxrac']);
    const { lines } = await download(await openExport(view), view.user);
    expect(lines).toHaveLength(5);
    expect(new Set(lines.map((line) => line.split(';').length))).toEqual(new Set([columns]));
    expect(lines[0]!.includes('İcarə haqqı (₼/ha)')).toBe(columns === 14);
    expect(lines[0]).toContain('"Torpaq sahibi";"Müqavilə sahəsi (ha)"');
    expect(await screen.findByText('CSV yükləndi — Excel-də açılır')).toBeVisible();
    cleanup();
  }
});

test('B-15: a double click on «İxrac et» asks for one file', async () => {
  // BW8j9: the kvartal file is the backend's CSV route.
  const files = recordRequests('GET', /\/parcels\/export$/);
  const view = await openLand();
  const drawer = await openExport(view);
  await drawer.findByText(/ · \d+ sətir\./);
  await slowDoubleClick(drawer.getByRole('button', { name: 'İxrac et' }));
  await waitFor(() => expect(screen.queryByRole('dialog', { name: DRAWER })).toBeNull());
  expect(files).toHaveLength(1);
});

test('BW5 S-14 (owner Z-21.1 a): a «Subicarə» kvartal writes «Subicarə», its owner, contract area and fee', async () => {
  db.tenures.set('f1k1', {
    tenure: 'SUBLEASE',
    ownerPartyId: 'pty-l-01',
    leaseFee: 12_000,
    contractAreaM2: 30_000,
    leasePay: 'QUARTERLY',
    contractNo: null,
    leaseStart: '2021-03-01',
    leaseEnd: '2031-03-01',
    updatedAt: '2026-11-19T08:00:00.000Z',
  });
  const view = await openLand();
  const { lines } = await download(await openExport(view), view.user);
  expect(lines[1]).toBe(
    '"Quba Bağı";"1-ci kvartal";"Alma";"3,88";"84";"5710";"5880";"Golden, Fuji, Rozblov";"Damla";"Subicarə";"Quba Bələdiyyəsi";"3";"120";"aktiv"',
  );
});
