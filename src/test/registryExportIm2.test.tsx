// S3 IM2 (audit AR-16 export part, inventory docs/inventory/drafts/registry-export-im2.md, map
// wiki/prototype/Registry Import Logic.md §1, §4): the Registry header «İxrac» downloads the tab's party list as CSV, no
// drawer (P:274-276, P:17127-17129, `_regExGo` P:14289-14321). Owner answers (docs/questions/import-im.md): Q165 b (a
// real landowner file, the landowner import's columns), Q169 a (AN-195: a formula-like cell gets a leading «'»; the
// import drops it again), Q170 b («Mənbə» «import · {orchard}» for an imported party), Q131 b / Q161 note (every
// Reyestr reader, also «Bütün bağlar»; an export is a read: the success toast). The mock (MSW) is the backend: rows,
// columns, Mənbə, Status, the name, BOM and quoting all come from it; the client saves the file and toasts.
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { partiesApi } from '@/features/registry/api/partiesApi';
import type { Party } from '@/features/registry';
import { db } from '@/mocks/db';
import { apiError } from '@/mocks/respond';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import type { PartyTabSegment } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

const URL_EXPORT = `${env.apiBaseUrl}/v1/parties/export`;
const TITLE = 'Bu tabın siyahısını CSV çıxar — sütunlar import şablonu ilə uyğundur';
const DONE = 'CSV yükləndi — import formatı ilə uyğundur';
const FAILED = 'Fayl hazırlanmadı — yenidən cəhd edin.';
const HEAD = '"Ad";"Növ";"Telefon";"Ünvan";"VÖEN";"Qeyd";"Mənbə";"Status"';
const HEAD_LANDOWNERS = '"Ad";"Telefon";"Ünvan";"VÖEN";"Qeyd";"Mənbə";"Status"';
const QUBA_CUSTOMERS = [
  // AN-195 (owner Q169 a): a cell that starts with «+» leaves with a leading «'».
  `"Bakı Marketləri ASC";"Hüquqi";"'+994 12 555 10 20";"";"";"";"əlavə · Quba Bağı";"aktiv"`,
  `"Aaf Meyvə MMC";"Hüquqi";"'+994 12 408 77 33";"";"";"";"əlavə · Quba Bağı";"aktiv"`,
  `"Fermer Kooperativi";"Hüquqi";"'+994 70 100 22 88";"";"";"";"əlavə · Quba Bağı";"deaktiv"`,
  `"Araz Market ASC";"";"012 345 67 89";"Bakı";"1409876543";"sezon alıcısı";"əlavə · Quba Bağı";"aktiv"`,
];

/** Every file the page saves (the Blob link of `saveText`): the link's name and the Blob's text, BOM kept. */
const saved: { name: string; text: Promise<string> }[] = [];
beforeEach(() => {
  saved.length = 0;
  let blob: Blob | null = null;
  URL.createObjectURL = vi.fn((made: Blob) => {
    blob = made;
    return 'blob:mock';
  });
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    const bytes = blob!.arrayBuffer();
    saved.push({
      name: this.download,
      text: bytes.then((buffer) => new TextDecoder('utf-8', { ignoreBOM: true }).decode(buffer)),
    });
  });
  // The file name carries the local day (`_todayIso()`, P:14318).
  vi.useFakeTimers({ now: new Date('2026-11-17T12:00:00Z'), toFake: ['Date'] });
});
afterEach(() => {
  vi.useRealTimers();
});

async function openTab(tab: PartyTabSegment = 'customers', email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(ROUTES.registryTab(tab));
  const button = await screen.findByRole('button', { name: 'İxrac' });
  return { ...view, button };
}

/** The one saved file: its name and its text split on CRLF (the BOM checked and cut). */
async function savedFile() {
  await waitFor(() => expect(saved).toHaveLength(1));
  const name = saved[0]!.name;
  const content = await saved[0]!.text;
  expect(content.startsWith('﻿')).toBe(true);
  // No line break after the last row (P:14317).
  expect(content.endsWith('\n')).toBe(false);
  return { name, content, lines: content.slice(1).split('\r\n') };
}

const imported = (fields: Partial<Party> & Pick<Party, 'id' | 'name' | 'type'>): Party => ({
  farmId: 'f1',
  legalForm: null,
  category: null,
  phone: null,
  address: null,
  taxId: null,
  note: null,
  active: true,
  balance: null,
  source: 'IMPORT',
  createdAt: '2026-11-17T08:00:00.000Z',
  updatedAt: '2026-11-17T08:00:00.000Z',
  ...fields,
});

test('B-1, I-1 .. I-9, I-12, I-15: Quba customers: one click, one file in creation order, the toast', async () => {
  const { button, user } = await openTab();
  expect(button).toHaveAttribute('title', TITLE);
  expect(button).toBeEnabled();
  await user.click(button);
  const file = await savedFile();
  expect(file.name).toBe('agri-reyestr-customers-2026-11-17.csv');
  expect(file.lines).toEqual([HEAD, ...QUBA_CUSTOMERS]);
  expect(await screen.findByText(DONE)).toBeInTheDocument();
  // I-3: no drawer, no dialog.
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('B-2, I-8: suppliers: «Növ» is the category', async () => {
  const { button, user } = await openTab('suppliers');
  await user.click(button);
  const file = await savedFile();
  expect(file.name).toBe('agri-reyestr-suppliers-2026-11-17.csv');
  expect(file.lines).toEqual([
    HEAD,
    `"AgroKimya MMC";"Dərman/gübrə";"'+994 12 447 00 12";"";"";"";"əlavə · Quba Bağı";"aktiv"`,
    `"Yara Azerbaijan";"Gübrə";"'+994 12 310 55 66";"";"";"";"əlavə · Quba Bağı";"aktiv"`,
    `"Box Pak MMC";"Tara";"'+994 50 210 40 40";"";"";"";"əlavə · Quba Bağı";"aktiv"`,
  ]);
});

test('B-3, I-14 (Q165 b): «Torpaq sahibləri» gives the landowner file, the landowner import columns', async () => {
  const { button, user } = await openTab('landowners');
  await user.click(button);
  const file = await savedFile();
  expect(file.name).toBe('agri-reyestr-landowners-2026-11-17.csv');
  expect(file.lines).toEqual([
    HEAD_LANDOWNERS,
    `"Quba Bələdiyyəsi";"";"Quba rayonu";"";"icarə müqaviləsi 2031-ə qədər";"əlavə · Quba Bağı";"aktiv"`,
  ]);
});

test('B-4, B-5, B-10, B-11, I-10, I-12, I-20 (Q170 b, Q169 a): imported, switched off, quotes, «—», formula cells', async () => {
  db.parties = [
    ...db.parties,
    imported({
      id: 'pty-im-1',
      type: 'CUSTOMER',
      name: '=SUM(A1) "Ltd"; MMC',
      legalForm: 'INDIVIDUAL',
      phone: '-',
      address: '—',
      taxId: '@1401234567',
      note: `${'uzun qeyd; '.repeat(25)}son`,
      active: false,
    }),
    imported({ id: 'pty-im-2', type: 'CUSTOMER', name: 'Plus Alıcı', note: '  +5 qutu borc ' }),
  ];
  const { button, user } = await openTab();
  await user.click(button);
  const file = await savedFile();
  expect(file.lines.slice(5)).toEqual([
    // `"` doubled inside the quotes, «;» kept in the cell; «-» stays (a formula start: «'»), «—» becomes empty; the
    // whole note; «deaktiv»; an imported party «import · {orchard}» (Q170 b).
    `"'=SUM(A1) ""Ltd""; MMC";"Fiziki";"'-";"";"'@1401234567";"${'uzun qeyd; '.repeat(25)}son";"import · Quba Bağı";"deaktiv"`,
    // Trimmed first (`dsh`, P:14290), then guarded.
    `"Plus Alıcı";"";"";"";"";"'+5 qutu borc";"import · Quba Bağı";"aktiv"`,
  ]);
});

test('B-7, I-13: «Bütün bağlar»: every held orchard in the stored order, the orchard in «Mənbə», the same name twice', async () => {
  useFarmScopeStore.setState({ selection: 'all' });
  const requests = recordRequests('GET', '/v1/parties/export');
  const { button, user } = await openTab();
  await user.click(button);
  const file = await savedFile();
  // «Bütün bağlar» is `farmId=all` on the wire (BW8a, owner Q446 a).
  expect(new URL(requests[0] ?? '').searchParams.get('farmId')).toBe('all');
  expect(file.name).toBe('agri-reyestr-customers-2026-11-17.csv');
  expect(file.lines).toEqual([
    HEAD,
    ...QUBA_CUSTOMERS,
    `"Şərab Zavodu №2";"Hüquqi";"'+994 50 333 44 55";"";"";"";"əlavə · Şamaxı Bağı";"aktiv"`,
    `"Gənclik Şərab MMC";"Hüquqi";"'+994 55 212 90 11";"";"";"";"əlavə · Şamaxı Bağı";"aktiv"`,
    `"Bakı Marketləri ASC";"Hüquqi";"'+994 12 555 10 20";"";"";"";"əlavə · Şamaxı Bağı";"aktiv"`,
  ]);
  expect(await screen.findByText(DONE)).toBeInTheDocument();
});

test('B-8, I-2, I-16: the Viewer and the Accountant download; an export is a read: the success toast', async () => {
  for (const email of ['baxis@shoomla.az', 'muhasib@shoomla.az']) {
    saved.length = 0;
    const { button, user } = await openTab('suppliers', email);
    expect(button).toHaveAttribute('title', TITLE);
    // B-13: alone in the phone header (no «İmport», no create for the Viewer) it keeps its own width, not the last
    // action's free width (the prototype's ghost button, P:275).
    expect(button).toHaveClass('max-md:flex-none!');
    await user.click(button);
    const file = await savedFile();
    expect(file.lines).toHaveLength(4);
    expect(await screen.findByText(DONE)).toBeInTheDocument();
    expect(screen.queryByText(/YALNIZ BAXIR/)).toBeNull();
    cleanup();
  }
});

test('B-9: the backend refuses the file to a role that does not read Reyestr', async () => {
  for (const email of ['aqronom@shoomla.az', 'operator@shoomla.az']) {
    signInAs(email);
    renderApp('/');
    await expect(partiesApi.exportFile('CUSTOMER', 'f1')).rejects.toMatchObject({ status: 403 });
    cleanup();
  }
});

test('B-6, I-18: a double click asks for one file: one request, one save, one toast', async () => {
  const requests = recordRequests('GET', '/v1/parties/export');
  const { button } = await openTab();
  await slowDoubleClick(button);
  await savedFile();
  expect(requests).toHaveLength(1);
  expect(await screen.findAllByText(DONE)).toHaveLength(1);
  await waitFor(() => expect(button).toBeEnabled());
});

test('B-14, I-19: a failed file: the failure toast, nothing saved, the button works again', async () => {
  server.use(http.get(URL_EXPORT, () => apiError(500, 'UNKNOWN', 'boom')));
  const { button, user } = await openTab();
  await user.click(button);
  expect(await screen.findByText(FAILED)).toBeInTheDocument();
  expect(saved).toHaveLength(0);
  await waitFor(() => expect(button).toBeEnabled());
});

test('B-12: an orchard with no party of the tab: the header line only', async () => {
  const { button, user } = await openTab('customers', 'yeni@shoomla.az');
  await user.click(button);
  const file = await savedFile();
  expect(file.content).toBe(`﻿${HEAD}`);
  expect(file.name).toBe('agri-reyestr-customers-2026-11-17.csv');
});

test('I-20 round trip (Q169 a): the exported file pasted into the import has no phone XƏTA', async () => {
  const { button, user } = await openTab();
  await user.click(button);
  const file = await savedFile();
  await user.click(screen.getByRole('button', { name: 'İmport' }));
  const dialog = await screen.findByRole('dialog');
  fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: file.content } });
  expect(
    await within(dialog).findByText(
      '0 yeni · 4 dəyişiksiz (ötürülür) · 0 xəta',
      {},
      { timeout: 6000 },
    ),
  ).toBeInTheDocument();
  // The leading «'» is gone on the way back (src/shared/lib/importTable.ts).
  const rows = within(within(dialog).getByRole('list', { name: 'Önizləmə' }))
    .getAllByRole('listitem')
    .map((item) => [...item.children].map((cell) => cell.textContent).join(' '));
  expect(rows).toEqual([
    '2 DƏYİŞİKSİZ Bakı Marketləri ASC · Hüquqi · +994 12 555 10 20',
    '3 DƏYİŞİKSİZ Aaf Meyvə MMC · Hüquqi · +994 12 408 77 33',
    '4 DƏYİŞİKSİZ Fermer Kooperativi · Hüquqi · +994 70 100 22 88',
    '5 DƏYİŞİKSİZ Araz Market ASC · 012 345 67 89 · Bakı · 1409876543 · sezon alıcısı',
  ]);
});
