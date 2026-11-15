import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';

// S3 B20a (audit FW-14, AN-144): «Sahə işləri» «İxrac» and the journal CSV «Sahə işləri jurnalı» (inventory
// docs/inventory/drafts/fieldwork-export-journal-b20a.md, map wiki/prototype/Field Work Journal Logic.md §7, P:14249).
const t = i18n.t.bind(i18n);
const HEAD = '"Sənəd";"Tarix";"Bağ";"Kvartal";"İş";"Plan";"Fakt";"Status";"Briqada"';
const DRAWER = 'Hesabat ixracı';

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

const entriesOf = (...farmIds: string[]) =>
  db.workEntries.filter((entry) => farmIds.includes(entry.farmId));

async function openJournal(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  return view;
}

async function openExport(view: Awaited<ReturnType<typeof openJournal>>) {
  const button = screen.getByRole('button', { name: 'İxrac' });
  expect(button).toBeEnabled();
  expect(button).toHaveAttribute('title', 'Bu tabın hesabatını CSV kimi çıxar');
  await view.user.click(button);
  return within(await screen.findByRole('dialog', { name: DRAWER }));
}

type Drawer = Awaited<ReturnType<typeof openExport>>;
async function download(drawer: Drawer, user: Awaited<ReturnType<typeof openJournal>>['user']) {
  await drawer.findByText(/ · \d+ sətir\./);
  await user.click(drawer.getByRole('button', { name: 'İxrac et' }));
  await waitFor(() => expect(saved.find((item) => item.text)).toBeDefined());
  return saved
    .find((item) => item.text)!
    .text.slice(1)
    .split('\r\n');
}

const typesOf = (drawer: Drawer) =>
  within(drawer.getByRole('combobox', { name: 'Hesabat tipi' }))
    .getAllByRole('option')
    .map((item) => (item as HTMLOptionElement).value);

test('B-1, B-2, I-1, I-2, I-6, I-7, I-15: «İxrac» on «Jurnal» opens `fw`; the file has every Quba line', async () => {
  const view = await openJournal();
  const drawer = await openExport(view);
  expect(drawer.getByRole('combobox', { name: 'Hesabat tipi' })).toHaveValue('fw');
  const count = entriesOf('f1').length;
  expect(
    await drawer.findByText(
      `Sahə işləri jurnalı — Quba Bağı (yuxarıda seçilmiş bağ) · ${String(count)} sətir. «İxrac et» faylı yükləyir.`,
    ),
  ).toBeVisible();
  const lines = await download(drawer, view.user);
  expect(await screen.findByText('CSV yükləndi — Excel-də açılır')).toBeVisible();
  await waitFor(() => expect(screen.queryByRole('dialog', { name: DRAWER })).toBeNull());
  expect(saved.find((item) => item.name)?.name).toBe(`agri-sahe-isleri-${todayIso()}.csv`);
  expect(saved.find((item) => item.text)!.text.startsWith('﻿')).toBe(true);
  expect(lines[0]).toBe(HEAD);
  expect(lines).toHaveLength(count + 1);
});

test('B-3, I-5: the journal search and filters are not sent; the count stays the whole orchard', async () => {
  const previews = recordRequests('GET', /\/exports\/preview/);
  const files = recordRequests('GET', /\/exports$/);
  const view = await openJournal();
  await view.user.type(
    screen.getByLabelText(t('fieldWork.journal.search', { Term: 'Kvartal', term: 'kvartal' })),
    'Budama',
  );
  const drawer = await openExport(view);
  const count = entriesOf('f1').length;
  expect(await drawer.findByText(new RegExp(` · ${String(count)} sətir\\.`))).toBeVisible();
  const lines = await download(drawer, view.user);
  expect(lines).toHaveLength(count + 1);
  for (const url of [...previews, ...files]) {
    expect([...new URL(url).searchParams.keys()].sort()).toEqual(['farmId', 'type']);
  }
  expect(new URL(files[0]!).searchParams.get('farmId')).toBe('f1');
});

test('B-6, B-7, I-9 .. I-12: cells as the journal writes them, every status, newest created first', async () => {
  // Sİ-017 got the evening fertigation fact (FW-07): the journal says «Suvarma · fertiqasiya», the file «Suvarma».
  db.workEntries = db.workEntries.map((entry) =>
    entry.docNo === 'Sİ-017' ? { ...entry, fertigation: true } : entry,
  );
  const view = await openJournal();
  const drawer = await openExport(view);
  const lines = await download(drawer, view.user);
  expect(lines).toContain(
    '"Sİ-006";"15.10.2026";"Quba Bağı";"Alma bağı · 2-ci kvartal";"Suvarma";"A blok";"Ləğv: Yağış yağdı, iş təxirə salındı";"ləğv";"Qonaqkənddən 2 nəfər"',
  );
  // A pending line: no fact.
  expect(lines).toContain(
    '"Sİ-011";"26.10.2026";"Quba Bağı";"Şaftalı bağı · 1-ci kvartal";"Budama";"10 cərgə";"";"gözləyir";"Həmyəlidən gələnlər 2 nəfər"',
  );
  // Monthly staff by name (the crew text, gate G-10); a quantity in its unit.
  expect(lines).toContain(
    '"Sİ-008";"22.10.2026";"Quba Bağı";"Alma bağı · 1-ci kvartal";"İplə bağlama";"2 cərgə";"420 metr";"tamamlandı";"Elşən Quliyev + Rauf Hüseynov · 2 nəfər"',
  );
  // The harvest split as the journal FAKT cell, plain spaces.
  expect(lines).toContain(
    '"Sİ-007";"20.10.2026";"Quba Bağı";"Alma bağı · 1-ci kvartal";"Məhsul yığımı";"4 t";"4 t (Golden 3 t, Fuji 1 t)";"tamamlandı";"Həmyəlidən gələnlər 8 nəfər"',
  );
  expect(lines.find((line) => line.startsWith('"Sİ-017"'))!.split(';')[4]).toBe('"Suvarma"');
  const expected = entriesOf('f1')
    .toSorted(
      (a, b) =>
        b.createdAt.localeCompare(a.createdAt) ||
        b.docNo.localeCompare(a.docNo, 'az', { numeric: true }),
    )
    .map((entry) => entry.docNo);
  expect(lines.slice(1).map((line) => line.split(';')[0]!.slice(1, -1))).toEqual(expected);
});

test('B-8: a «;» or a double quote in a cell is quoted, the quote doubled', async () => {
  db.workEntries = db.workEntries.map((entry) =>
    entry.docNo === 'Sİ-006' ? { ...entry, planText: 'A "blok"; şərq' } : entry,
  );
  const view = await openJournal();
  const lines = await download(await openExport(view), view.user);
  expect(lines.find((line) => line.startsWith('"Sİ-006"'))).toContain(';"A ""blok""; şərq";');
});

test('B-4, I-14: «Bütün bağlar» lists both orchards, each kvartal in its orchard term', async () => {
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  const view = await openJournal();
  const drawer = await openExport(view);
  const count = entriesOf('f1', 'f2').length;
  expect(
    await drawer.findByText(
      `Sahə işləri jurnalı — bütün bağlar · ${String(count)} sətir. «İxrac et» faylı yükləyir.`,
    ),
  ).toBeVisible();
  const lines = await download(drawer, view.user);
  expect(lines).toHaveLength(count + 1);
  // Several orchards: the header keeps the base term (F1a3 I-6, Q137 a).
  expect(lines[0]).toBe(HEAD);
  const shamakhi = lines.filter((line) => line.split(';')[2] === '"Şamaxı Bağı"');
  expect(shamakhi).toHaveLength(entriesOf('f2').length);
  // «Şamaxı Bağı» names its level 2 «Parsel» (owner Q132 b).
  expect(shamakhi.every((line) => / · \d+-[a-zəıöü]+ parsel"$/.test(line.split(';')[3]!))).toBe(
    true,
  );
});

test('F1a3 I-6: the Şamaxı file names its own term «Parsel» in the header (gate G-11, Q128)', async () => {
  useFarmScopeStore.setState({ selection: 'f2' });
  const view = await openJournal();
  const drawer = await openExport(view);
  const lines = await download(drawer, view.user);
  expect(lines[0]).toBe(HEAD.replace('"Kvartal"', '"Parsel"'));
  expect(lines).toHaveLength(entriesOf('f2').length + 1);
});

test('B-5: an orchard with no line gives «0 sətir» and a header-only file', async () => {
  const view = await openJournal('yeni@shoomla.az');
  const drawer = await openExport(view);
  expect(await drawer.findByText(/Test Bağı \(yuxarıda seçilmiş bağ\) · 0 sətir\./)).toBeVisible();
  const lines = await download(drawer, view.user);
  expect(lines).toEqual([HEAD]);
});

test('B-9, B-10, B-11, I-19: Operator, Aqronom and Baxış get the file; the types follow their module reads', async () => {
  const roles: [string, string[]][] = [
    ['operator@shoomla.az', ['fw', 'anbar', 'cilame', 'tabel']],
    ['aqronom@shoomla.az', ['fw', 'cilame', 'kvartal', 'tabel']],
    [
      'baxis@shoomla.az',
      ['ziyan', 'fin', 'fw', 'maya', 'mayaiz', 'audit', 'anbar', 'cilame', 'kvartal', 'tabel'],
    ],
  ];
  for (const [email, types] of roles) {
    saved.length = 0;
    const view = await openJournal(email);
    const drawer = await openExport(view);
    expect(typesOf(drawer)).toEqual(types);
    const lines = await download(drawer, view.user);
    expect(lines[0]).toBe(HEAD);
    expect(lines).toHaveLength(entriesOf('f1').length + 1);
    expect(await screen.findByText('CSV yükləndi — Excel-də açılır')).toBeVisible();
    cleanup();
    useFarmScopeStore.setState({ selection: null });
  }
});

test('B-15: a double click on «İxrac et» asks for one file', async () => {
  const files = recordRequests('GET', /\/exports$/);
  const view = await openJournal();
  const drawer = await openExport(view);
  await drawer.findByText(/ · \d+ sətir\./);
  await slowDoubleClick(drawer.getByRole('button', { name: 'İxrac et' }));
  await waitFor(() => expect(screen.queryByRole('dialog', { name: DRAWER })).toBeNull());
  expect(files).toHaveLength(1);
});

test('B-18: on «Davamiyyət tabeli» «İxrac» opens the drawer on `tabel`', async () => {
  const view = await openJournal();
  await view.user.click(screen.getByRole('button', { name: t('fieldWork.tabs.attendance') }));
  const drawer = await openExport(view);
  expect(drawer.getByRole('combobox', { name: 'Hesabat tipi' })).toHaveValue('tabel');
});

// Group gate B19 + B20 round 1 (docs/inventory/gates/fieldwork-b19-b20.md G-10): «Briqada» is the one stored crew text
// the «KİM» record cell shows too (`w.crew` P:14185, P:14249, party P:15190): several sources «A + B · n nəfər».
test('G-10: «Briqada» of a multi-category line is the «KİM» record crew text', async () => {
  const view = await openJournal();
  const drawer = await openExport(view);
  const lines = await download(drawer, view.user);
  const crewOf = (docNo: string) =>
    lines
      .find((line) => line.startsWith(`"${docNo}"`))!
      .split(';')
      .at(-1);
  expect(crewOf('Sİ-009')).toBe('"Həmyəlidən gələnlər + Göylərdən · 5 nəfər"');
  expect(crewOf('Sİ-010')).toBe('"Həmyəlidən gələnlər + Göylərdən · 5 nəfər"');
  // Monthly staff by name in the same form; one category «{name} {n} nəfər»; an observation without a crew stays empty.
  expect(crewOf('Sİ-008')).toBe('"Elşən Quliyev + Rauf Hüseynov · 2 nəfər"');
  expect(crewOf('Sİ-007')).toBe('"Həmyəlidən gələnlər 8 nəfər"');
  expect(crewOf('Sİ-032')).toBe('""');
});
