// Group BW8g, sub-slice BW8g2 (docs/inventory/drafts/bw8g-field-work-attendance.md «BW8g2», rows G2-1 .. G2-18): the
// plan moves to the backend contract (api/openapi.json at 82533ed: `POST /v1/work-entries` with
// `CreateWorkPlanRequestDTO`, 201 `WorkPlanResponseDTO`). The body sends `varietyId` (one) or `varietyIds` (two or more),
// leaves out empty `rowRanges` / `planText`, never `fertigation` (owner Q537 a), and the piece rates in ten-thousandths
// of a manat with unit TASK / TREE; the refusals carry the backend's rule names and details (`3.6.5-N2`,
// `3.6.5-day-over`, `3.6.5-piece-rate`, `3.6.5-crew`, `3.6.5-responsible`, `3.6.5-rows`, `3.6.5-variety`,
// `3.6.5-driver`, R-17); the preview stays called (BR-08) and a refused preview leaves «—».
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { addDaysIso, todayIso } from '@/features/field-work/format';
import { workPlanSchema } from '@/features/field-work/schemas';
import { db } from '@/mocks/db';
import { EMPLOYEES, staffNameOf, TASK_TYPES } from '@/mocks/fieldWork';
import { issueSession } from '@/mocks/session';
import type { ApiSchemas } from '@/shared/api/contract';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDate } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { slowDoubleClick } from './requests';
import { server } from './server';
import { BASE_TERMS } from './terms';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const plain = (text: string) => text.replace(/\s+/g, ' ');

type Body = Record<string, unknown> & { entries: Record<string, unknown>[] };
type Row = ApiSchemas['WorkEntryResponseDTO'];
type Plan = ApiSchemas['WorkPlanResponseDTO'];

/** openapi `CreateWorkPlanRequestDTO` and `PlanEntryDTO` keys. */
const PLAN_KEYS = [
  'clientUuid',
  'farmId',
  'businessDate',
  'workers',
  'staffIds',
  'responsibleId',
  'payMode',
  'pieceRates',
  'dayOverReason',
  'entries',
];
const ENTRY_KEYS = [
  'parcelId',
  'taskTypeId',
  'planText',
  'varietyId',
  'varietyIds',
  'rowRanges',
  'machineId',
  'implementId',
  'driverId',
];
const HEMYELI = 'wc-f1-hemyeli';

/** Every plan body POSTed from now to the end of the test. */
function planBodies() {
  const seen: Body[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === 'POST' && new URL(request.url).pathname === '/v1/work-entries') {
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

/** The plan POST answered by `answer` (a refusal or a stubbed 201); the mock is not reached. */
const answerPlan = (answer: (body: Body) => Response | Promise<Response>) =>
  server.use(
    http.post(`${v1}/work-entries`, async ({ request }) => answer((await request.json()) as Body)),
  );
const refusal = (rule: string, details: Record<string, unknown>, status = 422) =>
  HttpResponse.json(
    { error: { code: 'VALIDATION', message: rule, requestId: 'r', rule, details } },
    { status },
  );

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
      data?: Plan;
      error?: { rule?: string; details?: Record<string, unknown> };
    },
  };
}
/** A plan for tomorrow (outside the attendance gate): one monthly employee, Ot biçini on K-1. */
const directPlan = (patch: Record<string, unknown> = {}) => ({
  clientUuid: crypto.randomUUID(),
  farmId: 'f1',
  businessDate: addDaysIso(todayIso(), 1),
  payMode: 'DAILY',
  workers: [],
  staffIds: ['emp-f1-1'],
  entries: [{ parcelId: 'f1k1', taskTypeId: 'tt-f1-mow' }],
  ...patch,
});

const attendanceOf = (
  day: string,
  crews: { categoryId: string; count: number }[],
  staffIds: string[] = [],
) => ({
  id: `att-f1-${day}`,
  farmId: 'f1',
  day,
  staffIds,
  crews: crews.map((crew) => ({ ...crew, gender: 'MALE' as const })),
  names: {},
  note: null,
  status: 'CONFIRMED' as const,
  updatedByName: 'Elçin Şəfa',
  updatedAt: `${day}T08:00:00.000Z`,
  approvedByName: null,
  approvedAt: null,
});
/** A pending plan of today with 2 heads of Həmyəlidən gələnlər (the day's other plans for the day-over). */
function planTodayWithTwo() {
  const seed = db.workEntries.find((entry) => entry.farmId === 'f1' && entry.crew.length > 0)!;
  db.workEntries.push({
    ...seed,
    id: 'we-day-over',
    planId: 'wp-day-over',
    docNo: 'Sİ-990',
    businessDate: todayIso(),
    status: 'PENDING',
    crew: [{ categoryId: HEMYELI, headcount: 2, gender: 'MALE', rate: 2500, total: 5000 }],
    staffIds: [],
  });
}
const previewRefused = () =>
  server.use(
    http.post(`${v1}/work-entries/preview`, () =>
      HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Cannot POST', requestId: 'r' } },
        { status: 404 },
      ),
    ),
  );

/** Search picker: focus opens the list, a click on the option picks. */
async function pick(
  user: ReturnType<typeof renderApp>['user'],
  combobox: HTMLElement,
  option: string | RegExp | number,
) {
  await user.click(combobox);
  const list = combobox.parentElement!;
  const choice =
    typeof option === 'number'
      ? (await within(list).findAllByRole('option'))[option]!
      : await within(list).findByRole('option', { name: option });
  await user.click(choice);
}

async function openPlan(email = 'sahib@shoomla.az') {
  signInAs(email);
  const app = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  await app.user.click(await screen.findByRole('button', { name: t('fieldWork.add') }));
  const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
  const tasks = () => within(drawer).getAllByRole('combobox', { name: t('fieldWork.plan.task') });
  const parcels = () =>
    within(drawer).getAllByRole('combobox', { name: t('fieldWork.plan.parcel', BASE_TERMS) });
  const save = () =>
    app.user.click(within(drawer).getByRole('button', { name: t('common.actions.save') }));
  return { ...app, drawer, tasks, parcels, save };
}
type Opened = Awaited<ReturnType<typeof openPlan>>;
const closed = () =>
  waitFor(() =>
    expect(screen.queryByRole('dialog', { name: t('fieldWork.plan.title') })).toBeNull(),
  );

async function addLine(app: Opened, parcel: number, task: string) {
  await app.user.click(
    within(app.drawer).getByRole('button', { name: t('fieldWork.plan.addParcel', BASE_TERMS) }),
  );
  await pick(app.user, app.parcels().at(-1)!, parcel);
  await pick(app.user, app.tasks().at(-1)!, task);
}

/** Ticks the line's varieties by their names. */
async function chooseVarieties(app: Opened, names: RegExp[]) {
  await app.user.click(
    within(app.drawer).getByRole('button', {
      name: t('fieldWork.plan.varieties', { list: t('fieldWork.plan.allVarieties') }),
    }),
  );
  for (const name of names) {
    await app.user.click(within(app.drawer).getByRole('button', { name }));
  }
}

const keysOk = (body: Body) => {
  expect(Object.keys(body).every((key) => PLAN_KEYS.includes(key))).toBe(true);
  for (const entry of body.entries) {
    expect(Object.keys(entry).every((key) => ENTRY_KEYS.includes(key))).toBe(true);
  }
};

const TASK_NAME = (id: string) => TASK_TYPES.find((item) => item.id === id)?.name ?? '';
const rowDto = (patch: Partial<Row> = {}): Row => ({
  farmId: 'f1',
  imported: false,
  importedCrew: null,
  id: 'we-dto-1',
  planId: 'wp-dto-1',
  docNo: 'Sİ-601',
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
  wageShare: 5_000,
  machineId: null,
  implementId: null,
  driverId: null,
  machineHoursMilli: null,
  waterHoursMilli: null,
  waterLakeId: null,
  payMode: 'DAILY',
  responsible: { kind: 'USER', id: 'u-owner' },
  pieceUnit: null,
  pieceQtyMilli: null,
  pieceQtyCalcMilli: null,
  pieceEstimated: null,
  pieceRows: null,
  pieceRowsDiff: null,
  pieceSplit: null,
  pieceSplitDiff: null,
  ...patch,
});
/** A `WorkPlanResponseDTO` exactly as the backend sends it. */
const planDto = (entries: Row[], patch: Partial<Plan> = {}): Plan => ({
  id: 'wp-dto-1',
  farmId: 'f1',
  businessDate: todayIso(),
  wageTotal: 10_000,
  payMode: 'DAILY',
  responsible: { kind: 'USER', id: 'u-owner' },
  dayOver: null,
  workers: [
    {
      lineNo: 1,
      categoryId: HEMYELI,
      employeeId: null,
      headcount: 4,
      gender: 'MALE',
      rate: 2_500,
    },
  ],
  entries,
  reiWarnings: [],
  ...patch,
});

test('G2-1: the body keys are the openapi set; a retry after a lost answer sends the same clientUuid; one plan', async () => {
  const bodies = planBodies();
  const app = await openPlan();
  await pick(app.user, app.tasks()[0]!, 'Budama');
  // The first answer is lost on the way back (a network error): nothing reached the mock.
  server.use(http.post(`${v1}/work-entries`, () => HttpResponse.error(), { once: true }));
  await app.save();
  await waitFor(() => expect(bodies).toHaveLength(1));
  await app.save();
  await closed();
  await waitFor(() => expect(bodies).toHaveLength(2));
  for (const body of bodies) keysOk(body);
  expect(bodies[1]!.clientUuid).toBe(bodies[0]!.clientUuid);
  expect(bodies[0]).toMatchObject({
    farmId: 'f1',
    businessDate: todayIso(),
    payMode: 'DAILY',
    workers: [{ categoryId: HEMYELI, headcount: 4, gender: 'MALE' }],
    entries: [{ parcelId: 'f1k1', taskTypeId: 'tt-f1-prune' }],
  });
  // The mock: the same clientUuid again answers the plan it made, nothing new is written.
  const body = directPlan();
  const first = await post('/work-entries', body);
  const count = db.workEntries.length;
  const again = await post('/work-entries', body);
  expect(first.status).toBe(201);
  expect(again.json.data?.id).toBe(first.json.data?.id);
  expect(db.workEntries).toHaveLength(count);
});

test('G2-2, G2-3: one variety → varietyId, two → varietyIds and no rows, none → neither; rows typed or left out; no empty planText', async () => {
  const bodies = planBodies();
  const one = await openPlan();
  await pick(one.user, one.tasks()[0]!, 'Budama');
  await chooseVarieties(one, [/^Golden/]);
  await one.user.type(
    within(one.drawer).getByRole('textbox', { name: t('fieldWork.plan.rows', BASE_TERMS) }),
    '5-12',
  );
  await one.user.type(within(one.drawer).getByLabelText(t('fieldWork.plan.planText')), 'Tam sahə');
  await one.save();
  await closed();
  await waitFor(() => expect(bodies).toHaveLength(1));
  expect(bodies[0]!.entries[0]).toEqual({
    parcelId: 'f1k1',
    taskTypeId: 'tt-f1-prune',
    varietyId: 'var-f1-golden',
    rowRanges: [{ fromRow: 5, toRow: 12 }],
    planText: 'Tam sahə',
  });

  await one.user.click(await screen.findByRole('button', { name: t('fieldWork.add') }));
  const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
  const two = { ...one, drawer };
  await pick(
    two.user,
    within(drawer).getAllByRole('combobox', { name: t('fieldWork.plan.task') })[0]!,
    'Budama',
  );
  await chooseVarieties(two, [/^Golden/, /^Fuji/]);
  await two.user.click(within(drawer).getByRole('button', { name: t('common.actions.save') }));
  await closed();
  await waitFor(() => expect(bodies).toHaveLength(2));
  // Several varieties cover all their rows (P:5240): no rows, no empty plan text.
  expect(bodies[1]!.entries[0]).toEqual({
    parcelId: 'f1k1',
    taskTypeId: 'tt-f1-prune',
    varietyIds: ['var-f1-golden', 'var-f1-fuji'],
  });

  await one.user.click(await screen.findByRole('button', { name: t('fieldWork.add') }));
  const third = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
  await pick(
    one.user,
    within(third).getAllByRole('combobox', { name: t('fieldWork.plan.task') })[0]!,
    'Budama',
  );
  await one.user.click(within(third).getByRole('button', { name: t('common.actions.save') }));
  await closed();
  await waitFor(() => expect(bodies).toHaveLength(3));
  expect(bodies[2]!.entries[0]).toEqual({ parcelId: 'f1k1', taskTypeId: 'tt-f1-prune' });
  for (const body of bodies) keysOk(body);
  // The mock follows the backend DTO: `rowRanges: null` and a single id in `varietyIds` are refused.
  for (const entry of [
    { parcelId: 'f1k1', taskTypeId: 'tt-f1-mow', rowRanges: null },
    { parcelId: 'f1k1', taskTypeId: 'tt-f1-mow', varietyIds: ['var-f1-golden'] },
  ]) {
    expect((await post('/work-entries', directPlan({ entries: [entry] }))).status).toBe(422);
  }
});

test('G2-4: Sahib piece plan: rateE4 3000 per tree and 350 per row (0,035 ₼ kept to four decimals), payMode PIECE', async () => {
  const bodies = planBodies();
  const app = await openPlan();
  await app.user.click(
    within(app.drawer).getByRole('button', { name: t('fieldWork.plan.payPiece') }),
  );
  await pick(app.user, app.tasks()[0]!, 'Budama');
  await addLine(app, 1, 'Ot biçini');
  await app.user.type(
    within(app.drawer).getByRole('textbox', {
      name: t('fieldWork.plan.pieceRate', { task: 'Budama' }),
    }),
    '0,30',
  );
  await app.user.selectOptions(
    within(app.drawer).getByRole('combobox', {
      name: t('fieldWork.plan.pieceUnit', { task: 'Budama' }),
    }),
    'TREE',
  );
  await app.user.type(
    within(app.drawer).getByRole('textbox', {
      name: t('fieldWork.plan.pieceRate', { task: 'Ot biçini' }),
    }),
    '0,035',
  );
  await app.save();
  await closed();
  await waitFor(() => expect(bodies).toHaveLength(1));
  keysOk(bodies[0]!);
  expect(bodies[0]).toMatchObject({
    payMode: 'PIECE',
    pieceRates: [
      { taskTypeId: 'tt-f1-prune', rateE4: 3000, unit: 'TREE' },
      { taskTypeId: 'tt-f1-mow', rateE4: 350, unit: 'TASK' },
    ],
  });
  // The piece crew carries no day rate.
  expect((bodies[0]!.workers as Record<string, unknown>[])[0]).not.toHaveProperty('rate');
  // The remembered rate keeps its four decimals: 350 = 0,035 ₼ prefills «0,035», not a rounded «0,04».
  expect(db.taskPieceRates.get('tt-f1-mow')).toMatchObject({ rate: 3.5, unit: 'WORK' });
  // The journal reads the rate back with its four decimals too (pieceRateE4 350), never «0,04».
  const mowed = db.workEntries.at(-1)!;
  expect(mowed.taskTypeId).toBe('tt-f1-mow');
  await waitFor(() =>
    expect(
      within(screen.getByText(mowed.docNo).closest('tr')!).getByText('0,035 ₼/cərgə'),
    ).toBeInTheDocument(),
  );
  await app.user.click(await screen.findByRole('button', { name: t('fieldWork.add') }));
  const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
  await app.user.click(within(drawer).getByRole('button', { name: t('fieldWork.plan.payPiece') }));
  await pick(
    app.user,
    within(drawer).getAllByRole('combobox', { name: t('fieldWork.plan.task') })[0]!,
    'Ot biçini',
  );
  expect(
    within(drawer).getByRole('textbox', {
      name: t('fieldWork.plan.pieceRate', { task: 'Ot biçini' }),
    }),
  ).toHaveValue('0,035');
});

test('G2-5: the Operator: no «İşə görə», no workers[].rate; a 422 3.6.4-rate shows the rate text', async () => {
  const bodies = planBodies();
  const app = await openPlan('operator@shoomla.az');
  expect(
    within(app.drawer).getByRole('button', { name: t('fieldWork.plan.payPiece') }),
  ).toBeDisabled();
  expect(within(app.drawer).queryByLabelText(t('fieldWork.plan.rate'))).toBeNull();
  await pick(app.user, app.tasks()[0]!, 'Budama');
  answerPlan(() => refusal('3.6.4-rate', { field: 'workers[0].rate' }));
  await app.save();
  expect(await within(app.drawer).findByText(t('fieldWork.plan.errors.rate'))).toBeInTheDocument();
  await waitFor(() => expect(bodies).toHaveLength(1));
  keysOk(bodies[0]!);
  expect((bodies[0]!.workers as Record<string, unknown>[])[0]).not.toHaveProperty('rate');
  expect(bodies[0]).toMatchObject({ payMode: 'DAILY' });
  expect(bodies[0]).not.toHaveProperty('pieceRates');
});

test('G2-6: the 201 WorkPlanResponseDTO: two entries → «2 iş qeydi yaradıldı», one → «İş qeydi yaradıldı — Sİ-n»; the journal reads again', async () => {
  const reads: string[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === 'GET' && new URL(request.url).pathname === '/v1/work-entries')
      reads.push(request.url);
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  answerPlan(() =>
    HttpResponse.json(
      {
        data: planDto([
          rowDto(),
          rowDto({ id: 'we-dto-2', docNo: 'Sİ-602', parcelId: 'f1k2', parcelNo: 2 }),
        ]),
      },
      { status: 201 },
    ),
  );
  const app = await openPlan();
  await pick(app.user, app.tasks()[0]!, 'Budama');
  await addLine(app, 1, 'Budama');
  const before = reads.length;
  await app.save();
  expect(await screen.findByText('2 iş qeydi yaradıldı')).toBeInTheDocument();
  await closed();
  await waitFor(() => expect(reads.length).toBeGreaterThan(before));

  answerPlan(() => HttpResponse.json({ data: planDto([rowDto()]) }, { status: 201 }));
  await app.user.click(await screen.findByRole('button', { name: t('fieldWork.add') }));
  const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
  await pick(
    app.user,
    within(drawer).getAllByRole('combobox', { name: t('fieldWork.plan.task') })[0]!,
    'Budama',
  );
  await app.user.click(within(drawer).getByRole('button', { name: t('common.actions.save') }));
  expect(await screen.findByText('İş qeydi yaradıldı — Sİ-601')).toBeInTheDocument();
});

test('G2-7: reiWarnings on the answer → a warning toast naming the kvartal and the safe day; the plan stays saved', async () => {
  const safe = addDaysIso(todayIso(), 3);
  answerPlan(() =>
    HttpResponse.json(
      {
        data: planDto([rowDto()], {
          reiWarnings: [
            {
              kind: 'MACHINE',
              safeOn: safe,
              items: [{ materialId: 'mat-1', appliedOn: todayIso(), safeOn: safe }],
              workEntryId: 'we-dto-1',
            },
          ],
        }),
      },
      { status: 201 },
    ),
  );
  const app = await openPlan();
  await pick(app.user, app.tasks()[0]!, 'Budama');
  const parcel = (app.parcels()[0] as HTMLInputElement).value;
  await app.save();
  await closed();
  const item = t('fieldWork.reEntry.savedItem', {
    parcel,
    task: 'Budama',
    kind: t('fieldWork.reEntry.detailKind.MACHINE'),
    safe: formatDate(safe),
  });
  expect(
    await screen.findByText(plain(t('fieldWork.reEntry.savedBanner', { items: item }))),
  ).toBeInTheDocument();
  expect(screen.getByText('İş qeydi yaradıldı — Sİ-601')).toBeInTheDocument();
});

test('G2-8 (Q537 a): no fertigation tick on a water line, the legacy task not offered, no body carries `fertigation`', async () => {
  const bodies = planBodies();
  const app = await openPlan();
  await app.user.click(app.tasks()[0]!);
  const options = (await within(app.tasks()[0]!.parentElement!).findAllByRole('option')).map(
    (option) => option.textContent,
  );
  expect(options).toContain('Fertiqasiya');
  expect(options).not.toContain('Fertiqasiya (suvarma+dərman)');
  // FX3b (B C4, P:13968): the base «Suvarma» is not planned; «Fertiqasiya» is the water line here.
  expect(options).not.toContain('Suvarma');
  await app.user.click(
    await within(app.tasks()[0]!.parentElement!).findByRole('option', { name: 'Fertiqasiya' }),
  );
  expect(within(app.drawer).queryByRole('checkbox')).toBeNull();
  expect(within(app.drawer).queryByText(/fertiqasiya\)/)).toBeNull();
  await app.save();
  await closed();
  await waitFor(() => expect(bodies).toHaveLength(1));
  expect(bodies[0]!.entries[0]).not.toHaveProperty('fertigation');
  // The backend refuses a nested key it does not declare (forbidNonWhitelisted): the mock too.
  const refused = await post(
    '/work-entries',
    directPlan({
      entries: [{ parcelId: 'f1k1', taskTypeId: 'tt-f1-fertigation', fertigation: true }],
    }),
  );
  expect(refused.status).toBe(422);
});

test('G2-9: the preview answers 404: it is still sent (BR-08), the figures show «—», the plan saves', async () => {
  const previews: string[] = [];
  const on = ({ request }: { request: Request }) => {
    if (new URL(request.url).pathname === '/v1/work-entries/preview') previews.push(request.url);
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  previewRefused();
  const app = await openPlan();
  await waitFor(() => expect(previews.length).toBeGreaterThan(0));
  expect(
    await within(app.drawer).findByText(t('fieldWork.plan.wageFooter', { heads: '—' })),
  ).toBeInTheDocument();
  await pick(app.user, app.tasks()[0]!, 'Budama');
  await app.save();
  await closed();
});

test('G2-10: no attendance for today on a farm that keeps it → 3.6.5-N2 businessDate → the «no record» text', async () => {
  db.attendanceDays = [
    attendanceOf(addDaysIso(todayIso(), -1), [{ categoryId: HEMYELI, count: 9 }]),
  ];
  const direct = await post('/work-entries', directPlan({ businessDate: todayIso() }));
  expect(direct.json.error).toMatchObject({ rule: '3.6.5-N2', details: { field: 'businessDate' } });
  const app = await openPlan();
  await pick(app.user, app.tasks()[0]!, 'Budama');
  await app.save();
  expect(
    await screen.findByText(
      plain(t('fieldWork.plan.n2.noRecord', { day: formatDate(todayIso()) })),
    ),
  ).toBeInTheDocument();
});

test('G2-11: more heads than came → the «over» text with the category; a monthly person not in the day → the «staff» text', async () => {
  db.attendanceDays = [attendanceOf(todayIso(), [{ categoryId: HEMYELI, count: 4 }], ['emp-f1-1'])];
  const over = await post(
    '/work-entries',
    directPlan({
      businessDate: todayIso(),
      staffIds: [],
      workers: [{ categoryId: HEMYELI, headcount: 6, gender: 'MALE' }],
    }),
  );
  expect(over.json.error).toEqual(
    expect.objectContaining({
      rule: '3.6.5-N2',
      details: { field: 'workers', categoryId: HEMYELI, planned: 6, came: 4 },
    }),
  );
  const staff = await post(
    '/work-entries',
    directPlan({ businessDate: todayIso(), staffIds: ['emp-f1-1', 'emp-f1-2'] }),
  );
  expect(staff.json.error).toMatchObject({ rule: '3.6.5-N2', details: { field: 'staffIds[1]' } });

  const app = await openPlan();
  await pick(app.user, app.tasks()[0]!, 'Budama');
  const heads = within(app.drawer).getByLabelText(t('fieldWork.plan.headcount'));
  await app.user.clear(heads);
  await app.user.type(heads, '6');
  await app.save();
  expect(
    await screen.findByText(
      plain(
        t('fieldWork.plan.n2.over', {
          category: 'Həmyəlidən gələnlər',
          need: 6,
          came: 4,
          day: formatDate(todayIso()),
        }),
      ),
    ),
  ).toBeInTheDocument();

  // The staff case names the person the field points at.
  await app.user.click(
    within(app.drawer).getByRole('button', { name: t('fieldWork.monthlyPaid') }),
  );
  await app.user.click(
    within(app.drawer).getByRole('button', { name: t('fieldWork.plan.pickNames') }),
  );
  await app.user.click(within(app.drawer).getByRole('button', { name: staffNameOf('emp-f1-1')! }));
  await app.user.click(within(app.drawer).getByRole('button', { name: staffNameOf('emp-f1-2')! }));
  answerPlan(() => refusal('3.6.5-N2', { field: 'staffIds[1]' }));
  await app.save();
  expect(
    await screen.findByText(
      plain(
        t('fieldWork.plan.n2.staff', {
          name: staffNameOf('emp-f1-2'),
          day: formatDate(todayIso()),
        }),
      ),
    ),
  ).toBeInTheDocument();
});

test('G2-12: the day passes who came → 3.6.5-day-over items: the box with the figures and the reason; saved with the reason', async () => {
  db.attendanceDays = [attendanceOf(todayIso(), [{ categoryId: HEMYELI, count: 5 }])];
  planTodayWithTwo();
  previewRefused();
  const direct = await post(
    '/work-entries',
    directPlan({
      businessDate: todayIso(),
      staffIds: [],
      workers: [{ categoryId: HEMYELI, headcount: 4, gender: 'MALE' }],
    }),
  );
  expect(direct.json.error).toEqual(
    expect.objectContaining({
      rule: '3.6.5-day-over',
      details: {
        field: 'dayOverReason',
        items: [{ categoryId: HEMYELI, used: 2, need: 4, came: 5 }],
      },
    }),
  );
  const bodies = planBodies();
  const app = await openPlan();
  await pick(app.user, app.tasks()[0]!, 'Budama');
  expect(within(app.drawer).queryByText(t('fieldWork.plan.dayOver.title'))).toBeNull();
  await app.save();
  const item = { category: 'Həmyəlidən gələnlər', used: 2, need: 4, came: 5 };
  expect(
    await screen.findByText(
      plain(t('fieldWork.plan.n2.dayOverItem', { ...item, day: formatDate(todayIso()) })),
    ),
  ).toBeInTheDocument();
  expect(within(app.drawer).getByText(t('fieldWork.plan.dayOver.title'))).toBeInTheDocument();
  expect(
    within(app.drawer).getByText(plain(t('fieldWork.plan.dayOver.item', item))),
  ).toBeInTheDocument();
  await app.user.type(
    within(app.drawer).getByRole('textbox', { name: t('fieldWork.plan.dayOver.title') }),
    'günorta keçdi',
  );
  await app.save();
  await closed();
  expect(bodies.at(-1)).toMatchObject({ dayOverReason: 'günorta keçdi' });
  expect(db.workEntries.at(-1)).toMatchObject({ dayOverReason: 'günorta keçdi' });
  // The 201 answer keeps the day-over with its figures.
  db.attendanceDays = [attendanceOf(todayIso(), [{ categoryId: HEMYELI, count: 5 }])];
  const saved = await post(
    '/work-entries',
    directPlan({
      businessDate: todayIso(),
      staffIds: [],
      workers: [{ categoryId: HEMYELI, headcount: 1, gender: 'MALE' }],
      dayOverReason: 'iki növbə',
    }),
  );
  expect(saved.status).toBe(201);
  expect(saved.json.data?.dayOver).toEqual({
    reason: 'iki növbə',
    items: [{ categoryId: HEMYELI, used: 6, need: 1, came: 5 }],
  });
});

test('G2-13: a reason of 3 letters → 3.6.5-day-over {min 5, max 200} → the error under the reason', async () => {
  db.attendanceDays = [attendanceOf(todayIso(), [{ categoryId: HEMYELI, count: 5 }])];
  planTodayWithTwo();
  const app = await openPlan();
  await pick(app.user, app.tasks()[0]!, 'Budama');
  const reason = await within(app.drawer).findByRole('textbox', {
    name: t('fieldWork.plan.dayOver.title'),
  });
  await app.user.type(reason, 'abc');
  await app.save();
  expect(
    await within(app.drawer).findByText(t('fieldWork.plan.dayOver.length', { min: 5, max: 200 })),
  ).toBeInTheDocument();
  expect(screen.getByRole('dialog', { name: t('fieldWork.plan.title') })).toBeInTheDocument();
});

test('G2-14: 3.6.5-piece-rate by field and 3.6.5-crew on a piece plan → the piece texts', async () => {
  // The mock: an observation, a missing rate, a day plan with rates.
  const observation = await post(
    '/work-entries',
    directPlan({
      payMode: 'PIECE',
      staffIds: [],
      workers: [{ categoryId: HEMYELI, headcount: 2 }],
      pieceRates: [{ taskTypeId: 'tt-f1-scout', rateE4: 3000 }],
      entries: [{ parcelId: 'f1k1', taskTypeId: 'tt-f1-scout' }],
    }),
  );
  expect(observation.json.error).toMatchObject({
    rule: '3.6.5-piece-rate',
    details: { field: 'entries[0].taskTypeId' },
  });
  const missing = await post(
    '/work-entries',
    directPlan({
      payMode: 'PIECE',
      staffIds: [],
      workers: [{ categoryId: HEMYELI, headcount: 2 }],
    }),
  );
  expect(missing.json.error).toMatchObject({
    rule: '3.6.5-piece-rate',
    details: { field: 'pieceRates' },
  });
  const daily = await post(
    '/work-entries',
    directPlan({ pieceRates: [{ taskTypeId: 'tt-f1-mow', rateE4: 3000 }] }),
  );
  expect(daily.json.error).toMatchObject({
    rule: '3.6.5-piece-rate',
    details: { field: 'pieceRates' },
  });

  const app = await openPlan();
  await app.user.click(
    within(app.drawer).getByRole('button', { name: t('fieldWork.plan.payPiece') }),
  );
  await pick(app.user, app.tasks()[0]!, 'Budama');
  await app.user.type(
    within(app.drawer).getByRole('textbox', {
      name: t('fieldWork.plan.pieceRate', { task: 'Budama' }),
    }),
    '0,3',
  );
  const answers = [
    refusal('3.6.5-piece-rate', { field: 'pieceRates' }),
    refusal('3.6.5-piece-rate', { field: 'entries[0].taskTypeId' }),
    refusal('3.6.5-crew', { field: 'workers' }),
  ];
  answerPlan(() => answers.shift()!);
  await app.save();
  expect(
    await within(app.drawer).findByText(t('fieldWork.plan.errors.pieceRate')),
  ).toBeInTheDocument();
  await app.save();
  await waitFor(() => expect(answers).toHaveLength(1));
  expect(within(app.drawer).getByText(t('fieldWork.plan.errors.pieceRate'))).toBeInTheDocument();
  await app.save();
  expect(
    await within(app.drawer).findByText(t('fieldWork.plan.errors.pieceMonthly')),
  ).toBeInTheDocument();
});

test('G2-15: the responsible person switched off meanwhile → 3.6.5-responsible → the field error', async () => {
  const person = EMPLOYEES.find((item) => item.id === 'emp-f1-1')!;
  const app = await openPlan();
  await pick(app.user, app.tasks()[0]!, 'Budama');
  await app.user.selectOptions(
    within(app.drawer).getByLabelText(t('fieldWork.plan.responsible'), { exact: false }),
    'emp-f1-1',
  );
  person.active = false;
  onTestFinished(() => {
    person.active = true;
  });
  await app.save();
  expect(
    await within(app.drawer).findByText(t('fieldWork.plan.errors.responsible')),
  ).toBeInTheDocument();
  const direct = await post('/work-entries', directPlan({ responsibleId: 'emp-f1-1' }));
  expect(direct.json.error).toMatchObject({
    rule: '3.6.5-responsible',
    details: { field: 'responsibleId' },
  });
});

test("G2-16: R-17 → the date error; 3.6.5-rows / 3.6.5-variety on entries[i] → that line's error", async () => {
  const rows = await post(
    '/work-entries',
    directPlan({
      entries: [
        { parcelId: 'f1k1', taskTypeId: 'tt-f1-mow', rowRanges: [{ fromRow: 80, toRow: 90 }] },
      ],
    }),
  );
  expect(rows.json.error).toMatchObject({
    rule: '3.6.5-rows',
    details: { field: 'entries[0].rowRanges' },
  });
  const variety = await post(
    '/work-entries',
    directPlan({
      entries: [{ parcelId: 'f1k1', taskTypeId: 'tt-f1-mow', varietyId: 'var-f1-gala' }],
    }),
  );
  expect(variety.json.error).toMatchObject({
    rule: '3.6.5-variety',
    details: { field: 'entries[0].varietyId' },
  });
  const harvest = await post(
    '/work-entries',
    directPlan({
      businessDate: '2010-05-01',
      entries: [{ parcelId: 'f1k1', taskTypeId: 'tt-f1-harvest' }],
    }),
  );
  expect(harvest.json.error).toMatchObject({
    rule: 'R-17',
    details: { field: 'entries[0].parcelId' },
  });

  const app = await openPlan();
  await pick(app.user, app.tasks()[0]!, 'Budama');
  const answers = [
    refusal('R-17', { field: 'entries[0].parcelId' }),
    refusal('3.6.5-rows', { field: 'entries[0].rowRanges' }),
    refusal('3.6.5-variety', { field: 'entries[0].varietyIds[1]' }),
  ];
  answerPlan(() => answers.shift()!);
  await app.save();
  expect(
    await within(app.drawer).findByText(
      t('fieldWork.plan.errors.harvestBeforePlanting', BASE_TERMS),
    ),
  ).toBeInTheDocument();
  await app.save();
  expect(
    await within(app.drawer).findByText(t('fieldWork.plan.errors.rows', BASE_TERMS)),
  ).toBeInTheDocument();
  await app.save();
  expect(
    await within(app.drawer).findByText(t('fieldWork.plan.errors.varieties', BASE_TERMS)),
  ).toBeInTheDocument();
});

test('G2-17: machine, implement and driver on every line; 3.12.5-implement and 3.6.5-driver refusals', async () => {
  const noMachine = await post(
    '/work-entries',
    directPlan({
      entries: [{ parcelId: 'f1k1', taskTypeId: 'tt-f1-mow', implementId: 'mc-f1-sprayer' }],
    }),
  );
  expect(noMachine.json.error).toMatchObject({
    rule: '3.12.5-implement',
    details: { field: 'entries[0].implementId' },
  });
  const driverInStaff = await post(
    '/work-entries',
    directPlan({
      staffIds: ['emp-f1-3'],
      entries: [
        {
          parcelId: 'f1k1',
          taskTypeId: 'tt-f1-mow',
          machineId: 'mc-f1-mtz82',
          driverId: 'emp-f1-3',
        },
      ],
    }),
  );
  expect(driverInStaff.json.error).toMatchObject({
    rule: '3.6.5-driver',
    details: { field: 'entries[0].driverId' },
  });

  const bodies = planBodies();
  const app = await openPlan();
  await app.user.selectOptions(
    await within(app.drawer).findByLabelText(t('fieldWork.machine.machine'), { exact: false }),
    'mc-f1-mtz82',
  );
  await app.user.selectOptions(
    within(app.drawer).getByLabelText(t('fieldWork.machine.implement'), { exact: false }),
    'mc-f1-sprayer',
  );
  await app.user.selectOptions(
    within(app.drawer).getByLabelText(t('fieldWork.machine.driver'), { exact: false }),
    'emp-f1-3',
  );
  await pick(app.user, app.tasks()[0]!, 'Ot biçini');
  await addLine(app, 1, 'Ot biçini');
  answerPlan(() => refusal('3.6.5-driver', { field: 'entries[1].driverId' }));
  await app.save();
  expect(
    await within(app.drawer).findByText(t('fieldWork.plan.errors.driverInStaff')),
  ).toBeInTheDocument();
  await waitFor(() => expect(bodies).toHaveLength(1));
  keysOk(bodies[0]!);
  for (const entry of bodies[0]!.entries) {
    expect(entry).toMatchObject({
      machineId: 'mc-f1-mtz82',
      implementId: 'mc-f1-sprayer',
      driverId: 'emp-f1-3',
    });
  }
});

test('G2-18: «Yadda saxla» double click sends one POST', async () => {
  const bodies = planBodies();
  const app = await openPlan();
  await pick(app.user, app.tasks()[0]!, 'Budama');
  await slowDoubleClick(within(app.drawer).getByRole('button', { name: t('common.actions.save') }));
  await closed();
  await waitFor(() => expect(bodies).toHaveLength(1));
  expect(bodies).toHaveLength(1);
});

test('a plan answer without `wageTotal` (a role without the money right, work-plan.converter.ts:35) parses as null', () => {
  const { wageTotal: _hidden, ...plan } = planDto([rowDto()]);
  expect(workPlanSchema.parse(plan).wageTotal).toBeNull();
});
