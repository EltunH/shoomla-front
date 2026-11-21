import { http } from 'msw';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import type { Parcel } from '@/features/land';
import type { Season } from '@/features/plantings';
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
  seasonStatus,
  setHarvestDone,
  windowKey,
  VARIETIES,
  varietyNameOf,
  withCounts,
} from '../plantings';
import { FARMS, PRODUCTS } from '../fixtures';
import { lossReasonText } from '../lossReasons';
import { MATERIALS } from '../materials';
import { apiError, noContent, ok, page } from '../respond';
import { askedFarmId, guard, userFromRequest } from '../session';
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
  treesPerRow: z.number().int().min(1).nullable().optional(),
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
  productId: z.string(),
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
const lossBody = z.object({
  farmId: z.string(),
  qty: z.number().int().min(1),
  reason: z.string().trim().min(3),
  lossDate: z.string(),
  fromRow: z.number().int().min(1).nullable(),
  toRow: z.number().int().min(1).nullable(),
  saveReason: z.boolean().optional(),
});
const moveBody = z.object({
  farmId: z.string(),
  qty: z.number().int().min(1),
  moveDate: z.string(),
  fromRow: z.number().int().min(1).nullable(),
  toRow: z.number().int().min(1).nullable(),
  targetParcelId: z.string(),
  targetFromRow: z.number().int().min(1),
  targetToRow: z.number().int().min(1),
});
const maturityBody = z.object({
  farmId: z.string(),
  matureFrom: z.number().int().min(1901).max(2199).nullable(),
});

const replantBody = z.object({
  farmId: z.string(),
  qty: z.number().int().min(1),
  plantDate: z.string(),
});
const farmBody = z.object({ farmId: z.string() });
const closeBody = farmBody.extend({ endOn: z.string(), reason: z.string().optional() });
const reopenBody = farmBody.extend({ reason: z.string().trim().min(3) });
const voidLossBody = farmBody.extend({ reason: z.string().trim().min(5) });
const monthDay = z
  .string()
  .regex(/^\d{2}-\d{2}$/)
  .nullable();
const windowBody = z.object({ from: monthDay, to: monthDay });
const doneBody = farmBody.extend({ done: z.boolean() });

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
 * Loss rows check (P:13576-13584, R-15): the rows must lie on the planting and the qty must not exceed its live trees
 * there; returns the 422 or null.
 */
function rowsViolation(
  found: NonNullable<ReturnType<typeof findPlanting>>,
  qty: number,
  live: number,
  fromRow: number | null,
  toRow: number | null,
) {
  if (fromRow === null) {
    return qty > live
      ? apiError(422, 'VALIDATION', 'Loss is above the live count', {
          details: { field: 'qty', live },
        })
      : null;
  }
  const last = toRow ?? fromRow;
  const covered = (row: number) =>
    found.record.rowRanges.some((range) => row >= range.fromRow && row <= range.toRow);
  for (let row = fromRow; row <= last; row += 1) {
    if (!covered(row)) {
      return apiError(422, 'VALIDATION', 'Rows are not on this planting', {
        details: { field: 'rows' },
      });
    }
  }
  const onRows = liveOnRows(found.record, found.parcel, db.losses, fromRow, last);
  return qty > Math.min(live, onRows)
    ? apiError(422, 'VALIDATION', 'Loss is above the live trees on these rows', {
        details: { field: 'qty', live: Math.min(live, onRows) },
      })
    : null;
}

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

const varietyOfFarm = (varietyId: string, farmId: string) =>
  VARIETIES.find((item) => item.id === varietyId && item.farmId === farmId && item.active);

function findLoss(plantingId: unknown, lossId: unknown, farmId: string) {
  const found = findPlanting(plantingId, farmId);
  const loss = db.losses.find((item) => item.id === lossId && item.plantingId === plantingId);
  return found && loss ? { ...found, loss } : null;
}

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
function closeChecks(season: Season, farmId: string, endOn: string | null) {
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
  const unfinished = status.varieties
    .filter((row) => row.doneOn === null)
    .map((row) => VARIETIES.find((item) => item.id === row.varietyId)?.name ?? row.varietyId);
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
  const late = endOn ? sales.filter((event) => event.businessDate > endOn) : [];
  const saleGram = sales
    .filter((event) => event.businessDate >= season.startOn)
    .reduce((total, event) => total + (event.quantityGram ?? 0), 0);
  const carry = (maya?.varieties ?? []).reduce((total, row) => total + row.deferredQepik, 0);
  return {
    harvest: {
      ok: harvestGram > 0,
      harvestGram,
      noHarvestCostQepik: NO_HARVEST_COST[season.id] ?? 0,
      seasonCostQepik,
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
    carry: carry > 0 ? { costQepik: carry } : null,
    denominator: { ok: saleGram <= harvestGram, harvestGram, saleGram },
  };
}

/** The codes of the checks that are not ok: a close needs a reason then (R-07a-checks). */
const closeWarnings = (checks: ReturnType<typeof closeChecks>) =>
  (['harvest', 'varieties', 'openWork', 'lateSales', 'denominator'] as const)
    .filter((key) => !checks[key].ok)
    .map((code) => ({ code }));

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

  // KPI cards (AN-29, AN-30): one farm, or every farm of the user's scope without `farmId` («Bütün bağlar»).
  http.get(`${v1}/plantings/kpis`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const farmId = farmIdOf(request);
    const scope = userFromRequest(request)?.farmIds ?? [];
    const inScope = (id: string) => scope.length === 0 || scope.includes(id);
    if (farmId && !inScope(farmId)) {
      return apiError(403, 'FORBIDDEN_SCOPE', 'Farm outside the user scope');
    }
    const farmIds = farmId ? [farmId] : FARMS.map((farm) => farm.id).filter(inScope);
    return ok(plantingKpis(farmIds.map(farmSummary)));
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
    return card ? ok(plantingSeasons(card)) : apiError(404, 'NOT_FOUND', 'Planting not found');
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
      workEntries: blockingEntries(found.record).map((entry) => ({
        id: entry.id,
        docNo: entry.docNo,
      })),
      seasonCount: seasonCountOf(found.record.id),
    });
  }),

  http.delete(`${v1}/plantings/:id`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const farmId = farmIdOf(request);
    const found = findPlanting(params.id, farmId);
    if (!found) return apiError(404, 'NOT_FOUND', 'Planting not found');
    // R-52: a NEW planting gives its seedlings back today (`planting.service.ts:286-289`).
    if (found.record.mode === 'NEW' && farmId && isLocked(farmId, today())) {
      return locked([farmId], today());
    }
    // Owner 2026-10-18 (P:13560): a planting with work entries after its plant date is never deleted (the mock's
    // AN-39 extra; the backend has no such guard yet, BR-36).
    if (blockingEntries(found.record).length) {
      return apiError(422, 'VALIDATION', 'Planting has work entries', {
        rule: 'AN-39',
        details: { field: 'workEntries' },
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
      varietyName: varietyNameOf(group.varietyId),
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
          : varietyNameOf(nextVarietyId),
      updatedAt: stamp,
    };
    // Split-off groups take the lifespan typed, else the product's standard (P:13481, AN-137).
    const added = rest.map((group) => ({
      ...next,
      ...group,
      lifespanYears: sent.lifespanYears ?? null,
      varietyName: varietyNameOf(group.varietyId),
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
    const found = findPlanting(params.id, body.data.farmId);
    const card = cardOf(String(params.id), body.data.farmId);
    if (!found || !card) return apiError(404, 'NOT_FOUND', 'Planting not found');
    const rowsError = rowsViolation(
      found,
      body.data.qty,
      card.liveCount,
      body.data.fromRow,
      body.data.toRow,
    );
    if (rowsError) return rowsError;
    if (body.data.lossDate < card.plantDate || body.data.lossDate > today()) {
      return apiError(422, 'VALIDATION', 'Loss date is out of range', {
        details: { field: 'lossDate' },
      });
    }
    const { farmId, saveReason, ...typed } = body.data;
    // A typed reason reuses the catalogue reason with the same folded name, on or off (P:13650 compares the active
    // ones case-insensitively; owner Q211 a, planned: no twin), else it joins the orchard's catalogue.
    // A picked reason arrives as its stored text (until BW8f3 sends `lossReasonId`): the loss keeps the row's id.
    const known = lossReasonByText(farmId, typed.reason);
    const fields = { ...typed, reason: known ? lossReasonText(known) : typed.reason };
    const now = new Date().toISOString();
    const joined =
      saveReason && !known
        ? {
            id: `lr-${crypto.randomUUID()}`,
            createdAt: now,
            updatedAt: now,
            farmId,
            systemKey: null,
            name: fields.reason,
            active: true,
          }
        : null;
    db.losses = [
      ...db.losses,
      {
        ...fields,
        id: `ls-${crypto.randomUUID()}`,
        plantingId: card.id,
        lossReasonId: (known ?? joined)?.id ?? null,
        filledByPlantingId: null,
        filledOn: null,
        movedToParcelId: null,
        movedToPlantingId: null,
        createdAt: now,
        updatedAt: now,
      },
    ];
    if (joined) db.lossReasons = [...db.lossReasons, joined];
    return ok(cardOf(card.id, farmId), 201);
  }),

  http.post(`${v1}/plantings/:id/moves`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = moveBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { farmId, qty, moveDate, fromRow, toRow, targetParcelId } = body.data;
    const found = findPlanting(params.id, farmId);
    const card = cardOf(String(params.id), farmId);
    if (!found || !card) return apiError(404, 'NOT_FOUND', 'Planting not found');
    const target = parcelOf(targetParcelId, farmId);
    if (!target || target.status !== 'ACTIVE' || target.id === found.parcel.id) {
      return apiError(422, 'VALIDATION', 'Unknown target parcel', {
        details: { field: 'targetParcelId' },
      });
    }
    const { targetFromRow, targetToRow } = body.data;
    if (targetToRow < targetFromRow || targetToRow > target.rowCount) {
      return apiError(422, 'VALIDATION', 'Target rows out of range', {
        details: { field: 'targetRows' },
      });
    }
    const rowsError = rowsViolation(found, qty, card.liveCount, fromRow, toRow);
    if (rowsError) return rowsError;
    if (moveDate < card.plantDate || moveDate > today()) {
      return apiError(422, 'VALIDATION', 'Move date is out of range', {
        details: { field: 'lossDate' },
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
      replantOfLossId: null,
      createdAt: now,
      updatedAt: now,
    };
    db.plantings = [...db.plantings, created];
    db.losses = [
      ...db.losses,
      {
        id: `ls-${crypto.randomUUID()}`,
        plantingId: found.record.id,
        qty,
        reason: 'Köçürüldü',
        lossReasonId: null,
        lossDate: moveDate,
        fromRow,
        toRow,
        filledByPlantingId: null,
        filledOn: null,
        movedToParcelId: target.id,
        movedToPlantingId: created.id,
        createdAt: now,
        updatedAt: now,
      },
    ];
    return ok(withCounts(created, target, db.losses), 201);
  }),

  http.put(`${v1}/parcels/:id/maturity`, async ({ request, params }) => {
    const denied = await guard(request, SEASON_ADMINS);
    if (denied) return denied;
    const body = maturityBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const parcel = parcelOf(String(params.id), body.data.farmId);
    if (!parcel) return apiError(404, 'NOT_FOUND', 'Parcel not found');
    const next = new Map(db.maturityOverrides);
    if (body.data.matureFrom === null) next.delete(parcel.id);
    else next.set(parcel.id, body.data.matureFrom);
    db.maturityOverrides = next;
    return noContent();
  }),

  // AN-31 (inferred): the replant maximum on open. Free = the loss on rows a whole other planting has not taken (mock
  // seed `FULL_ROWS_LOSSES` = none free).
  http.get(`${v1}/plantings/:id/losses/:lossId/replant-check`, async ({ request, params }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const found = findLoss(params.id, params.lossId, farmIdOf(request) ?? '');
    if (!found) return apiError(404, 'NOT_FOUND', 'Loss not found');
    const freeTrees = FULL_ROWS_LOSSES.has(found.loss.id)
      ? 0
      : (PARTLY_FREE_LOSSES[found.loss.id] ?? found.loss.qty);
    return ok({
      freeTrees,
      maxTrees: Math.min(found.loss.qty, freeTrees),
      blocked: freeTrees <= 0,
    });
  }),

  http.post(`${v1}/plantings/:id/losses/:lossId/replant`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = replantBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const found = findLoss(params.id, params.lossId, body.data.farmId);
    if (!found) return apiError(404, 'NOT_FOUND', 'Loss not found');
    const { loss, record, parcel } = found;
    if (loss.filledOn !== null || loss.fromRow === null) {
      return apiError(409, 'STALE_UPDATE', 'Loss is already filled or has no rows');
    }
    if (FULL_ROWS_LOSSES.has(loss.id)) {
      return apiError(409, 'OVERLAP_CONFLICT', 'No free space left on the loss rows', {
        details: { kind: 'NO_FREE_SPACE', rows: [loss.fromRow] },
      });
    }
    // The save clamps at min(loss, free) as the check answers (AN-31).
    const max = Math.min(loss.qty, PARTLY_FREE_LOSSES[loss.id] ?? loss.qty);
    if (body.data.qty > max) {
      return apiError(422, 'VALIDATION', 'Replant is above the free space', {
        details: { field: 'qty', max },
      });
    }
    if (body.data.plantDate > today()) {
      return apiError(422, 'VALIDATION', 'Plant date is in the future', {
        rule: 'R-17',
        details: { field: 'plantDate' },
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
      treeAge: 1,
      lifespanYears: null,
      mode: 'RETROSPECTIVE' as const,
      replantOfLossId: loss.id,
      createdAt: now,
      updatedAt: now,
    };
    db.plantings = [...db.plantings, created];
    stampLoss(loss.id, created.id, body.data.plantDate);
    return ok(withCounts(created, parcel, db.losses), 201);
  }),

  // 3.05 DELETE: a wrong loss is removed; a filled loss is not (409). The reason (AN-38) is trimmed, at least 5.
  http.delete(`${v1}/plantings/:id/losses/:lossId`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = voidLossBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const found = findLoss(params.id, params.lossId, body.data.farmId);
    if (!found) return apiError(404, 'NOT_FOUND', 'Loss not found');
    if (found.loss.filledOn !== null) return apiError(409, 'STALE_UPDATE', 'Loss is filled');
    db.losses = db.losses.filter((loss) => loss.id !== found.loss.id);
    return noContent();
  }),

  http.post(`${v1}/plantings/:id/losses/:lossId/fill`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = farmBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const found = findLoss(params.id, params.lossId, body.data.farmId);
    if (!found) return apiError(404, 'NOT_FOUND', 'Loss not found');
    if (found.loss.filledOn !== null) {
      return apiError(409, 'STALE_UPDATE', 'Loss is already filled');
    }
    stampLoss(found.loss.id, null, today());
    return ok(cardOf(found.record.id, body.data.farmId));
  }),

  http.get(`${v1}/seasons`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const farmId = farmIdOf(request);
    return paged(
      db.seasons.filter((season) => season.farmId === farmId),
      request,
    );
  }),

  // AN-140 (inferred): the close dialog's six checks for an end date, before the save.
  http.get(`${v1}/seasons/:id/close-checks`, async ({ request, params }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const farmId = farmIdOf(request);
    const season = seasonOf(params.id, farmId);
    if (!season || !farmId) return apiError(404, 'NOT_FOUND', 'Season not found');
    const endOn = new URL(request.url).searchParams.get('endOn');
    return ok(
      closeChecks(season, farmId, endOn && /^\d{4}-\d{2}-\d{2}$/.test(endOn) ? endOn : null),
    );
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
      return apiError(422, 'VALIDATION', 'End date out of range', {
        rule: 'R-07a',
        details: { field: 'endOn' },
      });
    }
    const warnings = closeWarnings(closeChecks(season, farmId, endOn));
    if (warnings.length && (body.data.reason?.trim().length ?? 0) < 3) {
      return apiError(422, 'VALIDATION', 'A reason is required', {
        rule: 'R-07a-checks',
        details: { warnings },
      });
    }
    const updatedAt = bumped(season.updatedAt);
    const closed = {
      ...season,
      endOn,
      status: 'CLOSED' as const,
      closedBy: userFromRequest(request)?.name ?? null,
      closedAt: new Date().toISOString(),
      closeReason: warnings.length ? (body.data.reason?.trim() ?? null) : null,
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
    return ok(closed);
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
      return apiError(409, 'STALE_UPDATE', 'Only the last closed season can be reopened');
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
    return ok(reopened);
  }),

  http.get(`${v1}/seasons/:id/status`, async ({ request, params }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const farmId = farmIdOf(request);
    const season = seasonOf(params.id, farmId);
    if (!season) return apiError(404, 'NOT_FOUND', 'Season not found');
    return ok(
      seasonStatus(
        season,
        db.parcels,
        db.plantings,
        VARIETIES,
        db.maturityOverrides,
        today(),
        db.seasonMarks,
        db.workEntries,
      ),
    );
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

  // AN-141 (inferred): «yığım bitdi» of a variety in the open season, today or removed, Sahib only (P:7328-7331).
  http.put(`${v1}/seasons/:id/varieties/:varietyId/done`, async ({ request, params }) => {
    const denied = await guard(request, SEASON_ADMINS);
    if (denied) return denied;
    const body = doneBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const season = seasonOf(params.id, body.data.farmId);
    if (!season) return apiError(404, 'NOT_FOUND', 'Season not found');
    if (season.status !== 'OPEN') return apiError(409, 'STALE_UPDATE', 'The season is closed');
    setHarvestDone(
      db.seasonMarks,
      season.id,
      String(params.varietyId),
      body.data.done ? today() : null,
    );
    return noContent();
  }),

  http.get(`${v1}/finance/maya`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const seasonId = new URL(request.url).searchParams.get('seasonId') ?? '';
    if (!seasonOf(seasonId, farmIdOf(request))) {
      return apiError(404, 'NOT_FOUND', 'Season not found');
    }
    const empty = { harvestGram: 0, youngHarvestGram: 0, costQepik: 0 };
    return ok(SEASON_MAYA[seasonId] ?? { varieties: [], totals: empty });
  }),
];
