// Group BW8g, sub-slice BW8g3 (docs/inventory/drafts/bw8g-field-work-attendance.md «BW8g3», rows G3-1 .. G3-20): the
// completion moves to the backend contract (api/openapi.json at 82533ed: `POST /v1/work-entries/{id}/complete` with
// `CompleteWorkEntryRequestDTO`, 200 `WorkEntryDetailResponseDTO`). «Tamamla» reads the line's detail by id first (a
// journal row has no crew lines or staff); the body sends the flat piece keys (`pieceSplit`, `pieceRowRanges`,
// `pieceTrees`), `reiReason`, never `fertigation` (owner Q537 a); a WATER line's `waterHoursMilli` / `waterLakeId` (FX2,
// owner Q538 b, backend cdf4568); the refusals carry the backend's rule names and details (`3.6.5-piece-amount`, R-56, R-62,
// R-30, R-36, R-07g, R-26, `3.6.5-crew`, 403 R-53, 409 HARD_CAP_RETRO); the preview stays called (BR-08)
// and a refused preview leaves «—»; the agronomy reason stays on the mock (Q541 b).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { todayIso } from '@/features/field-work/format';
import { db } from '@/mocks/db';
import { TASK_TYPES } from '@/mocks/fieldWork';
import { issueSession } from '@/mocks/session';
import type { ApiSchemas } from '@/shared/api/contract';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDate } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';
import { server } from './server';
import { BASE_TERMS } from './terms';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;

type Body = Record<string, unknown>;
type Row = ApiSchemas['WorkEntryResponseDTO'];
type Detail = ApiSchemas['WorkEntryDetailResponseDTO'];

/** openapi `CompleteWorkEntryRequestDTO` keys, and the mock's `agronomyReason` (Q541 b). */
const COMPLETE_KEYS = [
  'farmId',
  'actualMilli',
  'harvest',
  'materials',
  'noMaterialReason',
  'belowNormReason',
  'solutionMilli',
  'tankCount',
  'doseReason',
  'phiReason',
  'reiReason',
  'harvestDoneReason',
  'note',
  'outcome',
  'attendeeIds',
  'wageStatus',
  'isCapex',
  'assignedById',
  'paidById',
  'lateReason',
  'machineHoursMilli',
  // FX2: the water fact of a WATER work (backend cdf4568, owner Q538 b).
  'waterHoursMilli',
  'waterLakeId',
  'pieceRowRanges',
  'pieceTrees',
  'pieceSplit',
  'fuel',
];
const expectContractKeys = (body: Body | undefined, extra: string[] = []) => {
  expect(body).toBeDefined();
  for (const key of Object.keys(body ?? {})) expect([...COMPLETE_KEYS, ...extra]).toContain(key);
};

/** Every completion body POSTed from now to the end of the test. */
function completeBodies() {
  const seen: Body[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === 'POST' && new URL(request.url).pathname.endsWith('/complete')) {
      void request
        .clone()
        .json()
        .then((body: Body) => seen.push(body));
    }
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}
/** Every water write body (`PUT …/water`) from now to the end of the test. */
function waterBodies() {
  const seen: Body[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === 'PUT' && new URL(request.url).pathname.endsWith('/water')) {
      void request
        .clone()
        .json()
        .then((body: Body) => seen.push(body));
    }
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}

const errorOf = (status: number, code: string, rule: string, details: Body = {}) =>
  HttpResponse.json({ error: { code, message: rule, requestId: 'r', rule, details } }, { status });
/** The completion answered by `answers` one by one (a refusal each); past the last the mock answers. */
function answerComplete(...answers: (() => Response)[]) {
  let call = 0;
  server.use(
    http.post(`${v1}/work-entries/:id/complete`, () => {
      const answer = answers[call];
      call += 1;
      return answer?.();
    }),
  );
}

const findJournal = () => screen.findByRole('heading', { name: t('fieldWork.journal.title') });
const rowOf = (docNo: string) => screen.getByText(docNo).closest('tr')!;

/** Search picker: focus opens the list, a click on the option picks. */
async function pick(
  user: ReturnType<typeof renderApp>['user'],
  combobox: HTMLElement,
  option: string | RegExp,
) {
  await user.click(combobox);
  await user.click(await within(combobox.parentElement!).findByRole('option', { name: option }));
}

/** The journal with the default range cleared (the October seed, independent of the clock). */
async function openJournal(email = 'sahib@shoomla.az', firstDoc = 'Sİ-001') {
  signInAs(email);
  const app = renderApp(MODULE_PATHS.fieldWork);
  await findJournal();
  const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
  if (clear) await app.user.click(clear);
  await screen.findByText(firstDoc);
  return app;
}
async function openComplete(user: ReturnType<typeof renderApp>['user'], docNo: string) {
  await user.click(
    within(rowOf(docNo)).getByRole('button', { name: t('fieldWork.journal.complete') }),
  );
  return screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
}
/** The Owner's wage step: PAYABLE (or PAID) with who assigned (and who paid). */
async function wageStep(
  user: ReturnType<typeof renderApp>['user'],
  dialog: HTMLElement,
  paid = false,
) {
  await user.click(
    within(dialog).getByRole('button', {
      name: t(paid ? 'fieldWork.complete.paid' : 'fieldWork.complete.payable'),
    }),
  );
  await pick(
    user,
    within(dialog).getByLabelText(t('fieldWork.complete.assignedBy'), { exact: false }),
    'Elşən Quliyev',
  );
  if (paid) {
    await pick(
      user,
      within(dialog).getByLabelText(t('fieldWork.complete.paidBy'), { exact: false }),
      'Elçin Şəfa (siz)',
    );
  }
}
const submit = (user: ReturnType<typeof renderApp>['user'], dialog: HTMLElement) =>
  user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
/** Submits; a dose / norm gate the mock preview opened gets its reason and the submit goes again. */
async function submitWithReasons(user: ReturnType<typeof renderApp>['user'], dialog: HTMLElement) {
  await submit(user, dialog);
  // Wait for the answer: the dialog closes on success, a gate opens its reason field on a refusal. Under load the
  // dialog closed late and a second submit went out (G3-19 saw two POSTs in the pre-push run of 2026-12-01).
  const gates = [t('fieldWork.dose.reason'), t('fieldWork.complete.normReason')];
  await waitFor(() =>
    expect(
      !dialog.isConnected || gates.some((label) => within(dialog).queryByLabelText(label)),
    ).toBe(true),
  ).catch(() => undefined);
  if (!dialog.isConnected) return;
  for (const label of gates) {
    const input = within(dialog).queryByLabelText(label);
    if (input) await user.type(input, 'Səbəb yazıldı');
  }
  await submit(user, dialog);
}
/** The complete preview refused (404, BR-08): every gate comes from the backend's refusal. */
const refusePreview = () =>
  server.use(
    http.post(`${v1}/work-entries/:id/complete-preview`, () =>
      errorOf(404, 'NOT_FOUND', 'not-found'),
    ),
  );
/** A day-wage line with the fact typed and the wage step filled (Sİ-011, Budama on K-4, 10 rows). */
async function readyPrune(paid = false) {
  const app = await openJournal();
  const dialog = await openComplete(app.user, 'Sİ-011');
  await app.user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '10');
  // Its driver is paid by the hour: the motor-hours are asked for (422 3.12.5-hours).
  await app.user.type(
    within(dialog).getByLabelText(t('fieldWork.machine.hours', { machine: 'Belarus MTZ-82' }), {
      exact: false,
    }),
    '2',
  );
  await wageStep(app.user, dialog, paid);
  return { ...app, dialog };
}

/** The mock backend called straight, as the given user. */
async function post(path: string, body: unknown, userId = 'u-owner') {
  const response = await fetch(`${v1}${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${issueSession(userId).accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  return {
    status: response.status,
    json: (await response.json()) as {
      data?: Detail;
      error?: { code?: string; rule?: string; details?: Record<string, unknown> };
    },
  };
}

/** A pending journal row as a write answers it (`WorkEntryResponseDTO`): no crew, staff or names. */
const TASK_NAME = (id: string) => TASK_TYPES.find((item) => item.id === id)?.name ?? '';
const rowDto = (patch: Partial<Row> = {}): Row => ({
  farmId: 'f1',
  imported: false,
  importedCrew: null,
  id: 'we-dto-31',
  planId: 'wp-dto-31',
  docNo: 'Sİ-531',
  businessDate: todayIso(),
  parcelId: 'f1k1',
  parcelNo: 1,
  taskTypeId: 'tt-f1-prune',
  taskName: TASK_NAME(patch.taskTypeId ?? 'tt-f1-prune'),
  varietyId: null,
  varietyAreas: null,
  rowRanges: null,
  planText: null,
  status: 'PENDING',
  cancelReason: null,
  actualMilli: null,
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
  wageStatus: null,
  isCapex: false,
  assignedById: null,
  paidById: null,
  paidByUser: false,
  completedAt: null,
  wageShare: 4_000,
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
  wageTotal: 4_000,
  workers: [],
  attendeeIds: [],
  harvest: [],
  materials: [],
  fuel: [],
  ...patch,
});
/** The journal answers only `row` (every read); the detail by id answers `detail`. */
function answerRowAndDetail(row: Row, detail: Detail) {
  server.use(
    http.get(`${v1}/work-entries`, () =>
      HttpResponse.json({
        data: [row],
        meta: { page: 1, limit: 100, total: 1, totalCapped: false },
      }),
    ),
    http.get(`${v1}/work-entries/:id`, ({ params }) =>
      params.id === row.id ? HttpResponse.json({ data: detail }) : undefined,
    ),
  );
}
const HEMYELI = 'wc-f1-hemyeli';
const ELSEN = 'emp-f1-1';

test('G3-1: «Tamamla» from a journal row reads the detail by id: its crew and staff build the body', async () => {
  const row = rowDto();
  answerRowAndDetail(
    row,
    detailDto({
      crew: [{ categoryId: HEMYELI, headcount: 2, gender: 'MALE', rate: 2_000, total: 4_000 }],
      staffIds: [ELSEN],
      workers: [
        {
          lineNo: 1,
          categoryId: HEMYELI,
          employeeId: null,
          headcount: 2,
          gender: 'MALE',
          rate: 2_000,
        },
        { lineNo: 2, categoryId: null, employeeId: ELSEN, headcount: 1, gender: null, rate: null },
      ],
    }),
  );
  answerComplete(() =>
    HttpResponse.json({ data: detailDto({ status: 'COMPLETED', actualMilli: 12_000 }) }),
  );
  const bodies = completeBodies();
  const reads = recordRequests('GET', `/v1/work-entries/${row.id}`);
  const { user } = await openJournal('sahib@shoomla.az', 'Sİ-531');
  const dialog = await openComplete(user, 'Sİ-531');
  expect(reads.length).toBeGreaterThan(0);
  // The monthly employee of the plan is ticked as attendee (the row alone has no staff).
  expect(within(dialog).getByRole('button', { name: 'Elşən Quliyev' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '12');
  await wageStep(user, dialog, true);
  await submit(user, dialog);
  expect(await screen.findByText(t('fieldWork.complete.done'))).toBeInTheDocument();
  expectContractKeys(bodies[0]);
  expect(bodies[0]).toEqual({
    farmId: 'f1',
    actualMilli: 12_000,
    attendeeIds: [ELSEN],
    wageStatus: 'PAID',
    isCapex: false,
    assignedById: ELSEN,
    paidById: 'u-owner',
  });
});

test('G3-1: a monthly-staff-only line (no day-paid crew in the detail) asks no wage and sends none', async () => {
  const row = rowDto({ wageShare: 0 });
  answerRowAndDetail(
    row,
    detailDto({
      wageShare: 0,
      wageTotal: 0,
      staffIds: [ELSEN],
      workers: [
        { lineNo: 1, categoryId: null, employeeId: ELSEN, headcount: 1, gender: null, rate: null },
      ],
    }),
  );
  answerComplete(() => HttpResponse.json({ data: detailDto({ status: 'COMPLETED' }) }));
  const bodies = completeBodies();
  const { user } = await openJournal('sahib@shoomla.az', 'Sİ-531');
  const dialog = await openComplete(user, 'Sİ-531');
  expect(within(dialog).queryByText(t('fieldWork.complete.wageTitle'))).not.toBeInTheDocument();
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '12');
  await submit(user, dialog);
  await waitFor(() => expect(bodies).toHaveLength(1));
  expect(bodies[0]).toEqual({ farmId: 'f1', actualMilli: 12_000, attendeeIds: [ELSEN] });
});

test('G3-1: the seeded line completes on the mock: the 200 detail parses, the row turns COMPLETED', async () => {
  const bodies = completeBodies();
  const { user, dialog } = await readyPrune(true);
  await submit(user, dialog);
  await waitFor(() =>
    expect(within(rowOf('Sİ-011')).getByText(t('fieldWork.status.COMPLETED'))).toBeInTheDocument(),
  );
  expectContractKeys(bodies[0]);
});

test('G3-2: a refused complete preview (404) leaves «—», blocks nothing (BR-08)', async () => {
  refusePreview();
  const previews = recordRequests('POST', '/complete-preview');
  const { user } = await openJournal();
  const harvest = await openComplete(user, 'Sİ-012');
  expect(
    await within(harvest).findByText(t('fieldWork.complete.harvestTotal', { total: '—' })),
  ).toBeInTheDocument();
  await user.click(within(harvest).getByRole('button', { name: t('common.actions.close') }));
  // A piece line: no pay figure, the wage step is asked, the save goes to the backend.
  const piece = await openComplete(user, 'Sİ-015');
  await user.type(within(piece).getByLabelText(t('fieldWork.complete.actual')), '30');
  await wageStep(user, piece);
  await submit(user, piece);
  await waitFor(() =>
    expect(within(rowOf('Sİ-015')).getByText(t('fieldWork.status.COMPLETED'))).toBeInTheDocument(),
  );
  expect(previews.length).toBeGreaterThan(0);
});

test('G3-3: piece CREW on a tree-paid line: rows «1-30» and a hand count go flat, no `piece` / `pieceSplit`', async () => {
  const bodies = completeBodies();
  const { user } = await openJournal();
  const dialog = await openComplete(user, 'Sİ-015');
  // 30 rows by 3 people stays above the norm (R-27).
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '30');
  await user.type(
    within(dialog).getByLabelText(t('fieldWork.piece.rows'), { exact: false }),
    '1-30',
  );
  await user.type(within(dialog).getByLabelText(t('fieldWork.piece.trees')), '140');
  await wageStep(user, dialog);
  await submit(user, dialog);
  await waitFor(() =>
    expect(within(rowOf('Sİ-015')).getByText(t('fieldWork.status.COMPLETED'))).toBeInTheDocument(),
  );
  expectContractKeys(bodies[0]);
  expect(bodies[0]).toMatchObject({
    actualMilli: 30_000,
    pieceRowRanges: [{ fromRow: 1, toRow: 30 }],
    pieceTrees: 140,
  });
  expect(bodies[0]).not.toHaveProperty('piece');
  expect(bodies[0]).not.toHaveProperty('pieceSplit');
});

// Gate BG4 G-36 (P:14967-14978): piece rows that name no row only warn; the line completes with the estimate (no
// `pieceRowRanges`, openapi «Left out: … the fact's rows × the parcel's trees per row»). A row below 1 reads
// «kvartalda N cərgə var» (P:14970 `a<1`), any other token «… anlaşılmadı».
test.each([
  ['0', /^Cərgələr: bu kvartal üzrə \d+ cərgə var — «0» — /],
  ['0-5', /^Cərgələr: bu kvartal üzrə \d+ cərgə var — «0-5» — /],
  ['abc', /^Cərgələr: «abc» anlaşılmadı — /],
  ['5-3x', /^Cərgələr: «5-3x» anlaşılmadı — /],
])(
  'W-G36: piece rows «%s» on a tree-paid line: the warning, then one POST with the estimate (no ranges)',
  async (typed, warning) => {
    const bodies = completeBodies();
    const { user } = await openJournal();
    const dialog = await openComplete(user, 'Sİ-015');
    await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '30');
    const rows = within(dialog).getByLabelText(t('fieldWork.piece.rows'), { exact: false });
    await user.type(rows, typed);
    expect(await within(dialog).findByText(warning)).toBeInTheDocument();
    await wageStep(user, dialog);
    await submit(user, dialog);
    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0]).toMatchObject({ actualMilli: 30_000 });
    expect(bodies[0]).not.toHaveProperty('pieceRowRanges');
    expect(within(dialog).queryByText(t('validation.rowSpan'))).toBeNull();
  },
);

test('W-G36: piece rows «01-30» read row 1 (P:14970 `+m[1]`): one POST with {1, 30}', async () => {
  const bodies = completeBodies();
  const { user } = await openJournal();
  const dialog = await openComplete(user, 'Sİ-015');
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '30');
  await user.type(
    within(dialog).getByLabelText(t('fieldWork.piece.rows'), { exact: false }),
    '01-30',
  );
  await wageStep(user, dialog);
  await submit(user, dialog);
  await waitFor(() => expect(bodies).toHaveLength(1));
  expect(bodies[0]).toMatchObject({ pieceRowRanges: [{ fromRow: 1, toRow: 30 }] });
});

test('G3-4: piece EACH: each worker a `pieceSplit` line (label, quantityMilli), no hand count', async () => {
  const bodies = completeBodies();
  const { user } = await openJournal();
  const dialog = await openComplete(user, 'Sİ-015');
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '30');
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.piece.each') }));
  await user.type(within(dialog).getByLabelText(t('fieldWork.piece.workerName')), 'Əli');
  await user.type(within(dialog).getByLabelText(t('fieldWork.piece.quantity')), '120');
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.piece.addWorker') }));
  await user.type(within(dialog).getAllByLabelText(t('fieldWork.piece.workerName'))[1]!, 'Vəli');
  await user.type(within(dialog).getAllByLabelText(t('fieldWork.piece.quantity'))[1]!, '80');
  await wageStep(user, dialog);
  await submit(user, dialog);
  await waitFor(() =>
    expect(within(rowOf('Sİ-015')).getByText(t('fieldWork.status.COMPLETED'))).toBeInTheDocument(),
  );
  expectContractKeys(bodies[0]);
  expect(bodies[0]?.pieceSplit).toEqual([
    { label: 'Əli', quantityMilli: 120_000 },
    { label: 'Vəli', quantityMilli: 80_000 },
  ]);
  expect(bodies[0]).not.toHaveProperty('pieceTrees');
  expect(bodies[0]).not.toHaveProperty('piece');
});

test('G3-5: 422 `3.6.5-piece-amount` (pay rounds to 0 qəpik) gives the zero-pay toast', async () => {
  answerComplete(() => errorOf(422, 'VALIDATION', '3.6.5-piece-amount', { field: 'actualMilli' }));
  const { user } = await openJournal();
  const dialog = await openComplete(user, 'Sİ-015');
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '30');
  await wageStep(user, dialog);
  await submit(user, dialog);
  expect(await screen.findByText(t('fieldWork.piece.zeroPay'))).toBeInTheDocument();
});

test('G3-6: piece refusals land on their fields: split max, hand count max, rows outside / not the fact', async () => {
  answerComplete(
    () => errorOf(422, 'VALIDATION', '3.6.5-piece-rate', { field: 'pieceTrees', max: 420 }),
    () => errorOf(422, 'VALIDATION', '3.6.5-rows', { field: 'pieceRowRanges', rowCount: 84 }),
    () => errorOf(422, 'VALIDATION', '3.6.5-piece-rows', { field: 'pieceRowRanges', factRows: 30 }),
    () => errorOf(422, 'VALIDATION', '3.6.5-piece-rate', { field: 'pieceSplit', max: 420 }),
  );
  const { user } = await openJournal();
  const dialog = await openComplete(user, 'Sİ-015');
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '30');
  await user.type(within(dialog).getByLabelText(t('fieldWork.piece.trees')), '999');
  await wageStep(user, dialog);
  await submit(user, dialog);
  expect(
    await within(dialog).findByText(t('fieldWork.piece.treesMax', { max: '420' })),
  ).toBeInTheDocument();
  await submit(user, dialog);
  expect(
    await within(dialog).findByText(t('fieldWork.piece.rowsOutside', { ...BASE_TERMS, count: 84 })),
  ).toBeInTheDocument();
  await submit(user, dialog);
  expect(
    await within(dialog).findByText(t('fieldWork.piece.rowsFact', { count: 30 })),
  ).toBeInTheDocument();
  await user.clear(within(dialog).getByLabelText(t('fieldWork.piece.trees')));
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.piece.each') }));
  await user.type(within(dialog).getByLabelText(t('fieldWork.piece.workerName')), 'Əli');
  await user.type(within(dialog).getByLabelText(t('fieldWork.piece.quantity')), '500');
  await submit(user, dialog);
  expect(
    await within(dialog).findByText(t('fieldWork.piece.splitMax', { max: '420 ağac' })),
  ).toBeInTheDocument();
});

test('G3-6: the mock refuses a hand count over the trees and rows outside the parcel with the backend fields', async () => {
  const base = {
    farmId: 'f1',
    actualMilli: 30_000,
    attendeeIds: [],
    wageStatus: 'PAYABLE',
    assignedById: ELSEN,
  };
  const trees = await post('/work-entries/we-10/complete', { ...base, pieceTrees: 999_999 });
  expect(trees.status).toBe(422);
  expect(trees.json.error).toMatchObject({ rule: '3.6.5-piece-rate' });
  expect(trees.json.error?.details).toMatchObject({ field: 'pieceTrees' });
  const rows = await post('/work-entries/we-10/complete', {
    ...base,
    pieceRowRanges: [{ fromRow: 80, toRow: 90 }],
  });
  expect(rows.status).toBe(422);
  expect(rows.json.error).toMatchObject({
    rule: '3.6.5-rows',
    details: { field: 'pieceRowRanges', rowCount: 84 },
  });
});

test('G3-7: 422 R-56 on `actualMilli` puts the rows error under «Fakt»; the mock answers R-56 with `maxMilli`', async () => {
  answerComplete(() =>
    errorOf(422, 'VALIDATION', 'R-56', { field: 'actualMilli', maxMilli: 20_000 }),
  );
  const { user, dialog } = await readyPrune();
  await submit(user, dialog);
  expect(
    await within(dialog).findByText(t('fieldWork.complete.rowsServer', BASE_TERMS)),
  ).toBeInTheDocument();
  const over = await post('/work-entries/we-6/complete', {
    farmId: 'f1',
    actualMilli: 99_000_000,
    attendeeIds: [],
  });
  expect(over.status).toBe(422);
  expect(over.json.error).toMatchObject({ rule: 'R-56', details: { field: 'actualMilli' } });
  expect(over.json.error?.details?.maxMilli).toEqual(expect.any(Number));
});

test('G3-8: 422 R-62 opens the re-entry gate from its details; the resend carries `reiReason`', async () => {
  refusePreview();
  answerComplete(() =>
    errorOf(422, 'VALIDATION', 'R-62', {
      field: 'reiReason',
      kind: 'HAND',
      safeOn: '2026-10-28',
      materialIds: ['mat-f1-topaz'],
    }),
  );
  const bodies = completeBodies();
  const { user, dialog } = await readyPrune();
  await submit(user, dialog);
  expect(
    await within(dialog).findByText(
      t('fieldWork.reEntry.warnRefusal', {
        names: '«Topaz 100 EC»',
        mode: t('fieldWork.reEntry.mode.HAND'),
        safe: formatDate('2026-10-28'),
      }),
    ),
  ).toBeInTheDocument();
  await user.type(within(dialog).getByLabelText(t('fieldWork.reEntry.reason')), 'Qoruyucu geyim');
  await submit(user, dialog);
  await waitFor(() =>
    expect(within(rowOf('Sİ-011')).getByText(t('fieldWork.status.COMPLETED'))).toBeInTheDocument(),
  );
  expect(bodies[1]).toMatchObject({ reiReason: 'Qoruyucu geyim' });
  expect(bodies[1]).not.toHaveProperty('reEntryReason');
  // The mock asks it with the backend's details (Sİ-028 inside the hand wait of the 21.10 Topaz spray).
  const direct = await post('/work-entries/we-23/complete', {
    farmId: 'f1',
    actualMilli: 10_000,
    attendeeIds: [],
  });
  expect(direct.json.error).toMatchObject({
    rule: 'R-62',
    details: { field: 'reiReason', kind: 'HAND', materialIds: ['mat-f1-topaz'] },
  });
});

test('G3-9: 422 R-30 opens the PHI gate with the safe day and the material; no 423 block mode', async () => {
  refusePreview();
  answerComplete(() =>
    errorOf(422, 'VALIDATION', 'R-30', {
      field: 'phiReason',
      safeOn: '2026-11-04',
      materialIds: ['mat-f1-topaz'],
    }),
  );
  const bodies = completeBodies();
  const { user } = await openJournal();
  const dialog = await openComplete(user, 'Sİ-012');
  await user.type(within(dialog).getByRole('textbox', { name: /kq/ }), '100');
  await wageStep(user, dialog);
  await submit(user, dialog);
  expect(
    await within(dialog).findByText(
      t('fieldWork.phi.warnRefusal', { names: '«Topaz 100 EC»', safe: formatDate('2026-11-04') }),
    ),
  ).toBeInTheDocument();
  await user.type(within(dialog).getByLabelText(t('fieldWork.phi.reason')), 'Şirəyə gedir');
  await submit(user, dialog);
  await waitFor(() => expect(bodies).toHaveLength(2));
  expect(bodies[1]).toMatchObject({ phiReason: 'Şirəyə gedir' });
  const direct = await post('/work-entries/we-21/complete', {
    farmId: 'f1',
    harvest: [{ varietyId: 'var-f1-golden', quantityGram: 100_000 }],
    // The seed marks Golden «yığım bitdi» in the open season (R-07g is asked first).
    harvestDoneReason: 'Gec yetişən',
    attendeeIds: [],
  });
  expect(direct.status).toBe(422);
  expect(direct.json.error).toMatchObject({
    rule: 'R-30',
    details: { field: 'phiReason', safeOn: '2026-11-04', materialIds: ['mat-f1-topaz'] },
  });
});

test('G3-10: R-27 opens the norm gate; R-36 opens the dose gate naming the materials of `details`', async () => {
  refusePreview();
  answerComplete(
    () => errorOf(422, 'VALIDATION', 'R-27', { field: 'belowNormReason' }),
    () =>
      errorOf(422, 'VALIDATION', 'R-36', { field: 'doseReason', materialIds: ['mat-f1-topaz'] }),
  );
  const { user } = await openJournal();
  const dialog = await openComplete(user, 'Sİ-014');
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '10');
  await waitFor(() =>
    expect(
      within(dialog).getAllByLabelText(t('fieldWork.complete.quantity')).length,
    ).toBeGreaterThan(0),
  );
  await user.type(within(dialog).getAllByLabelText(t('fieldWork.complete.quantity'))[0]!, '1');
  await wageStep(user, dialog);
  await submit(user, dialog);
  expect(
    await within(dialog).findByText(t('fieldWork.complete.normBelowServer')),
  ).toBeInTheDocument();
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.normReason')), 'Yağış');
  await submit(user, dialog);
  expect(
    await within(dialog).findByText(t('fieldWork.dose.deviationRefusal', { list: 'Topaz 100 EC' })),
  ).toBeInTheDocument();
});

test('G3-11: 422 R-07g names the varieties of `details` in the «yığım bitdi» gate', async () => {
  refusePreview();
  answerComplete(() =>
    errorOf(422, 'VALIDATION', 'R-07g', {
      field: 'harvestDoneReason',
      varietyIds: ['var-f1-golden'],
    }),
  );
  const { user } = await openJournal();
  const dialog = await openComplete(user, 'Sİ-012');
  await user.type(within(dialog).getByRole('textbox', { name: /kq/ }), '100');
  await wageStep(user, dialog);
  await submit(user, dialog);
  expect(
    await within(dialog).findByText(t('fieldWork.season.doneMsg', { sorts: 'Golden' })),
  ).toBeInTheDocument();
  // Fuji is marked «yığım bitdi» in the open apple season (seasonGates.ts).
  db.seasonMarks.done.set('sz-f1-alma|var-f1-fuji', '2026-10-20');
  const direct = await post('/work-entries/we-19/complete', {
    farmId: 'f1',
    harvest: [{ varietyId: 'var-f1-fuji', quantityGram: 100_000 }],
    attendeeIds: [],
    wageStatus: 'PAYABLE',
    assignedById: ELSEN,
  });
  expect(direct.json.error).toMatchObject({
    rule: 'R-07g',
    details: { field: 'harvestDoneReason', varietyIds: ['var-f1-fuji'] },
  });
});

test('G3-12: 409 STOCK_INSUFFICIENT toasts and the batches are read again', async () => {
  // The mock preview's dose / norm gates would stop the submit before the refusal (a race with the debounce).
  refusePreview();
  answerComplete(() => errorOf(409, 'STOCK_INSUFFICIENT', 'R-10', { field: 'materials' }));
  const { user } = await openJournal();
  const dialog = await openComplete(user, 'Sİ-014');
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '10');
  await waitFor(() =>
    expect(
      within(dialog).getAllByLabelText(t('fieldWork.complete.quantity')).length,
    ).toBeGreaterThan(0),
  );
  await user.type(within(dialog).getAllByLabelText(t('fieldWork.complete.quantity'))[0]!, '1');
  await wageStep(user, dialog);
  const batches = recordRequests('GET', '/materials/batches');
  await submit(user, dialog);
  expect(await screen.findByText(t('fieldWork.complete.stockShortServer'))).toBeInTheDocument();
  await waitFor(() => expect(batches.length).toBeGreaterThan(0));
});

test('G3-13: 409 OVERDRAFT and HARD_CAP_RETRO go under «Ödəyən»', async () => {
  answerComplete(
    () => errorOf(409, 'OVERDRAFT', 'R-01', {}),
    () => errorOf(409, 'HARD_CAP_RETRO', 'Z-06', {}),
  );
  const { user, dialog } = await readyPrune(true);
  await submit(user, dialog);
  expect(await within(dialog).findByText(t('fieldWork.complete.overdraft'))).toBeInTheDocument();
  await submit(user, dialog);
  expect(
    await within(dialog).findByText(
      t('fieldWork.complete.hardCapRetro', { date: formatDate('2026-10-26') }),
    ),
  ).toBeInTheDocument();
});

test('G3-14: 403 R-53 (payer without «Pul verir») goes under «Ödəyən»', async () => {
  answerComplete(() => errorOf(403, 'FORBIDDEN_SCOPE', 'R-53', { field: 'paidById' }));
  const { user, dialog } = await readyPrune(true);
  await submit(user, dialog);
  expect(await within(dialog).findByText(t('common.errors.noCashPermission'))).toBeInTheDocument();
});

test('G3-15: 422 R-26 names the wage field it misses; the mock answers each field in the backend order', async () => {
  answerComplete(
    () => errorOf(422, 'VALIDATION', 'R-26', { field: 'wageStatus' }),
    () => errorOf(422, 'VALIDATION', 'R-26', { field: 'paidById' }),
  );
  const { user, dialog } = await readyPrune(true);
  await submit(user, dialog);
  expect(
    await within(dialog).findByText(t('fieldWork.complete.wageStatusMissing')),
  ).toBeInTheDocument();
  await submit(user, dialog);
  await waitFor(() =>
    expect(
      within(dialog)
        .getAllByRole('alert')
        .some((node) => node.textContent === t('validation.required')),
    ).toBe(true),
  );
  const base = { farmId: 'f1', actualMilli: 10_000, attendeeIds: [] };
  const fields = [];
  for (const patch of [{}, { wageStatus: 'PAID' }, { wageStatus: 'PAID', assignedById: ELSEN }]) {
    const answer = await post('/work-entries/we-6/complete', { ...base, ...patch });
    expect(answer.json.error?.rule).toBe('R-26');
    fields.push(answer.json.error?.details?.field);
  }
  expect(fields).toEqual(['wageStatus', 'assignedById', 'paidById']);
});

test('G3-16: the Operator sends no wage keys and gets PAYABLE; a day / hour driver as attendee is refused', async () => {
  const bodies = completeBodies();
  const { user } = await openJournal('operator@shoomla.az');
  const dialog = await openComplete(user, 'Sİ-011');
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '10');
  // Its driver is paid by the hour: the motor-hours are asked for (422 3.12.5-hours).
  await user.type(
    within(dialog).getByLabelText(t('fieldWork.machine.hours', { machine: 'Belarus MTZ-82' }), {
      exact: false,
    }),
    '2',
  );
  await submit(user, dialog);
  await waitFor(() =>
    expect(within(rowOf('Sİ-011')).getByText(t('fieldWork.status.COMPLETED'))).toBeInTheDocument(),
  );
  for (const key of ['wageStatus', 'isCapex', 'assignedById', 'paidById'])
    expect(bodies[0]).not.toHaveProperty(key);
  expect(db.workEntries.find((entry) => entry.id === 'we-6')?.wageStatus).toBe('PAYABLE');
  const driver = await post(
    '/work-entries/we-9/complete',
    { farmId: 'f1', actualMilli: 10_000, attendeeIds: ['emp-f1-4'], noMaterialReason: 'Sifarişlə' },
    'u-op',
  );
  expect(driver.status).toBe(422);
  expect(driver.json.error).toMatchObject({
    rule: '3.6.5-crew',
    details: { field: 'attendeeIds[0]' },
  });
});

test('G3-16: a `3.6.5-crew` refusal on an attendee names the person under the attendees', async () => {
  answerComplete(() => errorOf(422, 'VALIDATION', '3.6.5-crew', { field: 'attendeeIds[0]' }));
  const { user } = await openJournal();
  const dialog = await openComplete(user, 'Sİ-011');
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '10');
  // Its driver is paid by the hour: the motor-hours are asked for (422 3.12.5-hours).
  await user.type(
    within(dialog).getByLabelText(t('fieldWork.machine.hours', { machine: 'Belarus MTZ-82' }), {
      exact: false,
    }),
    '2',
  );
  await user.click(within(dialog).getByRole('button', { name: 'Elşən Quliyev' }));
  await wageStep(user, dialog);
  await submit(user, dialog);
  expect(
    await within(dialog).findByText(
      t('fieldWork.complete.attendeeNotMonthly', { name: 'Elşən Quliyev' }),
    ),
  ).toBeInTheDocument();
});

test('G3-17: «Fertiqasiya»: no tick, the fertiliser in `materials`, no `fertigation` key (owner Q537 a)', async () => {
  const fert = TASK_TYPES.find((item) => item.id === 'tt-f1-fertigation')!;
  db.workEntries = db.workEntries.map((entry) =>
    entry.docNo === 'Sİ-016' ? { ...entry, taskTypeId: fert.id, taskName: fert.name } : entry,
  );
  const bodies = completeBodies();
  const { user } = await openJournal();
  const dialog = await openComplete(user, 'Sİ-016');
  expect(within(dialog).queryByRole('checkbox', { name: /fertiqasiya/i })).toBeNull();
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '10');
  await user.click(
    await within(dialog).findByRole('button', { name: t('fieldWork.complete.addMaterial') }),
  );
  await user.type(within(dialog).getAllByLabelText(t('fieldWork.complete.quantity'))[0]!, '2');
  await user.type(within(dialog).getByLabelText(t('fieldWork.water.hours'), { exact: false }), '4');
  await wageStep(user, dialog);
  await submitWithReasons(user, dialog);
  await waitFor(() =>
    expect(within(rowOf('Sİ-016')).getByText(t('fieldWork.status.COMPLETED'))).toBeInTheDocument(),
  );
  expectContractKeys(bodies[0]);
  expect(bodies[0]).not.toHaveProperty('fertigation');
  expect(bodies[0]?.materials).toHaveLength(1);
  // A plain irrigation line has no tick either.
  expect(screen.queryByRole('checkbox', { name: /fertiqasiya/i })).toBeNull();
});

// G3-18 flipped in FX2 (owner Q538 b, backend cdf4568): the water fact is part of the completion, no `PUT …/water`.
test('G3-18: irrigation completes with `waterHoursMilli` and `waterLakeId`; no `PUT …/water`', async () => {
  const bodies = completeBodies();
  const waters = waterBodies();
  const { user } = await openJournal();
  const dialog = await openComplete(user, 'Sİ-016');
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '10');
  await waitFor(() =>
    expect(within(dialog).getByRole('combobox', { name: t('fieldWork.water.lake') })).toHaveValue(
      'lake-f1-1',
    ),
  );
  await user.type(within(dialog).getByLabelText(t('fieldWork.water.hours'), { exact: false }), '4');
  await wageStep(user, dialog);
  await submit(user, dialog);
  await waitFor(() =>
    expect(
      within(rowOf('Sİ-016')).getByText(t('fieldWork.water.line', { lake: 'Göl №1', hours: '4' })),
    ).toBeInTheDocument(),
  );
  expectContractKeys(bodies[0]);
  expect(bodies[0]).toMatchObject({ waterHoursMilli: 4_000, waterLakeId: 'lake-f1-1' });
  expect(bodies[0]).not.toHaveProperty('fertigation');
  expect(waters).toEqual([]);
});

test('G3-18: a refused completion of the Operator (3.6.5-water) keeps the dialog and the line pending', async () => {
  server.use(
    http.post(`${v1}/work-entries/:id/complete`, () =>
      errorOf(422, 'VALIDATION', '3.6.5-water', { field: 'waterHoursMilli' }),
    ),
  );
  const { user } = await openJournal('operator@shoomla.az');
  const dialog = await openComplete(user, 'Sİ-016');
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '10');
  await user.type(within(dialog).getByLabelText(t('fieldWork.water.hours'), { exact: false }), '4');
  await submit(user, dialog);
  expect(await within(dialog).findByText(t('fieldWork.water.hoursMissing'))).toBeInTheDocument();
  expect(within(rowOf('Sİ-016')).getByText(t('fieldWork.status.PENDING'))).toBeInTheDocument();
});

test('G3-18: the Operator completes a water line with its fact; a later write of the fact is refused (Q30 b)', async () => {
  const waters = waterBodies();
  const { user } = await openJournal('operator@shoomla.az');
  const dialog = await openComplete(user, 'Sİ-016');
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '10');
  await user.type(within(dialog).getByLabelText(t('fieldWork.water.hours'), { exact: false }), '4');
  await submit(user, dialog);
  await waitFor(() =>
    expect(
      within(rowOf('Sİ-016')).getByText(t('fieldWork.water.line', { lake: 'Göl №1', hours: '4' })),
    ).toBeInTheDocument(),
  );
  expect(waters).toEqual([]);
  const response = await fetch(`${v1}/work-entries/we-11/water`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${issueSession('u-op').accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      farmId: 'f1',
      waterLakeId: null,
      waterHoursMilli: 2_000,
      reason: 'Səhv',
    }),
  });
  expect(response.status).toBe(403);
  expect(((await response.json()) as { error: { code: string } }).error.code).toBe(
    'FORBIDDEN_SCOPE',
  );
});

test('G3-19: the agronomy reason is sent (owner Q541 b, AN-75)', async () => {
  const bodies = completeBodies();
  const { user } = await openJournal();
  const dialog = await openComplete(user, 'Sİ-031');
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '10');
  await waitFor(() =>
    expect(
      within(dialog).getAllByLabelText(t('fieldWork.complete.quantity')).length,
    ).toBeGreaterThan(0),
  );
  await user.type(within(dialog).getAllByLabelText(t('fieldWork.complete.quantity'))[0]!, '1');
  const reason = await within(dialog).findByLabelText(t('fieldWork.agronomy.reason'));
  await user.type(reason, 'Sirayət güclü idi');
  await wageStep(user, dialog);
  await submitWithReasons(user, dialog);
  // One POST when the dose preview answered before the click, two when it was late (the first refused by the dose
  // gate, the second with its reason; seen under the pre-push load 2026-12-01). Every one carries the reason.
  await waitFor(() => expect(dialog).not.toBeInTheDocument());
  expect(bodies.length).toBeGreaterThanOrEqual(1);
  for (const body of bodies) {
    expectContractKeys(body, ['agronomyReason']);
    expect(body).toMatchObject({ agronomyReason: 'Sirayət güclü idi' });
  }
});

test('G3-20: 409 STALE_UPDATE toasts and closes; a double click sends one POST', async () => {
  answerComplete(() => errorOf(409, 'STALE_UPDATE', 'status-transition'));
  const bodies = completeBodies();
  const { dialog } = await readyPrune();
  await slowDoubleClick(
    within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }),
  );
  expect(await screen.findByText(t('common.errors.stale'))).toBeInTheDocument();
  await waitFor(() => expect(dialog).not.toBeInTheDocument());
  expect(bodies).toHaveLength(1);
});
