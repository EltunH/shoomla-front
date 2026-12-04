import { http } from '../journal';
import type { Role } from '@/features/auth';
import { env } from '@/shared/config/env';
import { nameKey } from '@/shared/lib/nameKeys';
import { db } from '../db';
import { entryFuel, MACHINES, machineTypesOf, type MachineRecord } from '../machinery';
import { apiError, paged } from '../respond';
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
 * `MachineFiguresDTO` from the mock's own records (migration 1790384000000-SplitMachineCounters): hours of its
 * completed and partial work rows, its YN- issues at their FIFO value, its confirmed expenses. The mock's finance
 * categories carry no `machineCostClass` (handlers/finCategories.ts `view`), so every expense is of no class.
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
  const otherValue = sum(
    db.financeEvents.filter(
      (event) =>
        event.machineId === machine.id && event.kind === 'EXPENSE' && event.status === 'CONFIRMED',
    ),
    (event) => event.amount,
  );
  const fuelValue = fuelIssueValue;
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
    fuelExpenseValue: 0,
    fuelMilli: sum(lines, (line) => line.litresMilli),
    fuelRateLitresMilli,
    fuelRateHoursMilli,
    fuelPerHourMilli,
    fuelNormExceeded:
      machine.fuelNormMilli !== null &&
      fuelPerHourMilli !== null &&
      fuelPerHourMilli > machine.fuelNormMilli,
    repairValue: 0,
    otherValue,
    costPerHour: usedMilli > 0 ? Math.round(((fuelValue + otherValue) * 1000) / usedMilli) : null,
    depreciation: depreciationOf(machine),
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
];
