import i18n from 'i18next';
import { http } from '../journal';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import { factText, needsWaterFact, WATER_HOURS_MAX_MILLI } from '@/features/field-work';
import type { WorkEntryRecord as WorkEntry } from '../fieldWork';
import { todayIso } from '@/features/plantings';
import { env } from '@/shared/config/env';
import { formatDate, formatOrdinalAz } from '@/shared/lib/format';
import { db, isLive } from '../db';
import { attendanceReport, type AttendanceDayRecord, servedDay } from '../attendance';
import {
  crewRate,
  EMPLOYEES,
  splitEvenly,
  recordNames,
  staffNameOf,
  type StoredWorkEntry,
  type TaskGroupRecord,
  entryCrewText,
  TASK_TYPES,
  taskUnitOf,
  WORKER_CATEGORIES,
} from '../fieldWork';
import { entryFuel, leftOf, tankOf, tankOptions, writeMove } from '../fuel';
import { machineBusy, MACHINES } from '../machinery';
import { allocate, doseCheck, MATERIALS } from '../materials';
import { agronomyOf } from '../agronomy';
import { phiOf, reEntryOf } from '../phi';
import { piecePay } from '../piece';
import { seasonGates } from '../seasonGates';
import { FARM_SETTINGS, LAKES, PRODUCTS, settingOf, USERS } from '../fixtures';
import { VARIETIES } from '../plantings';
import { apiError, ok, page } from '../respond';
import { isLocked, locked, workEntryFinanceRecords } from './finance';
import {
  accountFromRequest,
  askedFarmId,
  guard,
  holdsFarm,
  seesMoney,
  toggleOnRequest,
  userFromRequest,
} from '../session';
import { importNumber } from './materials';
import { importBodyTooLarge } from './parties';
import { nextFinanceDocNo } from '../financeDocNo';

// Mock of /v1/work-entries and the field-work catalogues following backend 3.06 / PLAN-field-work, plus the prototype
// features the backend does not have yet (FIELD_WORK_SPEC section 5, AN-49..AN-57).
const v1 = `${env.apiBaseUrl}/v1`;
// AGRONOMIST reads the journal and the entries (owner FW-19, AN-184; backend 3.06 gives it nothing, D26⑥).
const READERS: readonly Role[] = [
  'OWNER',
  'MANAGER',
  'ACCOUNTANT',
  'OPERATOR',
  'VIEWER',
  'AGRONOMIST',
];
const PLANNERS: readonly Role[] = ['OWNER', 'MANAGER', 'OPERATOR'];
const MANAGERS: readonly Role[] = ['OWNER', 'MANAGER'];
/** `finance:wage-payments` CREATE (BE rbac-matrix.ts:111, :170, :217; any role with Maliyyə «Tam», farm-cells.ts). */
const WAGE_PAYERS: readonly Role[] = ['OWNER', 'ACCOUNTANT', 'MANAGER'];
/**
 * Attendance (PF F-o, F-w): day records written by S M O, approved by S only; every reader of the module reads the
 * records and the sheet (owner FW-19, Q121 a; AN-186, AN-187), money masked by `seesMoney` (Q120 a).
 */
const DAY_WINDOW = 3;

/**
 * openapi `CreateWorkPlanRequestDTO` (BW8g2): the nested DTOs refuse an undeclared key like the backend's
 * `forbidNonWhitelisted` (the guard checks the top level only), so a line's `fertigation` is a 422 (owner Q537 a).
 */
const planBody = z.object({
  farmId: z.string(),
  businessDate: z.string(),
  responsibleId: z.string().min(1).optional(),
  workers: z.array(
    z
      .object({
        categoryId: z.string(),
        headcount: z.number().int().min(1),
        gender: z.enum(['MALE', 'FEMALE']).optional(),
        rate: z.number().int().min(0).optional(),
      })
      .strict(),
  ),
  staffIds: z.array(z.string()).optional(),
  payMode: z.enum(['DAILY', 'PIECE']).default('DAILY'),
  pieceRates: z
    .array(
      z
        .object({
          taskTypeId: z.string(),
          rateE4: z.number().int().min(1).max(1_000_000_000),
          unit: z.enum(['TASK', 'TREE']).optional(),
        })
        .strict(),
    )
    .optional(),
  entries: z
    .array(
      z
        .object({
          parcelId: z.string(),
          taskTypeId: z.string(),
          planText: z.string().optional(),
          // The recommendation the line is planned from (AN-75, BR-128).
          recommendationId: z.string().optional(),
          varietyId: z.string().optional(),
          varietyIds: z.array(z.string()).min(2).optional(),
          rowRanges: z
            .array(
              z
                .object({ fromRow: z.number().int().min(1), toRow: z.number().int().min(1) })
                .strict(),
            )
            .min(1)
            .optional(),
          machineId: z.string().optional(),
          implementId: z.string().optional(),
          driverId: z.string().optional(),
        })
        .strict(),
    )
    .min(1),
});
const createBody = planBody.extend({
  clientUuid: z.string(),
  /** Why the day's person-days pass the attendance (P:14185, FW-12). */
  dayOverReason: z.string().optional(),
});
type PlanBody = z.infer<typeof planBody>;

/**
 * The body in this mock's working shape (the records keep it, D-g1): the varieties as one list, the rows null for the
 * whole parcel, the caller as the omitted responsible (openapi), a gender-less line the men's rate, the piece rates in
 * qepik (`rateE4` / 100) with WORK for TASK and the task's remembered unit when none is sent (QS-037).
 */
function planOf(body: PlanBody, request: Request) {
  return {
    farmId: body.farmId,
    businessDate: body.businessDate,
    responsibleId: body.responsibleId ?? userFromRequest(request)?.id ?? '',
    payMode: body.payMode,
    workers: body.workers.map((line) => ({
      categoryId: line.categoryId,
      headcount: line.headcount,
      gender: line.gender ?? ('MALE' as const),
      rate: line.rate,
    })),
    staffIds: body.staffIds ?? [],
    pieceRates: body.pieceRates?.map((item) => ({
      taskTypeId: item.taskTypeId,
      rate: item.rateE4 / 100,
      unit:
        item.unit === undefined
          ? (db.taskPieceRates.get(item.taskTypeId)?.unit ?? ('WORK' as const))
          : item.unit === 'TASK'
            ? ('WORK' as const)
            : ('TREE' as const),
    })),
    entries: body.entries.map((line) => ({
      parcelId: line.parcelId,
      taskTypeId: line.taskTypeId,
      varietyIds: line.varietyIds ?? (line.varietyId ? [line.varietyId] : []),
      /** Both keys sent (BE work-plan.service.ts:563-564); which one named the variety. */
      bothVarieties: line.varietyId !== undefined && line.varietyIds !== undefined,
      varietyKey: line.varietyId === undefined ? 'varietyIds' : 'varietyId',
      rowRanges: line.rowRanges ?? null,
      planText: line.planText ?? '',
      recommendationId: line.recommendationId,
      machineId: line.machineId,
      implementId: line.implementId,
      driverId: line.driverId,
    })),
  };
}
type Plan = ReturnType<typeof planOf>;

/**
 * The plan's attendance gate N2 (P:7523-7529, P:14174-14184): per day-wage category the heads planned against those
 * who came on the day's record, the person-days already planned that day (one per plan group, cancelled ones out),
 * the monthly staff against the record, and a missing record inside the window. `dayOver` is the first category with
 * need ≤ came but need + used > came.
 */
const threeDaysBefore = (iso: string) => {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 3);
  return date.toISOString().slice(0, 10);
};

function attendanceGate(body: Plan) {
  const record = db.attendanceDays.find(
    (item) => item.farmId === body.farmId && item.day === body.businessDate,
  );
  const nameOf = (id: string) => WORKER_CATEGORIES.find((item) => item.id === id)?.name ?? 'İşçi';
  const need = new Map<string, number>();
  for (const line of body.workers)
    need.set(line.categoryId, (need.get(line.categoryId) ?? 0) + line.headcount);
  if (!record) {
    const today = todayIso();
    const inWindow = body.businessDate <= today && body.businessDate >= threeDaysBefore(today);
    return {
      violation: inWindow && db.attendanceDays.length > 0 ? { field: 'businessDate' } : null,
      dayOver: null,
      items: [],
    };
  }
  const came = (id: string) =>
    record.crews
      .filter((crew) => crew.categoryId === id)
      .reduce((sum, crew) => sum + crew.count, 0);
  const groups = new Set<string>();
  const used = new Map<string, number>();
  for (const entry of db.workEntries) {
    if (
      entry.farmId !== body.farmId ||
      entry.businessDate !== body.businessDate ||
      entry.status === 'CANCELLED' ||
      groups.has(entry.planId)
    )
      continue;
    groups.add(entry.planId);
    for (const line of entry.crew)
      used.set(line.categoryId, (used.get(line.categoryId) ?? 0) + line.headcount);
  }
  // The first category with need ≤ came and need + used > came (P:7528): an over category is not a day-over case.
  const overId = [...need.keys()].find(
    (id) => (need.get(id) ?? 0) <= came(id) && (need.get(id) ?? 0) + (used.get(id) ?? 0) > came(id),
  );
  const dayOver = overId
    ? {
        categoryName: nameOf(overId),
        used: used.get(overId) ?? 0,
        need: need.get(overId) ?? 0,
        sum: (used.get(overId) ?? 0) + (need.get(overId) ?? 0),
        came: came(overId),
      }
    : null;
  // The backend's cases (BE work-plan.service.ts:415-428): more heads than came, then a monthly name not in the day;
  // the day-over comes after them (:440-460).
  const over = [...need].find(([id, count]) => count > came(id));
  const missing = body.staffIds.findIndex((id) => !record.staffIds.includes(id));
  const violation = over
    ? { field: 'workers', categoryId: over[0], planned: over[1], came: came(over[0]) }
    : missing >= 0
      ? { field: `staffIds[${String(missing)}]` }
      : null;
  // Every category whose heads with the day's other plans pass those who came, in id order (:440-445).
  const items = [...need]
    .filter(([id, count]) => count + (used.get(id) ?? 0) > came(id))
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([id, count]) => ({
      categoryId: id,
      used: used.get(id) ?? 0,
      need: count,
      came: came(id),
    }));
  return { violation, dayOver, items };
}
const harvestBody = z.array(z.object({ varietyId: z.string(), quantityGram: z.number().int() }));
/**
 * `CompleteWorkEntryRequestDTO` (BW8g3): the flat piece keys, `reiReason`; no fertigation tick (owner Q537 a); the water
 * fact `waterHoursMilli` (1 .. 24 000) and `waterLakeId` (backend `cdf4568`, owner Q538 b); `agronomyReason` the mock's
 * own (owner Q541 b, `pending` AN-75).
 */
const rowRangeBody = z.object({ fromRow: z.number().int(), toRow: z.number().int() });
const completeBody = z.object({
  farmId: z.string(),
  actualMilli: z.number().int().min(0).optional(),
  outcome: z.enum(['COMPLETED', 'PARTIAL']).optional(),
  harvest: harvestBody.optional(),
  materials: z
    .array(
      z.object({
        materialId: z.string(),
        batchId: z.string().optional(),
        quantityMilli: z.number().int().min(1),
      }),
    )
    .optional(),
  noMaterialReason: z.string().optional(),
  pieceSplit: z
    .array(z.object({ label: z.string().trim().min(1), quantityMilli: z.number().int().min(1) }))
    .min(1)
    .optional(),
  pieceRowRanges: z.array(rowRangeBody).min(1).optional(),
  pieceTrees: z.number().int().min(1).optional(),
  solutionMilli: z.number().int().min(0).optional(),
  tankCount: z.number().int().min(0).optional(),
  doseReason: z.string().optional(),
  belowNormReason: z.string().optional(),
  harvestDoneReason: z.string().optional(),
  phiReason: z.string().optional(),
  reiReason: z.string().optional(),
  agronomyReason: z.string().optional(),
  lateReason: z.string().optional(),
  attendeeIds: z.array(z.string()),
  wageStatus: z.enum(['PAID', 'PAYABLE']).optional(),
  isCapex: z.boolean().optional(),
  assignedById: z.string().optional(),
  paidById: z.string().optional(),
  note: z.string().optional(),
  machineHoursMilli: z.number().int().min(0).optional(),
  fuel: z.object({ tankId: z.string(), litresMilli: z.number().int().min(1) }).optional(),
  waterHoursMilli: z.number().int().min(1).max(WATER_HOURS_MAX_MILLI).optional(),
  waterLakeId: z.string().nullable().optional(),
});
const previewCompleteBody = completeBody.pick({
  farmId: true,
  actualMilli: true,
  harvest: true,
  materials: true,
  solutionMilli: true,
  tankCount: true,
  pieceSplit: true,
  pieceRowRanges: true,
  pieceTrees: true,
  fuel: true,
  machineHoursMilli: true,
});
const phiResolutionBody = z.object({ farmId: z.string(), reason: z.string() });
/** BE work-entry.service.ts:164-167: a line that is no harvest inside a PHI window. */
const noPhiFlag = () =>
  apiError(422, 'VALIDATION', 'The row is not a harvest picked inside a PHI window', {
    rule: 'R-30',
    details: { field: 'id' },
  });
/** BE work-entry.service.ts:177-180: the mark is already as asked. */
const markTransition = (message: string) =>
  apiError(409, 'STALE_UPDATE', message, { rule: 'status-transition' });
const cancelBody = z.object({ farmId: z.string(), reason: z.string().trim().min(3) });
/** openapi `PutWorkEntryWaterRequestDTO`: `waterLakeId` always sent (null = none), `reason` 3 .. 200 on a correction. */
const waterBody = z.object({
  farmId: z.string(),
  waterHoursMilli: z.number().int().min(1).max(WATER_HOURS_MAX_MILLI),
  waterLakeId: z.string().nullable(),
  reason: z.string().trim().min(3).max(200).optional(),
});
/** openapi `PutAttendanceDayRequestDTO`: an omitted gender is «no gender chosen», the note a plain string or absent. */
const attendanceBody = z.object({
  farmId: z.string(),
  staffIds: z.array(z.string()),
  crews: z.array(
    z.object({
      categoryId: z.string(),
      gender: z.enum(['MALE', 'FEMALE']).optional(),
      count: z.number().int().min(1),
    }),
  ),
  note: z.string().optional(),
  updatedAt: z.string().optional(),
});

/** Local calendar date, `offset` days from today (the farm time zone in the backend). */
function localDay(offset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const params = (request: Request) => new URL(request.url).searchParams;
const farmIdOf = askedFarmId;
/** No `farmId`: every orchard in the user's scope («Bütün bağlar», AN-150 / AN-151, inferred). */
const scopeOf = (request: Request) => {
  const farmId = farmIdOf(request);
  return farmId ? [farmId] : (userFromRequest(request)?.farms.map((farm) => farm.id) ?? []);
};

/**
 * The backend's journal order (openapi list): the newest day first, a day's newer plan before its older one, a plan's
 * rows in their order (owner Q539 a; no pending-first, BR-44). The dashboard's «Son əməliyyatlar» reads it too.
 */
export function inJournalOrder(rows: (typeof db.workEntries)[number][]) {
  // A plan's place on its day: the later written plan first (its first number decides a tie of the same minute).
  const planKey = new Map<string, string>();
  for (const item of db.workEntries) {
    const key = `${item.createdAt}|${item.docNo.replace(/\d+/, (digits) => digits.padStart(6, '0'))}`;
    if (!planKey.has(item.planId) || key < (planKey.get(item.planId) ?? '')) {
      planKey.set(item.planId, key);
    }
  }
  const docOrder = (a: string, b: string) => a.localeCompare(b, 'az', { numeric: true });
  return rows.toSorted(
    (a, b) =>
      b.businessDate.localeCompare(a.businessDate) ||
      (planKey.get(b.planId) ?? '').localeCompare(planKey.get(a.planId) ?? '') ||
      docOrder(a.docNo, b.docNo),
  );
}

function paged(rows: unknown[], request: Request) {
  const pageNumber = Math.max(1, Number(params(request).get('page') ?? 1));
  const limit = Math.min(100, Math.max(1, Number(params(request).get('limit') ?? 20)));
  const start = (pageNumber - 1) * limit;
  return page(rows.slice(start, start + limit), { page: pageNumber, limit, total: rows.length });
}

const roleOf = (request: Request) => userFromRequest(request)?.role;
/** openapi `group` values to the stored task group (WATER = «Suvarma», CHEMICAL = «Dərman-gübrə», P:10853). */
const GROUP_OF_API: Record<string, TaskGroupRecord | undefined> = {
  GENERAL: 'GENERAL',
  WATER: 'IRRIGATION',
  CHEMICAL: 'SPRAY_FERT',
};
const taskOf = (id: string, farmId: string) =>
  TASK_TYPES.find((item) => item.id === id && item.farmId === farmId && item.active);
const parcelOf = (id: string | null, farmId: string) =>
  db.parcels.find((item) => item.id === id && item.farmId === farmId && item.status === 'ACTIVE');

/** «tam ölçü» (P:14697-14701, AN-54): the line's rows clamped to the parcel, else the parcel in the task's unit. */
function fullSizeOf(entry: WorkEntry): WorkEntry['fullSize'] {
  const parcel = parcelOf(entry.parcelId, entry.farmId);
  const unit = taskOf(entry.taskTypeId, entry.farmId)?.unit;
  if (!parcel) return null;
  const ranges = entry.rowRanges ?? [];
  const size = (milli: number, scope: 'ROWS' | 'PARCEL') =>
    milli > 0 ? { quantityMilli: Math.round(milli), scope } : null;
  if (unit === 'cərgə') {
    if (!ranges.length) return size(parcel.rowCount * 1000, 'PARCEL');
    // Distinct rows inside the parcel: overlapping ranges count once.
    const rows = new Set<number>();
    for (const range of ranges) {
      for (
        let row = Math.max(1, range.fromRow);
        row <= Math.min(range.toRow, parcel.rowCount);
        row += 1
      ) {
        rows.add(row);
      }
    }
    return size(rows.size * 1000, 'ROWS');
  }
  if (ranges.length) return null;
  if (unit === 'ha') return size(parcel.areaM2 / 10, 'PARCEL');
  if (unit === 'ədəd') return size(parcel.treeCount * 1000, 'PARCEL');
  return null;
}

/** Rows are whole (QS-071) and never more than the line's rows or the parcel has (P:14705-14710). */
function rowsCheck(entry: WorkEntry, actualMilli: number | undefined) {
  if (actualMilli === undefined || taskOf(entry.taskTypeId, entry.farmId)?.unit !== 'cərgə')
    return null;
  const full = fullSizeOf(entry);
  if (actualMilli % 1000 !== 0) return { issue: 'WHOLE' as const, full };
  return full && actualMilli > full.quantityMilli ? { issue: 'OVER' as const, full } : null;
}

/** Motor-hours of one line are at most 24 h (S12:264, 3.12.5-hours). */
const MAX_HOURS_MILLI = 24_000;

/**
 * The preview's `driverPay` (BE work-completion-figures.helper.ts:457 `driverPayPreview`): the rate only with the money
 * right and never of a monthly driver, the hours only of an hourly one; a key without a value is left out, not null.
 */
function driverPayPreview(driver: ReturnType<typeof driverPayOf>, money: boolean) {
  if (!driver) return null;
  const { mode, rate, hoursMilli, amount } = driver.pay;
  return {
    mode,
    ...(money && rate !== null ? { rate } : {}),
    ...(mode === 'HOURLY' && hoursMilli !== null ? { hoursMilli } : {}),
    // An hourly driver without hours has no amount yet.
    ...(mode === 'HOURLY' && hoursMilli === null ? {} : { amount: amount ?? 0 }),
    dayAlreadyCharged: driver.dayAlreadyCharged,
  };
}

/** The material of a stored name on the line's orchard (the records keep names; the answer names ids). */
const materialIdOf = (name: string, farmId: string) =>
  MATERIALS.find((item) => item.farmId === farmId && item.name === name)?.id ?? name;
const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

/** openapi `WorkEntryResponseDTO.belowNorm` from the stored flag (a legacy flag without figures: the check now). */
function belowNormServed(entry: StoredWorkEntry) {
  const flag = entry.belowNorm;
  if (!flag) return null;
  const thresholdPct = settingOf(entry.farmId, 'normPct');
  if ('heads' in flag) {
    return {
      reason: flag.reason,
      perHeadMilli: flag.actualPerHeadMilli,
      medianPerHeadMilli: flag.normPerHeadMilli,
      sampleSize: flag.sampleCount,
      thresholdPct,
      source: flag.source,
      // BR-29 extras (AN-163), not in the backend: the heads, the totals and the shortfall.
      heads: flag.heads,
      unit: flag.unit,
      isHarvest: flag.isHarvest,
      normTotalMilli: flag.normTotalMilli,
      actualTotalMilli: flag.actualTotalMilli,
      shortfallMilli: flag.shortfallMilli,
      shortfallPct: flag.shortfallPct,
    };
  }
  const norm = normCheck(entry, entry.actualMilli ?? 0);
  return {
    reason: flag.reason,
    perHeadMilli: norm?.actualPerHeadMilli ?? 0,
    medianPerHeadMilli: norm?.medianMilli ?? 0,
    sampleSize: norm?.sampleCount ?? 0,
    thresholdPct,
  };
}

/**
 * The entry as the backend answers it: a write's plain row (`WorkEntryResponseDTO`), a journal row with the crew, the
 * staff, the names and the plan's wage total (`WorkEntryRowResponseDTO`), or the detail (`WorkEntryDetailResponseDTO`).
 * The one key the backend lacks is `fertigation` (asked for: b3.md R-4). Money keys are left out for a role without the
 * money read; the wage share, the crew total and the day rate go to the Operator too (owner §30 Q2 = b, Q540 a) and only
 * the Agronomist's are left out (Q120 a) while his money toggle is off (Q620 b, off by default, Q608 a).
 */
const served = (
  entry: StoredWorkEntry,
  request: Request,
  links = workEntryFinanceRecords([entry.farmId]),
  shape: 'plain' | 'row' | 'detail' = 'detail',
) => {
  const money = seesMoney(request);
  // Owner Q620 b: the Agronomist's day wage follows his money toggle (off by default), not his role.
  const hidesWage = roleOf(request) === 'AGRONOMIST' && !money;
  const financeRecords = (links.get(entry.id) ?? []).map((record) =>
    // A wage amount is money; the driver's pay amount is shown to every role (owner Q27 b).
    money || record.kind !== 'WAGE' ? record : (({ amount: _amount, ...rest }) => rest)(record),
  );
  const parcel = parcelOf(entry.parcelId, entry.farmId);
  const varieties = entry.varietyIds;
  const isPiece = entry.payMode === 'PIECE';
  // A completed piece line stores its pay as the line's wage (one line, no split: wage total = share).
  const pieceWage = isPiece && entry.piece ? entry.wageTotal : null;
  const crew = entry.crew.map(({ rate, total, ...line }) =>
    hidesWage ? line : { ...line, rate, total },
  );
  const fuel = entryFuel(db, entry.id).map(({ tankName: _tankName, value, ...line }) => ({
    ...line,
    viaWorkEntry: true,
    ...(money ? { value } : {}),
  }));
  const materials = entry.materials.map(
    ({ materialName: _materialName, unit: _unit, ...line }) => line,
  );
  const harvest = entry.harvest;
  const phiItem = entry.phi && {
    materialId: entry.phi.materialId ?? materialIdOf(entry.phi.materialName, entry.farmId),
    appliedOn: entry.phi.sprayedOn,
    phiDays: entry.phi.phiDays ?? daysBetween(entry.phi.sprayedOn, entry.phi.safeFrom),
    safeOn: entry.phi.safeFrom,
  };
  const row = {
    id: entry.id,
    farmId: entry.farmId,
    planId: entry.planId,
    docNo: entry.docNo,
    imported: entry.imported ?? false,
    importedCrew: entry.importedCrew ?? null,
    businessDate: entry.businessDate,
    // An imported line without a kvartal keeps null (BR-49).
    parcelId: entry.parcelId,
    parcelNo: entry.parcelNo,
    taskTypeId: entry.taskTypeId,
    taskName: entry.taskName,
    varietyId: varieties.length === 1 ? (varieties[0] ?? null) : null,
    varietyAreas:
      varieties.length > 1
        ? varieties.map((varietyId) => ({
            varietyId,
            // The parcel's land split evenly over the varieties (mock; the backend weighs the live trees, D11).
            areaCm2: Math.round(((parcel?.areaM2 ?? 0) * 10_000) / varieties.length),
          }))
        : null,
    rowRanges: entry.rowRanges,
    planText: entry.planText || null,
    status: entry.status,
    cancelReason: entry.cancelReason,
    actualMilli: entry.actualMilli,
    note: entry.note,
    noMaterialReason: entry.noMaterialReason,
    belowNorm: belowNormServed(entry),
    doseDeviation: entry.doseDeviation && {
      reason: entry.doseDeviation.reason,
      thresholdPct: entry.doseDeviation.limitPct,
      items: entry.doseDeviation.items.flatMap((item) =>
        item.doseUnit === null
          ? []
          : [
              {
                materialId: materialIdOf(item.materialName, entry.farmId),
                doseUnit: item.doseUnit,
                actualMilli: item.actualMilli,
                normMilli: item.normMilli,
                pct: item.deviationPct,
              },
            ],
      ),
    },
    phiFlag: entry.phi &&
      phiItem && {
        reason: entry.phi.reason,
        safeOn: entry.phi.safeFrom,
        items: [phiItem],
        spray: null,
      },
    phiResolution: entry.phi?.resolved
      ? {
          reason: entry.phi.resolved.reason,
          resolvedBy: entry.phi.resolved.byId ?? null,
          resolvedAt: entry.phi.resolved.at,
        }
      : null,
    reiFlag: entry.reEntry && {
      kind: entry.reEntry.kind,
      safeOn: entry.reEntry.safeOn ?? entry.businessDate,
      items:
        entry.reEntry.materialName && entry.reEntry.sprayedOn
          ? [
              {
                materialId: materialIdOf(entry.reEntry.materialName, entry.farmId),
                appliedOn: entry.reEntry.sprayedOn,
                safeOn: entry.reEntry.safeOn ?? entry.businessDate,
              },
            ]
          : [],
      reason: entry.reEntry.reason,
    },
    harvestDoneFlag: null,
    agronomy: entry.agronomy,
    solutionMilli: entry.solutionMilli,
    tankCount: entry.doseDeviation?.tankCount ?? null,
    wageStatus: entry.wageStatus,
    isCapex: entry.isCapex,
    assignedById: entry.assignedById,
    paidById: entry.paidById,
    paidByUser: USERS.some((user) => user.id === entry.paidById),
    completedAt: entry.completedBy?.at ?? null,
    ...(hidesWage ? {} : { wageShare: entry.wageShare ?? 0 }),
    machineId: entry.machineId,
    implementId: entry.implementId,
    driverId: entry.driverId,
    ...(money ? { driverWage: entry.driverPay?.amount ?? null } : {}),
    machineHoursMilli: entry.machineHoursMilli,
    waterHoursMilli: entry.water?.hoursMilli ?? null,
    waterLakeId: entry.water?.lakeId ?? null,
    payMode: entry.payMode,
    responsible: entry.responsibleId
      ? {
          kind: USERS.some((user) => user.id === entry.responsibleId)
            ? ('USER' as const)
            : ('EMPLOYEE' as const),
          id: entry.responsibleId,
        }
      : null,
    pieceUnit: entry.pieceUnit === null ? null : entry.pieceUnit === 'WORK' ? 'TASK' : 'TREE',
    ...(money
      ? { pieceRateE4: entry.pieceRate === null ? null : Math.round(entry.pieceRate * 100) }
      : {}),
    pieceQtyMilli: entry.piece?.payQuantityMilli ?? null,
    pieceQtyCalcMilli: entry.piece ? (entry.actualMilli ?? entry.piece.payQuantityMilli) : null,
    pieceEstimated: entry.piece ? entry.pieceUnit === 'TREE' && !entry.piece.rowRanges : null,
    pieceRows: entry.piece?.rowRanges ?? null,
    pieceRowsDiff: null,
    ...(money ? { pieceWage } : {}),
    pieceSplit: entry.piece?.rows.length
      ? entry.piece.rows.map((line) => ({
          label: line.name,
          quantityMilli: line.quantityMilli,
          ...(money && line.amount !== null ? { amount: line.amount } : {}),
        }))
      : null,
    pieceSplitDiff: null,
    // Not in the backend (b3.md R-4).
    fertigation: entry.fertigation,
  };
  if (shape === 'plain') return row;
  const listed = {
    ...row,
    crew,
    staffIds: entry.staffIds,
    names: entry.names,
    ...(hidesWage ? {} : { wageTotal: entry.wageTotal ?? 0 }),
  };
  if (shape === 'row') return listed;
  return {
    ...listed,
    planSize: entry.planLineCount,
    fullSize: fullSizeOf(entry),
    createdBy: entry.createdBy,
    completedBy: entry.completedBy,
    financeRecords,
    ...(money ? { wageDocNo: entry.wageDocNo } : {}),
    workers: [
      ...entry.crew.map((line, index) => ({
        lineNo: index + 1,
        categoryId: line.categoryId,
        employeeId: null,
        headcount: line.headcount,
        gender: line.gender,
        ...(hidesWage ? {} : { rate: line.rate }),
      })),
      ...entry.staffIds.map((employeeId, index) => ({
        lineNo: crew.length + index + 1,
        categoryId: null,
        employeeId,
        headcount: 1,
        gender: null,
        rate: null,
      })),
    ],
    attendeeIds: entry.attendeeIds,
    harvest,
    materials,
    fuel,
  };
};
const machineOf = (id: string, farmId: string) =>
  MACHINES.find((item) => item.id === id && item.farmId === farmId);
const liveMachineOf = (id: string, farmId: string) =>
  MACHINES.find((item) => item.id === id && item.farmId === farmId && item.deletedAt === null);

/** The day-over reason's length in characters (code points), when it is needed (BE DAY_OVER_REASON). */
const DAY_OVER_REASON = { min: 5, max: 200 };
type PlanAnswerExtras = {
  dayOver: { reason: string; items: ReturnType<typeof attendanceGate>['items'] } | null;
  reiWarnings: {
    kind: 'HAND' | 'MACHINE';
    safeOn: string;
    items: { materialId: string; appliedOn: string; safeOn: string }[];
    workEntryId: string;
  }[];
};
/** What a plan's 201 kept beside its rows (the day-over, the warnings), for a clientUuid replay. */
const planAnswers = new Map<string, PlanAnswerExtras>();

/**
 * openapi `WorkPlanResponseDTO` of a plan's rows: the wage total (0 for a piece plan: no day wage), the crew lines and
 * the plain rows.
 */
function planAnswer(planId: string, rows: StoredWorkEntry[], request: Request) {
  const [first] = rows;
  const detail = first ? served(first, request) : null;
  const extras = planAnswers.get(planId);
  return {
    id: planId,
    farmId: first?.farmId ?? '',
    businessDate: first?.businessDate ?? '',
    wageTotal: first?.wageTotal ?? 0,
    payMode: first?.payMode ?? 'DAILY',
    responsible: detail?.responsible ?? null,
    dayOver: extras?.dayOver ?? null,
    workers: detail && 'workers' in detail ? detail.workers : [],
    entries: rows.map((row) => served(row, request, undefined, 'plain')),
    reiWarnings: extras?.reiWarnings ?? [],
  };
}
const plantedVarieties = (parcelId: string | null) =>
  new Set(db.plantings.filter((item) => item.parcelId === parcelId).map((item) => item.varietyId));
/** A live, active employee of the farm: who ordered the work is one, never a system user. */
const isEmployee = (id: string, farmId: string) =>
  EMPLOYEES.some((item) => item.id === id && item.farmId === farmId && item.active);
const driverOf = (id: string, farmId: string) =>
  EMPLOYEES.find(
    (item) => item.id === id && item.farmId === farmId && item.active && item.isDriver,
  );

/**
 * Driver pay of a line (R-39 + daily Task 8, AN-64): hours × hour rate; the day rate once per driver and day (another
 * completed line of that day already charged it -> 0); nothing for a monthly driver. Hours over the cap are invalid
 * (the complete answers 422) and price nothing. Unmasked; callers mask.
 */
function driverPayOf(
  entry: WorkEntry,
  hoursMilli: number | undefined,
): {
  pay: Omit<NonNullable<WorkEntry['driverPay']>, 'financeDocNo'>;
  dayAlreadyCharged: boolean;
} | null {
  const driver = entry.machineId && entry.driverId ? driverOf(entry.driverId, entry.farmId) : null;
  if (!driver?.payMode) return null;
  const hours = hoursMilli !== undefined && hoursMilli <= MAX_HOURS_MILLI ? hoursMilli : null;
  const base = { mode: driver.payMode, hoursMilli: hours };
  if (driver.payMode === 'HOURLY') {
    const rate = driver.hourRate ?? 0;
    return {
      pay: { ...base, rate, amount: Math.round(((hours ?? 0) * rate) / 1000) },
      dayAlreadyCharged: false,
    };
  }
  if (driver.payMode === 'DAILY') {
    const rate = driver.dayRate ?? 0;
    const charged = db.workEntries.some(
      (item) =>
        item.id !== entry.id &&
        item.driverId === driver.id &&
        item.businessDate === entry.businessDate &&
        (item.status === 'COMPLETED' || item.status === 'PARTIAL') &&
        item.driverPay?.mode === 'DAILY' &&
        (item.driverPay.amount ?? 0) > 0,
    );
    return { pay: { ...base, rate, amount: charged ? 0 : rate }, dayAlreadyCharged: charged };
  }
  return { pay: { ...base, rate: null, amount: 0 }, dayAlreadyCharged: false };
}

const nameOf = (id: string) =>
  staffNameOf(id) ?? USERS.find((item) => item.id === id)?.name ?? null;

/** Piece rate of a task: the plan's own, else the remembered one (AN-53). */
const pieceRateOf = (body: Plan, taskTypeId: string) =>
  body.pieceRates?.find((item) => item.taskTypeId === taskTypeId) ??
  db.taskPieceRates.get(taskTypeId);

/** Day wage, per worker line totals and the per-parcel shares, as the backend computes them (PF F-c, F-d). */
function wageOf(body: Plan) {
  // Piece pay has no day wage: the pay is fact × rate at completion.
  if (body.payMode === 'PIECE') return { total: 0, lineTotals: [], shares: [] };
  const lineTotals = body.workers.map(
    (line) => line.headcount * crewRate({ ...line, rate: line.rate ?? null }),
  );
  const total = lineTotals.reduce((sum, value) => sum + value, 0);
  return { total, lineTotals, shares: splitEvenly(total, body.entries.length) };
}

const refused = (rule: string, message: string, details: Record<string, unknown>) =>
  apiError(422, 'VALIDATION', message, { rule, details });

/** «Məsul şəxs» (openapi `responsibleId`): an active employee of the farm or a user who works on it (:357-364). */
const isResponsible = (id: string, farmId: string) =>
  EMPLOYEES.some((item) => item.id === id && item.farmId === farmId && item.active) ||
  USERS.some((user) => user.id === id && user.farms.some((farm) => farm.id === farmId));

/**
 * Plan rules (S6:96-99, PF F-e) with the backend's rule names and fields (BE work-plan.service.ts:88-620); returns an
 * error response or null.
 */
function planViolation(body: Plan, setsRate: boolean) {
  // The rate and the piece pay need «Günlük haqqı dəyişə bilər» on the farm (owner Q456 b, Z-13, BR-18; group RE5):
  // off for the Operator by default, which keeps the day wage (Q24 default; the Operator's piece plan is BR-19).
  const rated = body.workers.findIndex((line) => line.rate !== undefined);
  if (!setsRate && (rated >= 0 || body.payMode === 'PIECE')) {
    return refused('3.6.4-rate', 'Your role does not set a rate', {
      field: rated >= 0 ? `workers[${String(rated)}].rate` : 'pieceRates',
    });
  }
  if (body.payMode === 'DAILY' && body.pieceRates !== undefined) {
    return refused('3.6.5-piece-rate', 'A day-paid plan has no piece rates', {
      field: 'pieceRates',
    });
  }
  // Piece pay is for day workers only (owner rule 2026-10-28; the mock's, the backend counts staff as heads): the
  // backend's «a piece plan has a day-paid line» (:285).
  if (body.payMode === 'PIECE' && (body.staffIds.length > 0 || body.workers.length === 0)) {
    return refused('3.6.5-crew', 'A piece-paid plan has day-paid lines only', {
      field: 'workers',
    });
  }
  const heads = body.workers.reduce((sum, line) => sum + line.headcount, 0) + body.staffIds.length;
  if (heads === 0) {
    return refused('3.6.5-crew', 'A crew has at least one worker', { field: 'workers' });
  }
  const daily = new Set(
    WORKER_CATEGORIES.filter((item) => item.farmId === body.farmId && item.kind === 'DAILY').map(
      (item) => item.id,
    ),
  );
  const unknown = body.workers.findIndex((line) => !daily.has(line.categoryId));
  if (unknown >= 0) {
    return refused('3.10.5-fk', 'Unknown category', {
      field: `workers[${String(unknown)}].categoryId`,
    });
  }
  if (!isResponsible(body.responsibleId, body.farmId)) {
    return refused('3.6.5-responsible', 'Name the plan’s responsible person', {
      field: 'responsibleId',
    });
  }
  // A role that reads finance rates each task of the rows once, none extra (BE work-plan.service.ts:313-320).
  if (body.payMode === 'PIECE' && setsRate) {
    if (!body.pieceRates) {
      return refused('3.6.5-piece-rate', 'A piece-paid plan rates each of its task types', {
        field: 'pieceRates',
      });
    }
    const tasks = new Set(body.entries.map((line) => line.taskTypeId));
    const extra = body.pieceRates.findIndex(
      (item, index, all) =>
        !tasks.has(item.taskTypeId) ||
        all.findIndex((other) => other.taskTypeId === item.taskTypeId) !== index,
    );
    if (extra >= 0) {
      return refused('3.6.5-piece-rate', 'Each piece rate names a task type of the rows, once', {
        field: `pieceRates[${String(extra)}].taskTypeId`,
      });
    }
  }
  for (const [index, line] of body.entries.entries()) {
    const at = (field: string) => `entries[${String(index)}].${field}`;
    const parcel = parcelOf(line.parcelId, body.farmId);
    const taskType = taskOf(line.taskTypeId, body.farmId);
    if (!parcel) return refused('3.10.5-fk', 'Unknown parcel', { field: at('parcelId') });
    if (!taskType) return refused('3.10.5-fk', 'Unknown task type', { field: at('taskTypeId') });
    // BE work-plan.service.ts:570-573 (W12 T-12.4, P:13968): the base «Suvarma» is logged in «Suvarma & Göllər».
    if (taskType.systemKey === 'IRRIGATION') {
      return refused(
        '3.6.5-irrigation',
        'Irrigation is logged in «Suvarma & Göllər», not planned here',
        {
          field: at('taskTypeId'),
        },
      );
    }
    // M-7 (work-plan.service.ts:534-541, `lockUsable`): a live card; a deleted one is refused like an unknown one.
    if (line.machineId && liveMachineOf(line.machineId, body.farmId)?.class !== 'SELF_PROPELLED') {
      return refused('3.10.5-fk', 'Unknown machine or wrong class', { field: at('machineId') });
    }
    if (line.implementId && liveMachineOf(line.implementId, body.farmId)?.class !== 'IMPLEMENT') {
      return refused('3.10.5-fk', 'Unknown implement or wrong class', {
        field: at('implementId'),
      });
    }
    // The driver drives the row's machine and is not also counted as monthly staff (AN-63, S6:179; :478-500).
    if (line.driverId && (!line.machineId || body.staffIds.includes(line.driverId))) {
      return refused('3.6.5-driver', 'The driver drives the machine and is not in the crew', {
        field: at('driverId'),
      });
    }
    if (line.driverId && !driverOf(line.driverId, body.farmId)) {
      return refused('3.10.5-fk', 'Unknown driver', { field: at('driverId') });
    }
    if (line.bothVarieties) {
      return refused('3.6.5-variety', 'Name one target variety or several, not both', {
        field: at('varietyIds'),
      });
    }
    if (body.payMode === 'PIECE') {
      // An observation has no quantity to pay by (:329); every task needs a rate (:314, :337).
      if (taskType.unit === null) {
        return refused('3.6.5-piece-rate', 'An observation is not paid by the work', {
          field: at('taskTypeId'),
        });
      }
      // A role that reads finance types each rate; the others' remembered rate applies (:331-338).
      const rate = setsRate
        ? body.pieceRates?.find((item) => item.taskTypeId === line.taskTypeId)
        : pieceRateOf(body, line.taskTypeId);
      if (!rate) {
        return refused(
          '3.6.5-piece-rate',
          'A piece-paid plan rates each of its task types',
          setsRate
            ? { field: 'pieceRates', taskTypeId: line.taskTypeId }
            : { field: at('taskTypeId') },
        );
      }
      // TREE only on a task counted in rows (P:13975, :342).
      const unitIndex = body.pieceRates?.findIndex((item) => item.taskTypeId === line.taskTypeId);
      if (rate.unit === 'TREE' && taskType.unit !== 'cərgə') {
        return refused('3.6.5-piece-rate', 'Per tree only on a task counted in rows', {
          field:
            unitIndex === undefined || unitIndex < 0
              ? at('taskTypeId')
              : `pieceRates[${String(unitIndex)}].unit`,
        });
      }
    }
    const ranges = (line.rowRanges ?? []).toSorted((a, b) => a.fromRow - b.fromRow);
    if (
      ranges.some(
        (range, i) =>
          range.toRow < range.fromRow ||
          range.toRow > parcel.rowCount ||
          (i > 0 && range.fromRow <= (ranges[i - 1]?.toRow ?? 0)),
      )
    ) {
      return refused('3.6.5-rows', 'The target rows lie inside the parcel and do not overlap', {
        field: at('rowRanges'),
        rowCount: parcel.rowCount,
      });
    }
    const planted = plantedVarieties(line.parcelId);
    const off = line.varietyIds.findIndex((id) => !planted.has(id));
    if (off >= 0) {
      return refused('3.6.5-variety', 'The variety is not planted on the target rows', {
        field: line.varietyKey === 'varietyId' ? at('varietyId') : at(`varietyIds[${String(off)}]`),
      });
    }
  }
  return null;
}

/**
 * The checks the prototype runs after the period lock (P:14159-14166): an implement without its tractor, then a harvest
 * dated before the kvartal's first planting (R-17). Field-work check order, FW-12 gate G-13.
 */
function afterLockViolation(body: Plan) {
  for (const [index, line] of body.entries.entries()) {
    // An implement is towed by a self-propelled machine; both live on this farm (S12:263, S12:304).
    if (line.implementId && !line.machineId) {
      return refused('3.12.5-implement', 'An implement needs a machine', {
        field: `entries[${String(index)}].implementId`,
      });
    }
  }
  for (const [index, line] of body.entries.entries()) {
    const earliest = db.plantings
      .filter((item) => item.parcelId === line.parcelId)
      .map((item) => item.plantDate)
      .sort()[0];
    if (
      taskOf(line.taskTypeId, body.farmId)?.systemKey === 'HARVEST' &&
      earliest &&
      body.businessDate < earliest
    ) {
      // The backend blames the line's parcel (BE work-plan.service.ts:586).
      return refused('R-17', 'Harvest before the first planting', {
        field: `entries[${String(index)}].parcelId`,
        firstPlantedOn: earliest,
      });
    }
  }
  return null;
}

/** Head count of an entry (R-27: includes named monthly staff). */
export const headsOf = (entry: Pick<WorkEntry, 'crew' | 'staffIds'>) =>
  entry.crew.reduce((sum, line) => sum + line.headcount, 0) + entry.staffIds.length;

/** Output per head of an entry, unit × 1000. */
const perHead = (entry: Pick<WorkEntry, 'crew' | 'staffIds'>, actualMilli: number) => {
  const heads = headsOf(entry);
  return heads > 0 ? Math.floor(actualMilli / heads) : 0;
};

/** Per-head outputs (unit × 1000, ascending) of the last 10 completed lines of a task on an orchard (R-27). */
export function medianSamples(farmId: string, taskTypeId: string) {
  return db.workEntries
    .filter(
      (item) =>
        item.status === 'COMPLETED' &&
        item.farmId === farmId &&
        item.taskTypeId === taskTypeId &&
        (item.actualMilli ?? 0) > 0,
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 10)
    .map((item) => perHead(item, item.actualMilli ?? 0))
    .sort((a, b) => a - b);
}

/**
 * The registry hand norm of a line's task (P:15125-15130, AN-225): the orchard's own value, else the first other
 * orchard's of the same task name; unit × 1000.
 */
function handNormMilli(entry: WorkEntry) {
  const own = TASK_TYPES.find((item) => item.id === entry.taskTypeId);
  if (!own || own.unit === null) return null;
  const source =
    (own.norm ?? 0) > 0
      ? own
      : TASK_TYPES.find((item) => item.name === own.name && (item.norm ?? 0) > 0);
  return source?.norm ? Math.round(source.norm * 1000) : null;
}

/**
 * Norm check (R-27, PF F-j, P:15125-15136): the registry hand norm (own, then another orchard's), else the median of
 * the last 10 completed lines of the same task; < 5 samples and no hand norm = no check.
 */
export function normCheck(entry: WorkEntry, actualMilli: number) {
  const samples = medianSamples(entry.farmId, entry.taskTypeId);
  const manual = handNormMilli(entry);
  if (manual === null && samples.length < 5) return null;
  const middle = Math.floor(samples.length / 2);
  const median =
    manual ??
    (samples.length % 2
      ? (samples[middle] ?? 0)
      : Math.floor(((samples[middle - 1] ?? 0) + (samples[middle] ?? 0)) / 2));
  const actualPerHeadMilli = perHead(entry, actualMilli);
  return {
    // More than the orchard's «Norma kənarlaşma həddi» below the norm (default 20 %: × 5 < × 4).
    belowNorm: actualPerHeadMilli * 100 < median * (100 - settingOf(entry.farmId, 'normPct')),
    medianMilli: median,
    actualPerHeadMilli,
    sampleCount: manual === null ? samples.length : 0,
    source: manual === null ? ('MEDIAN' as const) : ('MANUAL' as const),
  };
}

/**
 * The below-norm figures stored with the reason (P:15242 `normaAlti`, AN-163, inferred): totals over the heads, the
 * shortfall never negative, its % of the norm (0 when the norm is 0); the norm's source (hand norm or median, AN-225).
 */
function belowNormOf(
  entry: WorkEntry,
  norm: NonNullable<ReturnType<typeof normCheck>>,
  actualMilli: number,
  reason: string,
): NonNullable<WorkEntry['belowNorm']> {
  const heads = headsOf(entry);
  const taskType = taskOf(entry.taskTypeId, entry.farmId);
  const normTotalMilli = norm.medianMilli * heads;
  const perHeadShort = Math.max(0, norm.medianMilli - norm.actualPerHeadMilli);
  return {
    reason,
    heads,
    unit: taskType?.unit ?? '',
    isHarvest: taskType?.systemKey === 'HARVEST',
    normPerHeadMilli: norm.medianMilli,
    actualPerHeadMilli: norm.actualPerHeadMilli,
    normTotalMilli,
    actualTotalMilli: heads > 0 ? actualMilli : 0,
    shortfallMilli: heads > 0 ? Math.max(0, normTotalMilli - actualMilli) : perHeadShort,
    shortfallPct: norm.medianMilli > 0 ? Math.round((perHeadShort * 100) / norm.medianMilli) : 0,
    source: norm.source,
    sampleCount: norm.sampleCount,
  };
}

/** Batches of the farm a field-work line may spend from (saplings never, M-o). */
const spendableBatches = (farmId: string) =>
  db.stockBatches.filter((item) => item.farmId === farmId && !item.isSeedling);

/** Stock and dose figures of the material lines (PF F-i, F-k); `invalid` = a line names a foreign batch. */
function materialFigures(
  entry: WorkEntry,
  body: {
    materials?: z.infer<typeof completeBody>['materials'];
    solutionMilli?: number | undefined;
  },
  tankCount = 0,
) {
  const lines = body.materials ?? [];
  const batches = spendableBatches(entry.farmId);
  const invalid = lines.some(
    (line) =>
      !batches.some(
        (batch) =>
          batch.materialId === line.materialId && (!line.batchId || batch.id === line.batchId),
      ),
  );
  const { takes, stockShort } = allocate(lines, batches);
  const parcel = parcelOf(entry.parcelId, entry.farmId);
  const rowsCovered = (entry.rowRanges ?? []).reduce(
    (sum, range) => sum + range.toRow - range.fromRow + 1,
    0,
  );
  // /ha norms use the line's rows when it names them, else the whole parcel (PF F-k).
  const areaM2 = !parcel
    ? 0
    : rowsCovered > 0 && parcel.rowCount > 0
      ? Math.round((parcel.areaM2 * rowsCovered) / parcel.rowCount)
      : parcel.areaM2;
  const dose = lines.length
    ? doseCheck(takes, {
        solutionMilli: body.solutionMilli ?? 0,
        tankCount,
        areaM2,
        areaScope: rowsCovered > 0 ? 'ROWS' : 'PARCEL',
        farmId: entry.farmId,
      })
    : null;
  return { invalid, takes, stockShort, dose };
}

type PieceKeys = Pick<z.infer<typeof completeBody>, 'pieceSplit' | 'pieceRowRanges' | 'pieceTrees'>;
/** The flat piece keys (openapi) as the pay rule reads them: a split is «hər işçiyə ayrıca». */
const pieceBodyOf = (body: PieceKeys) => ({
  mode: body.pieceSplit ? ('EACH' as const) : ('CREW' as const),
  rows: body.pieceSplit?.map((line) => ({ name: line.label, quantityMilli: line.quantityMilli })),
  rowRanges: body.pieceRowRanges,
  treesOverride: body.pieceTrees,
});

/** Piece pay of a line (AN-53); null for a day-wage line. */
const pieceOf = (entry: WorkEntry, factMilli: number | undefined, body: PieceKeys) =>
  entry.payMode === 'PIECE'
    ? piecePay(entry, factMilli ?? 0, parcelOf(entry.parcelId, entry.farmId), pieceBodyOf(body))
    : null;

/** The preview's `piece`: the money keys left out without the money read. */
function pieceServed(piece: ReturnType<typeof pieceOf>, money: boolean) {
  if (!piece || money) return piece;
  const {
    rateE4: _rateE4,
    amount: _amount,
    perHead: _perHead,
    rowAmounts: _rowAmounts,
    ...figures
  } = piece;
  return figures;
}

/** The same rule the app uses (shared from the feature): irrigation, not an observation, not cancelled (AN-68). */
const isIrrigation = (entry: WorkEntry) =>
  needsWaterFact(entry, taskOf(entry.taskTypeId, entry.farmId));

const waterRefusal = (field: string, message: string) =>
  apiError(422, 'VALIDATION', message, { rule: '3.6.5-water', details: { field } });
const lakeRefusal = (message: string) =>
  apiError(422, 'VALIDATION', message, { rule: '3.10.5-fk', details: { field: 'waterLakeId' } });

/**
 * A lake the fact may name (BE work-entry.repo `holdWaterLake`): a new choice is a live, active lake of the farm; one
 * the line already names may stay archived (review C2). Null = none.
 */
const lakeHolds = (farmId: string, lakeId: string | null, isNewChoice: boolean) =>
  lakeId === null ||
  LAKES.some(
    (lake) => lake.id === lakeId && lake.farmId === farmId && (!isNewChoice || !lake.archived),
  );

/**
 * W12 T-12.4 (BE work-completion.service.ts `waterGate`): a WATER work says its hours and names its lake, the key sent
 * even for none (null); any other work carries neither (422 3.6.5-water on the field); the lake is a live, active lake
 * of the farm (422 3.10.5-fk). Answers the fact to store, null for a work outside the group, or the refusal.
 */
function waterGate(
  entry: WorkEntry,
  body: { waterHoursMilli?: number; waterLakeId?: string | null },
) {
  if (!isIrrigation(entry)) {
    if (body.waterHoursMilli === undefined && body.waterLakeId === undefined) return null;
    return waterRefusal(
      body.waterHoursMilli !== undefined ? 'waterHoursMilli' : 'waterLakeId',
      'Only a water work carries water hours and a lake',
    );
  }
  if (body.waterHoursMilli === undefined) {
    return waterRefusal('waterHoursMilli', 'A water work says how many hours the water ran');
  }
  if (body.waterLakeId === undefined) {
    return waterRefusal(
      'waterLakeId',
      'A water work names its lake, or null for none (a tank, a canal)',
    );
  }
  if (!lakeHolds(entry.farmId, body.waterLakeId, true)) {
    return lakeRefusal('The lake is not a live, active lake of the farm');
  }
  return { lakeId: body.waterLakeId, hoursMilli: body.waterHoursMilli };
}

/**
 * The piece keys a line refuses (BE work-completion.service.ts:404-484, 952-979), in the backend's order: the rows
 * worked inside the parcel and the target and as many as the fact's rows, a hand count no more than the trees there,
 * a split in rows no more than the target's / parcel's rows, the count never with a split. Null = they hold.
 */
function pieceViolation(entry: WorkEntry, factMilli: number, body: PieceKeys) {
  const refused = (rule: string, details: Record<string, unknown>) =>
    apiError(422, 'VALIDATION', 'The piece keys do not hold', { rule, details });
  const parcel = parcelOf(entry.parcelId, entry.farmId);
  const isTree = entry.pieceUnit === 'TREE';
  const sent = (['pieceRowRanges', 'pieceTrees', 'pieceSplit'] as const).find(
    (key) => body[key] !== undefined,
  );
  if (sent && factMilli === 0) return refused('3.6.5-piece-rate', { field: sent });
  if (!isTree && (body.pieceRowRanges || body.pieceTrees !== undefined)) {
    return refused('3.6.5-piece-rate', {
      field: body.pieceRowRanges ? 'pieceRowRanges' : 'pieceTrees',
    });
  }
  if (body.pieceSplit && body.pieceTrees !== undefined) {
    return refused('3.6.5-piece-rate', { field: 'pieceSplit' });
  }
  const target = entry.rowRanges?.length ? entry.rowRanges : null;
  const rowCount = parcel?.rowCount ?? 0;
  const rowsOf = (ranges: { fromRow: number; toRow: number }[]) =>
    ranges.reduce((sum, range) => sum + range.toRow - range.fromRow + 1, 0);
  const given = body.pieceRowRanges
    ? [...body.pieceRowRanges].sort((a, b) => a.fromRow - b.fromRow)
    : null;
  if (
    given?.some(
      (range, index) =>
        range.fromRow < 1 ||
        range.toRow < range.fromRow ||
        range.toRow > rowCount ||
        (index > 0 && range.fromRow <= (given[index - 1]?.toRow ?? 0)),
    )
  ) {
    return refused('3.6.5-rows', { field: 'pieceRowRanges', rowCount });
  }
  if (
    given &&
    target &&
    !given.every((range) =>
      target.some((run) => run.fromRow <= range.fromRow && range.toRow <= run.toRow),
    )
  ) {
    return refused('3.6.5-rows', { field: 'pieceRowRanges', rowRanges: target });
  }
  if (given && rowsOf(given) * 1000 !== factMilli) {
    return refused('3.6.5-piece-rows', { field: 'pieceRowRanges', factRows: factMilli / 1000 });
  }
  const perRow = rowCount > 0 ? (parcel?.treeCount ?? 0) / rowCount : 0;
  const maxTrees = target ? Math.round(rowsOf(target) * perRow) : (parcel?.treeCount ?? 0);
  if (isTree && body.pieceTrees !== undefined && body.pieceTrees > maxTrees) {
    return refused('3.6.5-piece-rate', { field: 'pieceTrees', max: maxTrees });
  }
  const splitMilli = (body.pieceSplit ?? []).reduce((sum, line) => sum + line.quantityMilli, 0);
  if (isTree && body.pieceSplit && splitMilli > maxTrees * 1000) {
    return refused('3.6.5-piece-rate', { field: 'pieceSplit', max: maxTrees });
  }
  const workRows = target ? rowsOf(target) : rowCount;
  if (
    !isTree &&
    body.pieceSplit &&
    taskOf(entry.taskTypeId, entry.farmId)?.unit === 'cərgə' &&
    splitMilli > workRows * 1000
  ) {
    return refused('3.6.5-piece-rate', { field: 'pieceSplit', maxMilli: workRows * 1000 });
  }
  return null;
}

const findEntry = (id: unknown, farmId: string | null) =>
  db.workEntries.find((item) => item.id === id && item.farmId === farmId);

/** Fact of a line: harvest = Σ split (R-09), else the measured quantity. */
const factOf = (
  isHarvest: boolean,
  body: { actualMilli?: number | undefined; harvest?: { quantityGram: number }[] | undefined },
) =>
  isHarvest
    ? (body.harvest ?? []).reduce((sum, row) => sum + row.quantityGram, 0)
    : body.actualMilli;

/**
 * The journal file «Sahə işləri jurnalı» (`fw`, P:14249, AN-144): every line of the orchards in scope (`fwAllScoped`
 * P:11005: no date, kvartal, status, group or search filter), the stored order (newest created first, P:10994), each
 * cell the text the journal shows (the Azerbaijani file, whatever the screen language). İş is the task name without the
 * fertigation suffix (`w.type`); Fakt is empty on a pending line (`w.actual || ''`). No money column (P:14236).
 */
export function workCsvRows(farms: readonly { id: string; name: string }[], isOneFarm: boolean) {
  const az = i18n.getFixedT('az');
  // Header column 4: the one orchard's own term, the base term over several (gate G-11, Q128, Q137 a; AN-144).
  const headTerm =
    isOneFarm && farms[0]
      ? (FARM_SETTINGS[farms[0].id]?.terminologyL2 ?? az('farm.terms.level2'))
      : az('farm.terms.level2');
  const parcelText = (entry: WorkEntry) => {
    // An imported line without a kvartal: «—» as the journal (`block:(o.vals.kv||'—')` P:9552; gate IM G-1, Q173 a).
    if (entry.parcelId === null) return '—';
    const term = FARM_SETTINGS[entry.farmId]?.terminologyL2 ?? az('farm.terms.level2');
    const parcel = db.parcels.find((item) => item.id === entry.parcelId);
    const position = parcel ? parcel.position : entry.parcelNo;
    const label =
      position === null
        ? term
        : az('land.parcelLabel', {
            ordinal: formatOrdinalAz(position),
            n: position,
            term: term.toLocaleLowerCase('az'),
          });
    if (!parcel) return label;
    const product = PRODUCTS.find((item) => item.id === parcel.productId)?.name ?? '';
    return az('fieldWork.parcelName', { product, label });
  };
  const varietyName = (id: string) => VARIETIES.find((item) => item.id === id)?.name ?? '—';
  const body = db.workEntries
    .filter((entry) => farms.some((farm) => farm.id === entry.farmId))
    .toSorted(
      (a, b) =>
        b.createdAt.localeCompare(a.createdAt) ||
        b.docNo.localeCompare(a.docNo, 'az', { numeric: true }),
    )
    .map((entry) => {
      const task = TASK_TYPES.find((item) => item.id === entry.taskTypeId);
      return [
        entry.docNo,
        formatDate(entry.businessDate),
        farms.find((farm) => farm.id === entry.farmId)?.name ?? '',
        parcelText(entry),
        // The stored name (R-25, owner Q249 a); the unit of the fact still by id.
        entry.taskName,
        // An imported line stores «—» for the plan and for no crew (`plan:'—'`, `crew:'—'` P:9553-9554; gate IM G-2).
        entry.imported ? '—' : entry.planText,
        entry.status === 'PENDING'
          ? ''
          : // The prototype stores the typed text with plain spaces (P:15240).
            factText(
              entry,
              { text: task?.unit ?? null, label: task?.unit ?? null },
              varietyName,
              az,
            ).replace(/\s+/g, ' '),
        az(`fieldWork.status.${entry.status}`),
        // The one stored crew text, as the «KİM» record cell (`w.crew`, P:14249; gate G-10); a line with no crew
        // (an observation) writes none (`w.crew||''`).
        entryCrewText(entry) || (entry.imported ? '—' : ''),
      ];
    });
  return [['Sənəd', 'Tarix', 'Bağ', headTerm, 'İş', 'Plan', 'Fakt', 'Status', 'Briqada'], ...body];
}

const importBody = z.object({
  farmId: z.string().min(1),
  dryRun: z.boolean(),
  rows: z.array(
    z.object({
      // BE `WORK_IMPORT_LIMIT`: line 1 is the header; a cell holds 120 characters, the note 500.
      line: z.number().int().min(2),
      date: z.string().max(120),
      task: z.string().max(120),
      kv: z.string().max(120),
      who: z.string().max(120),
      count: z.string().max(120),
      qty: z.string().max(120),
      note: z.string().max(500),
    }),
  ),
});
type ImportBody = z.infer<typeof importBody>;
type ImportError = { code: string; value: string };

/** «D.M.YYYY», «D/M/YYYY» or «YYYY-MM-DD» as ISO; `invalid` = no such day or a year outside 2000-2100 (P:9453-9459). */
function importDate(raw: string): { iso: string } | 'format' | 'invalid' {
  const dmy = /^(\d{1,2})[./](\d{1,2})[./](\d{4})$/.exec(raw);
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  const parts = dmy ? [dmy[3], dmy[2], dmy[1]] : iso ? [iso[1], iso[2], iso[3]] : null;
  if (!parts) return 'format';
  const [year, month, day] = parts.map(Number) as [number, number, number];
  // A real calendar day (owner Q178 a; the prototype checked 1-31 / 1-12 only).
  const date = new Date(Date.UTC(year, month - 1, day));
  if (year < 2000 || year > 2100 || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return 'invalid';
  }
  return { iso: date.toISOString().slice(0, 10) };
}

/** The prototype's folded task name (`_nrmNm`, P:7747): lower case, no marks, ə → e, ı → i, letters and digits only. */
const foldTask = (name: string) =>
  name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ə/g, 'e')
    .replace(/ı/g, 'i')
    .replace(/[^a-z0-9]+/g, '');

/**
 * The journal import dry run (AN-201, prototype rules P:9452-9475 in their order, owner answers Q160 b, Q163 b,
 * Q173 .. Q179 a, Q196 b): date format, a real day in 2000-2100, a closed period of the orchard (the lock day closed);
 * a filled «İşçi sayı» / «Fakt» that is not a whole-cell number, a head count that is not whole; a task shorter than
 * 2, a task not in the orchard's catalogue (exact, else the folded name; an observation task counts and keeps no
 * quantity); a filled kvartal that is not one of the orchard's (full name or label, any one word where the term goes,
 * Azerbaijani case) or fits two; the same date, task, kvartal and quantity earlier in the file; a line of the orchard
 * with them (cancelled ones aside) = skipped; else new. The values are the catalogue task, the kvartal's full name and the normalised numbers.
 */
function planJournalImport({ farmId, rows }: ImportBody) {
  const az = i18n.getFixedT('az');
  const term = (
    FARM_SETTINGS[farmId]?.terminologyL2?.trim() || az('farm.terms.level2')
  ).toLocaleLowerCase('az');
  const fold = (text: string) => text.toLocaleLowerCase('az');
  const tasks = TASK_TYPES.filter((item) => item.farmId === farmId && item.active);
  const parcels = db.parcels
    .filter((item) => item.farmId === farmId && item.status === 'ACTIVE')
    .map((parcel) => {
      const product = PRODUCTS.find((item) => item.id === parcel.productId)?.name ?? '';
      const spelled = (word: string) => {
        const label =
          parcel.position === null
            ? word
            : az('land.parcelLabel', {
                ordinal: formatOrdinalAz(parcel.position),
                n: parcel.position,
                term: word,
              });
        return { label, name: az('fieldWork.parcelName', { product, label }) };
      };
      const own = spelled(term);
      // Owner Q196 b (wider): the word where the term goes is not checked (the orchard's own, «kvartal», «parsel» or any
      // one word): the place is its product and number, «{product} bağı · {n}-ci …» or «{n}-ci …».
      const bare = spelled('');
      const prefixes = [bare.name, ...(parcel.position === null ? [] : [bare.label])].map(fold);
      const fits = (cell: string) =>
        [own.label, own.name].some((spelling) => fold(spelling) === fold(cell)) ||
        prefixes.some(
          (prefix) =>
            fold(cell).startsWith(prefix) && /^\S+$/u.test(fold(cell).slice(prefix.length)),
        );
      return { parcel, ...own, fits };
    });
  const seen = new Set<string>();
  const planned = rows.map((row) => {
    const [dateRaw, taskRaw, kvRaw, who, countCell, qtyCell, note] = [
      row.date,
      row.task,
      row.kv,
      row.who,
      row.count,
      row.qty,
      row.note,
    ].map((value) => value.trim()) as [string, string, string, string, string, string, string];
    const date = importDate(dateRaw);
    const countMilli = countCell ? importNumber(countCell, 1000) : 0;
    const qtyMilli = qtyCell ? importNumber(qtyCell, 1000) : 0;
    const task =
      tasks.find((item) => item.name === taskRaw) ??
      tasks.find((item) => foldTask(item.name) === foldTask(taskRaw));
    const matches = kvRaw ? parcels.filter((item) => item.fits(kvRaw)) : [];
    const parcel = matches.length === 1 ? matches[0] : undefined;
    // Owner Q175 a: an observation keeps no quantity.
    const isObservation = task?.unit === null;
    const number = (milli: number | null, cell: string) =>
      milli === null || !cell ? cell : String(milli / 1000);
    const values = {
      date: dateRaw,
      task: task?.name ?? taskRaw,
      kv: parcel?.name ?? kvRaw,
      who,
      count: number(countMilli, countCell),
      qty: isObservation && qtyMilli !== null ? '' : number(qtyMilli, qtyCell),
      note,
    };
    const keptMilli = isObservation ? 0 : (qtyMilli ?? 0);
    const error = ((): ImportError | null => {
      if (date === 'format') return { code: 'DATE_FORMAT', value: dateRaw };
      if (date === 'invalid') return { code: 'DATE_INVALID', value: dateRaw };
      if (isLocked(farmId, date.iso)) return { code: 'LOCKED', value: dateRaw };
      if (countMilli === null) return { code: 'COUNT_NOT_NUMBER', value: countCell };
      if (countMilli % 1000 !== 0) return { code: 'COUNT_NOT_WHOLE', value: countCell };
      if (qtyMilli === null) return { code: 'QTY_NOT_NUMBER', value: qtyCell };
      if (taskRaw.length < 2) return { code: 'TASK_EMPTY', value: taskRaw };
      if (!task) return { code: 'UNKNOWN_TASK', value: taskRaw };
      if (kvRaw && matches.length === 0) return { code: 'UNKNOWN_PARCEL', value: kvRaw };
      if (matches.length > 1) return { code: 'AMBIGUOUS_PARCEL', value: kvRaw };
      const key = `${date.iso}|${task.id}|${parcel?.parcel.id ?? ''}|${String(keptMilli)}`;
      if (seen.has(key)) return { code: 'DUPLICATE_IN_FILE', value: '' };
      seen.add(key);
      return null;
    })();
    if (error || typeof date !== 'object' || !task) {
      return { line: row.line, status: 'ERROR', error, values, write: null };
    }
    // Owner Q177 a: the orchard's own lines only; a cancelled line does not count.
    const existing = db.workEntries.some(
      (entry) =>
        entry.farmId === farmId &&
        entry.status !== 'CANCELLED' &&
        entry.businessDate === date.iso &&
        entry.taskTypeId === task.id &&
        entry.parcelId === (parcel?.parcel.id ?? null) &&
        (entry.actualMilli ?? 0) === keptMilli,
    );
    const count = (countMilli ?? 0) / 1000;
    return {
      line: row.line,
      status: existing ? 'UNCHANGED' : 'NEW',
      error: null,
      values,
      write: {
        date: date.iso,
        task,
        parcel: parcel?.parcel,
        // «{who} {n} nəfər», the crew alone without a count, none without a crew (P:9553).
        crewText: who ? (count > 0 ? `${who} ${String(count)} nəfər` : who) : '',
        // The detail's «İcra edənlər» line: the crew with its count, one without a count (`count:(cn||1)`, P:9553).
        importedCrew: who ? { name: who, headcount: count > 0 ? count : 1 } : null,
        actualMilli: keptMilli > 0 ? keptMilli : null,
        note,
      },
    };
  });
  const count = (status: string) => planned.filter((row) => row.status === status).length;
  const counts = { new: count('NEW'), unchanged: count('UNCHANGED'), error: count('ERROR') };
  // All or nothing (owner Q160 b): one error row and «Yaz» writes nothing.
  return { planned, counts: { ...counts, writable: counts.error > 0 ? 0 : counts.new } };
}

// `GET /v1/task-types` (with the registry fields) lives in ./taskTypes (RC5, AN-224).
export const fieldWorkHandlers = [
  // `GET /v1/worker-categories` lives in ./workerCategories (S3 RS2, AN-253) and `GET /v1/employees` in ./employees
  // (S3 RS1, AN-245): the registry and the pickers read one list each.

  // `GET /v1/machines/options` and `/v1/machine-types` live in ./machinery (TX1). Fuel tank options (openapi
  // `FuelTankOptionResponseDTO`, BW8g4): paged, live tanks of the farm, no money.
  http.get(`${v1}/fuel-tanks/options`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const farmId = farmIdOf(request);
    if (!farmId) return apiError(422, 'VALIDATION', 'farmId is required');
    return paged(tankOptions(db, farmId), request);
  }),

  http.get(`${v1}/work-entries`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const query = params(request);
    const scope = scopeOf(request);
    const [from, to] = [query.get('from') ?? '', query.get('to') ?? ''];
    // openapi `group` (GENERAL / WATER / CHEMICAL) against the stored group of the task (its current one).
    const group = GROUP_OF_API[query.get('group') ?? ''];
    const parcelId = query.get('parcelId');
    const links = workEntryFinanceRecords(scope);
    const rows = inJournalOrder(
      db.workEntries
        .filter((item) => scope.includes(item.farmId))
        .filter((item) => (!from || item.businessDate >= from) && (!to || item.businessDate <= to))
        .filter((item) => !parcelId || item.parcelId === parcelId)
        // `observation` (work-entry-list-query.dto.ts): only rows whose task type has no unit now; the agronomy feed.
        .filter(
          (item) =>
            query.get('observation') !== 'true' ||
            !TASK_TYPES.find((type) => type.id === item.taskTypeId)?.unit,
        )
        .filter((item) => !query.get('taskTypeId') || item.taskTypeId === query.get('taskTypeId'))
        .filter((item) => !query.has('status') || query.getAll('status').includes(item.status))
        .filter((item) => query.get('belowNorm') !== 'true' || item.belowNorm !== null)
        .filter((item) => query.get('doseDeviation') !== 'true' || item.doseDeviation !== null)
        .filter(
          (item) =>
            !group || TASK_TYPES.find((type) => type.id === item.taskTypeId)?.group === group,
        ),
    ).map((item) => served(item, request, links, 'row'));
    return paged(rows, request);
  }),

  // Before `/work-entries/:id`, which would otherwise take «attendance» as an id.
  http.get(`${v1}/work-entries/attendance`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const month = params(request).get('month') ?? '';
    if (!/^\d{4}-\d{2}$/.test(month)) {
      return apiError(422, 'VALIDATION', 'month (YYYY-MM) is required');
    }
    return ok(
      attendanceReport(
        scopeOf(request),
        month,
        db.workEntries,
        db.attendanceDays,
        seesMoney(request),
      ),
    );
  }),

  http.get(`${v1}/work-entries/:id`, async ({ request, params: route }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const found = findEntry(route.id, farmIdOf(request));
    return found ? ok(served(found, request)) : apiError(404, 'NOT_FOUND', 'Work entry not found');
  }),

  http.post(`${v1}/work-entries/preview`, async ({ request }) => {
    const denied = await guard(request, PLANNERS);
    if (denied) return denied;
    // The plan body (BW8g2) on this mock-only route (`pending`, BR-08); a line's unset parcel / task may be '' or left
    // out (FF-d-3), the save never gets either.
    const raw = (await request.json()) as { entries?: Record<string, unknown>[] };
    for (const entry of raw.entries ?? []) {
      entry.parcelId ??= '';
      entry.taskTypeId ??= '';
    }
    const parsed = planBody.safeParse(raw);
    if (!parsed.success) return apiError(422, 'VALIDATION', z.prettifyError(parsed.error));
    const plan = planOf(parsed.data, request);
    const { total, lineTotals, shares } = wageOf(plan);
    // The journal's rule (`served`): the day wage goes to the Operator too (Q540 a, FF-X-1), the Agronomist's follows his
    // money toggle (Q620 b; he is no planner today, so this branch waits for a per-farm role that may plan).
    const hidesWage = roleOf(request) === 'AGRONOMIST' && !seesMoney(request);
    const units = [
      ...new Set(plan.entries.flatMap((line) => [line.machineId ?? '', line.implementId ?? ''])),
    ].filter(Boolean);
    return ok({
      headcount: plan.workers.reduce((sum, line) => sum + line.headcount, 0) + plan.staffIds.length,
      wageTotal: hidesWage ? null : total,
      shares: hidesWage ? null : shares,
      lineTotals: hidesWage ? null : lineTotals,
      machineBusy: machineBusy(plan.farmId, units, db.workEntries),
      // FW-12 (AN-52 extension): the day-over of the plan's day (P:7523-7529).
      dayOver: attendanceGate(plan).dayOver,
      // AN-74: hand / machine re-entry per parcel line on the plan day (P:13937-13949).
      reEntry: plan.entries.flatMap((line, lineIndex) => {
        const wait = reEntryOf(
          {
            farmId: plan.farmId,
            parcelId: line.parcelId,
            businessDate: plan.businessDate,
            taskTypeId: line.taskTypeId,
            machineId: line.machineId ?? null,
          },
          true,
        );
        // At plan time there is no wash (reEntryOf); the check narrows the kind for the plan answer.
        if (!wait || wait.kind === 'WASH') return [];
        const { materialName, sprayedOn, days, safeFrom } = wait;
        return [{ lineIndex, kind: wait.kind, materialName, sprayedOn, days, safeFrom }];
      }),
    });
  }),

  http.post(`${v1}/work-entries`, async ({ request }) => {
    const denied = await guard(request, PLANNERS);
    if (denied) return denied;
    const parsed = createBody.safeParse(await request.json());
    if (!parsed.success) return apiError(422, 'VALIDATION', z.prettifyError(parsed.error));
    const { clientUuid, dayOverReason } = parsed.data;
    // The same clientUuid again answers the plan it created (3.0.5).
    const retryId = db.createdByClient.get(clientUuid);
    const retry = db.workEntries.filter((item) => item.planId === retryId);
    if (retryId && retry.length) return ok(planAnswer(retryId, retry, request), 201);
    const plan = planOf(parsed.data, request);
    const violation = planViolation(
      plan,
      toggleOnRequest(request, 'fieldWork.SET_DAY_RATE', [plan.farmId]),
    );
    if (violation) return violation;
    // R-52 (S16 #21): a plan on a closed day could never be completed.
    if (isLocked(plan.farmId, plan.businessDate)) {
      return locked([plan.farmId], plan.businessDate);
    }
    const afterLock = afterLockViolation(plan);
    if (afterLock) return afterLock;
    // N2 after the lock, like the prototype's gate order (P:14174-14184, FW-12); the day-over after it (BE :450-460).
    const gate = attendanceGate(plan);
    if (gate.violation) {
      return refused('3.6.5-N2', 'The day’s attendance does not hold the plan', gate.violation);
    }
    const reason = dayOverReason?.trim();
    if (gate.items.length > 0) {
      if (reason === undefined) {
        return refused('3.6.5-day-over', 'The day’s plans use more day-paid heads than came', {
          field: 'dayOverReason',
          items: gate.items,
        });
      }
      // In characters (code points), as the backend counts them.
      const length = Array.from(reason).length;
      if (length < DAY_OVER_REASON.min || length > DAY_OVER_REASON.max) {
        return refused('3.6.5-day-over', 'The reason is 5 to 200 characters', {
          field: 'dayOverReason',
          ...DAY_OVER_REASON,
        });
      }
    }
    // Kept only with a day-over (P:14207): sent when not needed, neither refused nor kept.
    const dayOver = gate.items.length > 0 && reason ? { reason, items: gate.items } : null;
    const { total, lineTotals, shares } = wageOf(plan);
    const planId = `wp-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const isPiece = plan.payMode === 'PIECE';
    const hasDaily = plan.workers.length > 0 && !isPiece;
    for (const item of plan.pieceRates ?? []) {
      db.taskPieceRates.set(item.taskTypeId, { rate: item.rate, unit: item.unit });
    }
    const created = plan.entries.map((line, index): WorkEntry => {
      db.docSequence += 1;
      const piece = isPiece ? pieceRateOf(plan, line.taskTypeId) : undefined;
      return {
        id: `we-${crypto.randomUUID()}`,
        planId,
        docNo: `Sİ-${String(db.docSequence).padStart(3, '0')}`,
        businessDate: plan.businessDate,
        farmId: plan.farmId,
        parcelId: line.parcelId,
        parcelNo: parcelOf(line.parcelId, plan.farmId)?.position ?? null,
        taskTypeId: line.taskTypeId,
        // The name of the moment of writing (R-25, owner Q249 a, AN-238); `planViolation` checked the task.
        taskName: taskOf(line.taskTypeId, plan.farmId)?.name ?? '',
        taskUnit: taskUnitOf(line.taskTypeId),
        varietyIds: line.varietyIds,
        rowRanges: line.rowRanges,
        planText: line.planText,
        // No tick (owner Q537 a): fertigation is its own task.
        fertigation: false,
        responsibleId: plan.responsibleId,
        responsibleName: nameOf(plan.responsibleId),
        status: 'PENDING',
        payMode: isPiece ? 'PIECE' : 'DAILY',
        pieceRate: piece?.rate ?? null,
        pieceUnit: piece?.unit ?? null,
        piece: null,
        crew: plan.workers.map((worker, workerIndex) => ({
          categoryId: worker.categoryId,
          headcount: worker.headcount,
          gender: worker.gender,
          rate: isPiece ? null : crewRate({ ...worker, rate: worker.rate ?? null }),
          total: isPiece ? null : (lineTotals[workerIndex] ?? 0),
        })),
        staffIds: plan.staffIds,
        names: recordNames(
          plan.workers.map((worker) => worker.categoryId),
          plan.staffIds,
          line.varietyIds,
        ),
        crewText: entryCrewText({
          crew: plan.workers.map((worker) => ({
            categoryId: worker.categoryId,
            headcount: worker.headcount,
          })),
          staffIds: plan.staffIds,
        }),
        // Stored only with a day-over (P:14207).
        dayOverReason: dayOver?.reason ?? null,
        planLineCount: plan.entries.length,
        wageTotal: hasDaily ? total : null,
        wageShare: hasDaily ? (shares[index] ?? 0) : null,
        actualMilli: null,
        fullSize: null,
        harvest: [],
        materials: [],
        solutionMilli: null,
        note: null,
        noMaterialReason: null,
        belowNorm: null,
        doseDeviation: null,
        phi: null,
        reEntry: null,
        agronomy: null,
        attendeeIds: [],
        wageStatus: null,
        wageDocNo: null,
        isCapex: false,
        assignedById: null,
        paidById: null,
        cancelReason: null,
        createdAt: now,
        // «Səhər yazan» is who saved the plan (P:14212 audit «yaradıldı»; AN-162).
        createdBy: { name: userFromRequest(request)?.name ?? '', at: now },
        completedBy: null,
        financeRecords: [],
        machineId: line.machineId ?? null,
        machineName: line.machineId ? (machineOf(line.machineId, plan.farmId)?.name ?? null) : null,
        implementId: line.implementId ?? null,
        implementName: line.implementId
          ? (machineOf(line.implementId, plan.farmId)?.name ?? null)
          : null,
        machineHoursMilli: null,
        fuel: [],
        driverId: line.driverId ?? null,
        driverName: line.driverId ? nameOf(line.driverId) : null,
        driverPay: null,
        water: null,
      };
    });
    db.createdByClient.set(clientUuid, planId);
    db.workEntries = [...db.workEntries, ...created];
    // Mock only (AN-75, BR-128): a line planned with «İş qeydinə çevir» names its recommendation of the same farm; the
    // recommendation's state and links derive from it.
    for (const [index, line] of plan.entries.entries()) {
      const recommendation = db.agroTasks.find(
        (item) => item.id === line.recommendationId && item.farmId === plan.farmId,
      );
      const entry = created[index];
      if (recommendation && entry) recommendation.entryIds.push(entry.id);
    }
    // R-62 (Z-26 b): the rows planned inside a completed spray's re-entry wait; amber only, the plan is written.
    const reiWarnings = created.flatMap((entry) => {
      const wait = reEntryOf(
        {
          farmId: entry.farmId,
          parcelId: entry.parcelId,
          businessDate: entry.businessDate,
          taskTypeId: entry.taskTypeId,
          machineId: entry.machineId,
        },
        true,
      );
      if (!wait || wait.kind === 'WASH') return [];
      const item = {
        materialId: materialIdOf(wait.materialName, entry.farmId),
        appliedOn: wait.sprayedOn,
        safeOn: wait.safeFrom,
      };
      return [{ kind: wait.kind, safeOn: wait.safeFrom, items: [item], workEntryId: entry.id }];
    });
    planAnswers.set(planId, { dayOver, reiWarnings });
    return ok(planAnswer(planId, created, request), 201);
  }),

  http.post(`${v1}/work-entries/:id/complete-preview`, async ({ request, params: route }) => {
    const denied = await guard(request, PLANNERS);
    if (denied) return denied;
    const body = previewCompleteBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const found = findEntry(route.id, body.data.farmId);
    if (!found) return apiError(404, 'NOT_FOUND', 'Work entry not found');
    const isHarvest = taskOf(found.taskTypeId, found.farmId)?.systemKey === 'HARVEST';
    const fact = factOf(isHarvest, body.data);
    const { stockShort, dose } = materialFigures(found, body.data, body.data.tankCount);
    const fuel = body.data.fuel;
    const tank = fuel ? tankOf(db, fuel.tankId, found.farmId) : undefined;
    const balanceMilli = tank ? leftOf(db, tank.id) : 0;
    const driver = driverPayOf(found, body.data.machineHoursMilli);
    const norm = fact === undefined ? null : normCheck(found, fact);
    const reEntry = reEntryOf(found);
    return ok({
      harvestGram: isHarvest ? (fact ?? 0) : null,
      norm: norm && {
        belowNorm: norm.belowNorm,
        medianMilli: norm.medianMilli,
        actualPerHeadMilli: norm.actualPerHeadMilli,
      },
      stockShort,
      dose,
      piece: pieceServed(pieceOf(found, fact, body.data), seesMoney(request)),
      rows: rowsCheck(found, isHarvest ? undefined : body.data.actualMilli),
      // AN-66: the same balance check the complete answers with 409 R-47.
      fuel:
        fuel && tank
          ? { tankId: tank.id, balanceMilli, short: fuel.litresMilli > balanceMilli }
          : null,
      driverPay: driverPayPreview(driver, seesMoney(request)),
      phi: isHarvest ? phiOf(found) : null,
      // `hours` only on a wash (BE `WorkCompletePreviewReEntryResponseDTO`): left out, not null.
      reEntry: reEntry?.hours === null ? (({ hours: _hours, ...wait }) => wait)(reEntry) : reEntry,
      agronomy: agronomyOf(found, body.data.materials ?? []),
      // AN-71: the season gates the complete repeats (R-07f, AN-76).
      ...seasonGates(
        found,
        isHarvest,
        (body.data.harvest ?? []).map((row) => row.varietyId),
      ),
    });
  }),

  http.post(`${v1}/work-entries/:id/complete`, async ({ request, params: route }) => {
    const denied = await guard(request, PLANNERS);
    if (denied) return denied;
    const body = completeBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    // Before anything is read (BE work-completion.service.ts:108-113): a payment, its payer or capital needs the wage
    // payment right; a money-blind role's choice is ignored instead.
    const money = seesMoney(request);
    if (
      money &&
      (body.data.wageStatus === 'PAID' ||
        body.data.paidById !== undefined ||
        body.data.isCapex === true)
    ) {
      const refusal = await guard(request, WAGE_PAYERS, {
        module: 'finance',
        farmId: body.data.farmId,
      });
      if (refusal) return refusal;
    }
    const found = findEntry(route.id, body.data.farmId);
    if (!found) return apiError(404, 'NOT_FOUND', 'Work entry not found');
    if (found.status !== 'PENDING') return apiError(409, 'STALE_UPDATE', 'The line is not pending');
    // R-52 (S16 #22): use, harvest, wages and fuel all land on the plan's day.
    if (isLocked(found.farmId, found.businessDate)) {
      return locked([found.farmId], found.businessDate);
    }
    const taskType = taskOf(found.taskTypeId, found.farmId);
    const isHarvest = taskType?.systemKey === 'HARVEST';
    const isObservation = taskType?.unit === null;
    const reasonOk = (value: string | undefined) => (value?.trim().length ?? 0) >= 3;
    const field = (name: string, message: string, rule?: string) =>
      apiError(422, 'VALIDATION', message, { ...(rule ? { rule } : {}), details: { field: name } });

    if (isObservation && !body.data.note?.trim())
      return field('note', 'The result note is required');
    if (isHarvest) {
      const planted = plantedVarieties(found.parcelId);
      const rows = body.data.harvest ?? [];
      if (
        rows.length === 0 ||
        rows.some((row) => row.quantityGram <= 0 || !planted.has(row.varietyId))
      ) {
        return field(
          'harvest',
          'Harvest needs a planted variety and a quantity on every line',
          'R-09',
        );
      }
    } else if (!isObservation && body.data.actualMilli === undefined) {
      return field('actualMilli', 'A measured task closes with its quantity', '3.6.5-fact');
    } else {
      // R-56 (BE :1008-1011): whole rows, no more than the target's / parcel's.
      const rows = rowsCheck(found, body.data.actualMilli);
      if (rows) {
        return apiError(422, 'VALIDATION', 'Rows must be whole and within the parcel', {
          rule: 'R-56',
          details: {
            field: 'actualMilli',
            ...(rows.issue === 'OVER' ? { maxMilli: rows.full.quantityMilli } : {}),
          },
        });
      }
    }
    // A driver paid by the day or hour is no attendee (BE :175-183, 3.6.5-crew).
    const notMonthly = body.data.attendeeIds.findIndex((id) =>
      EMPLOYEES.some(
        (person) => person.id === id && (person.payMode === 'HOURLY' || person.payMode === 'DAILY'),
      ),
    );
    if (notMonthly >= 0) {
      return field(
        `attendeeIds[${String(notMonthly)}]`,
        'An attendee is a monthly employee: a driver paid by the day or hour is owed by its own rows',
        '3.6.5-crew',
      );
    }
    // The water fact is part of the completion (owner Q538 b, BE `waterGate`).
    const water = waterGate(found, body.data);
    if (water instanceof Response) return water;
    // R-07f on a closed season (backend branch `w4b-maya`, PM:243); the mock asks it for every task type (AN-77).
    const gates = seasonGates(
      found,
      isHarvest,
      (body.data.harvest ?? []).map((row) => row.varietyId),
    );
    if (gates.lateSeason && !reasonOk(body.data.lateReason)) {
      return apiError(
        422,
        'VALIDATION',
        'The work date is in a closed season: a reason is required',
        {
          rule: 'R-07f',
          details: { seasonIds: [gates.lateSeason.seasonId] },
        },
      );
    }
    if (gates.harvestDone && !reasonOk(body.data.harvestDoneReason)) {
      return apiError(422, 'VALIDATION', 'A variety marked harvest done: a reason is required', {
        rule: 'R-07g',
        details: { field: 'harvestDoneReason', varietyIds: gates.harvestDone.varietyIds },
      });
    }
    // R-30: a warning that needs a reason (Q32), never a block (Z-11 b); the safe day and the materials (BE :586).
    const phi = isHarvest ? phiOf(found) : null;
    if (phi && !reasonOk(body.data.phiReason)) {
      return apiError(
        422,
        'VALIDATION',
        'Harvest inside the PHI waiting time: a reason is required',
        {
          rule: 'R-30',
          details: {
            field: 'phiReason',
            safeOn: phi.safeFrom,
            materialIds: [materialIdOf(phi.materialName, found.farmId)],
          },
        },
      );
    }
    // R-62 re-entry / wash (AN-74, Q33): a warning with its own reason and flag (BE :704).
    const reEntry = reEntryOf(found);
    if (reEntry && !reasonOk(body.data.reiReason)) {
      return apiError(422, 'VALIDATION', 'Work inside the re-entry time: a reason is required', {
        rule: 'R-62',
        details: {
          field: 'reiReason',
          kind: reEntry.kind,
          safeOn: reEntry.safeFrom,
          materialIds: [materialIdOf(reEntry.materialName, found.farmId)],
        },
      });
    }
    const materials = isObservation ? [] : (body.data.materials ?? []);
    // Fertigation is its task (owner Q537 a): the system «Fertiqasiya» never completes without material (AN-143,
    // P:15220); an old legacy line or one planned with the flag keeps it.
    const isFertSys = taskType?.systemKey === 'FERTIGATION';
    const fertigation =
      isFertSys || taskType?.systemKey === 'LEGACY_FERTIGATION' || found.fertigation;
    const needsMaterial = !isObservation && ((taskType?.needsMaterial ?? false) || fertigation);
    if (isFertSys && materials.length === 0) {
      return field('noMaterialReason', 'Fertigation needs its fertilizer / pesticide use');
    }
    if (needsMaterial && materials.length === 0 && !reasonOk(body.data.noMaterialReason)) {
      return field('noMaterialReason', 'Material use or a no-material reason is required');
    }
    // A3 / A7: use against the linked recommendation, or a spraying with none, needs its own reason, also with no
    // material at all (BE work-completion.service.ts:484-493); never a block (AN-75).
    const agronomy = agronomyOf(found, materials);
    const { agronomyReason } = body.data;
    if (agronomy && !reasonOk(agronomyReason)) {
      return field(
        'agronomyReason',
        'Material use differs from the recommendation: a reason is required',
        '3.6.5-agronomy',
      );
    }
    const figures = materialFigures(found, { ...body.data, materials }, body.data.tankCount);
    if (figures.invalid) {
      return apiError(422, 'VALIDATION', 'Unknown material or batch', { rule: '3.10.5-fk' });
    }
    if (figures.dose?.deviation && !reasonOk(body.data.doseReason)) {
      // R-36 names the materials off their label (BE :569).
      const off = figures.dose.rows.filter(
        (row) => row.check === 'DEVIATION' || row.check === 'OVER_SOLUTION',
      );
      return apiError(422, 'VALIDATION', 'The dose is off the norm: a reason is required', {
        rule: 'R-36',
        details: {
          field: 'doseReason',
          materialIds: [
            ...new Set(
              off.flatMap((row) => {
                const batch = db.stockBatches.find((item) => item.id === row.batchId);
                return batch ? [batch.materialId] : [];
              }),
            ),
          ],
        },
      });
    }
    const fact = factOf(isHarvest, body.data);
    const norm = !isObservation && fact !== undefined ? normCheck(found, fact) : null;
    if (norm?.belowNorm && !reasonOk(body.data.belowNormReason)) {
      return field('belowNormReason', 'Below the norm: a reason is required', 'R-27');
    }
    const piece = pieceOf(found, fact, body.data);
    if (piece) {
      const violation = pieceViolation(found, fact ?? 0, body.data);
      if (violation) return violation;
      // P:15224: work done is paid more than 0 qəpik (BE :979, the field that set the quantity).
      if (piece.zeroPay) {
        return field(
          body.data.pieceSplit
            ? 'pieceSplit'
            : body.data.pieceTrees !== undefined
              ? 'pieceTrees'
              : 'actualMilli',
          'Work was done but the pay is 0',
          '3.6.5-piece-amount',
        );
      }
    }
    const hasWage = piece ? (piece.amount ?? 0) > 0 : (found.wageShare ?? 0) > 0;
    // Without the money read the wage keys are ignored and the share is owed (BE `wage`, :799-833).
    const wageStatus = hasWage ? (money ? (body.data.wageStatus ?? null) : 'PAYABLE') : null;
    const wageKeys = (['wageStatus', 'isCapex', 'assignedById', 'paidById'] as const).filter(
      (key) => body.data[key] !== undefined,
    );
    if (money && !hasWage && wageKeys.length > 0) {
      return apiError(422, 'VALIDATION', 'The row has no wage to pay or owe', {
        rule: 'R-26',
        details: { fields: wageKeys },
      });
    }
    // R-26, one field at a time in the backend's order.
    if (hasWage && money) {
      if (!wageStatus) return field('wageStatus', 'A row with a wage is paid or owed', 'R-26');
      if (!body.data.assignedById) {
        return field('assignedById', 'A wage names who ordered the work', 'R-26');
      }
      if (wageStatus === 'PAID' && !body.data.paidById) {
        return field('paidById', 'A paid wage names who paid it', 'R-26');
      }
      if (wageStatus === 'PAYABLE' && body.data.paidById) {
        return field('paidById', 'Nobody pays an owed wage yet', 'R-26');
      }
      if (!isEmployee(body.data.assignedById, found.farmId)) {
        return field('assignedById', 'Unknown employee', '3.10.5-fk');
      }
    }
    // Motor-hours and fuel only on a line with a machine; ≤ 24 h per line (S12:264, S12:305-315).
    const { machineHoursMilli, fuel } = body.data;
    if (
      machineHoursMilli !== undefined &&
      (!found.machineId || machineHoursMilli > MAX_HOURS_MILLI)
    ) {
      return field(
        'machineHoursMilli',
        'Motor-hours need a machine and are at most 24 h',
        '3.12.5-hours',
      );
    }
    if (fuel && !found.machineId) return field('fuel', 'Fuel needs a machine', '3.12.5-hours');
    if (fuel && found.businessDate > localDay()) {
      return field('fuel', 'Fuel cannot be issued on a future day', '3.0.9-3');
    }
    const tank = fuel ? tankOf(db, fuel.tankId, found.farmId) : undefined;
    if (fuel && !tank) return apiError(422, 'VALIDATION', 'Unknown tank', { rule: '3.10.5-fk' });
    const available = tank ? leftOf(db, tank.id) : 0;
    if (fuel && fuel.litresMilli > available) {
      return apiError(409, 'STOCK_INSUFFICIENT', 'Not enough fuel in the tank', {
        rule: 'R-47',
        details: { field: 'fuel', requestedMilli: fuel.litresMilli, availableMilli: available },
      });
    }
    const [short] = figures.stockShort;
    if (short) {
      return apiError(409, 'STOCK_INSUFFICIENT', 'Not enough in stock', {
        details: { field: 'materials', batchId: short.batchId },
      });
    }
    if (fuel && tank && found.machineId) {
      // F-7: the issue the completion writes, dated the work day, to the row's machine and kvartal.
      writeMove(db, {
        farmId: found.farmId,
        tankId: tank.id,
        kind: 'ISSUE',
        businessDate: found.businessDate,
        litresMilli: fuel.litresMilli,
        target: 'MACHINE',
        machineId: found.machineId,
        driverId: found.driverId,
        workEntryId: found.id,
        parcelId: found.parcelId,
        viaWorkEntry: true,
        createdByName: accountFromRequest(request)?.name ?? '',
      });
    }
    // The wage's finance record first, then the driver's (P:15187-15197), each the next number of its finance series
    // (MS- for Məsrəf, SR- for a set-up wage booked as Sərmayə), so the detail names the record the Məsrəf list shows
    // (AN-145; gate FW-04 G-15).
    const wageDocNo = wageStatus
      ? nextFinanceDocNo(body.data.isCapex === true ? 'SR' : 'MS')
      : null;
    const driver = driverPayOf(found, machineHoursMilli);
    // The driver's record takes the number after the crew record's (P:15196 «MS-047 ×2» fix; driver gate G-2).
    const financeDocNo =
      driver && (driver.pay.amount ?? 0) > 0 ? nextFinanceDocNo('MS', wageDocNo) : null;
    // Both records are written by who completes the line (P:15187, P:15198; driver gate G-5).
    if (wageDocNo || financeDocNo) {
      db.wageAuthors.set(found.id, userFromRequest(request)?.name ?? '');
    }
    for (const take of figures.takes) {
      db.stockBatches = db.stockBatches.map((batch) =>
        batch.id === take.batchId
          ? { ...batch, inStockMilli: batch.inStockMilli - take.quantityMilli }
          : batch,
      );
    }
    const completed: StoredWorkEntry = {
      ...found,
      fertigation,
      // «Tamamlayan» is who completed it, an observation too (P:15243; owner Q130 a, AN-162).
      completedBy: { name: userFromRequest(request)?.name ?? '', at: new Date().toISOString() },
      status: isObservation ? (body.data.outcome ?? 'COMPLETED') : 'COMPLETED',
      actualMilli: isObservation ? null : (fact ?? null),
      harvest: isHarvest ? (body.data.harvest ?? []) : [],
      // The split's sorts are named as they are when the fact is written (AN-280, R-25).
      names: {
        ...found.names,
        ...recordNames(
          [],
          [],
          (isHarvest ? (body.data.harvest ?? []) : []).map((row) => row.varietyId),
        ),
      },
      materials: figures.takes.map((take) => {
        const batch = db.stockBatches.find((item) => item.id === take.batchId);
        return { ...take, materialName: batch?.materialName ?? '', unit: batch?.unit ?? '' };
      }),
      solutionMilli: body.data.solutionMilli ?? null,
      note: body.data.note?.trim() || null,
      noMaterialReason: materials.length ? null : body.data.noMaterialReason?.trim() || null,
      // The materials off the norm with their figures (P:15242 `dozaKen.items`; AN-163, inferred).
      doseDeviation: figures.dose?.deviation
        ? {
            reason: body.data.doseReason?.trim() ?? '',
            limitPct: figures.dose.thresholdPct,
            tankCount: body.data.tankCount ?? 0,
            items: figures.dose.rows.flatMap((row) =>
              row.check === 'DEVIATION' &&
              row.normMilli !== null &&
              row.actualMilli !== null &&
              row.deviationPct !== null
                ? [
                    {
                      materialName:
                        db.stockBatches.find((batch) => batch.id === row.batchId)?.materialName ??
                        '',
                      doseUnit: row.doseUnit,
                      actualMilli: row.actualMilli,
                      normMilli: row.normMilli,
                      deviationPct: row.deviationPct,
                    },
                  ]
                : [],
            ),
          }
        : null,
      belowNorm:
        norm?.belowNorm && fact !== undefined
          ? belowNormOf(found, norm, fact, body.data.belowNormReason?.trim() ?? '')
          : null,
      phi: phi && {
        reason: body.data.phiReason?.trim() ?? '',
        materialName: phi.materialName,
        phiDays: phi.phiDays,
        sprayedOn: phi.sprayedOn,
        safeFrom: phi.safeFrom,
        resolved: null,
      },
      reEntry: reEntry && {
        kind: reEntry.kind,
        reason: body.data.reiReason?.trim() ?? '',
        safeOn: reEntry.safeFrom,
        materialName: reEntry.materialName,
        sprayedOn: reEntry.sprayedOn,
      },
      agronomy: agronomy && { ...agronomy, reason: agronomyReason?.trim() ?? '' },
      attendeeIds: body.data.attendeeIds,
      wageStatus,
      isCapex: money && hasWage ? (body.data.isCapex ?? false) : false,
      assignedById: money && hasWage ? (body.data.assignedById ?? null) : null,
      paidById: money && wageStatus === 'PAID' ? (body.data.paidById ?? null) : null,
      wageDocNo,
      machineHoursMilli: machineHoursMilli ?? null,
      water,
      driverPay: driver && { ...driver.pay, financeDocNo },
      ...(piece
        ? {
            wageTotal: piece.amount,
            wageShare: piece.amount,
            piece: {
              mode: body.data.pieceSplit ? 'EACH' : 'CREW',
              payQuantityMilli: piece.payQuantityMilli,
              // Each worker's amount is the backend's: quantity × rate (AN-145, inferred).
              rows: (body.data.pieceSplit ?? []).map((line) => ({
                name: line.label,
                quantityMilli: line.quantityMilli,
                amount:
                  found.pieceRate === null
                    ? null
                    : Math.round((line.quantityMilli * found.pieceRate) / 1000),
              })),
              rowRanges: body.data.pieceRowRanges ?? null,
            },
          }
        : {}),
    };
    db.workEntries = db.workEntries.map((item) => (item.id === found.id ? completed : item));
    return ok(served(completed, request));
  }),

  // PHI lot marked handled / taken back (openapi `POST …/phi-resolution`, `POST …/phi-reopen`, BW8g4): the Sahib and the
  // Menecer (owner Q37 b, BR-16 extra; the backend: the Owner only); reason ≥ 5 to mark. A line with no flag is 422 R-30,
  // marking a marked line or reopening an unmarked one 409 (BE work-entry.service.ts:144-180). P:15306.
  http.post(`${v1}/work-entries/:id/phi-resolution`, async ({ request, params: route }) => {
    const denied = await guard(request, MANAGERS, { toggle: 'fieldWork.RESOLVE_PHI' });
    if (denied) return denied;
    const body = phiResolutionBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    if (body.data.reason.trim().length < 5) {
      return apiError(422, 'VALIDATION', 'A reason of at least 5 characters is required', {
        details: { field: 'reason' },
      });
    }
    const found = findEntry(route.id, body.data.farmId);
    if (!found) return apiError(404, 'NOT_FOUND', 'Work entry not found');
    if (!found.phi) return noPhiFlag();
    if (found.phi.resolved) return markTransition('The harvest is already marked resolved');
    const user = userFromRequest(request);
    const resolved = {
      reason: body.data.reason.trim(),
      byName: user?.name ?? '',
      byId: user?.id,
      at: new Date().toISOString(),
    };
    const updated = { ...found, phi: { ...found.phi, resolved } };
    db.workEntries = db.workEntries.map((item) => (item.id === found.id ? updated : item));
    return ok(served(updated, request, undefined, 'plain'));
  }),

  http.post(`${v1}/work-entries/:id/phi-reopen`, async ({ request, params: route }) => {
    const denied = await guard(request, MANAGERS, { toggle: 'fieldWork.RESOLVE_PHI' });
    if (denied) return denied;
    const body = z.object({ farmId: z.string() }).safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const found = findEntry(route.id, body.data.farmId);
    if (!found) return apiError(404, 'NOT_FOUND', 'Work entry not found');
    if (!found.phi) return noPhiFlag();
    if (!found.phi.resolved) return markTransition('The harvest is not marked resolved');
    const updated = { ...found, phi: { ...found.phi, resolved: null } };
    db.workEntries = db.workEntries.map((item) => (item.id === found.id ? updated : item));
    return ok(served(updated, request, undefined, 'plain'));
  }),

  // The water fact set afterwards (openapi `PUT …/water`, BE work-entry.service.ts `setWater`): the Sahib and the
  // Menecer only (owner Q30 b, decision #5 of 2026-11-30; the backend lets every FIELD_WORK writer, BR-45). A completed
  // WATER line (409 otherwise; 422 3.6.5-water for another group); a first fact (a line with no hours) without a
  // reason, a correction with one (422 3.6.5-water-reason); a new lake live and active, the line's own one may stay
  // archived (422 3.10.5-fk); 423 on a locked day. Answers the detail.
  http.put(`${v1}/work-entries/:id/water`, async ({ request, params: route }) => {
    const denied = await guard(request, MANAGERS);
    if (denied) return denied;
    const body = waterBody.safeParse(await request.json());
    if (!body.success) {
      return apiError(422, 'VALIDATION', 'Validation failed', {
        details: body.error.issues.map((issue) => ({
          field: String(issue.path[0] ?? ''),
          constraints: [issue.message],
        })),
      });
    }
    const found = findEntry(route.id, body.data.farmId);
    if (!found) return apiError(404, 'NOT_FOUND', 'Work entry not found');
    if (isLocked(found.farmId, found.businessDate))
      return locked([found.farmId], found.businessDate);
    if (found.status !== 'COMPLETED') {
      return apiError(409, 'STALE_UPDATE', 'Only a completed work’s water is set afterwards', {
        rule: 'status-transition',
      });
    }
    if (!isIrrigation(found)) {
      return waterRefusal('waterHoursMilli', 'Only a water work carries water hours and a lake');
    }
    if (found.water !== null && body.data.reason === undefined) {
      return apiError(
        422,
        'VALIDATION',
        'A correction of water hours already written names its reason',
        {
          rule: '3.6.5-water-reason',
          details: { field: 'reason' },
        },
      );
    }
    const { waterLakeId, waterHoursMilli } = body.data;
    if (!lakeHolds(found.farmId, waterLakeId, waterLakeId !== (found.water?.lakeId ?? null))) {
      return lakeRefusal('The lake is not a live, active lake of the farm');
    }
    const updated: WorkEntry = {
      ...found,
      water: { lakeId: waterLakeId, hoursMilli: waterHoursMilli },
    };
    db.workEntries = db.workEntries.map((item) => (item.id === found.id ? updated : item));
    return ok(served(updated, request));
  }),

  http.get(`${v1}/attendance-days`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const query = params(request);
    const [from, to] = [query.get('from') ?? '', query.get('to') ?? ''];
    // No `status` filter: the backend has none (BR-47); the waiting days are read by the row's status (D-g2).
    return paged(
      db.attendanceDays
        .filter((item) => scopeOf(request).includes(item.farmId))
        .filter((item) => (!from || item.day >= from) && (!to || item.day <= to))
        .sort((a, b) => b.day.localeCompare(a.day))
        .map(servedDay),
      request,
    );
  }),

  http.put(`${v1}/attendance-days/:day`, async ({ request, params: route }) => {
    const denied = await guard(request, PLANNERS);
    if (denied) return denied;
    const body = attendanceBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const day = String(route.day);
    const today = localDay();
    // Writable window: today − 3 … today (PF F-t; BE attendance-day.service.ts:87).
    if (day > today || day < localDay(-DAY_WINDOW)) {
      return apiError(422, 'VALIDATION', 'The day is outside the attendance window', {
        rule: '3.6.4-14',
        details: { earliest: localDay(-DAY_WINDOW), today },
      });
    }
    // R-52 (S16 #24).
    if (isLocked(body.data.farmId, day)) return locked([body.data.farmId], day, 'day');
    // Live, active people; then each crew line: a live, active category, paid by the day, each category and gender once
    // (BE attendance-day.service.ts `assertPeople`).
    const { farmId, staffIds, crews } = body.data;
    const usable = (item: { id: string; farmId: string; active: boolean }) =>
      item.farmId === farmId && item.active && isLive(item);
    const refusal = (rule: string, field: string) =>
      apiError(422, 'VALIDATION', 'The day names a person or a category it may not', {
        rule,
        details: { field },
      });
    const gone = staffIds.findIndex(
      (id) => !EMPLOYEES.some((item) => item.id === id && usable(item)),
    );
    if (gone >= 0) return refusal('3.10.5-fk', `staffIds[${String(gone)}]`);
    const seen = new Set<string>();
    for (const [index, crew] of crews.entries()) {
      const line = `crews[${String(index)}]`;
      const category = WORKER_CATEGORIES.find((item) => item.id === crew.categoryId);
      if (!category || !usable(category)) return refusal('3.10.5-fk', `${line}.categoryId`);
      if (category.kind !== 'DAILY') return refusal('3.6.4-14-crew', `${line}.categoryId`);
      const pair = `${crew.categoryId}|${crew.gender ?? ''}`;
      if (seen.has(pair)) return refusal('3.6.4-14-crew', line);
      seen.add(pair);
    }
    const found = db.attendanceDays.find(
      (item) => item.farmId === body.data.farmId && item.day === day,
    );
    if (found && body.data.updatedAt !== found.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'The day was changed meanwhile');
    }
    const user = userFromRequest(request);
    const isOwner = user?.role === 'OWNER';
    // A past day written by anyone but the Sahib waits for the Sahib (PF F-t).
    const status = day < today && !isOwner ? 'PENDING' : 'CONFIRMED';
    const now = new Date().toISOString();
    const isApproved = status === 'CONFIRMED' && day < today;
    const saved: AttendanceDayRecord = {
      id: found?.id ?? `att-${body.data.farmId}-${day}`,
      createdAt: found?.createdAt ?? found?.updatedAt ?? now,
      farmId: body.data.farmId,
      day,
      staffIds: [...body.data.staffIds].sort(),
      crews: body.data.crews.map((crew) => ({
        categoryId: crew.categoryId,
        gender: crew.gender ?? null,
        count: crew.count,
      })),
      names: recordNames(
        body.data.crews.map((crew) => crew.categoryId),
        body.data.staffIds,
      ),
      note: body.data.note?.trim() || null,
      status,
      updatedByName: user?.name ?? '—',
      updatedAt: now,
      approvedByName: isApproved ? (user?.name ?? null) : null,
      approvedAt: isApproved ? now : null,
      approvedById: isApproved ? (user?.id ?? null) : null,
    };
    db.attendanceDays = found
      ? db.attendanceDays.map((item) => (item.id === found.id ? saved : item))
      : [saved, ...db.attendanceDays];
    return ok(servedDay(saved));
  }),

  http.post(`${v1}/attendance-days/:day/approve`, async ({ request, params: route }) => {
    const denied = await guard(request, ['OWNER']);
    if (denied) return denied;
    const body = z.object({ farmId: z.string() }).safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const found = db.attendanceDays.find(
      (item) => item.farmId === body.data.farmId && item.day === String(route.day),
    );
    if (!found) return apiError(404, 'NOT_FOUND', 'Attendance day not found');
    if (found.status !== 'PENDING') return apiError(409, 'STALE_UPDATE', 'Already confirmed');
    // R-52 (S16 #25).
    if (isLocked(found.farmId, found.day)) return locked([found.farmId], found.day, 'day');
    const approver = userFromRequest(request);
    const approved: AttendanceDayRecord = {
      ...found,
      status: 'CONFIRMED',
      approvedByName: approver?.name ?? null,
      approvedById: approver?.id ?? null,
      approvedAt: new Date().toISOString(),
    };
    db.attendanceDays = db.attendanceDays.map((item) => (item.id === found.id ? approved : item));
    return ok(servedDay(approved));
  }),

  // The Operator cancels too (owner FW-19, AN-185; backend 3.06 lists Sahib / Menecer only).
  http.post(`${v1}/work-entries/:id/cancel`, async ({ request, params: route }) => {
    const denied = await guard(request, PLANNERS, { toggle: 'fieldWork.CANCEL_PLAN' });
    if (denied) return denied;
    const body = cancelBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const found = findEntry(route.id, body.data.farmId);
    if (!found) return apiError(404, 'NOT_FOUND', 'Work entry not found');
    if (found.status !== 'PENDING') return apiError(409, 'STALE_UPDATE', 'The line is not pending');
    const cancelled: WorkEntry = {
      ...found,
      status: 'CANCELLED',
      cancelReason: body.data.reason.trim(),
    };
    db.workEntries = db.workEntries.map((item) => (item.id === found.id ? cancelled : item));
    return ok(served(cancelled, request, undefined, 'plain'));
  }),
  // The journal import «köhnə qeyd» (BE work-import.controller.ts). A dry run answers per row; a write re-runs the rules
  // and is all or nothing; each new row is a completed line with no plan, money, stock or attendance (P:9547-9557).
  http.post(`${v1}/imports/work-entries`, async ({ request }) => {
    // The backend's body cap comes before any rule (FX5b-8): the rows go as JSON, so the CSV caps do not apply.
    const text = await request.text();
    const tooLarge = importBodyTooLarge(text);
    if (tooLarge) return tooLarge;
    const denied = await guard(request, PLANNERS);
    if (denied) return denied;
    const body = importBody.safeParse(JSON.parse(text || 'null'));
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { farmId } = body.data;
    if (!holdsFarm(request, farmId)) return apiError(404, 'NOT_FOUND', 'Farm not found');
    const { planned, counts } = planJournalImport(body.data);
    if (body.data.dryRun) {
      return ok({
        rows: planned.map(({ line, status, error, values }) => ({ line, status, error, values })),
        counts,
      });
    }
    if (counts.error > 0) {
      return apiError(422, 'VALIDATION', 'Import has error rows', {
        rule: 'IM-rows',
        details: {
          errors: planned.flatMap(({ line, error }) => (error ? [{ line, ...error }] : [])),
        },
      });
    }
    const now = new Date().toISOString();
    const created = planned.flatMap(({ status, write }): StoredWorkEntry[] => {
      if (status !== 'NEW' || !write) return [];
      db.docSequence += 1;
      const id = `we-im-${crypto.randomUUID()}`;
      return [
        {
          id,
          planId: `wp-im-${id}`,
          docNo: `Sİ-${String(db.docSequence).padStart(3, '0')}`,
          businessDate: write.date,
          farmId,
          parcelId: write.parcel?.id ?? null,
          parcelNo: write.parcel?.position ?? null,
          taskTypeId: write.task.id,
          taskName: write.task.name,
          taskUnit: taskUnitOf(write.task.id),
          varietyIds: [],
          rowRanges: null,
          // No plan (`plan '—'`, P:9554); the journal shows «—» for an empty plan.
          planText: '',
          fertigation: false,
          responsibleId: null,
          responsibleName: null,
          status: 'COMPLETED',
          payMode: 'DAILY',
          pieceRate: null,
          pieceUnit: null,
          piece: null,
          // The crew is the file's text, no category and no wage (P:9553; «köhnə qeyd», no money).
          crew: [],
          staffIds: [],
          names: {},
          crewText: write.crewText,
          importedCrew: write.importedCrew,
          dayOverReason: null,
          planLineCount: 1,
          wageTotal: null,
          wageShare: null,
          actualMilli: write.actualMilli,
          fullSize: null,
          harvest: [],
          materials: [],
          solutionMilli: null,
          note: write.note || null,
          noMaterialReason: null,
          belowNorm: null,
          doseDeviation: null,
          phi: null,
          reEntry: null,
          agronomy: null,
          attendeeIds: [],
          wageStatus: null,
          wageDocNo: null,
          isCapex: false,
          assignedById: null,
          paidById: null,
          cancelReason: null,
          createdAt: now,
          imported: true,
          // An import has no planner or completer («—», AN-162).
          createdBy: null,
          completedBy: null,
          financeRecords: [],
          machineId: null,
          machineName: null,
          implementId: null,
          implementName: null,
          machineHoursMilli: null,
          fuel: [],
          driverId: null,
          driverName: null,
          driverPay: null,
          water: null,
        },
      ];
    });
    db.workEntries = [...db.workEntries, ...created];
    return ok({ created: created.length, skipped: counts.unchanged });
  }),
];
