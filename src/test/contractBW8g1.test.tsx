// Group BW8g, sub-slice BW8g1 (docs/inventory/drafts/bw8g-field-work-attendance.md «BW8g1», rows G1-1 .. G1-20): the
// journal and the work-line reads move to the backend contract (api/openapi.json at 82533ed: `GET /v1/work-entries`
// with `WorkEntryResponseDTO`, `GET /v1/work-entries/{id}` with `WorkEntryDetailResponseDTO`). The journal sends no
// `keepPending`, `parcelIds` or `phi` (owner Q539 a: a second read `status=PENDING`, several kvartal ids and the PHI
// chip filter the rows already read by `parcelId` / `phiFlag`); the order is the backend's; `group` takes WATER /
// CHEMICAL; the rows parse without the mock's extras (names joined from the catalogues, «—» when absent); the Operator
// sees the wage share, the crew total and the day rate (owner §30 Q2 = b, Q540 a).
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { addDaysIso, formatFigure, monthAgoIso, todayIso } from '@/features/field-work/format';
import { db } from '@/mocks/db';
import { TASK_TYPES } from '@/mocks/fieldWork';
import { issueSession } from '@/mocks/session';
import type { ApiSchemas } from '@/shared/api/contract';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import {
  formatMoney as money,
  formatQuantity as quantity,
  formatWeight as weight,
} from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
/** The text as Testing Library reads the page: every space a plain one. */
const plain = (text: string) => text.replace(/\s+/g, ' ');
const text = (element: Element) => plain(element.textContent);
const formatMoney = (qepik: number) => plain(money(qepik));
const formatQuantity = (milli: number, unit: string | null) => plain(quantity(milli, unit));
const formatWeight = (gram: number) => plain(weight(gram));

type Row = ApiSchemas['WorkEntryResponseDTO'];
type Detail = ApiSchemas['WorkEntryDetailResponseDTO'];

/** A journal row as a write answers it (`WorkEntryResponseDTO`): no crew, names or authors. */
const TASK_NAME = (id: string) => TASK_TYPES.find((item) => item.id === id)?.name ?? '';
const rowDto = (patch: Partial<Row> = {}): Row => ({
  farmId: 'f1',
  imported: false,
  importedCrew: null,
  id: 'we-dto-1',
  planId: 'wp-dto-1',
  docNo: 'Sİ-501',
  businessDate: todayIso(),
  parcelId: 'f1k1',
  parcelNo: 1,
  taskTypeId: 'tt-f1-prune',
  taskName: TASK_NAME(patch.taskTypeId ?? 'tt-f1-prune'),
  varietyId: null,
  varietyAreas: null,
  rowRanges: null,
  planText: null,
  status: 'COMPLETED',
  cancelReason: null,
  actualMilli: 12_000,
  note: null,
  noMaterialReason: null,
  belowNorm: null,
  doseDeviation: null,
  phiFlag: null,
  phiResolution: null,
  reiFlag: null,
  harvestDoneFlag: null,
  agronomy: null,
  solutionMilli: null,
  tankCount: null,
  wageStatus: 'PAYABLE',
  isCapex: false,
  assignedById: null,
  paidById: null,
  paidByUser: false,
  completedAt: null,
  wageShare: 6_750,
  machineId: null,
  implementId: null,
  driverId: null,
  driverWage: null,
  machineHoursMilli: null,
  waterHoursMilli: null,
  waterLakeId: null,
  payMode: 'DAILY',
  responsible: null,
  pieceUnit: null,
  pieceRateE4: null,
  pieceQtyMilli: null,
  pieceQtyCalcMilli: null,
  pieceEstimated: null,
  pieceRows: null,
  pieceRowsDiff: null,
  pieceWage: null,
  pieceSplit: null,
  pieceSplitDiff: null,
  ...patch,
});
const detailDto = (patch: Partial<Detail> = {}): Detail => ({
  ...rowDto(patch),
  crew: [],
  staffIds: [],
  names: {},
  createdBy: null,
  completedBy: null,
  fullSize: null,
  financeRecords: [],
  planSize: 1,
  wageTotal: 6_750,
  workers: [],
  attendeeIds: [],
  harvest: [],
  materials: [],
  fuel: [],
  ...patch,
});

const pageOf = (rows: unknown[]) =>
  HttpResponse.json({
    data: rows,
    meta: { page: 1, limit: 100, total: rows.length, totalCapped: false },
  });

/** Every GET of the journal from now to the end of the test, with its query. */
function journalReads() {
  const seen: URLSearchParams[] = [];
  const on = ({ request }: { request: Request }) => {
    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname === '/v1/work-entries')
      seen.push(url.searchParams);
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}

/** The journal reads answered by query: the one-row counter, the every-line read, the pending read, the range read. */
function answerJournal(parts: { range: Row[]; pending?: Row[]; every?: Row[]; total?: number }) {
  server.use(
    http.get(`${v1}/work-entries`, ({ request }) => {
      const query = new URL(request.url).searchParams;
      if (query.get('limit') === '1') {
        return HttpResponse.json({
          data: parts.range.slice(0, 1),
          meta: { page: 1, limit: 1, total: parts.total ?? 30, totalCapped: false },
        });
      }
      if (query.get('status') === 'PENDING' && !query.get('from'))
        return pageOf(parts.pending ?? []);
      if (!query.get('from') && !query.get('to')) return pageOf(parts.every ?? parts.range);
      return pageOf(parts.range);
    }),
  );
}
const answerDetail = (detail: Detail) =>
  server.use(http.get(`${v1}/work-entries/:id`, () => HttpResponse.json({ data: detail })));

const findJournal = () => screen.findByRole('heading', { name: t('fieldWork.journal.title') });
const docNosShown = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getByText(/^Sİ-/).textContent);
const rowOf = async (docNo: string) => (await screen.findByText(docNo)).closest('tr')!;

/** The journal of Quba Bağı as it opens (the default view: the last month, old pending lines kept). */
async function openDefault(email = 'sahib@shoomla.az') {
  signInAs(email);
  const app = renderApp(MODULE_PATHS.fieldWork);
  await findJournal();
  return app;
}
/** The journal with the default range cleared (every line of the orchard). */
async function openCleared(email = 'sahib@shoomla.az') {
  const app = await openDefault(email);
  const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
  if (clear) await app.user.click(clear);
  return app;
}
async function openDetail(app: ReturnType<typeof renderApp>, docNo: string) {
  await app.user.click(
    within(await rowOf(docNo)).getByRole('button', {
      name: t('fieldWork.journal.viewEntry', { docNo }),
    }),
  );
  return screen.findByRole('dialog');
}

/** The mock backend called straight, as the given user. */
async function call<T>(path: string, userId = 'u-owner') {
  const response = await fetch(`${v1}${path}`, {
    headers: { Authorization: `Bearer ${issueSession(userId).accessToken}` },
  });
  expect(response.status).toBe(200);
  return ((await response.json()) as { data: T }).data;
}

test('G1-1: the default view reads the range by page, no keepPending / parcelIds / phi; DTO rows parse', async () => {
  const reads = journalReads();
  answerJournal({ range: [rowDto()] });
  await openDefault();
  expect(await screen.findByText('Sİ-501')).toBeInTheDocument();
  const today = todayIso();
  const range = reads.find((query) => query.get('from'));
  expect(Object.fromEntries(range!)).toEqual({
    farmId: 'f1',
    from: monthAgoIso(today),
    to: today,
    page: '1',
    limit: '100',
  });
  for (const query of reads) {
    expect(query.has('keepPending')).toBe(false);
    expect(query.has('parcelIds')).toBe(false);
    expect(query.has('phi')).toBe(false);
    expect(Number(query.get('limit'))).toBeLessThanOrEqual(100);
  }
  // A backend row carries no task name: the task types list names it (G1-7).
  expect(within(await rowOf('Sİ-501')).getByText('Budama')).toBeInTheDocument();
});

test('G1-2: old and future pending lines come from a second read status=PENDING, placed after / before the range', async () => {
  const reads = journalReads();
  const today = todayIso();
  const inRange = rowDto({ id: 'r1', docNo: 'Sİ-511', businessDate: today });
  const pendingIn = rowDto({ id: 'r2', docNo: 'Sİ-512', businessDate: today, status: 'PENDING' });
  const tomorrow = rowDto({
    id: 'p1',
    docNo: 'Sİ-513',
    businessDate: addDaysIso(today, 1),
    status: 'PENDING',
  });
  const old = rowDto({
    id: 'p2',
    docNo: 'Sİ-514',
    businessDate: addDaysIso(today, -40),
    status: 'PENDING',
  });
  answerJournal({ range: [inRange, pendingIn], pending: [tomorrow, pendingIn, old] });
  const { user } = await openDefault();
  await screen.findByText('Sİ-514');
  expect(docNosShown()).toEqual(['Sİ-513', 'Sİ-511', 'Sİ-512', 'Sİ-514']);
  const pending = reads.find((query) => query.get('status') === 'PENDING' && !query.get('from'));
  expect(Object.fromEntries(pending!)).toEqual({
    farmId: 'f1',
    status: 'PENDING',
    page: '1',
    limit: '100',
  });
  // A typed date leaves the untouched default view: no more pending read.
  const before = reads.length;
  const from = screen.getByLabelText(t('fieldWork.journal.from'));
  await user.clear(from);
  await user.type(from, addDaysIso(today, -5));
  await waitFor(() => expect(screen.queryByText('Sİ-514')).toBeNull());
  expect(
    reads.slice(before).some((query) => query.get('status') === 'PENDING' && !query.get('from')),
  ).toBe(false);
});

test('G1-3: the mock answers the backend order and the app keeps it', async () => {
  const rows = await call<
    { docNo: string; businessDate: string; planId: string; status: string }[]
  >('/work-entries?farmId=f1&page=1&limit=100');
  // Newest day first; on one day the newer plan first; a plan's rows in their order; a pending line is not lifted.
  for (let index = 1; index < rows.length; index += 1) {
    expect(rows[index - 1]!.businessDate >= rows[index]!.businessDate).toBe(true);
  }
  for (const planId of new Set(rows.map((row) => row.planId))) {
    const docNos = rows.filter((row) => row.planId === planId).map((row) => row.docNo);
    expect(docNos).toEqual(docNos.toSorted((a, b) => a.localeCompare(b, 'az', { numeric: true })));
  }
  // The app shows the rows as read, never re-sorted.
  const today = todayIso();
  answerJournal({
    range: [
      rowDto({ id: 'b1', planId: 'B', docNo: 'Sİ-523', businessDate: today }),
      rowDto({ id: 'b2', planId: 'B', docNo: 'Sİ-524', businessDate: today }),
      rowDto({ id: 'a1', planId: 'A', docNo: 'Sİ-521', businessDate: today }),
      rowDto({
        id: 'y1',
        planId: 'Y',
        docNo: 'Sİ-529',
        businessDate: addDaysIso(today, -1),
        status: 'PENDING',
      }),
    ],
  });
  await openDefault();
  await screen.findByText('Sİ-529');
  expect(docNosShown()).toEqual(['Sİ-523', 'Sİ-524', 'Sİ-521', 'Sİ-529']);
});

test('G1-4: one kvartal id goes as parcelId; one name on two orchards filters the rows read, no parcelIds', async () => {
  const reads = journalReads();
  const { user } = await openCleared();
  await screen.findByText('Sİ-001');
  const select = screen.getByRole('combobox', {
    name: t('fieldWork.journal.allParcels', { Term: 'Kvartal', term: 'kvartal' }),
  });
  await user.selectOptions(select, 'Alma bağı · 1-ci kvartal');
  await waitFor(() => expect(reads.some((query) => query.get('parcelId') === 'f1k1')).toBe(true));
  expect(reads.some((query) => query.has('parcelIds'))).toBe(false);
});

test('G1-4: «Bütün bağlar», one kvartal name on Quba and Şamaxı: both kvartals listed, no parcelIds', async () => {
  const reads = journalReads();
  const seed = db.workEntries.find((entry) => entry.docNo === 'Sİ-030')!;
  db.workEntries.push({ ...seed, id: 'we-merge', docNo: 'Sİ-099', parcelId: 'f2k3' });
  const quba = db.workEntries.find((entry) => entry.parcelId === 'f1k1')!.docNo;
  const { FARM_SETTINGS } = await import('@/mocks/fixtures');
  const term = FARM_SETTINGS.f2!.terminologyL2;
  FARM_SETTINGS.f2!.terminologyL2 = null;
  onTestFinished(() => {
    FARM_SETTINGS.f2!.terminologyL2 = term;
  });
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  const { user } = await openCleared();
  await screen.findByText('Sİ-099');
  await user.selectOptions(
    screen.getByRole('combobox', {
      name: t('fieldWork.journal.allParcels', { Term: 'Kvartal', term: 'kvartal' }),
    }),
    'Alma bağı · 1-ci kvartal',
  );
  await waitFor(() => expect(screen.queryByText('Sİ-030')).toBeNull());
  expect(screen.getByText('Sİ-099')).toBeInTheDocument();
  expect(screen.getByText(quba)).toBeInTheDocument();
  expect(reads.some((query) => query.has('parcelIds'))).toBe(false);
  expect(reads.every((query) => !query.has('parcelId'))).toBe(true);
});

test('G1-5: the PHI chip filters the rows read by phiFlag; «Norma altı» / «Doza kənarı» go to the backend', async () => {
  const reads = journalReads();
  const { user } = await openCleared();
  await screen.findByText('Sİ-001');
  const status = screen.getByRole('combobox', { name: t('fieldWork.journal.allStatuses') });
  await user.selectOptions(status, 'PHI');
  await waitFor(() => expect(screen.queryByText('Sİ-001')).toBeNull());
  // Sİ-027 is the seed's PHI harvest.
  expect(screen.getByText('Sİ-027')).toBeInTheDocument();
  expect(reads.some((query) => query.has('phi'))).toBe(false);
  await user.selectOptions(status, 'BELOW_NORM');
  await waitFor(() => expect(reads.some((query) => query.get('belowNorm') === 'true')).toBe(true));
  await user.selectOptions(status, 'DOSE_DEVIATION');
  await waitFor(() =>
    expect(reads.some((query) => query.get('doseDeviation') === 'true')).toBe(true),
  );
});

test('G1-6: the groups go as WATER / CHEMICAL', async () => {
  const reads = journalReads();
  const { user } = await openCleared();
  await screen.findByText('Sİ-001');
  const group = screen.getByRole('combobox', { name: t('fieldWork.journal.allGroups') });
  await user.selectOptions(group, 'IRRIGATION');
  await waitFor(() => expect(reads.some((query) => query.get('group') === 'WATER')).toBe(true));
  // Sİ-018 is an irrigation line of the seed, Sİ-001 a pruning.
  expect(await screen.findByText('Sİ-018')).toBeInTheDocument();
  expect(screen.queryByText('Sİ-001')).toBeNull();
  await user.selectOptions(group, 'SPRAY_FERT');
  await waitFor(() => expect(reads.some((query) => query.get('group') === 'CHEMICAL')).toBe(true));
  expect(reads.some((query) => /IRRIGATION|SPRAY_FERT/.test(query.get('group') ?? ''))).toBe(false);
});

test('G1-7: a row shows the task name it was written with, also after a rename or a delete (R-25)', async () => {
  const prune = TASK_TYPES.find((item) => item.id === 'tt-f1-prune')!;
  // A non-base task renamed in «Reyestr» since the line was written (a base row shows its label by systemKey).
  TASK_TYPES.push({ ...prune, id: 'tt-f1-shade', systemKey: null, name: 'Kölgə toru (yeni ad)' });
  answerJournal({
    range: [
      rowDto({ id: 'n1', docNo: 'Sİ-531', taskTypeId: 'tt-f1-prune' }),
      rowDto({ id: 'n2', docNo: 'Sİ-532', taskTypeId: 'tt-f1-shade', taskName: 'Kölgə toru' }),
      rowDto({ id: 'n3', docNo: 'Sİ-533', taskTypeId: 'tt-f1-gone', taskName: 'Silinmiş iş' }),
    ],
  });
  await openDefault();
  expect(within(await rowOf('Sİ-531')).getByText('Budama')).toBeInTheDocument();
  expect(within(await rowOf('Sİ-532')).getByText('Kölgə toru')).toBeInTheDocument();
  const task = within(await rowOf('Sİ-533')).getAllByRole('cell')[1]!;
  expect(task.textContent).toBe('Silinmiş iş');
});

test('G1-8: a DAILY row without the crew extras: crew «—», the amount is the row share, no rate sub line', async () => {
  answerJournal({ range: [rowDto({ wageShare: 6_750 })] });
  await openDefault();
  const crew = within(await rowOf('Sİ-501')).getAllByRole('cell')[3]!;
  expect(crew).toHaveTextContent('—');
  expect(within(crew).getByText(formatMoney(6_750))).toBeInTheDocument();
  expect(crew.textContent).not.toMatch(/×/);
});

// Gate BG4 G-18 / G-35: a share of 0 on the DTO (no worker data on the list) is a row nobody worked or one worked only
// by monthly staff; the DTO cannot tell, so no wage line (P:11039-11040 `_allMon` needs a worker; BR-48 / AN-55).
test('W-G18: a DAILY DTO row with `wageShare` 0 and no worker data shows no wage line: no «Aylıq maaşlı», no «0 ₼»', async () => {
  answerJournal({ range: [rowDto({ wageShare: 0 })] });
  await openDefault();
  const crew = within(await rowOf('Sİ-501')).getAllByRole('cell')[3]!;
  expect(within(crew).queryByText(t('fieldWork.monthlyPaid'))).toBeNull();
  expect(crew.textContent).not.toContain(formatMoney(0));
});

test('G1-9: the mock rows with their extras keep every cell as today', async () => {
  await openCleared();
  const split = within(await rowOf('Sİ-010'));
  expect(split.getByText('67,50 ₼')).toBeInTheDocument();
  expect(
    split.getByText(t('fieldWork.splitNote', { total: '135 ₼', count: 2, term: 'kvartal' }), {
      exact: false,
    }),
  ).toBeInTheDocument();
  expect(within(await rowOf('Sİ-008')).getByText(t('fieldWork.monthlyPaid'))).toBeInTheDocument();
  expect(within(await rowOf('Sİ-001')).getByText('Budama')).toBeInTheDocument();
});

test('G1-10: a harvest row has no split on the list; the detail reads it', async () => {
  const row = rowDto({
    docNo: 'Sİ-541',
    taskTypeId: 'tt-f1-harvest',
    actualMilli: 500_000,
    varietyId: 'var-f1-golden',
  });
  answerJournal({ range: [row] });
  answerDetail(
    detailDto({
      ...row,
      harvest: [{ varietyId: 'var-f1-golden', quantityGram: 500_000 }],
    }),
  );
  const app = await openDefault();
  const fact = within(await rowOf('Sİ-541')).getAllByRole('cell')[5]!;
  expect(text(fact)).toContain(formatWeight(500_000));
  expect(text(fact)).not.toContain('(');
  const dialog = await openDetail(app, 'Sİ-541');
  expect(
    await within(dialog).findByText(`${formatWeight(500_000)} (Golden ${formatWeight(500_000)})`, {
      exact: false,
    }),
  ).toBeInTheDocument();
});

test('G1-11: the detail read parses the DTO; the crew with its names and line total, «N kvartal» from planSize', async () => {
  answerJournal({ range: [rowDto({ wageShare: 5_000 })] });
  answerDetail(
    detailDto({
      wageShare: 5_000,
      wageTotal: 12_000,
      planSize: 2,
      crew: [
        {
          categoryId: 'wc-f1-hemyeli',
          headcount: 4,
          gender: 'MALE',
          rate: 2_500,
          total: 10_000,
        },
      ],
      staffIds: ['emp-f1-1'],
      names: { 'wc-f1-hemyeli': 'Həmyəlidən gələnlər', 'emp-f1-1': 'Elşən Quliyev' },
      workers: [
        {
          lineNo: 1,
          categoryId: 'wc-f1-hemyeli',
          employeeId: null,
          headcount: 4,
          gender: 'MALE',
          rate: 2_500,
        },
        {
          lineNo: 2,
          categoryId: null,
          employeeId: 'emp-f1-1',
          headcount: 1,
          gender: null,
          rate: null,
        },
      ],
    }),
  );
  const reads: URL[] = [];
  server.events.on('request:start', ({ request }) => {
    const url = new URL(request.url);
    if (/^\/v1\/work-entries\/[^/]+$/.test(url.pathname)) reads.push(url);
  });
  const app = await openDefault();
  const dialog = await openDetail(app, 'Sİ-501');
  expect(await within(dialog).findByText('Həmyəlidən gələnlər')).toBeInTheDocument();
  expect(within(dialog).getByText('Elşən Quliyev')).toBeInTheDocument();
  expect(
    within(dialog).getByText(
      t('fieldWork.detail.grouped', { count: 2, share: formatMoney(5_000), term: 'kvartal' }),
    ),
  ).toBeInTheDocument();
  expect(within(dialog).getByText(formatMoney(12_000))).toBeInTheDocument();
  // The line total is the backend's own (AN-58), never computed here.
  expect(within(dialog).getByText(formatMoney(10_000), { exact: false })).toBeInTheDocument();
  expect(reads[0]?.searchParams.get('farmId')).toBe('f1');
});

test('G1-12: «KİM» without the author extras: «—», no finance rows', async () => {
  answerJournal({ range: [rowDto()] });
  answerDetail(detailDto({ wageStatus: 'PAID' }));
  const app = await openDefault();
  const dialog = await openDetail(app, 'Sİ-501');
  const cell = (label: string) =>
    within(dialog).getByText(label).closest('div')!.querySelector('span:nth-child(2)')!;
  await waitFor(() => expect(cell(t('fieldWork.detail.people.createdBy')).textContent).toBe('—'));
  expect(cell(t('fieldWork.detail.people.completedBy')).textContent).toBe('—');
  expect(
    within(dialog).queryByText(t('fieldWork.detail.people.wage'), { exact: false }),
  ).toBeNull();
});

test('G1-13: «Məsul şəxs» by kind: an employee, me, another user «—», none «— yazılmayıb»', async () => {
  const cases: [Detail['responsible'], string][] = [
    [{ kind: 'EMPLOYEE', id: 'emp-f1-1' }, 'Elşən Quliyev'],
    [{ kind: 'USER', id: 'u-owner' }, 'Elçin Şəfa'],
    [{ kind: 'USER', id: 'u-someone' }, '—'],
    [null, t('fieldWork.detail.notSet')],
  ];
  for (const [index, [responsible, name]] of cases.entries()) {
    const docNo = `Sİ-55${String(index)}`;
    answerJournal({ range: [rowDto({ id: `rs${String(index)}`, docNo, responsible })] });
    answerDetail(detailDto({ id: `rs${String(index)}`, docNo, responsible }));
    const app = await openDefault();
    const dialog = await openDetail(app, docNo);
    const label = within(dialog).getByText(t('fieldWork.detail.people.responsible'));
    await waitFor(() =>
      expect(label.closest('div')!.querySelector('span:nth-child(2)')!.textContent).toBe(name),
    );
    cleanup();
  }
});

test('G1-14: a backend below-norm flag shows its per-head figures, sample and limit, never the reason alone', async () => {
  const belowNorm = {
    reason: 'Yağış',
    perHeadMilli: 800,
    medianPerHeadMilli: 1_200,
    sampleSize: 10,
    thresholdPct: 20,
  };
  answerJournal({ range: [rowDto({ belowNorm })] });
  answerDetail(detailDto({ belowNorm }));
  const app = await openDefault();
  const chip = within(await rowOf('Sİ-501')).getByText(t('fieldWork.flags.belowNorm'));
  const tip = chip.closest('[title]')!.getAttribute('title')!;
  expect(tip).toContain(formatFigure(1_200, 'cərgə', 2));
  expect(tip).toContain(formatFigure(800, null, 2));
  expect(tip).toContain('10');
  expect(tip).toContain('20');
  expect(tip).toContain('Yağış');
  const dialog = await openDetail(app, 'Sİ-501');
  const box = (await within(dialog).findByText(t('fieldWork.detail.belowNorm'))).parentElement!;
  expect(within(box).getByText(t('fieldWork.detail.norm.perHeadNorm'))).toBeInTheDocument();
  expect(
    within(box).getByText(t('fieldWork.detail.norm.sourceMEDIANCount', { count: 10 })),
  ).toBeInTheDocument();
  expect(
    within(box).getByText(t('fieldWork.detail.norm.thresholdValue', { pct: 20 })),
  ).toBeInTheDocument();
  expect(within(box).getByText('Yağış')).toBeInTheDocument();
});

test('G1-15: the dose line names each material from the catalogue (unknown «—»), the signed %, the limit, the tanks', async () => {
  const doseDeviation = {
    reason: 'Güclü doza',
    thresholdPct: 20,
    items: [
      {
        materialId: 'mat-f1-topaz',
        doseUnit: 'ML_PER_100L' as const,
        actualMilli: 400_000,
        normMilli: 40_000,
        pct: 900,
      },
      {
        materialId: 'mat-gone',
        doseUnit: 'L_PER_HA' as const,
        actualMilli: 2_000,
        normMilli: 1_000,
        pct: -50,
      },
    ],
  };
  const row = rowDto({
    doseDeviation,
    tankCount: 3,
    solutionMilli: 250_000,
    taskTypeId: 'tt-f1-spray',
  });
  answerJournal({ range: [row] });
  answerDetail(detailDto({ ...row }));
  const app = await openDefault();
  const dialog = await openDetail(app, 'Sİ-501');
  const line = await within(dialog).findByText(/Topaz 100 EC/);
  expect(text(line)).toContain('+900%');
  expect(text(line)).toContain('—');
  expect(text(line)).toContain('-50%');
  expect(text(line)).toContain('±20%');
  expect(text(line)).toContain(t('fieldWork.detail.dose.tanks', { count: 3 }));
});

test('G1-16: a backend REI flag shows «Sahəyə çıxış» with its kind and reason', async () => {
  const reiFlag = {
    kind: 'MACHINE' as const,
    safeOn: addDaysIso(todayIso(), 2),
    items: [
      { materialId: 'mat-f1-topaz', appliedOn: todayIso(), safeOn: addDaysIso(todayIso(), 2) },
    ],
    reason: 'Qoruyucu kabin',
  };
  answerJournal({ range: [rowDto({ reiFlag })] });
  answerDetail(detailDto({ reiFlag }));
  const app = await openDefault();
  const dialog = await openDetail(app, 'Sİ-501');
  expect(
    await within(dialog).findByText(
      t('fieldWork.reEntry.detail', {
        kind: t('fieldWork.reEntry.detailKind.MACHINE'),
        reason: 'Qoruyucu kabin',
      }),
    ),
  ).toBeInTheDocument();
});

test('G1-17: a tree-paid row reads pieceWage, the rate from pieceRateE4, the split; without finance no amount', async () => {
  const piece = {
    payMode: 'PIECE' as const,
    pieceUnit: 'TREE' as const,
    pieceRateE4: 3_000,
    pieceQtyMilli: 1_050_000,
    pieceQtyCalcMilli: 1_050_000,
    pieceEstimated: false,
    pieceWage: 31_500,
    pieceSplit: [
      { label: 'Əli', quantityMilli: 600_000, amount: 18_000 },
      { label: 'Vəli', quantityMilli: 450_000, amount: 13_500 },
    ],
    wageShare: 0,
  };
  answerJournal({ range: [rowDto(piece)] });
  await openDefault();
  const crew = within(await rowOf('Sİ-501')).getAllByRole('cell')[3]!;
  expect(within(crew).getByText(formatMoney(31_500))).toBeInTheDocument();
  expect(text(crew)).toContain(
    t('fieldWork.piece.rateShort', { rate: '0,30', unit: t('fieldWork.piece.tree') }),
  );
  expect(text(crew)).toContain(formatQuantity(1_050_000, t('fieldWork.piece.tree')));
  expect(text(crew)).toContain(t('fieldWork.piece.splitEach', { count: 2 }));
});

test('G1-17: without the finance read the piece amount and rate keys are absent: «İşə görə» and the quantity', async () => {
  const {
    pieceRateE4: _rate,
    pieceWage: _wage,
    ...masked
  } = rowDto({
    payMode: 'PIECE',
    pieceUnit: 'TREE',
    pieceQtyMilli: 1_050_000,
    pieceQtyCalcMilli: 1_050_000,
    pieceEstimated: false,
    pieceSplit: [{ label: 'Əli', quantityMilli: 1_050_000 }],
    wageShare: 0,
  });
  answerJournal({ range: [masked] });
  await openDefault();
  const crew = within(await rowOf('Sİ-501')).getAllByRole('cell')[3]!;
  expect(within(crew).getByText(t('fieldWork.piece.byPiece'))).toBeInTheDocument();
  expect(text(crew)).toContain(formatQuantity(1_050_000, t('fieldWork.piece.tree')));
  expect(text(crew)).not.toContain('₼/');
});

test('G1-18: the Operator sees the wage share, the crew total and the day rate (§30 Q2 = b, Q540 a)', async () => {
  const rows = await call<{ docNo: string; wageShare: number | null; pieceRateE4?: unknown }[]>(
    '/work-entries?farmId=f1&page=1&limit=100',
    'u-op',
  );
  const split = rows.find((row) => row.docNo === 'Sİ-010')!;
  expect(split.wageShare).toBe(6_750);
  await openCleared('operator@shoomla.az');
  const cell = within(await rowOf('Sİ-010'));
  expect(cell.getByText('67,50 ₼')).toBeInTheDocument();
  expect(
    cell.getByText(t('fieldWork.splitNote', { total: '135 ₼', count: 2, term: 'kvartal' }), {
      exact: false,
    }),
  ).toBeInTheDocument();
});

test('G1-19: the counter reads one row of the orchard', async () => {
  const reads = journalReads();
  await openDefault();
  await waitFor(() => expect(reads.some((query) => query.get('limit') === '1')).toBe(true));
  const counter = reads.find((query) => query.get('limit') === '1')!;
  expect(Object.fromEntries(counter)).toEqual({ farmId: 'f1', page: '1', limit: '1' });
});

test('G1-20: «Bütün bağlar» reads farmId=all; each row reads the kvartal of its own orchard', async () => {
  const reads = journalReads();
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  answerJournal({
    range: [
      rowDto({ id: 'a1', docNo: 'Sİ-561' }),
      rowDto({ id: 'a2', docNo: 'Sİ-562', farmId: 'f2', parcelId: 'f2k1' }),
    ],
  });
  await openDefault();
  const quba = within(await rowOf('Sİ-561')).getAllByRole('cell');
  await waitFor(() => expect(quba[2]!.textContent).toContain('Alma'));
  const second = within(await rowOf('Sİ-562')).getAllByRole('cell');
  await waitFor(() => expect(second[2]!.textContent).toContain('Üzüm'));
  expect(reads.every((query) => query.get('farmId') === 'all')).toBe(true);
});
