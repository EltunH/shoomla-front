import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { useJournalViewStore } from '@/features/field-work/store/useJournalViewStore';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';

// S3 B20b (audit FW-14, AN-164): «Davamiyyət tabeli» «İxrac» and the month sheet CSV `tabel` (inventory
// docs/inventory/drafts/fieldwork-export-tabel-b20b.md, map wiki/prototype/Field Work Attendance Logic.md §7,
// P:14259-14263).
const t = i18n.t.bind(i18n);
const HEAD = '"Tarix";"Bağ";"Növ";"Ad / kateqoriya";"Cins";"Say";"Status";"Yazan";"Qeyd"';
const DRAWER = 'Hesabat ixracı';
const hint = (scope: string, count: number) =>
  `Davamiyyət tabeli (seçilmiş ay) — ${scope} · ${String(count)} sətir. «İxrac et» faylı yükləyir.`;
const QUBA = 'Quba Bağı (yuxarıda seçilmiş bağ)';

// The seed month of f1 (src/mocks/attendance.ts): oldest first, staff rows then day-wage rows inside a record.
const OCTOBER = [
  '"20.10.2026";"Quba Bağı";"Günəmuzd";"Həmyəlidən gələnlər";"Kişi";"6";"qüvvədə";"Elşən Quliyev";""',
  '"22.10.2026";"Quba Bağı";"Aylıq işçi";"Elşən Quliyev";"";"1";"qüvvədə";"Elşən Quliyev";""',
  '"22.10.2026";"Quba Bağı";"Aylıq işçi";"Rauf Hüseynov";"";"1";"qüvvədə";"Elşən Quliyev";""',
  '"25.10.2026";"Quba Bağı";"Aylıq işçi";"Elşən Quliyev";"";"1";"qüvvədə";"Elşən Quliyev";""',
  '"25.10.2026";"Quba Bağı";"Günəmuzd";"Həmyəlidən gələnlər";"Kişi";"3";"qüvvədə";"Elşən Quliyev";""',
  '"25.10.2026";"Quba Bağı";"Günəmuzd";"Göylərdən";"Kişi";"2";"qüvvədə";"Elşən Quliyev";""',
  '"26.10.2026";"Quba Bağı";"Günəmuzd";"Həmyəlidən gələnlər";"Kişi";"3";"təsdiq gözləyir";"Rəşad Hüseynov";""',
];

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

async function openSheet(email = 'sahib@shoomla.az', month?: string) {
  signInAs(email);
  const view = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  await view.user.click(screen.getByRole('button', { name: t('fieldWork.tabs.attendance') }));
  if (month) setMonth(month);
  return view;
}

const setMonth = (value: string) =>
  fireEvent.change(screen.getByLabelText(t('fieldWork.attendance.month')), {
    target: { value },
  });

async function openExport(view: Awaited<ReturnType<typeof openSheet>>) {
  await view.user.click(screen.getByRole('button', { name: 'İxrac' }));
  return within(await screen.findByRole('dialog', { name: DRAWER }));
}

type Drawer = Awaited<ReturnType<typeof openExport>>;
async function download(drawer: Drawer, user: Awaited<ReturnType<typeof openSheet>>['user']) {
  await drawer.findByText(/ · \d+ sətir\./);
  await user.click(drawer.getByRole('button', { name: 'İxrac et' }));
  await waitFor(() => expect(saved.find((item) => item.text)).toBeDefined());
  return saved
    .find((item) => item.text)!
    .text.slice(1)
    .split('\r\n');
}

const todayRows = (farmId: string) => {
  const record = db.attendanceDays.find(
    (item) => item.farmId === farmId && item.day === todayIso(),
  )!;
  return record.staffIds.length + record.crews.length;
};

test('B-1, B-2, B-6, I-1, I-3 .. I-10: the sheet month 2026-10 gives its records, oldest first', async () => {
  const files = recordRequests('GET', /\/exports$/);
  const view = await openSheet('sahib@shoomla.az', '2026-10');
  const drawer = await openExport(view);
  expect(drawer.getByRole('combobox', { name: 'Hesabat tipi' })).toHaveValue('tabel');
  expect(await drawer.findByText(hint(QUBA, OCTOBER.length))).toBeVisible();
  const lines = await download(drawer, view.user);
  expect(await screen.findByText('CSV yükləndi — Excel-də açılır')).toBeVisible();
  await waitFor(() => expect(screen.queryByRole('dialog', { name: DRAWER })).toBeNull());
  expect(saved.find((item) => item.name)?.name).toBe(`agri-davamiyyet-tabeli-${todayIso()}.csv`);
  expect(saved.find((item) => item.text)!.text.startsWith('﻿')).toBe(true);
  expect(lines).toEqual([HEAD, ...OCTOBER]);
  const sent = new URL(files[0]!).searchParams;
  expect(Object.fromEntries(sent)).toEqual({ type: 'tabel', farmId: 'f1', month: '2026-10' });
});

test('B-3, B-7, B-8, I-11: another month, an empty record writes no row, a note is quoted', async () => {
  const view = await openSheet('sahib@shoomla.az', '2026-10');
  let drawer = await openExport(view);
  expect(await drawer.findByText(hint(QUBA, OCTOBER.length))).toBeVisible();
  await view.user.click(drawer.getByRole('button', { name: 'Ləğv et' }));
  setMonth('2026-09');
  drawer = await openExport(view);
  expect(await drawer.findByText(hint(QUBA, 3))).toBeVisible();
  const lines = await download(drawer, view.user);
  // 12.09.2026 is a «nobody came» record: no row.
  expect(lines).toEqual([
    HEAD,
    '"05.09.2026";"Quba Bağı";"Aylıq işçi";"Elşən Quliyev";"";"1";"qüvvədə";"Elşən Quliyev";"Yağış; ""yarım gün"""',
    '"05.09.2026";"Quba Bağı";"Aylıq işçi";"Rauf Hüseynov";"";"1";"qüvvədə";"Elşən Quliyev";"Yağış; ""yarım gün"""',
    '"05.09.2026";"Quba Bağı";"Günəmuzd";"Həmyəlidən gələnlər";"Qadın";"2";"qüvvədə";"Elşən Quliyev";"Yağış; ""yarım gün"""',
  ]);
});

test('B-4, B-9: an untouched month is this month; a month with no record is the header line only', async () => {
  const view = await openSheet();
  let drawer = await openExport(view);
  expect(await drawer.findByText(hint(QUBA, todayRows('f1')))).toBeVisible();
  await view.user.click(drawer.getByRole('button', { name: 'Ləğv et' }));
  setMonth('2026-08');
  drawer = await openExport(view);
  expect(await drawer.findByText(hint(QUBA, 0))).toBeVisible();
  expect(await download(drawer, view.user)).toEqual([HEAD]);
});

test('B-4, I-2: an emptied month input falls back to this month (P:14546, P:14522)', async () => {
  await openSheet('sahib@shoomla.az', '2026-10');
  expect(screen.getByLabelText(t('fieldWork.attendance.month'))).toHaveValue('2026-10');
  setMonth('');
  expect(screen.getByLabelText(t('fieldWork.attendance.month'))).toHaveValue(
    todayIso().slice(0, 7),
  );
});

test('B-5: from «Jurnal» the `tabel` choice keeps the sheet month; the journal file gets no month', async () => {
  const previews = recordRequests('GET', /\/exports\/preview/);
  const view = await openSheet('sahib@shoomla.az', '2026-10');
  await view.user.click(screen.getByRole('button', { name: t('fieldWork.tabs.journal') }));
  const drawer = await openExport(view);
  await drawer.findByText(/ · \d+ sətir\./);
  await view.user.selectOptions(drawer.getByRole('combobox', { name: 'Hesabat tipi' }), 'tabel');
  expect(await drawer.findByText(hint(QUBA, OCTOBER.length))).toBeVisible();
  const [journal, sheet] = previews.map((url) => Object.fromEntries(new URL(url).searchParams));
  expect(journal).toEqual({ type: 'fw', farmId: 'f1' });
  expect(sheet).toEqual({ type: 'tabel', farmId: 'f1', month: '2026-10' });
});

test('B-10, I-13: «Bütün bağlar» lists every orchard, Bağ on each row', async () => {
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  const view = await openSheet();
  const drawer = await openExport(view);
  const count = todayRows('f1') + todayRows('f2');
  expect(await drawer.findByText(hint('bütün bağlar', count))).toBeVisible();
  const lines = await download(drawer, view.user);
  expect(lines).toHaveLength(count + 1);
  const farms = lines.slice(1).map((line) => line.split(';')[1]);
  expect(farms.filter((farm) => farm === '"Şamaxı Bağı"')).toHaveLength(todayRows('f2'));
  expect(farms.filter((farm) => farm === '"Quba Bağı"')).toHaveLength(todayRows('f1'));
});

test('B-11, B-12, I-14: Operator, Aqronom and Baxış get the month file', async () => {
  for (const email of ['operator@shoomla.az', 'aqronom@shoomla.az', 'baxis@shoomla.az']) {
    saved.length = 0;
    const view = await openSheet(email, '2026-10');
    const lines = await download(await openExport(view), view.user);
    expect(lines).toEqual([HEAD, ...OCTOBER]);
    expect(await screen.findByText('CSV yükləndi — Excel-də açılır')).toBeVisible();
    cleanup();
    useFarmScopeStore.setState({ selection: null });
    useJournalViewStore.setState({ view: null });
  }
});
