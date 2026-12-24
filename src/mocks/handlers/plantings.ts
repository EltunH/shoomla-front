import { http } from '../journal';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import type { Parcel } from '@/features/land';
import { env } from '@/shared/config/env';
import { db } from '../db';
import {
  FULL_ROWS_LOSSES,
  PARTLY_FREE_LOSSES,
  type PlantingRecord,
  grossTrees,
  groupRanges,
  LIFESPAN_DEFAULTS,
  liveOnRows,
  lossDto,
  moveRanges,
  parcelSummary,
  plantingKpis,
  plantingSeasons,
  plantingViolation,
  previewFigures,
  previewRows,
  SEASON_MAYA,
  toSpans,
  seasonCountOf,
  seasonDto,
  seasonParcels,
  type SeasonRecord,
  seasonStatus,
  setHarvestDone,
  harvestDoneOn,
  windowKey,
  VARIETIES,
  varietyNameOf,
  withCounts,
} from '../plantings';
import { PRODUCTS } from '../fixtures';
import { lossReasonText } from '../lossReasons';
import { MATERIALS } from '../materials';
import { apiError, noContent, ok, page } from '../respond';
import {
  askedFarmId,
  deleteRefusal,
  guard,
  guardFinanceRead,
  heldFarmsOf,
  seesModule,
  seesMoney,
  userFromRequest,
} from '../session';
import { isLocked, locked } from './finance';
import { lossReasonByText } from './lossReasons';

// Mock of /v1/plantings, /v1/seasons following backend 3.05 / PLAN-plantings (PLANTINGS_SPEC section 4); /v1/varieties
// is the registry's (`./varieties.ts`).
const v1 = `${env.apiBaseUrl}/v1`;
const READERS: readonly Role[] = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'VIEWER'];
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];
/**
 * The plantings list is also the field-work forms' reference read (planted varieties per parcel) for the Operator:
 * 3.03:54 says those forms need it, the Operator cell is still open (3.03:130, docs/API_NEEDS.md AN-59). The Aqronom
 * reads it for the land detail's «Sortlar» cell (owner LND-27, AN-178).
 */
const LIST_READERS: readonly Role[] = [...READERS, 'OPERATOR', 'AGRONOMIST'];
/** Season close / reopen / dates: Sahib only (PM:233). */
const SEASON_ADMINS: readonly Role[] = ['OWNER'];

const rangeBody = z.object({
  fromRow: z.number().int().min(1),
  toRow: z.number().int().min(1),
  treesPerRow: z.number().int().min(1).max(100_000).nullable().optional(),
  // «sort/tarix fərqləndir» overrides (AN-137): one planting per variety, date and age.
  varietyId: z.string().optional(),
  plantDate: z.string().optional(),
  treeAge: z.number().int().min(0).optional(),
});
// openapi `CreatePlantingRequestDTO`: `sectionIndex`, `lifespanYears` and `mode` optional (a whole-row planting, the
// product's standard, RETROSPECTIVE); the app leaves them out, a null is taken as missing (not verified on the backend,
// draft section 14).
const fieldsBody = z.object({
  farmId: z.string(),
  varietyId: z.string(),
  sectionIndex: z.number().int().min(1).nullable().default(null),
  rowRanges: z.array(rangeBody).min(1),
  plantDate: z.string(),
  treeAge: z.number().int().min(0),
  lifespanYears: z.number().int().min(1).nullable().default(null),
});
const createBody = fieldsBody.extend({
  clientUuid: z.string(),
  parcelId: z.string(),
  mode: z.enum(['RETROSPECTIVE', 'NEW']).default('RETROSPECTIVE'),
});
const previewBody = z.object({
  farmId: z.string(),
  parcelId: z.string().nullable(),
  plantingId: z.string().nullable(),
  sectionIndex: z.number().int().min(1).nullable(),
  // A uuid on the backend: an empty product is refused.
  productId: z.string().min(1),
  mode: z.enum(['RETROSPECTIVE', 'NEW']),
  varietyId: z.string().nullable(),
  varietyName: z.string().nullable(),
  plantDate: z.string(),
  treeAge: z.number().int().nullable(),
  rowRanges: z.array(
    z.object({
      fromRow: z.number().int().nullable(),
      toRow: z.number().int().nullable(),
      treesPerRow: z.number().int().nullable(),
      varietyId: z.string().nullable(),
      varietyName: z.string().nullable(),
      plantDate: z.string().nullable(),
      treeAge: z.number().int().nullable(),
    }),
  ),
});

/** In-stock seedling batches of a product on the orchard, oldest first (FIFO, M-h; prototype P:13423). */
const saplingBatches = (farmId: string, productId: string) =>
  db.stockBatches.filter(
    (batch) =>
      batch.farmId === farmId &&
      batch.isSeedling &&
      batch.inStockMilli > 0 &&
      MATERIALS.find((material) => material.id === batch.materialId)?.productId === productId,
  );
const saplingStock = (farmId: string, productId: string) =>
  Math.floor(
    saplingBatches(farmId, productId).reduce((sum, batch) => sum + batch.inStockMilli, 0) / 1000,
  );
// openapi `UpdatePlantingRequestDTO`: every field but the farm and the lock optional (a missing one is kept);
// `sectionIndex: null` = whole rows, `lifespanYears: null` = the product's standard.
const updateBody = z.object({
  farmId: z.string(),
  updatedAt: z.string(),
  varietyId: z.string().optional(),
  sectionIndex: z.number().int().min(1).nullable().optional(),
  rowRanges: z.array(rangeBody).min(1).optional(),
  plantDate: z.string().optional(),
  treeAge: z.number().int().min(0).optional(),
  lifespanYears: z.number().int().min(1).nullable().optional(),
});
// openapi `CreatePlantingLossRequestDTO` (BW8f3): one of `lossReasonId` (the farm's) and `reason` (written); the rows
// both or neither, optional and not nullable.
const lossBody = z.object({
  clientUuid: z.string(),
  farmId: z.string(),
  qty: z.number().int().min(1).max(1_000_000),
  lossReasonId: z.string().optional(),
  reason: z.string().trim().min(3).max(200).optional(),
  lossDate: z.string(),
  fromRow: z.number().int().min(1).optional(),
  toRow: z.number().int().min(1).optional(),
});
// openapi `MoveTreesRequestDTO`.
const moveBody = z.object({
  clientUuid: z.string(),
  farmId: z.string(),
  qty: z.number().int().min(1),
  moveDate: z.string(),
  fromRow: z.number().int().min(1).optional(),
  toRow: z.number().int().min(1).optional(),
  targetParcelId: z.string(),
  targetFromRow: z.number().int().min(1),
  targetToRow: z.number().int().min(1),
});
// openapi `UpdateSeasonParcelRequestDTO`: the year 1901..2199 (BE plantings.constant.ts:46) or null = automatic.
const bearingBody = z.object({
  farmId: z.string(),
  updatedAt: z.string(),
  bearingYear: z.number().int().min(1901).max(2199).nullable(),
});

// openapi `ReplantLossRequestDTO`: `treeAge` defaults to 1 (`planting.service.ts:632`).
const replantBody = z.object({
  clientUuid: z.string(),
  farmId: z.string(),
  qty: z.number().int().min(1),
  plantDate: z.string(),
  treeAge: z.number().int().min(0).max(1000).default(1),
});
const farmBody = z.object({ farmId: z.string() });
const closeBody = farmBody.extend({
  endOn: z.string(),
  reason: z.string().trim().max(200).optional(),
});
const reopenBody = farmBody.extend({ reason: z.string().trim().min(3).max(200) });
// The void reason (AN-38, BR-42, owner Q531 a): required, trimmed 5 .. 200 (FINAL BR-42; FF-c-4).
const voidLossBody = z.object({ reason: z.string().trim().min(5).max(200) });
const monthDay = z
  .string()
  .regex(/^\d{2}-\d{2}$/)
  .nullable();
const windowBody = z.object({ from: monthDay, to: monthDay });

const EMPTY_CHECKS = {
  needCount: [],
  same: [],
  sameZeroLive: false,
  rangeBad: false,
  mix: [],
  add: [],
  overCap: [],
  carve: [],
  clip: [],
  capped: false,
};

const farmIdOf = askedFarmId;
// The farm's day (Asia/Baku, CONVENTIONS K-16); the browser's local day stands in for it, as in the forms.
const today = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};
const nextDay = (iso: string) => {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
};

function paged(rows: unknown[], request: Request) {
  const params = new URL(request.url).searchParams;
  const pageNumber = Math.max(1, Number(params.get('page') ?? 1));
  const limit = Math.min(100, Math.max(1, Number(params.get('limit') ?? 20)));
  const start = (pageNumber - 1) * limit;
  return page(rows.slice(start, start + limit), { page: pageNumber, limit, total: rows.length });
}

const parcelOf = (parcelId: string | null, farmId: string | null) =>
  db.parcels.find((parcel) => parcel.id === parcelId && parcel.farmId === farmId);

function findPlanting(id: unknown, farmId: string | null) {
  const record = db.plantings.find((planting) => planting.id === id);
  const parcel = record && parcelOf(record.parcelId, farmId);
  return record && parcel ? { record, parcel } : null;
}

const cardOf = (id: string, farmId: string | null) => {
  const found = findPlanting(id, farmId);
  if (!found) return null;
  return {
    ...withCounts(found.record, found.parcel, db.losses),
    losses: db.losses.filter((loss) => loss.plantingId === id).map(lossDto),
  };
};

function violationResponse(violation: NonNullable<ReturnType<typeof plantingViolation>>) {
  if (violation.status === 409) {
    // Backend R-15 (`planting.service.ts:844-864`): the row spans of each kind, `carveRefused` when a split is refused.
    const { status: _status, ...details } = violation;
    return apiError(409, 'OVERLAP_CONFLICT', 'The rows are already planted', {
      rule: 'R-15',
      details,
    });
  }
  return apiError(422, 'VALIDATION', violation.message, {
    ...(violation.rule ? { rule: violation.rule } : {}),
    ...(violation.details ? { details: violation.details } : {}),
  });
}

/**
 * An edit keeps the planting's losses on it (backend `assertLossesStay`, `planting.service.ts:870-903`): a loss that
 * names rows stays inside the new rows, and the losses together stay within the trees the new rows hold.
 */
function lossesStay(
  record: PlantingRecord,
  next: Pick<PlantingRecord, 'sectionIndex' | 'rowRanges'>,
  parcel: Parcel,
) {
  const losses = db.losses.filter((loss) => loss.plantingId === record.id);
  if (!losses.length) return null;
  const covered = (row: number) =>
    next.rowRanges.some((range) => row >= range.fromRow && row <= range.toRow);
  const outside = losses.flatMap((loss) => {
    if (loss.fromRow === null || loss.toRow === null) return [];
    const rows: number[] = [];
    for (let row = loss.fromRow; row <= loss.toRow; row += 1) if (!covered(row)) rows.push(row);
    return rows;
  });
  if (outside.length) {
    return apiError(422, 'VALIDATION', 'Losses stand on rows the planting would leave', {
      rule: '3.5.5-loss-rows',
      details: { rows: toSpans(outside) },
    });
  }
  const lostCount = losses.reduce((sum, loss) => sum + loss.qty, 0);
  const treeCount = grossTrees(next, parcel);
  return lostCount > treeCount
    ? apiError(
        422,
        'VALIDATION',
        `The losses (${String(lostCount)}) exceed the ${String(treeCount)} trees left`,
        {
          rule: '3.5.5-loss-qty',
          details: { lostCount, treeCount },
        },
      )
    : null;
}

/** The body's ranges as plantings: one per variety, date and age (AN-137). */
function splitBody<F extends Omit<z.infer<typeof fieldsBody>, 'farmId'>>(fields: F) {
  const { groups, mix } = groupRanges(fields, fields.rowRanges);
  return { mix, groups: groups.map((group) => ({ ...fields, ...group })) };
}

/** Two ranges claim one row with another sort / date / age or count (P:13331): refused, the rows named. */
const mixResponse = (rows: number[]) =>
  apiError(422, 'VALIDATION', `Rows ${rows.join(', ')} are claimed twice`, {
    rule: 'R-15-mix',
    details: { rows },
  });

/** The open season year of a parcel's product, else this year (maturity is read for that season). */
const seasonYearOf = (farmId: string, productId: string) =>
  Number(
    db.seasons
      .find((item) => item.farmId === farmId && item.productId === productId && !item.endOn)
      ?.startOn.slice(0, 4) ?? new Date().getFullYear(),
  );

/**
 * A loss's checks as the backend makes them (`lossRows`, `assertLossFits`, `planting.service.ts:540-566`, `:1039-1053`):
 * the rows both ends or neither, forwards and the planting's own (3.5.5-loss-rows); the day between the plant date and
 * today (3.5.5-loss-date); the count within the planting's live trees (3.5.5-loss-qty `liveCount`) and the named rows'
 * room (`room`). Returns the 422 or null.
 */
function lossViolation(
  found: NonNullable<ReturnType<typeof findPlanting>>,
  live: number,
  {
    qty,
    fromRow,
    toRow,
  }: { qty: number; fromRow?: number | undefined; toRow?: number | undefined },
  day: string,
) {
  const rowsRefused = (message: string, details?: object) =>
    apiError(422, 'VALIDATION', message, {
      rule: '3.5.5-loss-rows',
      ...(details ? { details } : {}),
    });
  if ((fromRow === undefined) !== (toRow === undefined)) {
    return rowsRefused('Name both fromRow and toRow, or neither');
  }
  if (fromRow !== undefined && toRow !== undefined) {
    if (toRow < fromRow)
      return rowsRefused(`Rows ${String(fromRow)}–${String(toRow)} are not a run`);
    const outside: number[] = [];
    for (let row = fromRow; row <= toRow; row += 1) {
      if (!found.record.rowRanges.some((range) => row >= range.fromRow && row <= range.toRow))
        outside.push(row);
    }
    if (outside.length) {
      return rowsRefused('The rows are not the planting’s', { rows: toSpans(outside) });
    }
  }
  if (day < found.record.plantDate || day > today()) {
    return apiError(422, 'VALIDATION', 'The loss date lies outside the planting date … today', {
      rule: '3.5.5-loss-date',
      details: { plantDate: found.record.plantDate, today: today() },
    });
  }
  if (qty > live) {
    return apiError(422, 'VALIDATION', `The planting has ${String(live)} live trees`, {
      rule: '3.5.5-loss-qty',
      details: { liveCount: live },
    });
  }
  if (fromRow !== undefined && toRow !== undefined) {
    const room = liveOnRows(found.record, found.parcel, db.losses, fromRow, toRow);
    if (qty > room) {
      return apiError(
        422,
        'VALIDATION',
        `Rows ${String(fromRow)}–${String(toRow)} have ${String(room)} live trees`,
        {
          rule: '3.5.5-loss-qty',
          details: { room },
        },
      );
    }
  }
  return null;
}

/** A move refused (backend `refusedMove`, 422 3.5.5-move), the field named. */
const refusedMove = (message: string, field: string, details: object = {}) =>
  apiError(422, 'VALIDATION', message, { rule: '3.5.5-move', details: { field, ...details } });

/** A loss has a place to fill only if it names rows and the place is still open (backend `assertOpenPlace`). */
const openPlaceRefusal = (loss: {
  fromRow: number | null;
  filledOn: string | null;
  filledByPlantingId: string | null;
}) =>
  loss.fromRow === null
    ? apiError(422, 'VALIDATION', 'The loss names no rows, so it has no place to fill', {
        rule: '3.5.5-loss-filled',
      })
    : loss.filledOn !== null
      ? apiError(422, 'VALIDATION', 'The loss’s place is already filled', {
          rule: '3.5.5-loss-filled',
          details: { filledByPlantingId: loss.filledByPlantingId, filledOn: loss.filledOn },
        })
      : null;

/** Work entries that keep a planting from being deleted (P:13560-13563): same parcel, not cancelled, on or after
 * the plant date, and either for no variety or for this one. */
const blockingEntries = (record: { parcelId: string; plantDate: string; varietyId: string }) =>
  db.workEntries
    .filter(
      (entry) =>
        entry.parcelId === record.parcelId &&
        entry.status !== 'CANCELLED' &&
        entry.businessDate >= record.plantDate &&
        (entry.varietyIds.length === 0 || entry.varietyIds.includes(record.varietyId)),
    )
    // Newest first, as the prototype's stored order (P:13561-13563, gate A3-PR D G-4).
    .toSorted((a, b) => b.businessDate.localeCompare(a.businessDate));

/** The count always, the entries only to a caller who reads field work (null without it). */
const blockingWork = (request: Request, record: Parameters<typeof blockingEntries>[0]) => {
  const entries = blockingEntries(record);
  return {
    workEntryCount: entries.length,
    workEntries: seesModule(request, 'fieldWork')
      ? entries.map((entry) => ({ id: entry.id, docNo: entry.docNo }))
      : null,
  };
};

const varietyOfFarm = (varietyId: string, farmId: string) =>
  VARIETIES.find((item) => item.id === varietyId && item.farmId === farmId && item.active);

function findLoss(plantingId: unknown, lossId: unknown, farmId: string) {
  const found = findPlanting(plantingId, farmId);
  const loss = db.losses.find((item) => item.id === lossId && item.plantingId === plantingId);
  return found && loss ? { ...found, loss } : null;
}

/** The free places on a loss's rows (mock seed `FULL_ROWS_LOSSES`, `PARTLY_FREE_LOSSES`; else the whole loss). */
const freeOf = (loss: { id: string; qty: number }) =>
  FULL_ROWS_LOSSES.has(loss.id) ? 0 : (PARTLY_FREE_LOSSES[loss.id] ?? loss.qty);

const stampLoss = (lossId: string, filledByPlantingId: string | null, filledOn: string) => {
  db.losses = db.losses.map((loss) =>
    loss.id === lossId ? { ...loss, filledByPlantingId, filledOn } : loss,
  );
};

/**
 * `qty` trees over the loss rows as the prototype spreads them (P:13700-13704, backend «PROTO bölgüsü»,
 * PLAN-plantings:74): from the first row, each row takes min(rest, max(1, the planting's trees on it)), the rest goes on
 * the last row; equal neighbours merge into one range.
 */
function replantRanges(
  record: PlantingRecord,
  parcel: Parcel,
  fromRow: number,
  toRow: number,
  qty: number,
) {
  const out: { fromRow: number; toRow: number; treesPerRow: number }[] = [];
  let rest = qty;
  for (let row = fromRow; row <= toRow && rest > 0; row++) {
    const take =
      row === toRow ? rest : Math.min(rest, Math.max(1, liveOnRows(record, parcel, [], row, row)));
    rest -= take;
    const last = out.at(-1);
    if (last && last.toRow === row - 1 && last.treesPerRow === take) last.toRow = row;
    else out.push({ fromRow: row, toRow: row, treesPerRow: take });
  }
  return out;
}

const seasonOf = (id: unknown, farmId: string | null) =>
  db.seasons.find((season) => season.id === id && season.farmId === farmId);

const bumped = (updatedAt: string) =>
  new Date(Math.max(Date.now(), Date.parse(updatedAt) + 1)).toISOString();

/** Season cost on parcels with no harvest (mock figure; the prototype's `noHarvP`, P:14434). */
const NO_HARVEST_COST: Record<string, number> = { 'sz-f1-alma': 216_800 };

/**
 * season_close_checks (PM:239, AN-140, P:14490-14503): the six checks with their figures. Sales never take from a lot
 * in the mock yet, so every sale counts as lot-free.
 */
function closeChecks(
  season: SeasonRecord,
  farmId: string,
  endOn: string | null,
  /** Without «Pul məbləğlərini görür» the money keys are left out (`carry: {}` still says something moves). */
  money = true,
) {
  const maya = SEASON_MAYA[season.id];
  const harvestGram = maya?.totals.harvestGram ?? 0;
  const seasonCostQepik = maya?.totals.costQepik ?? 0;
  const status = seasonStatus(
    season,
    db.parcels,
    db.plantings,
    VARIETIES,
    db.maturityOverrides,
    today(),
    db.seasonMarks,
    db.workEntries,
  );
  const open = status.varieties.filter(
    (row) => harvestDoneOn(db.seasonMarks, season.id, row.varietyId) === null,
  );
  const unfinished = open.map(
    (row) => VARIETIES.find((item) => item.id === row.varietyId)?.name ?? row.varietyId,
  );
  const productName = PRODUCTS.find((item) => item.id === season.productId)?.name ?? '';
  const pending = db.workEntries.filter(
    (entry) =>
      entry.status === 'PENDING' &&
      entry.farmId === farmId &&
      parcelOf(entry.parcelId, farmId)?.productId === season.productId &&
      entry.businessDate >= season.startOn,
  );
  const sales = db.financeEvents.filter(
    (event) =>
      event.kind === 'INCOME' &&
      event.status === 'CONFIRMED' &&
      event.farmId === farmId &&
      (event.quantityGram ?? 0) > 0 &&
      (event.product ?? '').startsWith(productName),
  );
  // Late sales are the lot-free ones (no storage lot taken), as BR-08 close-checks `lateSales` says (FF-c-4).
  const late = endOn
    ? sales.filter((event) => event.businessDate > endOn && !event.lotTake?.length)
    : [];
  const saleGram = sales
    .filter((event) => event.businessDate >= season.startOn)
    .reduce((total, event) => total + (event.quantityGram ?? 0), 0);
  const carry = (maya?.varieties ?? []).reduce((total, row) => total + row.deferredQepik, 0);
  const checks = {
    harvest: {
      ok: harvestGram > 0,
      harvestGram,
      ...(money ? { noHarvestCostQepik: NO_HARVEST_COST[season.id] ?? 0, seasonCostQepik } : {}),
    },
    varieties: { ok: unfinished.length === 0, unfinished },
    openWork: {
      ok: pending.length === 0,
      count: pending.length,
      entries: pending.slice(0, 3).map((entry) => ({
        id: entry.id,
        docNo: entry.docNo,
        taskName: entry.taskName,
        businessDate: entry.businessDate,
      })),
    },
    lateSales: {
      ok: late.length === 0,
      count: late.length,
      sales: late.slice(0, 3).map((event) => ({
        docNo: event.docNo,
        product: event.product ?? '',
        quantityGram: event.quantityGram ?? 0,
        businessDate: event.businessDate,
      })),
    },
    carry: carry > 0 ? (money ? { costQepik: carry } : {}) : null,
    denominator: { ok: saleGram <= harvestGram, harvestGram, saleGram },
  };
  return { checks, unfinishedIds: open.map((row) => row.varietyId) };
}

/** An end date outside the season's start … today, on the checks and on the close. */
const closeRangeRefusal = (season: SeasonRecord) =>
  apiError(422, 'VALIDATION', 'End date out of range', {
    rule: 'R-07a',
    details: { field: 'endOn', startOn: season.startOn, today: today() },
  });

/**
 * The backend's four amber checks on submit (`season.service.ts:103-105`, `:465-470`): `warnings[{check, varietyIds?,
 * count?}]`; the late sales are a row of the read only (owner Q533 a).
 */
function closeWarnings({ checks, unfinishedIds }: ReturnType<typeof closeChecks>) {
  return [
    ...(checks.harvest.ok ? [] : [{ check: 'NO_HARVEST' }]),
    ...(checks.varieties.ok ? [] : [{ check: 'UNFINISHED_VARIETIES', varietyIds: unfinishedIds }]),
    ...(checks.openWork.ok ? [] : [{ check: 'OPEN_WORK', count: checks.openWork.count }]),
    ...(checks.denominator.ok ? [] : [{ check: 'OVERSOLD' }]),
  ];
}

/** One farm's parcels (archived too, owner OQ-27 b) with their planting summary and variety names, for the KPI rollup. */
function farmSummary(farmId: string) {
  const parcels = db.parcels.filter((parcel) => parcel.farmId === farmId);
  const plantings = db.plantings.flatMap((record) => {
    const parcel = parcels.find((item) => item.id === record.parcelId);
    return parcel ? [withCounts(record, parcel, db.losses)] : [];
  });
  return parcels.map((parcel) => ({
    parcel,
    summary: parcelSummary(
      parcel,
      plantings,
      db.plantings,
      db.maturityOverrides,
      seasonYearOf(farmId, parcel.productId),
    ),
    varietyNames: plantings
      .filter((planting) => planting.parcelId === parcel.id)
      .map((planting) => VARIETIES.find((item) => item.id === planting.varietyId)?.name ?? ''),
  }));
}

export const plantingsHandlers = [
  http.get(`${v1}/plantings`, async ({ request }) => {
    const denied = await guard(request, LIST_READERS);
    if (denied) return denied;
    const farmId = farmIdOf(request);
    if (!farmId) return apiError(422, 'VALIDATION', 'farmId is required');
    const parcelId = new URL(request.url).searchParams.get('parcelId');
    const rows = db.plantings.flatMap((record) => {
      const parcel = parcelOf(record.parcelId, farmId);
      if (!parcel || (parcelId && record.parcelId !== parcelId)) return [];
      return [withCounts(record, parcel, db.losses)];
    });
    return paged(rows, request);
  }),

  // KPI cards (AN-29, AN-30): one farm, or every farm the user holds without `farmId` («Bütün bağlar»; an Owner over
  // the whole organisation holds its `farms`, not every demo farm: gate BG6 G-43 / G-44).
  http.get(`${v1}/plantings/kpis`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const farms = heldFarmsOf(request);
    if (!farms) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm outside the user scope');
    return ok(plantingKpis(farms.map((farm) => farmSummary(farm.id))));
  }),

  // Before `/plantings/:id`, which would take «parcel-summary» as an id.
  http.get(`${v1}/plantings/parcel-summary`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const farmId = farmIdOf(request);
    if (!farmId) return apiError(422, 'VALIDATION', 'farmId is required');
    const parcels = db.parcels.filter((parcel) => parcel.farmId === farmId);
    const plantings = db.plantings.flatMap((record) => {
      const parcel = parcels.find((item) => item.id === record.parcelId);
      return parcel ? [withCounts(record, parcel, db.losses)] : [];
    });
    return paged(
      parcels.map((parcel) =>
        parcelSummary(
          parcel,
          plantings,
          db.plantings,
          db.maturityOverrides,
          seasonYearOf(farmId, parcel.productId),
        ),
      ),
      request,
    );
  }),

  http.get(`${v1}/plantings/:id/seasons`, async ({ request, params }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const card = cardOf(String(params.id), farmIdOf(request));
    if (!card) return apiError(404, 'NOT_FOUND', 'Planting not found');
    const money = seesMoney(request);
    return ok(
      plantingSeasons(card).map(({ incomeQepik, marginQepik, ...row }) =>
        money ? { ...row, incomeQepik, marginQepik } : row,
      ),
    );
  }),

  http.get(`${v1}/plantings/:id/row-trees`, async ({ request, params }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const found = findPlanting(params.id, farmIdOf(request));
    if (!found) return apiError(404, 'NOT_FOUND', 'Planting not found');
    const query = new URL(request.url).searchParams;
    const fromRow = Number(query.get('fromRow'));
    const toRow = Number(query.get('toRow') ?? fromRow);
    if (!(fromRow >= 1 && toRow >= fromRow)) {
      return apiError(422, 'VALIDATION', 'fromRow / toRow out of range');
    }
    const sharedWithOther = db.plantings.some(
      (other) =>
        other.id !== found.record.id &&
        other.parcelId === found.record.parcelId &&
        other.rowRanges.some((range) => range.fromRow <= toRow && range.toRow >= fromRow),
    );
    return ok({
      liveTrees: liveOnRows(found.record, found.parcel, db.losses, fromRow, toRow),
      sharedWithOther,
    });
  }),

  http.get(`${v1}/plantings/:id/delete-check`, async ({ request, params }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const found = findPlanting(params.id, farmIdOf(request));
    if (!found) return apiError(404, 'NOT_FOUND', 'Planting not found');
    return ok({
      ...blockingWork(request, found.record),
      seasonCount: seasonCountOf(found.record.id),
    });
  }),

  http.delete(`${v1}/plantings/:id`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    // Əkmələr «Silə bilər» (owner Q580 a; BG1b G-31).
    const off = deleteRefusal(request, 'plantings.DELETE');
    if (off) return off;
    const farmId = farmIdOf(request);
    const found = findPlanting(params.id, farmId);
    if (!found) return apiError(404, 'NOT_FOUND', 'Planting not found');
    // R-52: a NEW planting gives its seedlings back today (`planting.service.ts:286-289`).
    if (found.record.mode === 'NEW' && farmId && isLocked(farmId, today())) {
      return locked([farmId], today());
    }
    // Owner 2026-10-18 (P:13560): a planting with work entries after its plant date is never deleted.
    const work = blockingWork(request, found.record);
    if (work.workEntryCount) {
      return apiError(422, 'VALIDATION', 'Planting has work entries', {
        rule: '3.5.5-work',
        details: {
          workEntryCount: work.workEntryCount,
          ...(work.workEntries ? { workEntries: work.workEntries } : {}),
        },
      });
    }
    const answer = withCounts(found.record, found.parcel, db.losses);
    db.plantings = db.plantings.filter((planting) => planting.id !== found.record.id);
    // Its own losses go with it; a loss it had filled opens again (P:13896-13899).
    db.losses = db.losses
      .filter((loss) => loss.plantingId !== found.record.id)
      .map((loss) =>
        loss.filledByPlantingId === found.record.id
          ? { ...loss, filledByPlantingId: null, filledOn: null }
          : loss,
      );
    // openapi: 200 with the deleted row.
    return ok(answer);
  }),

  http.get(`${v1}/plantings/:id`, async ({ request, params }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const card = cardOf(String(params.id), farmIdOf(request));
    return card ? ok(card) : apiError(404, 'NOT_FOUND', 'Planting not found');
  }),

  // AN-26 (inferred): the drawer's «Canlı hesablama»; NEW adds the sapling stock and the shortage (AN-32).
  http.post(`${v1}/plantings/preview`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = previewBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { farmId, parcelId, plantingId, sectionIndex, productId, mode, rowRanges } = body.data;
    const parcel = parcelId === null ? null : parcelOf(parcelId, farmId);
    if (parcelId !== null && !parcel) return apiError(404, 'NOT_FOUND', 'Parcel not found');
    const figures = parcel
      ? previewFigures(parcel, sectionIndex, rowRanges)
      : { selectedRows: 0, treeCount: 0, areaM2: 0 };
    const rows = parcel
      ? previewRows(
          parcel,
          sectionIndex,
          { ...body.data, farmId, productId },
          rowRanges,
          db.plantings.filter((planting) => planting.id !== plantingId),
          db.losses,
          db.plantings,
        )
      : {
          ranges: rowRanges.map(() => ({
            autoTreesMin: null,
            autoTreesMax: null,
            needsCount: false,
          })),
          strip: [],
          // No kvartal: every typed range is out of 1–0 (P:16926).
          checks: {
            ...EMPTY_CHECKS,
            rangeBad: rowRanges.some((range) => range.fromRow !== null || range.toRow !== null),
          },
        };
    const stock = saplingStock(farmId, productId);
    return ok({
      ...figures,
      ...rows,
      sapling: mode === 'NEW' ? { stock, shortage: Math.max(0, figures.treeCount - stock) } : null,
    });
  }),

  http.post(`${v1}/plantings`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = createBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const existing = db.plantings.find(
      (planting) => planting.id === db.createdByClient.get(body.data.clientUuid),
    );
    const { clientUuid, farmId, ...fields } = body.data;
    if (existing) {
      const parcel = parcelOf(existing.parcelId, farmId);
      if (parcel) return ok(withCounts(existing, parcel, db.losses), 201); // idempotent retry
    }
    // R-52: a NEW planting takes its seedlings on its day (`planting.service.ts:186-190`); RETROSPECTIVE is not guarded.
    if (fields.mode === 'NEW' && isLocked(farmId, fields.plantDate)) {
      return locked([farmId], fields.plantDate, 'plantDate');
    }
    const parcel = parcelOf(fields.parcelId, farmId);
    const split = splitBody(fields);
    if (
      !parcel ||
      split.groups.some(
        (group) =>
          !varietyOfFarm(group.varietyId, farmId) ||
          varietyOfFarm(group.varietyId, farmId)?.productId !==
            varietyOfFarm(fields.varietyId, farmId)?.productId,
      )
    ) {
      return apiError(422, 'VALIDATION', 'Unknown parcel or variety', { rule: '3.10.5-fk' });
    }
    if (split.mix.length) return mixResponse(split.mix);
    for (const group of split.groups) {
      const violation = plantingViolation(group, parcel, db.plantings, today(), db.losses);
      if (violation) return violationResponse(violation);
    }
    const now = new Date().toISOString();
    const productId = VARIETIES.find((item) => item.id === fields.varietyId)?.productId ?? '';
    if (fields.mode === 'NEW') {
      // NEW takes the saplings out of the stock, oldest batch first (P:13538-13540); short = refused.
      let need = split.groups.reduce((sum, group) => sum + grossTrees(group, parcel), 0);
      const stock = saplingStock(farmId, productId);
      if (need > stock) {
        // Backend `stock-ledger.service.ts:105-108`; `shortage` is the mock's AN-294 extra (pieces missing).
        return apiError(409, 'STOCK_INSUFFICIENT', 'Not enough saplings in stock', {
          details: {
            productId,
            requestedMilli: need * 1000,
            availableMilli: stock * 1000,
            shortage: need - stock,
          },
        });
      }
      for (const batch of saplingBatches(farmId, productId)) {
        if (need <= 0) break;
        const take = Math.min(need * 1000, batch.inStockMilli);
        need -= take / 1000;
        db.stockBatches = db.stockBatches.map((item) =>
          item.id === batch.id ? { ...item, inStockMilli: item.inStockMilli - take } : item,
        );
      }
    }
    // AN-137: one planting per variety, date and age; the response is the first one.
    const created = split.groups.map((group) => ({
      ...fields,
      ...group,
      // The sort's name of the moment of writing (R-25, AN-280).
      varietyName: varietyNameOf(group.varietyId) ?? '',
      id: `pl-${crypto.randomUUID()}`,
      lifespanDefault: LIFESPAN_DEFAULTS[productId] ?? null,
      createdAt: now,
      updatedAt: now,
    }));
    const [first] = created;
    if (!first) return apiError(422, 'VALIDATION', 'No row range');
    db.createdByClient.set(clientUuid, first.id);
    db.plantings = [...db.plantings, ...created];
    return ok(withCounts(first, parcel, db.losses), 201);
  }),

  http.patch(`${v1}/plantings/:id`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = updateBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const found = findPlanting(params.id, body.data.farmId);
    if (!found) return apiError(404, 'NOT_FOUND', 'Planting not found');
    if (found.record.updatedAt !== body.data.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'Planting was changed by someone else');
    }
    const { farmId, updatedAt, ...sent } = body.data;
    // A key left out keeps the planting's own value (openapi «Replaces every range» only when sent).
    const fields = {
      varietyId: sent.varietyId ?? found.record.varietyId,
      sectionIndex: sent.sectionIndex === undefined ? found.record.sectionIndex : sent.sectionIndex,
      rowRanges: sent.rowRanges ?? found.record.rowRanges,
      plantDate: sent.plantDate ?? found.record.plantDate,
      treeAge: sent.treeAge ?? found.record.treeAge,
      lifespanYears:
        sent.lifespanYears === undefined ? found.record.lifespanYears : sent.lifespanYears,
    };
    const split = splitBody(fields);
    // An inactive variety is left out of new choices only; the record may keep its own (3.10 «aktiv süzgəci yeni
    // seçimlərə»).
    if (
      split.groups.some(
        (group) =>
          (group.varietyId !== found.record.varietyId && !varietyOfFarm(group.varietyId, farmId)) ||
          // A range variety must be of the planting's product (gate R2-3).
          (group.varietyId !== fields.varietyId &&
            varietyOfFarm(group.varietyId, farmId)?.productId !==
              VARIETIES.find((item) => item.id === fields.varietyId)?.productId),
      )
    ) {
      return apiError(422, 'VALIDATION', 'Unknown variety', { rule: '3.10.5-fk' });
    }
    if (split.mix.length) return mixResponse(split.mix);
    const others = db.plantings.filter((planting) => planting.id !== found.record.id);
    for (const group of split.groups) {
      const violation = plantingViolation(group, found.parcel, others, today(), db.losses);
      if (violation) return violationResponse(violation);
    }
    // AN-137: the first group keeps the planting, every other group is a new one (P:13478-13483).
    const [firstGroup, ...rest] = split.groups;
    const stayed = lossesStay(found.record, firstGroup ?? fields, found.parcel);
    if (stayed) return stayed;
    const stamp = new Date(Math.max(Date.now(), Date.parse(updatedAt) + 1)).toISOString();
    const nextVarietyId = firstGroup?.varietyId ?? fields.varietyId;
    const next = {
      ...found.record,
      ...fields,
      ...firstGroup,
      // A kept sort keeps its stored name (R-25); a changed one is named as it is now (AN-280).
      varietyName:
        nextVarietyId === found.record.varietyId
          ? found.record.varietyName
          : (varietyNameOf(nextVarietyId) ?? ''),
      updatedAt: stamp,
    };
    // Split-off groups take the lifespan typed, else the product's standard (P:13481, AN-137).
    const added = rest.map((group) => ({
      ...next,
      ...group,
      lifespanYears: sent.lifespanYears ?? null,
      varietyName: varietyNameOf(group.varietyId) ?? '',
      id: `pl-${crypto.randomUUID()}`,
      mode: 'RETROSPECTIVE' as const,
      createdAt: stamp,
    }));
    db.plantings = [
      ...db.plantings.map((planting) => (planting.id === next.id ? next : planting)),
      ...added,
    ];
    return ok(withCounts(next, found.parcel, db.losses));
  }),

  http.post(`${v1}/plantings/:id/losses`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = lossBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { clientUuid, farmId, lossReasonId, reason, ...fields } = body.data;
    // T-3.3 (P:13609-13611): the farm's reason or one written, exactly one (`planting.service.ts:109-115`).
    if ((lossReasonId === undefined) === (reason === undefined)) {
      return apiError(422, 'VALIDATION', 'Name the farm’s loss reason or write one, not both', {
        rule: '3.5.5-loss-reason',
        details: { field: lossReasonId === undefined ? 'reason' : 'lossReasonId' },
      });
    }
    const found = findPlanting(params.id, farmId);
    const card = cardOf(String(params.id), farmId);
    if (!found || !card) return apiError(404, 'NOT_FOUND', 'Planting not found');
    // The same `clientUuid` again answers the loss it recorded; a key another loss row used (another planting's loss, a
    // move's, a deleted one) is 409 DUPLICATE (openapi :8933; BE planting.service.ts:122-130, bx1-c:81).
    const usedId = db.createdByClient.get(clientUuid);
    const earlier = db.losses.find((loss) => loss.id === usedId);
    if (earlier && earlier.plantingId === card.id && earlier.movedToPlantingId === null) {
      return ok(lossDto(earlier), 201);
    }
    if (usedId?.startsWith('ls-')) {
      return apiError(409, 'DUPLICATE', 'clientUuid was used by another record', {
        details: { field: 'clientUuid' },
      });
    }
    const violation = lossViolation(found, card.liveCount, fields, fields.lossDate);
    if (violation) return violation;
    // The farm's reason by its id; a written one reuses the reason with the same folded name, on or off (owner Q211 a:
    // no twin), else joins the orchard's catalogue (`planting.controller.ts:72-75`). A switched-off or another farm's
    // reason is 3.10.5-fk (Q272).
    const known =
      lossReasonId === undefined
        ? lossReasonByText(farmId, reason ?? '')
        : db.lossReasons.find((item) => item.id === lossReasonId && item.farmId === farmId);
    if (lossReasonId !== undefined ? !known?.active : known && !known.active) {
      return apiError(422, 'VALIDATION', 'The loss reason is switched off or not this farm’s', {
        rule: '3.10.5-fk',
        details: { field: lossReasonId === undefined ? 'reason' : 'lossReasonId' },
      });
    }
    const now = new Date().toISOString();
    const joined = known
      ? null
      : {
          id: `lr-${crypto.randomUUID()}`,
          createdAt: now,
          updatedAt: now,
          farmId,
          systemKey: null,
          name: reason ?? '',
          active: true,
        };
    // D-f1: the record keeps the az text other mocks read (Ziyan, land rows, timeline); the app names it by its id.
    const record = {
      id: `ls-${crypto.randomUUID()}`,
      plantingId: card.id,
      qty: fields.qty,
      reason: known ? lossReasonText(known) : (reason ?? ''),
      lossReasonId: (known ?? joined)?.id ?? null,
      lossDate: fields.lossDate,
      fromRow: fields.fromRow ?? null,
      toRow: fields.toRow ?? null,
      filledByPlantingId: null,
      filledOn: null,
      movedToParcelId: null,
      movedToPlantingId: null,
      createdAt: now,
      updatedAt: now,
    };
    db.losses = [...db.losses, record];
    if (joined) db.lossReasons = [...db.lossReasons, joined];
    db.createdByClient.set(clientUuid, record.id);
    return ok(lossDto(record), 201);
  }),

  // Y-08 (`planting.service.ts:375-540`): the source loses the trees as a moved loss, the target gets a planting of the
  // same variety, plant date and age; the same variety on the target rows goes only into an open loss's place of it.
  http.post(`${v1}/plantings/:id/moves`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = moveBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { clientUuid, farmId, qty, moveDate, fromRow, toRow, targetParcelId } = body.data;
    const found = findPlanting(params.id, farmId);
    const card = cardOf(String(params.id), farmId);
    if (!found || !card) return apiError(404, 'NOT_FOUND', 'Planting not found');
    if (targetParcelId === found.parcel.id) {
      return refusedMove('The trees move to another parcel', 'targetParcelId');
    }
    const earlier = db.losses.find((loss) => loss.id === db.createdByClient.get(clientUuid));
    const earlierMoved = db.plantings.find((item) => item.id === earlier?.movedToPlantingId);
    if (earlier && earlierMoved) {
      const movedParcel = parcelOf(earlierMoved.parcelId, farmId);
      if (movedParcel)
        return ok(
          { loss: lossDto(earlier), planting: withCounts(earlierMoved, movedParcel, db.losses) },
          201,
        );
    }
    const target = parcelOf(targetParcelId, farmId);
    if (!target || target.status !== 'ACTIVE' || target.productId !== found.parcel.productId) {
      return refusedMove(
        'The target is a live, active parcel of the farm whose product is the variety’s',
        'targetParcelId',
      );
    }
    const { targetFromRow, targetToRow } = body.data;
    if (targetToRow < targetFromRow || targetToRow > target.rowCount) {
      return refusedMove(
        `The target rows lie inside its ${String(target.rowCount)} rows`,
        targetToRow > target.rowCount ? 'targetToRow' : 'targetFromRow',
        { rowCount: target.rowCount },
      );
    }
    const violation = lossViolation(found, card.liveCount, { qty, fromRow, toRow }, moveDate);
    if (violation) return violation;
    // D13: the variety on the target run takes the trees only into an open loss's place of it, at most that loss.
    const onTarget = (planting: PlantingRecord) =>
      planting.parcelId === target.id && planting.varietyId === found.record.varietyId;
    const same = db.plantings.some(
      (planting) =>
        onTarget(planting) &&
        planting.rowRanges.some(
          (range) => range.fromRow <= targetToRow && range.toRow >= targetFromRow,
        ),
    );
    const fills = same
      ? (db.losses.find(
          (loss) =>
            loss.filledOn === null &&
            loss.movedToPlantingId === null &&
            loss.fromRow !== null &&
            loss.fromRow <= targetFromRow &&
            targetToRow <= (loss.toRow ?? loss.fromRow) &&
            qty <= loss.qty &&
            db.plantings.some((planting) => planting.id === loss.plantingId && onTarget(planting)),
        ) ?? null)
      : null;
    if (same && !fills) {
      return apiError(
        409,
        'OVERLAP_CONFLICT',
        'The variety stands on those rows: trees go there only into an open loss’s place of it',
        { rule: '3.5.5-move', details: { same: [{ fromRow: targetFromRow, toRow: targetToRow }] } },
      );
    }
    if (fills && moveDate < fills.lossDate) {
      return apiError(422, 'VALIDATION', 'The move into the loss’s place lies before the loss', {
        rule: '3.5.5-replant-date',
        details: { field: 'moveDate', lossDate: fills.lossDate },
      });
    }
    const now = new Date().toISOString();
    // Same variety, plant date and age on the new rows; the old cost stays where it was (P:13612).
    const created = {
      ...found.record,
      id: `pl-${crypto.randomUUID()}`,
      parcelId: target.id,
      sectionIndex: null,
      rowRanges: moveRanges(target, targetFromRow, targetToRow, qty),
      replantOfLossId: fills?.id ?? null,
      createdAt: now,
      updatedAt: now,
    };
    db.plantings = [...db.plantings, created];
    const loss = {
      id: `ls-${crypto.randomUUID()}`,
      plantingId: found.record.id,
      qty,
      reason: 'Köçürüldü',
      lossReasonId: null,
      lossDate: moveDate,
      fromRow: fromRow ?? null,
      toRow: toRow ?? null,
      filledByPlantingId: null,
      filledOn: null,
      movedToParcelId: target.id,
      movedToPlantingId: created.id,
      createdAt: now,
      updatedAt: now,
    };
    db.losses = [...db.losses, loss];
    if (fills) stampLoss(fills.id, created.id, moveDate);
    db.createdByClient.set(clientUuid, loss.id);
    return ok({ loss: lossDto(loss), planting: withCounts(created, target, db.losses) }, 201);
  }),

  // AN-31 / AN-295 (inferred, BR-39): the replant maximum on open. Free = the loss on rows a whole other planting has
  // not taken (mock seed `FULL_ROWS_LOSSES` = none free).
  http.get(`${v1}/plantings/:id/losses/:lossId/replant-check`, async ({ request, params }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const found = findLoss(params.id, params.lossId, farmIdOf(request) ?? '');
    if (!found) return apiError(404, 'NOT_FOUND', 'Loss not found');
    const freeTrees = freeOf(found.loss);
    return ok({
      freeTrees,
      maxTrees: Math.min(found.loss.qty, freeTrees),
      blocked: freeTrees <= 0,
    });
  }),

  // 3.05 replant (`planting.service.ts:577-660`): an open place, the day between the loss and today, at most the loss
  // and the free place; the same `clientUuid` again answers the planting it made.
  http.post(`${v1}/plantings/:id/losses/:lossId/replant`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = replantBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const found = findLoss(params.id, params.lossId, body.data.farmId);
    if (!found) return apiError(404, 'NOT_FOUND', 'Loss not found');
    const { loss, record, parcel } = found;
    const earlier = db.plantings.find(
      (planting) => planting.id === db.createdByClient.get(body.data.clientUuid),
    );
    if (earlier) return ok(withCounts(earlier, parcel, db.losses), 201);
    const notOpen = openPlaceRefusal(loss);
    if (notOpen || loss.fromRow === null)
      return notOpen ?? apiError(422, 'VALIDATION', 'No rows', { rule: '3.5.5-loss-filled' });
    if (body.data.plantDate < loss.lossDate || body.data.plantDate > today()) {
      return apiError(422, 'VALIDATION', 'The replant date lies outside the loss … today', {
        rule: '3.5.5-replant-date',
        details: { lossDate: loss.lossDate, today: today() },
      });
    }
    if (body.data.qty > loss.qty) {
      return apiError(422, 'VALIDATION', `The loss was ${String(loss.qty)} trees`, {
        rule: '3.5.5-replant',
        details: { lossQty: loss.qty },
      });
    }
    const free = freeOf(loss);
    if (body.data.qty > free) {
      return apiError(422, 'VALIDATION', `The rows have room for ${String(free)} trees`, {
        rule: '3.5.5-replant',
        details: { free },
      });
    }
    const now = new Date().toISOString();
    const created = {
      ...record,
      id: `pl-${crypto.randomUUID()}`,
      rowRanges: replantRanges(
        record,
        parcel,
        loss.fromRow,
        loss.toRow ?? loss.fromRow,
        body.data.qty,
      ),
      plantDate: body.data.plantDate,
      treeAge: body.data.treeAge,
      lifespanYears: null,
      mode: 'RETROSPECTIVE' as const,
      replantOfLossId: loss.id,
      createdAt: now,
      updatedAt: now,
    };
    db.plantings = [...db.plantings, created];
    stampLoss(loss.id, created.id, body.data.plantDate);
    db.createdByClient.set(body.data.clientUuid, created.id);
    return ok(withCounts(created, parcel, db.losses), 201);
  }),

  // 3.05 DELETE `?farmId` (`planting.service.ts:700-760`): a wrong loss goes, 200 with it; a filled one stays (422
  // 3.5.5-loss-filled), a move goes after the planting it made (422 3.5.5-move).
  http.delete(`${v1}/plantings/:id/losses/:lossId`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const off = deleteRefusal(request, 'plantings.DELETE');
    if (off) return off;
    const text = await request.text();
    const body = voidLossBody.safeParse(text ? JSON.parse(text) : {});
    if (!body.success)
      return apiError(422, 'VALIDATION', z.prettifyError(body.error), {
        details: { field: 'reason' },
      });
    const found = findLoss(params.id, params.lossId, farmIdOf(request) ?? '');
    if (!found) return apiError(404, 'NOT_FOUND', 'Loss not found');
    const movedTo = found.loss.movedToPlantingId;
    if (movedTo !== null && db.plantings.some((planting) => planting.id === movedTo)) {
      return refusedMove(
        'The trees moved stand in another parcel: delete that planting first',
        'lossId',
        { movedToPlantingId: movedTo },
      );
    }
    if (found.loss.filledOn !== null) {
      return apiError(422, 'VALIDATION', 'The loss’s place has been filled', {
        rule: '3.5.5-loss-filled',
        details: {
          filledByPlantingId: found.loss.filledByPlantingId,
          filledOn: found.loss.filledOn,
        },
      });
    }
    db.losses = db.losses.filter((loss) => loss.id !== found.loss.id);
    return ok(lossDto(found.loss));
  }),

  // «Yeri doldurulub — işarələ» (`planting.service.ts:660-700`): 200 with the loss; no rows or filled 3.5.5-loss-filled.
  http.post(`${v1}/plantings/:id/losses/:lossId/fill`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = farmBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const found = findLoss(params.id, params.lossId, body.data.farmId);
    if (!found) return apiError(404, 'NOT_FOUND', 'Loss not found');
    const notOpen = openPlaceRefusal(found.loss);
    if (notOpen) return notOpen;
    stampLoss(found.loss.id, null, today());
    const filled = db.losses.find((loss) => loss.id === found.loss.id);
    return filled ? ok(lossDto(filled)) : apiError(404, 'NOT_FOUND', 'Loss not found');
  }),

  http.get(`${v1}/seasons`, async ({ request }) => {
    // The Maliyyə screen's season chips read them too: a role raised to Maliyyə «Baxır» (BG1b G-28).
    const denied = await guardFinanceRead(request, READERS);
    if (denied) return denied;
    const farmId = farmIdOf(request);
    return paged(
      db.seasons
        .filter((season) => season.farmId === farmId)
        .map((season) => seasonDto(season, db.seasonMarks)),
      request,
    );
  }),

  // openapi `GET /v1/seasons/{id}/parcels` (Z-09 b).
  http.get(`${v1}/seasons/:id/parcels`, async ({ request, params }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const season = seasonOf(params.id, farmIdOf(request));
    if (!season) return apiError(404, 'NOT_FOUND', 'Season not found');
    return paged(seasonParcels(season, db.parcels, db.plantings, db.maturityOverrides), request);
  }),

  // openapi `PATCH /v1/seasons/{id}/parcels/{parcelId}`, owner only: the year it already has is left alone (200, no token
  // check); a change with a stale token 409; it holds for every season of the parcel and bumps the parcel's token.
  http.patch(`${v1}/seasons/:id/parcels/:parcelId`, async ({ request, params }) => {
    const denied = await guard(request, SEASON_ADMINS);
    if (denied) return denied;
    const body = bearingBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const season = seasonOf(params.id, body.data.farmId);
    if (!season) return apiError(404, 'NOT_FOUND', 'Season not found');
    const rowOf = () =>
      seasonParcels(season, db.parcels, db.plantings, db.maturityOverrides).find(
        (item) => item.parcelId === params.parcelId,
      );
    const row = rowOf();
    if (!row) return apiError(404, 'NOT_FOUND', 'Parcel not found');
    const { bearingYear, updatedAt } = body.data;
    const same =
      bearingYear === null ? !row.ownerSet : row.ownerSet && row.bearingYear === bearingYear;
    if (same) return ok(row);
    if (updatedAt !== row.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'The parcel changed since it was read');
    }
    const next = new Map(db.maturityOverrides);
    if (bearingYear === null) next.delete(row.parcelId);
    else next.set(row.parcelId, bearingYear);
    db.maturityOverrides = next;
    db.parcels = db.parcels.map((parcel) =>
      parcel.id === row.parcelId ? { ...parcel, updatedAt: bumped(parcel.updatedAt) } : parcel,
    );
    return ok(rowOf());
  }),

  // AN-140 (inferred): the close dialog's six checks for an end date, before the save.
  http.get(`${v1}/seasons/:id/close-checks`, async ({ request, params }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const farmId = farmIdOf(request);
    const season = seasonOf(params.id, farmId);
    if (!season || !farmId) return apiError(404, 'NOT_FOUND', 'Season not found');
    const endOn = new URL(request.url).searchParams.get('endOn');
    if (endOn !== null && (endOn < season.startOn || endOn > today())) {
      return closeRangeRefusal(season);
    }
    return ok(closeChecks(season, farmId, endOn, seesMoney(request)).checks);
  }),

  http.post(`${v1}/seasons/:id/close`, async ({ request, params }) => {
    const denied = await guard(request, SEASON_ADMINS);
    if (denied) return denied;
    const body = closeBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { farmId, endOn } = body.data;
    const season = seasonOf(params.id, farmId);
    if (!season) return apiError(404, 'NOT_FOUND', 'Season not found');
    if (season.status !== 'OPEN') return apiError(409, 'STALE_UPDATE', 'Season is not open');
    if (endOn < season.startOn || endOn > today()) {
      return closeRangeRefusal(season);
    }
    const warnings = closeWarnings(closeChecks(season, farmId, endOn));
    if (warnings.length && (body.data.reason?.trim().length ?? 0) < 3) {
      return apiError(422, 'VALIDATION', 'A reason is required', {
        rule: 'R-07a-checks',
        details: { field: 'reason', warnings },
      });
    }
    const updatedAt = bumped(season.updatedAt);
    const closed = {
      ...season,
      endOn,
      status: 'CLOSED' as const,
      closedBy: userFromRequest(request)?.name ?? null,
      closedAt: new Date().toISOString(),
      // Journalled when sent (the dialog asks it for any amber row of the read, late sales too).
      closeReason: body.data.reason?.trim() || null,
      updatedAt,
    };
    // The next season opens the day after the end (PM:239).
    const next = {
      ...season,
      // A new record: the product's name of today (R-25, AN-280).
      productName:
        PRODUCTS.find((item) => item.id === season.productId)?.name ?? season.productName,
      id: `sz-${crypto.randomUUID()}`,
      startOn: nextDay(endOn),
      endOn: null,
      updatedAt,
    };
    db.seasons = db.seasons.flatMap((item) => (item.id === season.id ? [closed, next] : [item]));
    return ok(seasonDto(closed, db.seasonMarks));
  }),

  http.post(`${v1}/seasons/:id/reopen`, async ({ request, params }) => {
    const denied = await guard(request, SEASON_ADMINS);
    if (denied) return denied;
    const body = reopenBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const season = seasonOf(params.id, body.data.farmId);
    if (!season) return apiError(404, 'NOT_FOUND', 'Season not found');
    // Only the last closed season, whose follower is the open one (PM:241); the follower is deleted.
    const next = db.seasons.find(
      (item) =>
        item.farmId === season.farmId &&
        item.productId === season.productId &&
        season.endOn !== null &&
        item.startOn === nextDay(season.endOn),
    );
    if (season.status !== 'CLOSED' || next?.status !== 'OPEN') {
      return apiError(409, 'STALE_UPDATE', 'Only the last closed season can be reopened', {
        rule: 'R-07a-reopen',
      });
    }
    const reopened = {
      ...season,
      endOn: null,
      status: 'OPEN' as const,
      closedBy: null,
      closedAt: null,
      closeReason: null,
      denominatorSuspect: false,
      updatedAt: bumped(season.updatedAt),
    };
    db.seasons = db.seasons
      .filter((item) => item.id !== next.id)
      .map((item) => (item.id === season.id ? reopened : item));
    return ok(seasonDto(reopened, db.seasonMarks));
  }),

  http.get(`${v1}/seasons/:id/status`, async ({ request, params }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const farmId = farmIdOf(request);
    const season = seasonOf(params.id, farmId);
    if (!season) return apiError(404, 'NOT_FOUND', 'Season not found');
    const { youngCostQepik, parcels, ...status } = seasonStatus(
      season,
      db.parcels,
      db.plantings,
      VARIETIES,
      db.maturityOverrides,
      today(),
      db.seasonMarks,
      db.workEntries,
    );
    const money = seesMoney(request);
    return ok({
      ...status,
      parcels: parcels.map(({ youngCostQepik: cost, ...row }) =>
        money ? { ...row, youngCostQepik: cost } : row,
      ),
      ...(money ? { youngCostQepik } : {}),
    });
  }),

  // AN-141 (inferred): the yearly harvest window of a variety on a farm, Sahib only (P:7296).
  http.put(
    `${v1}/farms/:farmId/varieties/:varietyId/harvest-window`,
    async ({ request, params }) => {
      const denied = await guard(request, SEASON_ADMINS);
      if (denied) return denied;
      const body = windowBody.safeParse(await request.json());
      if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
      const key = windowKey(String(params.farmId), String(params.varietyId));
      if (body.data.from === null && body.data.to === null) db.seasonMarks.windows.delete(key);
      else db.seasonMarks.windows.set(key, body.data);
      return noContent();
    },
  ),

  // openapi «yığım bitdi» of a variety in the open season (today) and its take-back, owner only (Y-04, P:7328-7331): a
  // closed season or a variety already marked / not marked 409, a variety of another product 422 R-07g; 200 season.
  ...(['harvest-done', 'harvest-reopen'] as const).map((action) =>
    http.post(`${v1}/seasons/:id/varieties/:varietyId/${action}`, async ({ request, params }) => {
      const denied = await guard(request, SEASON_ADMINS);
      if (denied) return denied;
      const body = farmBody.safeParse(await request.json());
      if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
      const season = seasonOf(params.id, body.data.farmId);
      if (!season) return apiError(404, 'NOT_FOUND', 'Season not found');
      const varietyId = String(params.varietyId);
      const variety = VARIETIES.find(
        (item) => item.id === varietyId && item.farmId === season.farmId,
      );
      if (!variety || variety.productId !== season.productId) {
        return apiError(422, 'VALIDATION', 'The variety is not one of the season’s product', {
          rule: 'R-07g',
        });
      }
      const isDone = harvestDoneOn(db.seasonMarks, season.id, varietyId) !== null;
      if (season.status !== 'OPEN' || isDone === (action === 'harvest-done')) {
        return apiError(409, 'STALE_UPDATE', 'The season is closed or the mark is as asked', {
          rule: 'R-07g',
        });
      }
      setHarvestDone(
        db.seasonMarks,
        season.id,
        varietyId,
        action === 'harvest-done' ? today() : null,
      );
      return ok(seasonDto(season, db.seasonMarks));
    }),
  ),
];
