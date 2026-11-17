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
  moveRanges,
  parcelSummary,
  plantingKpis,
  plantingSeasons,
  plantingViolation,
  previewFigures,
  previewRows,
  SEASON_MAYA,
  seasonCountOf,
  seasonStatus,
  setHarvestDone,
  windowKey,
  userVariety,
  VARIETIES,
  withCounts,
} from '../plantings';
import { TASK_TYPES } from '../fieldWork';
import { FARMS, PRODUCTS } from '../fixtures';
import { MATERIALS } from '../materials';
import { apiError, noContent, ok, page } from '../respond';
import { guard, userFromRequest } from '../session';

// Mock of /v1/plantings, /v1/seasons, /v1/varieties following backend 3.05 / PLAN-plantings (PLANTINGS_SPEC section 4).
const v1 = `${env.apiBaseUrl}/v1`;
const ALL_ROLES: readonly Role[] = [
  'OWNER',
  'MANAGER',
  'ACCOUNTANT',
  'VIEWER',
  'AGRONOMIST',
  'OPERATOR',
];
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
const fieldsBody = z.object({
  farmId: z.string(),
  varietyId: z.string(),
  sectionIndex: z.number().int().min(1).nullable(),
  rowRanges: z.array(rangeBody).min(1),
  plantDate: z.string(),
  treeAge: z.number().int().min(0),
  lifespanYears: z.number().int().min(1).nullable(),
});
const createBody = fieldsBody.extend({
  clientUuid: z.string(),
  parcelId: z.string(),
  mode: z.enum(['RETROSPECTIVE', 'NEW']),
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
const updateBody = fieldsBody.extend({ updatedAt: z.string() });
const varietyBody = z.object({
  farmId: z.string(),
  productId: z.string(),
  name: z.string().trim().min(1).max(80),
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

const farmIdOf = (request: Request) => new URL(request.url).searchParams.get('farmId');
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
    losses: db.losses.filter((loss) => loss.plantingId === id),
  };
};

function violationResponse(violation: NonNullable<ReturnType<typeof plantingViolation>>) {
  if (violation.status === 409) {
    return apiError(409, 'OVERLAP_CONFLICT', `Rows ${violation.rows.join(', ')} conflict`, {
      rule: 'R-15',
      details: { rows: violation.rows, kind: violation.kind },
    });
  }
  return apiError(422, 'VALIDATION', violation.message, {
    ...(violation.rule ? { rule: violation.rule } : {}),
    ...(violation.field ? { details: { field: violation.field } } : {}),
  });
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
        taskName: TASK_TYPES.find((item) => item.id === entry.taskTypeId)?.name ?? '',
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
  http.get(`${v1}/plantings`, ({ request }) => {
    const denied = guard(request, LIST_READERS);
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
  http.get(`${v1}/plantings/kpis`, ({ request }) => {
    const denied = guard(request, READERS);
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
  http.get(`${v1}/plantings/parcel-summary`, ({ request }) => {
    const denied = guard(request, READERS);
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

  http.get(`${v1}/plantings/:id/seasons`, ({ request, params }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const card = cardOf(String(params.id), farmIdOf(request));
    return card ? ok(plantingSeasons(card)) : apiError(404, 'NOT_FOUND', 'Planting not found');
  }),

  http.get(`${v1}/plantings/:id/row-trees`, ({ request, params }) => {
    const denied = guard(request, READERS);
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

  http.get(`${v1}/plantings/:id/delete-check`, ({ request, params }) => {
    const denied = guard(request, READERS);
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

  http.delete(`${v1}/plantings/:id`, ({ request, params }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const found = findPlanting(params.id, farmIdOf(request));
    if (!found) return apiError(404, 'NOT_FOUND', 'Planting not found');
    // Owner 2026-10-18 (P:13560): a planting with work entries after its plant date is never deleted.
    if (blockingEntries(found.record).length) {
      return apiError(422, 'VALIDATION', 'Planting has work entries', {
        rule: 'AN-39',
        details: { field: 'workEntries' },
      });
    }
    db.plantings = db.plantings.filter((planting) => planting.id !== found.record.id);
    // Its own losses go with it; a loss it had filled opens again (P:13896-13899).
    db.losses = db.losses
      .filter((loss) => loss.plantingId !== found.record.id)
      .map((loss) =>
        loss.filledByPlantingId === found.record.id
          ? { ...loss, filledByPlantingId: null, filledOn: null }
          : loss,
      );
    return noContent();
  }),

  http.get(`${v1}/plantings/:id`, ({ request, params }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const card = cardOf(String(params.id), farmIdOf(request));
    return card ? ok(card) : apiError(404, 'NOT_FOUND', 'Planting not found');
  }),

  // AN-26 (inferred): the drawer's «Canlı hesablama»; NEW adds the sapling stock and the shortage (AN-32).
  http.post(`${v1}/plantings/preview`, async ({ request }) => {
    const denied = guard(request, WRITERS);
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
    const denied = guard(request, WRITERS);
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
      const violation = plantingViolation(group, parcel, db.plantings, today());
      if (violation) return violationResponse(violation);
    }
    const now = new Date().toISOString();
    const productId = VARIETIES.find((item) => item.id === fields.varietyId)?.productId ?? '';
    if (fields.mode === 'NEW') {
      // NEW takes the saplings out of the stock, oldest batch first (P:13538-13540); short = refused.
      let need = split.groups.reduce((sum, group) => sum + grossTrees(group, parcel), 0);
      const stock = saplingStock(farmId, productId);
      if (need > stock) {
        return apiError(409, 'STOCK_INSUFFICIENT', 'Not enough saplings in stock', {
          details: { shortage: need - stock },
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
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = updateBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const found = findPlanting(params.id, body.data.farmId);
    if (!found) return apiError(404, 'NOT_FOUND', 'Planting not found');
    if (found.record.updatedAt !== body.data.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'Planting was changed by someone else');
    }
    const { farmId, updatedAt, ...fields } = body.data;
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
      const violation = plantingViolation(group, found.parcel, others, today());
      if (violation) return violationResponse(violation);
    }
    // AN-137: the first group keeps the planting, every other group is a new one (P:13478-13483).
    const [firstGroup, ...rest] = split.groups;
    const stamp = new Date(Math.max(Date.now(), Date.parse(updatedAt) + 1)).toISOString();
    // An empty lifespan keeps the edited planting's own one; split-off groups take the default (P:13481, AN-137).
    const next = {
      ...found.record,
      ...fields,
      ...firstGroup,
      lifespanYears: firstGroup?.lifespanYears ?? found.record.lifespanYears,
      updatedAt: stamp,
    };
    const added = rest.map((group) => ({
      ...next,
      ...group,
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
    const denied = guard(request, WRITERS);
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
    const { farmId, saveReason, ...fields } = body.data;
    db.losses = [
      ...db.losses,
      {
        ...fields,
        id: `ls-${crypto.randomUUID()}`,
        plantingId: card.id,
        filledByPlantingId: null,
        filledOn: null,
        movedToParcelId: null,
        createdAt: new Date().toISOString(),
      },
    ];
    // A typed reason joins the farm catalogue unless it is already there (P:13650).
    const known = db.lossReasons.some(
      (item) => item.farmId === farmId && item.name.toLowerCase() === fields.reason.toLowerCase(),
    );
    if (saveReason && !known) {
      db.lossReasons = [
        ...db.lossReasons,
        { id: `lr-${crypto.randomUUID()}`, farmId, name: fields.reason, active: true },
      ];
    }
    return ok(cardOf(card.id, farmId), 201);
  }),

  http.post(`${v1}/plantings/:id/moves`, async ({ request, params }) => {
    const denied = guard(request, WRITERS);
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
        lossDate: moveDate,
        fromRow,
        toRow,
        filledByPlantingId: null,
        filledOn: null,
        movedToParcelId: target.id,
        createdAt: now,
      },
    ];
    return ok(withCounts(created, target, db.losses), 201);
  }),

  http.get(`${v1}/loss-reasons`, ({ request }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const farmId = farmIdOf(request);
    return paged(
      db.lossReasons
        .filter((item) => item.farmId === farmId)
        .map((item) => ({ id: item.id, name: item.name, active: item.active })),
      request,
    );
  }),

  http.put(`${v1}/parcels/:id/maturity`, async ({ request, params }) => {
    const denied = guard(request, SEASON_ADMINS);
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
  http.get(`${v1}/plantings/:id/losses/:lossId/replant-check`, ({ request, params }) => {
    const denied = guard(request, READERS);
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
    const denied = guard(request, WRITERS);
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
      createdAt: now,
      updatedAt: now,
    };
    db.plantings = [...db.plantings, created];
    stampLoss(loss.id, created.id, body.data.plantDate);
    return ok(withCounts(created, parcel, db.losses), 201);
  }),

  // 3.05 DELETE: a wrong loss is removed; a filled loss is not (409). The reason (AN-38) is trimmed, at least 5.
  http.delete(`${v1}/plantings/:id/losses/:lossId`, async ({ request, params }) => {
    const denied = guard(request, WRITERS);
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
    const denied = guard(request, WRITERS);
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

  http.get(`${v1}/seasons`, ({ request }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const farmId = farmIdOf(request);
    return paged(
      db.seasons.filter((season) => season.farmId === farmId),
      request,
    );
  }),

  // AN-140 (inferred): the close dialog's six checks for an end date, before the save.
  http.get(`${v1}/seasons/:id/close-checks`, ({ request, params }) => {
    const denied = guard(request, READERS);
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
    const denied = guard(request, SEASON_ADMINS);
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
      id: `sz-${crypto.randomUUID()}`,
      startOn: nextDay(endOn),
      endOn: null,
      updatedAt,
    };
    db.seasons = db.seasons.flatMap((item) => (item.id === season.id ? [closed, next] : [item]));
    return ok(closed);
  }),

  http.post(`${v1}/seasons/:id/reopen`, async ({ request, params }) => {
    const denied = guard(request, SEASON_ADMINS);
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

  http.get(`${v1}/seasons/:id/status`, ({ request, params }) => {
    const denied = guard(request, READERS);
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
      const denied = guard(request, SEASON_ADMINS);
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
    const denied = guard(request, SEASON_ADMINS);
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

  http.get(`${v1}/finance/maya`, ({ request }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const seasonId = new URL(request.url).searchParams.get('seasonId') ?? '';
    if (!seasonOf(seasonId, farmIdOf(request))) {
      return apiError(404, 'NOT_FOUND', 'Season not found');
    }
    const empty = { harvestGram: 0, youngHarvestGram: 0, costQepik: 0 };
    return ok(SEASON_MAYA[seasonId] ?? { varieties: [], totals: empty });
  }),

  // Registry 3.10: POST /v1/varieties (Sahib, Menecer). The planting drawer «Digər sort…» creates the variety first,
  // then the planting with its id (AN-33, two calls). The name is unique within the product (PL-35, QS-005).
  http.post(`${v1}/varieties`, async ({ request }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = varietyBody.safeParse(await request.json());
    if (!body.success) {
      return apiError(422, 'VALIDATION', z.prettifyError(body.error), {
        details: { field: 'name' },
      });
    }
    const { farmId, productId, name } = body.data;
    if (!PRODUCTS.some((item) => item.id === productId && item.farmId === farmId)) {
      return apiError(422, 'VALIDATION', 'Unknown product', { rule: '3.10.5-fk' });
    }
    const key = name.toLocaleLowerCase('az');
    if (
      VARIETIES.some(
        (item) =>
          item.farmId === farmId &&
          item.productId === productId &&
          item.name.toLocaleLowerCase('az') === key,
      )
    ) {
      return apiError(409, 'DUPLICATE', 'Variety name exists for this product', {
        details: { field: 'name' },
      });
    }
    const created = userVariety(farmId, productId, name);
    VARIETIES.push(created);
    return ok(created, 201);
  }),

  http.get(`${v1}/varieties`, ({ request }) => {
    const denied = guard(request, ALL_ROLES);
    if (denied) return denied;
    const farmId = farmIdOf(request);
    return paged(
      VARIETIES.filter((item) => item.farmId === farmId),
      request,
    );
  }),
];
