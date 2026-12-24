import { HttpResponse } from 'msw';
import { http } from '../journal';
import type { Role } from '@/features/auth';
import { todayIso } from '@/features/plantings';
import { env } from '@/shared/config/env';
import { nameKey } from '@/shared/lib/nameKeys';
import { similarKey } from '@/shared/lib/nameKeys';
import { logAudit } from '../audit';
import { db } from '../db';
import { entryFuel, takenOf } from '../fuel';
import { EMPLOYEES } from '../fieldWork';
import { FINANCE_CATEGORIES } from '../finance';
import { PRODUCTS } from '../fixtures';
import {
  addMachineType,
  MACHINE_SERVICES,
  MACHINES,
  machineTypesOf,
  type MachineRecord,
  type MachineServiceRecord,
} from '../machinery';
import { apiError, ok, paged } from '../respond';
import { accountFromRequest, askedFarmId, guard, holdsFarm } from '../session';

// «Texnika» reads of the mock backend (TX1), as backend `src/modules/machinery/` answers them: the register list with
// its figures (machine.controller.ts:36-48, machine-figures.dto.ts), the option list and the machine types (moved here
// from handlers/fieldWork.ts and handlers/materials.ts, AN-176 closed). Writes come with TX4 / TX5.

const v1 = `${env.apiBaseUrl}/v1`;
/** MACHINERY READ (rbac-matrix.ts:145-383): Owner, Manager, Accountant, Viewer; the Agronomist and the Operator 403. */
const LIST_READERS: readonly Role[] = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'VIEWER'];
/** The pickers' reads the field-work screens make (kept as they were before the move). */
const OPTION_READERS: readonly Role[] = [
  'OWNER',
  'MANAGER',
  'ACCOUNTANT',
  'OPERATOR',
  'VIEWER',
  'AGRONOMIST',
];
const CLASSES = ['SELF_PROPELLED', 'IMPLEMENT'];
const DONE = new Set(['COMPLETED', 'PARTIAL']);
const STAMP = '2026-09-01T08:00:00.000Z';

const sum = <T>(rows: readonly T[], of: (row: T) => number) =>
  rows.reduce((total, row) => total + of(row), 0);

/** The mock's local day as an epoch at midnight UTC (the backend's farm day). */
const todayEpoch = () => {
  const now = new Date();
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
};

/** M-12 (probe tx0-backend :34): straight line from July of the buy year by month, never above the price. */
function depreciationOf(machine: MachineRecord) {
  if (machine.buyYear === null) return null;
  const now = new Date();
  const months = (now.getFullYear() - machine.buyYear) * 12 + (now.getMonth() + 1 - 7);
  const yearly = Math.round(machine.buyPrice / machine.lifeYears);
  const accumulated = Math.min(machine.buyPrice, Math.max(0, Math.round((yearly * months) / 12)));
  return { yearly, accumulated, residual: machine.buyPrice - accumulated };
}

/**
 * The expense category's `machineCostClass` as the backend seeds it (registry-seed.constant.ts:134, :142): «Təmir»
 * (REPAIRS) is REPAIR, «Yanacaq» (FUEL) is FUEL, every other category none. The mock's categories keep no class field.
 */
const COST_CLASS: Record<string, 'REPAIR' | 'FUEL'> = { REPAIRS: 'REPAIR', FUEL: 'FUEL' };
const costClassOf = (categoryId: string | null) =>
  COST_CLASS[FINANCE_CATEGORIES.find((row) => row.id === categoryId)?.systemKey ?? ''] ?? null;

/**
 * `MachineFiguresDTO` from the mock's own records (migration 1790384000000-SplitMachineCounters): hours of its
 * completed and partial work rows, its YN- issues at their FIFO value, its confirmed expenses by their category's class
 * (M-10). `runningValue` = fuel + repair + other. The Texnika alerts read it too (AM5).
 */
export function figuresOf(machine: MachineRecord) {
  const self = machine.class === 'SELF_PROPELLED';
  const entries = db.workEntries.filter((entry) => entry.machineId === machine.id);
  const done = entries.filter((entry) => DONE.has(entry.status));
  const usedMilli = self ? sum(done, (entry) => entry.machineHoursMilli ?? 0) : 0;
  const counterMilli = self ? machine.baseHoursMilli + usedMilli : null;
  const fuel = entries.map((entry) => ({ entry, lines: entryFuel(db, entry.id) }));
  // Every YN- issue to the machine, a direct one too (SplitMachineCounters.ts:110-116 `fuel`); L/h only from work rows.
  const lines = db.fuelMoves
    .filter((move) => move.kind === 'ISSUE' && move.machineId === machine.id)
    .map((move) => ({
      litresMilli: move.litresMilli ?? 0,
      value: takenOf(db, move.id).takenValue,
    }));
  const rated = fuel.filter(
    (item) => item.lines.length > 0 && (item.entry.machineHoursMilli ?? 0) > 0,
  );
  const fuelRateLitresMilli = sum(rated, (item) => sum(item.lines, (line) => line.litresMilli));
  const fuelRateHoursMilli = sum(rated, (item) => item.entry.machineHoursMilli ?? 0);
  const fuelPerHourMilli =
    fuelRateHoursMilli > 0 ? Math.round((fuelRateLitresMilli * 1000) / fuelRateHoursMilli) : null;
  const fuelIssueValue = sum(lines, (line) => line.value);
  const expenses = db.financeEvents.filter(
    (event) =>
      event.machineId === machine.id && event.kind === 'EXPENSE' && event.status === 'CONFIRMED',
  );
  const classValue = (costClass: 'REPAIR' | 'FUEL' | null) =>
    sum(
      expenses.filter((event) => costClassOf(event.categoryId) === costClass),
      (event) => event.amount,
    );
  const fuelExpenseValue = classValue('FUEL');
  const repairValue = classValue('REPAIR');
  const otherValue = classValue(null);
  const fuelValue = fuelIssueValue + fuelExpenseValue;
  const inspectionDays =
    machine.inspectionDueOn === null
      ? null
      : Math.round((Date.parse(machine.inspectionDueOn) - todayEpoch()) / 864e5);
  return {
    usedMilli,
    counterMilli,
    serviceDue:
      counterMilli !== null &&
      machine.nextServiceMilli !== null &&
      counterMilli >= machine.nextServiceMilli,
    inspectionDays,
    fuelValue,
    fuelIssueValue,
    fuelExpenseValue,
    fuelMilli: sum(lines, (line) => line.litresMilli),
    fuelRateLitresMilli,
    fuelRateHoursMilli,
    fuelPerHourMilli,
    fuelNormExceeded:
      machine.fuelNormMilli !== null &&
      fuelPerHourMilli !== null &&
      fuelPerHourMilli > machine.fuelNormMilli,
    repairValue,
    otherValue,
    costPerHour:
      usedMilli > 0
        ? Math.round(((fuelValue + repairValue + otherValue) * 1000) / usedMilli)
        : null,
    depreciation: depreciationOf(machine),
    runningValue: fuelValue + repairValue + otherValue,
  };
}

/** `MachineServiceResponseDTO`. */
const serviceItem = (line: MachineServiceRecord) => ({ ...line, correctsId: null });

/** The machine's journal, newest day first, then newest written (machine-service.repo.ts:44-48). */
const servicesOf = (machineId: string) =>
  MACHINE_SERVICES.filter((line) => line.machineId === machineId).sort(
    (a, b) =>
      b.serviceOn.localeCompare(a.serviceOn) ||
      b.createdAt.localeCompare(a.createdAt) ||
      b.id.localeCompare(a.id),
  );

/**
 * A card of the asked farm (`@FarmScoped(query)`): 403 FORBIDDEN_SCOPE without the farm, 404 for a card of any other
 * farm (machine.controller.ts:65-72).
 */
async function machineOf(request: Request, id: string) {
  const denied = await guard(request, LIST_READERS);
  if (denied) return { denied };
  const farmId = askedFarmId(request);
  if (!farmId || !holdsFarm(request, farmId))
    return { denied: apiError(403, 'FORBIDDEN_SCOPE', 'You have no access to this farm') };
  const machine = MACHINES.find((item) => item.id === id && item.farmId === farmId);
  return machine ? { machine } : { denied: apiError(404, 'NOT_FOUND', 'Machine not found') };
}

/**
 * A machine's work history (TX3, machine-history.service.ts): its work rows as tractor (`machineId`) or as
 * implement (`implementId`), CANCELLED out, in the asked period (`from` / `to`, inclusive), newest day first, then the
 * newest doc number; the sum over every filtered row (done = COMPLETED or PARTIAL: their hours and litres; PENDING apart).
 */
function historyOf(request: Request, machine: MachineRecord) {
  const params = new URL(request.url).searchParams;
  const from = params.get('from');
  const to = params.get('to');
  const rows = db.workEntries
    .filter(
      (entry) =>
        (entry.machineId === machine.id || entry.implementId === machine.id) &&
        entry.status !== 'CANCELLED' &&
        (!from || entry.businessDate >= from) &&
        (!to || entry.businessDate <= to),
    )
    .sort(
      (a, b) =>
        b.businessDate.localeCompare(a.businessDate) ||
        b.docNo.localeCompare(a.docNo, undefined, { numeric: true }),
    )
    .map((entry) => ({
      id: entry.id,
      docNo: entry.docNo,
      workDate: entry.businessDate,
      status: entry.status,
      taskTypeId: entry.taskTypeId,
      taskName: entry.taskName,
      parcelId: entry.parcelId,
      parcelNo: entry.parcelNo,
      productName:
        PRODUCTS.find(
          (product) =>
            product.id === db.parcels.find((parcel) => parcel.id === entry.parcelId)?.productId,
        )?.name ?? null,
      driverId: entry.driverId,
      driverName: entry.driverName,
      machineId: entry.machineId,
      machineName: entry.machineName,
      implementId: entry.implementId,
      machineHoursMilli: entry.machineHoursMilli,
      fuelMilli: sum(entryFuel(db, entry.id), (line) => line.litresMilli),
    }));
  const done = rows.filter((row) => DONE.has(row.status));
  return {
    rows,
    sum: {
      doneCount: done.length,
      hoursMilli: sum(done, (row) => row.machineHoursMilli ?? 0),
      fuelMilli: sum(done, (row) => row.fuelMilli),
      pendingCount: rows.length - done.length,
    },
  };
}

/** `MachineResponseDTO` (machine.converter.ts): the card. */
const cardOf = (machine: MachineRecord) => ({
  id: machine.id,
  createdAt: STAMP,
  updatedAt: machine.updatedAt,
  farmId: machine.farmId,
  name: machine.name,
  machineClass: machine.class,
  typeId: machine.typeId,
  model: machine.model,
  buyYear: machine.buyYear,
  buyPrice: machine.buyPrice,
  lifeYears: machine.lifeYears,
  baseHoursMilli: machine.baseHoursMilli,
  nextServiceMilli: machine.nextServiceMilli,
  driverId: machine.driverId,
  fuelNormMilli: machine.fuelNormMilli,
  sprayerTankMilli: machine.sprayerTankMilli,
  inspectionDueOn: machine.inspectionDueOn,
});

/** `MachineListItemResponseDTO`: the card, its type and driver by name, and its figures. */
const listItem = (machine: MachineRecord) => {
  const type = machineTypesOf(machine.farmId).find((item) => item.id === machine.typeId);
  return {
    ...cardOf(machine),
    typeSystemKey: type?.systemKey ?? null,
    typeName: type?.name ?? machine.typeName,
    driverName: EMPLOYEES.find((person) => person.id === machine.driverId)?.name ?? null,
    figures: figuresOf(machine),
  };
};

// Writes (TX4): `POST /v1/machines`, `PATCH /v1/machines/{id}`, `POST /v1/machine-types` as machine.service.ts:115-232
// and machine-type.service.ts:40-90 answer them. MACHINERY CREATE / UPDATE: Owner, Manager (rbac-matrix.ts).
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];
/** MACHINERY_LIMIT (machinery.constant.ts:43-53). */
const LIMIT = {
  nameMax: 120,
  textMax: 200,
  noteMin: 3,
  reasonMin: 3,
  buyYearMin: 1900,
  milliMax: 1_000_000_000_000,
};
/** `CreateMachineServiceRequestDTO` keys (forbidNonWhitelisted: any other is a 422). */
const SERVICE_KEYS = [
  'clientUuid',
  'farmId',
  'serviceOn',
  'atHoursMilli',
  'note',
  'nextServiceMilli',
  'correctsId',
];
/** The fields a card's journal rows carry (machine.service.ts FIELDS). */
const FIELDS = [
  'name',
  'machineClass',
  'typeId',
  'model',
  'buyYear',
  'buyPrice',
  'lifeYears',
  'baseHoursMilli',
  'nextServiceMilli',
  'driverId',
  'fuelNormMilli',
  'sprayerTankMilli',
  'inspectionDueOn',
] as const;
const ENGINE = ['baseHoursMilli', 'nextServiceMilli', 'driverId', 'fuelNormMilli'] as const;
type Body = Record<string, unknown>;

/** The validation pipe's 422 (app.module.ts:51-57): `details: [{field, constraints}]`. */
const invalid = (field: string, constraint: string) =>
  apiError(422, 'VALIDATION', 'Validation failed', {
    details: [{ field, constraints: [constraint] }],
  });
const isInt = (value: unknown, min: number, max: number) =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
const nullable = (value: unknown, check: (value: unknown) => boolean) =>
  value === null || check(value);

/**
 * The DTO checks of the keys present (create-machine-request.dto.ts:15-104, update-machine-request.dto.ts): on a
 * PATCH the nullable fields take `null`; on a create the required keys must be there.
 */
function dtoRefusal(body: Body, isPatch: boolean) {
  const has = (key: string) => key in body;
  const opt = (key: string, check: (value: unknown) => boolean) =>
    !has(key) || (isPatch ? nullable(body[key], check) : check(body[key]));
  const milli = (min: number) => (value: unknown) => isInt(value, min, LIMIT.milliMax);
  const text = (max: number) => (value: unknown) =>
    typeof value === 'string' && value.trim() !== '' && Array.from(value.trim()).length <= max;
  const rules: [string, boolean][] = [
    [
      'name',
      isPatch ? !has('name') || text(LIMIT.nameMax)(body.name) : text(LIMIT.nameMax)(body.name),
    ],
    [
      'machineClass',
      (isPatch && !has('machineClass')) || CLASSES.includes(String(body.machineClass)),
    ],
    ['typeId', (isPatch && !has('typeId')) || typeof body.typeId === 'string'],
    [
      'model',
      !has('model') ||
        body.model === null ||
        (typeof body.model === 'string' && body.model.trim().length <= LIMIT.textMax),
    ],
    ['buyYear', opt('buyYear', (value) => isInt(value, LIMIT.buyYearMin, 9999))],
    ['buyPrice', (isPatch && !has('buyPrice')) || isInt(body.buyPrice, 1, Number.MAX_SAFE_INTEGER)],
    ['lifeYears', opt('lifeYears', (value) => isInt(value, 1, 100))],
    ['baseHoursMilli', !has('baseHoursMilli') || milli(0)(body.baseHoursMilli)],
    ['nextServiceMilli', opt('nextServiceMilli', milli(1))],
    ['driverId', opt('driverId', (value) => typeof value === 'string')],
    ['fuelNormMilli', opt('fuelNormMilli', milli(1))],
    ['sprayerTankMilli', opt('sprayerTankMilli', milli(1))],
    [
      'inspectionDueOn',
      opt(
        'inspectionDueOn',
        (value) =>
          typeof value === 'string' &&
          /^\d{4}-\d{2}-\d{2}$/.test(value) &&
          !Number.isNaN(Date.parse(value)),
      ),
    ],
  ];
  const failed = rules.find(([, passes]) => !passes);
  return failed ? invalid(failed[0], `${failed[0]} is not valid`) : null;
}

/** D-06 (assertEngine): an implement has no hours, service target, driver or fuel norm. */
function engineRefusal(machine: Pick<MachineRecord, 'class' | (typeof ENGINE)[number]>) {
  if (machine.class !== 'IMPLEMENT') return null;
  const fields = ENGINE.filter((field) =>
    field === 'baseHoursMilli' ? machine.baseHoursMilli !== 0 : machine[field] !== null,
  );
  return fields.length > 0
    ? apiError(
        422,
        'VALIDATION',
        'An implement has no engine: no hours, service target, driver or fuel norm',
        {
          rule: '3.12.5-implement',
          details: { fields },
        },
      )
    : null;
}

/** assertBuyYear, assertType, lockDriver (machine.service.ts:383-415): the checks a new value goes through. */
function referenceRefusal(farmId: string, machineClass: string, values: Body) {
  const thisYear = new Date().getFullYear();
  if (typeof values.buyYear === 'number' && values.buyYear > thisYear)
    return apiError(
      422,
      'VALIDATION',
      `The purchase year ${String(values.buyYear)} has not come yet`,
      {
        rule: '3.12.5-card',
        details: { field: 'buyYear', thisYear },
      },
    );
  if (
    typeof values.typeId === 'string' &&
    !machineTypesOf(farmId).some(
      (type) => type.id === values.typeId && type.machineClass === machineClass,
    )
  )
    return apiError(
      422,
      'VALIDATION',
      'typeId must name a type of this farm and of the machine’s class',
      {
        rule: '3.10.5-fk',
        details: { field: 'typeId' },
      },
    );
  if (
    typeof values.driverId === 'string' &&
    !EMPLOYEES.some(
      (person) =>
        person.id === values.driverId &&
        person.farmId === farmId &&
        person.active &&
        person.isDriver,
    )
  )
    return apiError(
      422,
      'VALIDATION',
      'driverId must name a live, active employee of this farm marked a driver',
      {
        rule: '3.10.5-fk',
        details: { field: 'driverId' },
      },
    );
  return null;
}

/** The writer's 403 or the farm's FORBIDDEN_SCOPE. */
async function writerRefusal(request: Request, farmId: unknown) {
  const denied = await guard(request, WRITERS, typeof farmId === 'string' ? { farmId } : {});
  if (denied) return denied;
  return typeof farmId === 'string' && holdsFarm(request, farmId)
    ? null
    : apiError(403, 'FORBIDDEN_SCOPE', 'You have no access to this farm');
}

/** A retry key's record (3.0.5): sending it again returns what it created. */
const replays = new Map<string, string>();

/** The journal row of a write, its actor the signed-in writer (the guard has passed). */
function audit(request: Request, row: Parameters<typeof logAudit>[1]) {
  const user = accountFromRequest(request);
  if (user) logAudit(user, row);
}

/** `lockLive` (machine.repo.ts): a card of the farm not deleted; a write on any other answers 404. */
const liveMachine = (id: unknown, farmId: unknown) =>
  MACHINES.find((item) => item.id === id && item.farmId === farmId && item.deletedAt === null);

const trimmed = (value: unknown) => (typeof value === 'string' ? value.trim() : value);
const blankToNull = (value: unknown) => (value === '' ? null : value);

/** The farm's machines of the asked class (`machineClass` optional), by the catalogue name key, then id (repo :171). */
function machinesOf(request: Request, farmId: string) {
  const machineClass = new URL(request.url).searchParams.get('machineClass');
  return MACHINES.filter(
    (machine) =>
      machine.farmId === farmId &&
      machine.deletedAt === null &&
      (!machineClass || machine.class === machineClass),
  ).sort((a, b) => nameKey(a.name).localeCompare(nameKey(b.name)) || a.id.localeCompare(b.id));
}

/** `@IsEnum(MachineClass)` of `MachineListQueryDTO`: 422 as the validation pipe words it (live tx0 :15). */
function classRefusal(request: Request) {
  const machineClass = new URL(request.url).searchParams.get('machineClass');
  if (machineClass === null || CLASSES.includes(machineClass)) return null;
  return apiError(422, 'VALIDATION', 'Validation failed', {
    details: [
      {
        field: 'machineClass',
        constraints: [
          'machineClass must be one of the following values: SELF_PROPELLED, IMPLEMENT',
        ],
      },
    ],
  });
}

export const machineryHandlers = [
  // Machinery module option lists (openapi `MachineOptionResponseDTO`, BW8g4): paged, live units of the farm, no money;
  // the type names come from `GET /v1/machine-types`.
  http.get(`${v1}/machines/options`, async ({ request }) => {
    const denied = await guard(request, OPTION_READERS);
    if (denied) return denied;
    const farmId = askedFarmId(request);
    if (!farmId) return apiError(422, 'VALIDATION', 'farmId is required');
    const refused = classRefusal(request);
    if (refused) return refused;
    return paged(
      machinesOf(request, farmId).map((item) => ({
        id: item.id,
        name: item.name,
        machineClass: item.class,
        typeId: item.typeId,
        driverId: item.driverId,
      })),
      request,
    );
  }),

  http.get(`${v1}/machine-types`, async ({ request }) => {
    const denied = await guard(request, OPTION_READERS);
    if (denied) return denied;
    const farmId = askedFarmId(request);
    if (!farmId) return apiError(422, 'VALIDATION', 'farmId is required');
    return paged(machineTypesOf(farmId), request);
  }),

  // `GET /v1/machines?farmId&machineClass&page&limit` (machine.controller.ts:36-48): one farm's register with figures.
  http.get(`${v1}/machines`, async ({ request }) => {
    const denied = await guard(request, LIST_READERS);
    if (denied) return denied;
    const farmId = askedFarmId(request);
    if (!farmId || !holdsFarm(request, farmId))
      return apiError(403, 'FORBIDDEN_SCOPE', 'You have no access to this farm');
    const refused = classRefusal(request);
    if (refused) return refused;
    return paged(machinesOf(request, farmId).map(listItem), request);
  }),

  // `GET /v1/machines/{id}/services?farmId` (machine.controller.ts:136-150): the journal, paged.
  http.get(`${v1}/machines/:id/services`, async ({ request, params }) => {
    const { denied, machine } = await machineOf(request, String(params.id));
    if (denied) return denied;
    return paged(servicesOf(machine.id).map(serviceItem), request);
  }),

  // `GET /v1/machines/{id}/work-entries?farmId&from&to&page&limit` (machine-history.service.ts): `meta.sum` beside the
  // page window; field-work READ too (403). TX8 («İş qeydinə bağla») reads it too.
  http.get(`${v1}/machines/:id/work-entries`, async ({ request, params }) => {
    const { denied, machine } = await machineOf(request, String(params.id));
    if (denied) return denied;
    const unread = await guard(request, LIST_READERS, { module: 'fieldWork' });
    if (unread) return unread;
    const { rows, sum: totals } = historyOf(request, machine);
    const query = new URL(request.url).searchParams;
    const pageNumber = Math.max(1, Number(query.get('page') ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.get('limit') ?? 20)));
    const start = (pageNumber - 1) * limit;
    return HttpResponse.json({
      data: rows.slice(start, start + limit),
      meta: { page: pageNumber, limit, total: rows.length, totalCapped: false, sum: totals },
    });
  }),

  // `GET /v1/machines/{id}?farmId` (machine.controller.ts:65-76): the card, its figures, its newest service line.
  http.get(`${v1}/machines/:id`, async ({ request, params }) => {
    const { denied, machine } = await machineOf(request, String(params.id));
    if (denied) return denied;
    const last = servicesOf(machine.id)[0];
    return ok({
      ...listItem(machine),
      lastService: last ? serviceItem(last) : null,
      deletedAt: machine.deletedAt,
    });
  }),

  // The journal rows of these three are written here, as the backend writes them (`created` only, the update's old
  // values from the card before it): the journal's request-body diff (journal.ts) has no old values and would repeat a
  // retried create, so they are not in its WRITES table.
  http.post(`${v1}/machines`, async ({ request }) => {
    const body = (await request.json()) as Body;
    const refused = await writerRefusal(request, body.farmId);
    if (refused) return refused;
    const earlier = MACHINES.find((machine) => machine.id === replays.get(String(body.clientUuid)));
    if (earlier) return ok(cardOf(earlier), 201);
    const values: Body = {
      ...body,
      name: trimmed(body.name),
      ...('model' in body && { model: blankToNull(trimmed(body.model)) }),
    };
    const farmId = String(body.farmId);
    const draft: MachineRecord = {
      id: `mc-${crypto.randomUUID()}`,
      farmId,
      name: String(values.name),
      class: body.machineClass as MachineRecord['class'],
      typeId: String(body.typeId),
      typeName: '',
      driverId: (body.driverId as string | undefined) ?? null,
      model: (values.model as string | null | undefined) ?? null,
      buyYear: (body.buyYear as number | undefined) ?? null,
      buyPrice: body.buyPrice as number,
      lifeYears: (body.lifeYears as number | undefined) ?? 10,
      baseHoursMilli: (body.baseHoursMilli as number | undefined) ?? 0,
      nextServiceMilli: (body.nextServiceMilli as number | undefined) ?? null,
      fuelNormMilli: (body.fuelNormMilli as number | undefined) ?? null,
      sprayerTankMilli: (body.sprayerTankMilli as number | undefined) ?? null,
      inspectionDueOn: (body.inspectionDueOn as string | undefined) ?? null,
      updatedAt: new Date().toISOString(),
      deletedAt: null,
    };
    const refusal =
      (typeof body.clientUuid === 'string'
        ? null
        : invalid('clientUuid', 'clientUuid must be a UUID')) ??
      dtoRefusal(values, false) ??
      engineRefusal(draft) ??
      referenceRefusal(farmId, draft.class, values);
    if (refusal) return refusal;
    const type = machineTypesOf(farmId).find((item) => item.id === draft.typeId);
    draft.typeName = type?.name ?? '';
    MACHINES.push(draft);
    replays.set(String(body.clientUuid), draft.id);
    const card = cardOf(draft);
    audit(request, {
      sourceModule: 'machinery',
      operation: 'machine_created',
      farmId,
      sourceEntityId: draft.id,
      diff: FIELDS.map((field) => ({ field, old: null, new: card[field] })),
    });
    return ok(card, 201);
  }),

  http.patch(`${v1}/machines/:id`, async ({ request, params }) => {
    const body = (await request.json()) as Body;
    const refused = await writerRefusal(request, body.farmId);
    if (refused) return refused;
    const machine = liveMachine(params.id, body.farmId);
    if (!machine) return apiError(404, 'NOT_FOUND', 'Machine not found');
    const values: Body = {
      ...body,
      ...('name' in body && { name: trimmed(body.name) }),
      ...('model' in body && { model: blankToNull(trimmed(body.model)) }),
    };
    const refusal =
      (typeof body.updatedAt === 'string' && !Number.isNaN(Date.parse(body.updatedAt))
        ? null
        : invalid('updatedAt', 'updatedAt must be a Date instance')) ?? dtoRefusal(values, true);
    if (refusal) return refusal;
    if ('machineClass' in body && body.machineClass !== machine.class)
      return apiError(
        422,
        'VALIDATION',
        'A machine keeps its class; delete it and create it anew',
        {
          rule: '3.12.5-class',
          details: { field: 'machineClass' },
        },
      );
    const patch = Object.fromEntries(
      FIELDS.filter((field) => field !== 'machineClass' && field in values).map((field) => [
        field,
        values[field],
      ]),
    ) as Partial<MachineRecord>;
    const next = { ...machine, ...patch };
    const engine = engineRefusal(next);
    if (engine) return engine;
    const changed = Object.fromEntries(
      Object.entries(patch).filter(
        ([field, value]) => machine[field as keyof MachineRecord] !== value,
      ),
    );
    const reference = referenceRefusal(machine.farmId, machine.class, changed);
    if (reference) return reference;
    if (Date.parse(String(body.updatedAt)) !== Date.parse(machine.updatedAt))
      return apiError(409, 'STALE_UPDATE', 'The machine was changed after you read it', {
        rule: '3.0.4',
      });
    const before = cardOf(machine);
    Object.assign(machine, patch, { updatedAt: new Date().toISOString() });
    if (patch.typeId)
      machine.typeName =
        machineTypesOf(machine.farmId).find((item) => item.id === patch.typeId)?.name ?? '';
    const after = cardOf(machine);
    audit(request, {
      sourceModule: 'machinery',
      operation: 'machine_updated',
      farmId: machine.farmId,
      sourceEntityId: machine.id,
      diff: FIELDS.filter((field) => before[field] !== after[field]).map((field) => ({
        field,
        old: before[field],
        new: after[field],
      })),
    });
    return ok(after);
  }),

  // TX5 «Baxım yaz» (machine.service.ts:279-378, M-6): written here with its journal row like the three above.
  http.post(`${v1}/machines/:id/services`, async ({ request, params }) => {
    const body = (await request.json()) as Body;
    const refused = await writerRefusal(request, body.farmId);
    if (refused) return refused;
    const note = trimmed(body.note);
    const milli = (value: unknown) => isInt(value, 1, LIMIT.milliMax);
    const rules: [string, boolean][] = [
      ...Object.keys(body)
        .filter((key) => !SERVICE_KEYS.includes(key))
        .map((key): [string, boolean] => [key, false]),
      ['clientUuid', typeof body.clientUuid === 'string'],
      [
        'serviceOn',
        typeof body.serviceOn === 'string' &&
          /^\d{4}-\d{2}-\d{2}$/.test(body.serviceOn) &&
          !Number.isNaN(Date.parse(body.serviceOn)),
      ],
      ['atHoursMilli', milli(body.atHoursMilli)],
      [
        'note',
        typeof note === 'string' &&
          Array.from(note).length >= LIMIT.noteMin &&
          Array.from(note).length <= LIMIT.textMax,
      ],
      ['nextServiceMilli', !('nextServiceMilli' in body) || milli(body.nextServiceMilli)],
      ['correctsId', !('correctsId' in body) || typeof body.correctsId === 'string'],
    ];
    const failed = rules.find(([, passes]) => !passes);
    if (failed) return invalid(failed[0], `${failed[0]} is not valid`);
    const earlier = MACHINE_SERVICES.find(
      (line) => line.id === replays.get(String(body.clientUuid)),
    );
    if (earlier) return ok(serviceItem(earlier), 201);
    const machine = liveMachine(params.id, body.farmId);
    if (!machine) return apiError(404, 'NOT_FOUND', 'Machine not found');
    if (machine.class !== 'SELF_PROPELLED')
      return apiError(422, 'VALIDATION', 'An implement has no engine and no service journal', {
        rule: '3.12.5-service',
        details: { field: 'machineId' },
      });
    const today = todayIso();
    const serviceOn = String(body.serviceOn);
    if (serviceOn > today)
      return apiError(422, 'VALIDATION', `The day ${serviceOn} has not come yet`, {
        rule: '3.0.9-3',
        details: { field: 'serviceOn', today },
      });
    const atHoursMilli = body.atHoursMilli as number;
    const next = (body.nextServiceMilli as number | undefined) ?? null;
    if (next !== null) {
      const floorMilli = Math.max(atHoursMilli, figuresOf(machine).counterMilli ?? 0);
      if (next <= floorMilli)
        return apiError(
          422,
          'VALIDATION',
          `The next service must be above ${String(floorMilli)} thousandths of an hour`,
          { rule: '3.12.5-next-service', details: { field: 'nextServiceMilli', floorMilli } },
        );
    }
    const correctsId = (body.correctsId as string | undefined) ?? null;
    if (correctsId !== null && !servicesOf(machine.id).some((line) => line.id === correctsId))
      return apiError(422, 'VALIDATION', 'correctsId must name a line of this machine', {
        rule: '3.12.5-service',
        details: { field: 'correctsId' },
      });
    const line: MachineServiceRecord = {
      id: `ms-${crypto.randomUUID()}`,
      machineId: machine.id,
      serviceOn,
      atHoursMilli,
      note: String(note),
      nextServiceMilli: next,
      createdAt: new Date().toISOString(),
    };
    MACHINE_SERVICES.push(line);
    replays.set(String(body.clientUuid), line.id);
    const diff: Parameters<typeof logAudit>[1]['diff'] = [
      { field: 'serviceId', old: null, new: line.id },
      { field: 'serviceOn', old: null, new: line.serviceOn },
      { field: 'atHoursMilli', old: null, new: line.atHoursMilli },
      { field: 'note', old: null, new: line.note },
      { field: 'correctsId', old: null, new: correctsId },
    ];
    // The card takes the target of its newest line that carries one: a back-dated line leaves it (M-6).
    const newest = servicesOf(machine.id).find((item) => item.nextServiceMilli !== null);
    if (next !== null && newest?.id === line.id) {
      diff.push({ field: 'nextServiceMilli', old: machine.nextServiceMilli, new: next });
      Object.assign(machine, { nextServiceMilli: next, updatedAt: new Date().toISOString() });
    }
    audit(request, {
      sourceModule: 'machinery',
      operation: 'machine_serviced',
      farmId: machine.farmId,
      sourceEntityId: machine.id,
      diff,
    });
    return ok(serviceItem(line), 201);
  }),

  // TX5 «Texnikanı sil» (machine.service.ts:238-264, M-5): the Sahib only (MACHINERY VOID), a reason of 3..200, soft.
  http.delete(`${v1}/machines/:id`, async ({ request, params }) => {
    const query = new URL(request.url).searchParams;
    const farmId = query.get('farmId');
    const denied = await guard(request, ['OWNER'], farmId ? { farmId } : {});
    if (denied) return denied;
    if (!farmId || !holdsFarm(request, farmId))
      return apiError(403, 'FORBIDDEN_SCOPE', 'You have no access to this farm');
    const extra = [...query.keys()].find((key) => key !== 'farmId' && key !== 'reason');
    if (extra) return invalid(extra, `property ${extra} should not exist`);
    const reason = (query.get('reason') ?? '').trim();
    if (Array.from(reason).length < LIMIT.reasonMin || Array.from(reason).length > LIMIT.textMax)
      return invalid(
        'reason',
        `reason must be longer than or equal to ${String(LIMIT.reasonMin)} characters`,
      );
    const machine = liveMachine(params.id, farmId);
    if (!machine) return apiError(404, 'NOT_FOUND', 'Machine not found');
    const before = cardOf(machine);
    machine.deletedAt = new Date().toISOString();
    audit(request, {
      sourceModule: 'machinery',
      operation: 'machine_deleted',
      farmId,
      sourceEntityId: machine.id,
      reason,
      diff: FIELDS.map((field) => ({ field, old: before[field], new: null })),
    });
    return ok(before);
  }),

  http.post(`${v1}/machine-types`, async ({ request }) => {
    const body = (await request.json()) as Body;
    const refused = await writerRefusal(request, body.farmId);
    if (refused) return refused;
    const name = trimmed(body.name);
    if (typeof body.clientUuid !== 'string')
      return invalid('clientUuid', 'clientUuid must be a UUID');
    if (!CLASSES.includes(String(body.machineClass)))
      return invalid(
        'machineClass',
        'machineClass must be one of the following values: SELF_PROPELLED, IMPLEMENT',
      );
    if (typeof name !== 'string' || name === '' || Array.from(name).length > LIMIT.nameMax)
      return invalid('name', 'name should not be empty');
    const farmId = String(body.farmId);
    const types = machineTypesOf(farmId);
    const earlier = types.find((type) => type.id === replays.get(String(body.clientUuid)));
    if (earlier) return ok(earlier, 201);
    if (
      types.some(
        (type) =>
          type.machineClass === body.machineClass && similarKey(type.name) === similarKey(name),
      )
    )
      return apiError(
        422,
        'VALIDATION',
        'This farm already has a type of this class with this name',
        {
          rule: '3.10.5-unique',
          details: { field: 'name' },
        },
      );
    const type = addMachineType(farmId, body.machineClass as MachineRecord['class'], name);
    replays.set(body.clientUuid, type.id);
    audit(request, {
      sourceModule: 'machinery',
      operation: 'machine_type_created',
      farmId,
      sourceEntityId: type.id,
      diff: [
        { field: 'machineClass', old: null, new: type.machineClass },
        { field: 'name', old: null, new: type.name },
      ],
    });
    return ok(type, 201);
  }),
];
