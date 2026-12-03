import {
  cleanup,
  screen,
  waitFor,
  within,
  type BoundFunctions,
  type queries,
} from '@testing-library/react';
import i18n from 'i18next';
import { http } from 'msw';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { apiError } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { holdRequests, recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

// Group FC, slice FC3 (audit F-16 / Y-10): the finance export files `fin`, `maya`, `mayaiz` built by the backend
// (mocked), behaviour table docs/inventory/drafts/finance-exports-fc3.md B-1 .. B-16 (P:14240-14284).
const t = i18n.t.bind(i18n);
const FIN_HEAD =
  '"Sənəd";"Növ";"Tarix";"Bağ";"Kateqoriya/Məhsul";"Tərəf";"Məbləğ (₼)";"Ödəniş";"Status";"Qeyd"';
const MAYA_HEAD = '"Kvartal";"Sort";"Yığım";"Hədəfli xərc";"Ortaq pay";"Cəmi";"Maya"';
const MAYAIZ_HEAD =
  '"Tarix";"Sənəd";"Kvartal";"Sort";"Tip";"Təsvir";"Tərəf";"Verən/Ödəyən";"Pay (₼)";"Qeydin cəmi"';

const saved: { name: string; text: string }[] = [];
beforeEach(() => {
  saved.length = 0;
  URL.createObjectURL = vi.fn((blob: Blob) => {
    // Blob.text() drops a BOM: read the bytes and keep it.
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

async function openDrawer(email: string, tab = '') {
  signInAs(email);
  const view = renderApp(`${MODULE_PATHS.finance}${tab ? `?tab=${tab}` : ''}`);
  await view.user.click(await screen.findByRole('button', { name: t('finance.export') }));
  const drawer = within(await screen.findByRole('dialog', { name: 'Hesabat ixracı' }));
  return { ...view, drawer, type: drawer.getByRole('combobox', { name: 'Hesabat tipi' }) };
}

type Scope = BoundFunctions<typeof queries>;

async function download(drawer: Scope) {
  await drawer.findByText(/ · \d+ sətir\./);
  drawer.getByRole('button', { name: 'İxrac et' }).click();
  expect(await screen.findByText('CSV yükləndi — Excel-də açılır')).toBeVisible();
  await waitFor(() => expect(saved.find((item) => item.text)).toBeDefined());
  const text = saved.find((item) => item.text)!.text;
  expect(text.startsWith('﻿')).toBe(true);
  return { name: saved.find((item) => item.name)?.name, lines: text.slice(1).split('\r\n') };
}

const countOf = async (drawer: Scope) =>
  Number(/ · (\d+) sətir\./.exec((await drawer.findByText(/ · \d+ sətir\./)).textContent)?.[1]);

test('B-1, B-4: «İxrac» on Gəlir preselects `fin`; the file is every finance record of the farm, newest first', async () => {
  const party = db.parties.find((item) => item.farmId === 'f1')!;
  db.payments.push({
    id: 'pay-fc3',
    farmId: 'f1',
    docNo: 'ÖD-901',
    partyId: party.id,
    partyKind: 'PARTY',
    direction: 'OUT',
    amount: 12_550,
    businessDate: '2026-10-20',
    targets: [],
    assignedById: null,
    executedById: null,
    note: 'fc3 qeyd',
    status: 'CONFIRMED',
    voidReason: null,
    createdAt: '2026-10-20T10:00:00Z',
  });
  const { drawer, type } = await openDrawer('sahib@shoomla.az');
  expect(type).toHaveValue('fin');
  expect(
    await drawer.findByText(
      /^Maliyyə qeydləri \(Gəlir\/Məsrəf\/Sərmayə\/Kassa\) — Quba Bağı \(yuxarıda seçilmiş bağ\) · \d+ sətir\. «İxrac et» faylı yükləyir\.$/,
    ),
  ).toBeVisible();
  const count = await countOf(drawer);
  expect(drawer.getByRole('button', { name: 'İxrac et' })).toBeEnabled();
  const file = await download(drawer);
  expect(file.name).toBe(`agri-maliyye-${todayIso()}.csv`);
  expect(file.lines[0]).toBe(FIN_HEAD);
  expect(file.lines).toHaveLength(count + 1);
  // A manual Məsrəf paid on the spot (seed MS-001).
  expect(file.lines).toContain(
    '"MS-001";"Məsrəf";"15.09.2026";"Quba Bağı";"Kommunal";"";"450";"ödənildi";"aktiv";"Elektrik — sentyabr"',
  );
  // A void kassa operation: no payment state, status «ləğv».
  expect(
    file.lines.some((line) =>
      /^"KS-\d+";"Kassa";"01\.08\.2026";"Quba Bağı";"Mədaxil \(digər\)";"";"300";"—";"ləğv";""$/.test(
        line,
      ),
    ),
  ).toBe(true);
  // A payment receipt with no named record: FIFO «ümumi», the amount with a decimal comma.
  expect(file.lines).toContain(
    `"ÖD-901";"Ödəniş — verilən";"20.10.2026";"Quba Bağı";"ümumi (köhnədən yeniyə)";"${party.name}";"125,50";"—";"aktiv";"fc3 qeyd"`,
  );
  // Newest first.
  const days = file.lines
    .slice(1)
    .map((line) => line.split(';')[2]!.slice(1, -1).split('.').reverse().join('-'));
  expect(days).toEqual(days.toSorted().toReversed());
  // Every row of this farm only.
  expect(file.lines.slice(1).every((line) => line.split(';')[3] === '"Quba Bağı"')).toBe(true);
});

test('B-4: the purchase and sale rows name their kind and payment like the prototype (P:14274-14276)', async () => {
  const { drawer } = await openDrawer('sahib@shoomla.az');
  const file = await download(drawer);
  const purchase = file.lines.find((line) => line.split(';')[1]?.startsWith('"Anbar alışı · '));
  expect(purchase).toMatch(
    /^"MA-\d+";"Anbar alışı · (Məsrəf|Sərmayə)";"\d\d\.\d\d\.\d{4}";"Quba Bağı";"[^"]+";"[^"]*";"[\d,]+";"(ödənildi|veriləcək|köhnə qeyd|qismən \(qalıq [\d,]+\))";"(aktiv|ləğv)";"[\d,]+ \S+ × [\d,]+ ₼"$/,
  );
  const sale = file.lines.find((line) => line.split(';')[1] === '"Gəlir"');
  expect(sale).toMatch(
    /^"GS-\d+";"Gəlir";"\d\d\.\d\d\.\d{4}";"Quba Bağı";"[^"]+";"[^"]*";"[\d,]+";"(ödənilib|nisyə|köhnə qeyd)";"(aktiv|ləğv)";"[^"]*"$/,
  );
});

test('B-4: a valued materials transfer is an «Anbar transferi» row of the sending farm (P:14273, P:15474)', async () => {
  const material = db.stockBatches.find((item) => item.farmId === 'f1')!;
  db.transfers.push({
    id: 'tr-fc3',
    docNo: 'TR-901',
    fromFarmId: 'f1',
    toFarmId: 'f2',
    materialId: material.materialId,
    quantityMilli: 2_500,
    businessDate: '2026-10-21',
    lines: [],
    value: 4_550,
    debt: 4_550,
    createdAt: '2026-10-21T10:00:00Z',
  });
  const { drawer } = await openDrawer('sahib@shoomla.az');
  const file = await download(drawer);
  expect(file.lines.find((line) => line.startsWith('"TR-901";'))).toMatch(
    /^"TR-901";"Anbar transferi";"21\.10\.2026";"Quba Bağı";"Köçürmə";"";"45,50";"—";"aktiv";"2,5 \S+ .+"$/,
  );
});

test('B-2, B-5: `maya` on the Maya tab is the kvartal × sort table with the screen strings', async () => {
  const { drawer, type, user } = await openDrawer('sahib@shoomla.az', 'cost-price');
  expect(type).toHaveValue('maya');
  expect(
    await drawer.findByText(
      /^Maya dəyəri cədvəli — Quba Bağı \(yuxarıda seçilmiş bağ\) · \d+ sətir\./,
    ),
  ).toBeVisible();
  const count = await countOf(drawer);
  const file = await download(drawer);
  expect(file.name).toBe(`agri-maya-deyeri-${todayIso()}.csv`);
  expect(file.lines[0]).toBe(MAYA_HEAD);
  expect(file.lines).toHaveLength(count + 1);
  expect(count).toBeGreaterThan(0);
  // The first kvartal row of the screen, opened: its sort rows are the file's rows, cell for cell.
  const [first] = file.lines
    .slice(1)
    .map((line) => line.split(';').map((cell) => cell.slice(1, -1)));
  await user.click(screen.getByRole('button', { name: first![0] }));
  const row = screen.getByRole('button', { name: first![1] }).closest('tr')!;
  expect(
    within(row)
      .getAllByRole('cell')
      .map((cell) => cell.textContent),
  ).toEqual(first!.slice(1));
});

test('B-3, B-5: `mayaiz` counts every split line of Xərc-izahat and writes one row per line', async () => {
  const { drawer, type, user } = await openDrawer('sahib@shoomla.az', 'cost-price');
  const strip = await screen.findByText(/^\d+ qeyd · \d+ bölgü sətri · cəmi /);
  const shown = Number(/ · (\d+) bölgü sətri/.exec(strip.textContent)?.[1]);
  // The screen's Xərc-izahat is one season's (the apple one here); the file is the orchard's: every open season's
  // split lines (the peach season has its own since its harvest is seeded, gate BG3 G-26).
  const totals = await Promise.all(
    ['sz-f1-alma', 'sz-f1-saftali'].map(async (seasonId) => {
      const sahib = USERS.find((item) => item.email === 'sahib@shoomla.az')!;
      const answer = await fetch(
        `${env.apiBaseUrl}/v1/finance/maya/explain?farmId=f1&seasonId=${seasonId}&limit=1`,
        { headers: { Authorization: `Bearer ${issueSession(sahib.id).accessToken}` } },
      );
      return ((await answer.json()) as { meta: { total: number } }).meta.total;
    }),
  );
  expect(totals[0]).toBe(shown);
  const lines = totals[0]! + totals[1]!;
  await user.selectOptions(type, 'mayaiz');
  expect(
    await drawer.findByText(
      new RegExp(
        `^Maya izahatı \\(qeyd-qeyd\\) — Quba Bağı \\(yuxarıda seçilmiş bağ\\) · ${lines} sətir\\.`,
      ),
    ),
  ).toBeVisible();
  const file = await download(drawer);
  expect(file.name).toBe(`agri-maya-izahat-${todayIso()}.csv`);
  expect(file.lines[0]).toBe(MAYAIZ_HEAD);
  expect(file.lines).toHaveLength(lines + 1);
  // Date, doc, kvartal, sort, tip, description, party, people, share with a decimal comma, the record total.
  for (const line of file.lines.slice(1)) {
    expect(line).toMatch(
      /^"\d\d\.\d\d\.\d{4}";"[^"]+";"[^"]+";"[^"]*";"(hədəfli|(ortaq — çəki payı|ümumi bağ — çəki payı)( [\d,]+%)?)";"[^"]+";"[^"]*";"[^"]*";"\d+(,\d+)?";"[\d\s,]+\s₼"$/,
    );
  }
});

test('B-6: `cilame` keeps its need text and a disabled «İxrac et» (AN-175; `audit` is built in LG4)', async () => {
  const { drawer, type, user } = await openDrawer('sahib@shoomla.az');
  await user.selectOptions(type, 'cilame');
  expect(
    drawer.getByText('Bu hesabat tipi hələ qurulmayıb — backend ixracı gözlənilir (AN-175).'),
  ).toBeVisible();
  expect(drawer.getByRole('button', { name: 'İxrac et' })).toBeDisabled();
});

test('B-7: «Bütün bağlar» `fin` writes every orchard, each row with its own Bağ', async () => {
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  const { drawer } = await openDrawer('sahib@shoomla.az');
  expect(
    await drawer.findByText(
      /^Maliyyə qeydləri \(Gəlir\/Məsrəf\/Sərmayə\/Kassa\) — bütün bağlar · \d+ sətir\./,
    ),
  ).toBeVisible();
  const file = await download(drawer);
  expect(file.lines[0]).toBe(FIN_HEAD);
  const farms = new Set(file.lines.slice(1).map((line) => line.split(';')[3]));
  expect(farms.size).toBeGreaterThan(1);
});

test('B-8: «Bütün bağlar» `maya` and `mayaiz` start with a «Bağ» column (owner Q374 a)', async () => {
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  const { drawer, user } = await openDrawer('sahib@shoomla.az', 'cost-price');
  let file = await download(drawer);
  expect(file.lines[0]).toBe(`"Bağ";${MAYA_HEAD}`);
  expect(file.lines.slice(1).every((line) => /^"[^"]+ Bağı";/.test(line))).toBe(true);
  saved.length = 0;
  await user.click(screen.getByRole('button', { name: t('finance.export') }));
  const again = within(await screen.findByRole('dialog', { name: 'Hesabat ixracı' }));
  await user.selectOptions(again.getByRole('combobox', { name: 'Hesabat tipi' }), 'mayaiz');
  file = await download(again);
  expect(file.lines[0]).toBe(`"Bağ";${MAYAIZ_HEAD}`);
});

test('B-9, B-10: Mühasib and Baxış get the file and «CSV yükləndi» (owner Q375 a)', async () => {
  for (const email of ['muhasib@shoomla.az', 'baxis@shoomla.az']) {
    saved.length = 0;
    const { drawer } = await openDrawer(email);
    const file = await download(drawer);
    expect(file.lines[0]).toBe(FIN_HEAD);
    cleanup();
  }
});

test('B-12: an orchard with no finance record counts 0 rows and the file is the head only', async () => {
  const { drawer } = await openDrawer('yeni@shoomla.az');
  expect(await drawer.findByText(/ · 0 sətir\./)).toBeVisible();
  const file = await download(drawer);
  expect(file.lines).toEqual([FIN_HEAD]);
});

test('B-13: a failed file keeps the drawer and shows the error toast', async () => {
  server.use(http.get(`${env.apiBaseUrl}/v1/exports`, () => apiError(500, 'UNKNOWN', 'boom')));
  const { drawer, user } = await openDrawer('sahib@shoomla.az');
  await drawer.findByText(/ · \d+ sətir\./);
  await user.click(drawer.getByRole('button', { name: 'İxrac et' }));
  expect(await screen.findByText('Fayl hazırlanmadı — yenidən cəhd edin.')).toBeVisible();
  expect(screen.getByRole('dialog', { name: 'Hesabat ixracı' })).toBeVisible();
});

test('B-14: a slow double click on «İxrac et» asks for one file', async () => {
  const files = recordRequests('GET', /\/exports$/);
  const { drawer } = await openDrawer('sahib@shoomla.az');
  await drawer.findByText(/ · \d+ sətir\./);
  const release = holdRequests('get', '/v1/exports');
  await slowDoubleClick(drawer.getByRole('button', { name: 'İxrac et' }));
  release();
  expect(await screen.findByText('CSV yükləndi — Excel-də açılır')).toBeVisible();
  expect(files).toHaveLength(1);
});

test("B-16: a note a spreadsheet reads as a formula gets a leading «'» (AN-195)", async () => {
  const seed = db.financeEvents.find((item) => item.docNo === 'MS-001')!;
  db.financeEvents.push({ ...seed, id: 'ev-fc3-formula', docNo: 'MS-990', note: '=SUM(A1)' });
  const { drawer } = await openDrawer('sahib@shoomla.az');
  const file = await download(drawer);
  expect(file.lines.find((line) => line.startsWith('"MS-990"'))).toContain(`"'=SUM(A1)"`);
});
