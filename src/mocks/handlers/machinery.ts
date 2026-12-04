import { HttpResponse } from 'msw';
import { http } from '../journal';
import type { Role } from '@/features/auth';
import { env } from '@/shared/config/env';
import { nameKey } from '@/shared/lib/nameKeys';
import { db } from '../db';
import { FINANCE_CATEGORIES } from '../finance';
import { PRODUCTS } from '../fixtures';
import {
  entryFuel,
  MACHINE_SERVICES,
  MACHINES,
  machineTypesOf,
  type MachineRecord,
  type MachineServiceRecord,
} from '../machinery';
import { apiError, ok, paged } from '../respond';
import { askedFarmId, guard, holdsFarm } from '../session';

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
 * (M-10). `runningValue` (fuel + repair + other) is mock-only: AN-371 / BR-142.
 */
function figuresOf(machine: MachineRecord) {
  const self = machine.class === 'SELF_PROPELLED';
  const entries = db.workEntries.filter((entry) => entry.machineId === machine.id);
  const done = entries.filter((entry) => DONE.has(entry.status));
  const usedMilli = self ? sum(done, (entry) => entry.machineHoursMilli ?? 0) : 0;
  const counterMilli = self ? machine.baseHoursMilli + usedMilli : null;
  const fuel = entries.map((entry) => ({ entry, lines: entryFuel(entry.id, db.fuelIssues) }));
  const lines = fuel.flatMap((item) => item.lines);
  const rated = fuel.filter(
    (item) => item.lines.length > 0 && (item.entry.machineHoursMilli ?? 0) > 0,
  );
  const fuelRateLitresMilli = sum(rated, (item) => sum(item.lines, (line) => line.litresMilli));
  const fuelRateHoursMilli = sum(rated, (item) => item.entry.machineHoursMilli ?? 0);
  const fuelPerHourMilli =
    fuelRateHoursMilli > 0 ? Math.round((fuelRateLitresMilli * 1000) / fuelRateHoursMilli) : null;
  const fuelIssueValue = sum(lines, (line) => line.value ?? 0);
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
 * A machine's work history (TX3, AN-372 / BR-143, mock-only route): its work rows as tractor (`machineId`) or as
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
      fuelMilli: sum(entryFuel(entry.id, db.fuelIssues), (line) => line.litresMilli),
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

/** `MachineListItemResponseDTO`: the card and its figures. */
const listItem = (machine: MachineRecord) => ({
  id: machine.id,
  createdAt: STAMP,
  updatedAt: STAMP,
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
  figures: figuresOf(machine),
});

/** The farm's machines of the asked class (`machineClass` optional), by the catalogue name key, then id (repo :171). */
function machinesOf(request: Request, farmId: string) {
  const machineClass = new URL(request.url).searchParams.get('machineClass');
  return MACHINES.filter(
    (machine) => machine.farmId === farmId && (!machineClass || machine.class === machineClass),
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

  // `GET /v1/machines/{id}/work-entries?farmId&from&to&page&limit`: not in the backend (AN-372 / BR-143, drift entry
  // `pending`); the proposed shape, `meta.sum` beside the page window. TX8 («İş qeydinə bağla») reads it too.
  http.get(`${v1}/machines/:id/work-entries`, async ({ request, params }) => {
    const { denied, machine } = await machineOf(request, String(params.id));
    if (denied) return denied;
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
      deletedAt: null,
    });
  }),
];
