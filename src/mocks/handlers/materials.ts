import { http } from '../journal';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import type { Purchase, Transfer } from '@/features/materials';
import { todayIso } from '@/features/plantings';
import { env } from '@/shared/config/env';
import { formatDate, formatOrdinalAz } from '@/shared/lib/format';
import { db } from '../db';
import { cashBalance } from '../finance';
import { EMPLOYEES } from '../fieldWork';
import {
  lineValue,
  MATERIALS,
  materialApiName,
  materialOf,
  stockRows,
  stockSummary,
  toBatch,
  transferSplit,
  type BatchRow,
  type PurchaseRecord,
} from '../materials';
import { apiError, noCashGrant, ok, page } from '../respond';
import { isLocked, locked } from './finance';
import { FARMS, PRODUCTS } from '../fixtures';
import { accessOn } from '../roles';
import { parcelFigures, parcelRows } from '../land';
import { VARIETIES, withCounts } from '../plantings';
import { askedFarmId, guard, heldFarmsOf, holdsFarm, seesMoney, userFromRequest } from '../session';
import { nameKey } from '../names';
import { unitTexts } from '../units';
import { csvRecords } from './parties';

// Mock of /v1/materials, /v1/purchases and /v1/stock-disposals following backend 3.07 / PLAN-materials
// (MATERIALS_SPEC section 4), plus the stock summary and purchase preview the backend does not have yet (AN-78,
// AN-81). The stock, batch and disposal reads answer the openapi DTOs plus the BR-56 / BR-05 extras (BW8h1); the
// batches read is also the field-work complete modal's (no state filter, D-h5).
const v1 = `${env.apiBaseUrl}/v1`;
/** MATERIALS read: Operator is READ_ONLY and gets no money (PMt:13, PMt:47); disposals read (inferred). */
export const READERS: readonly Role[] = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'OPERATOR', 'VIEWER'];
/** Purchases (and the catalogue, PMt:47) are read with FINANCE READ. */
const FINANCE_READERS: readonly Role[] = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'VIEWER'];
export const WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];

const fieldMoveBody = z.object({
  quantityMilli: z.number().int().nonnegative().nullish(),
  /** From the kvartal detail (AN-182): any record of the kvartal moves, not only an orphan. */
  source: z.literal('PARCEL').optional(),
  /** The kvartal loss writes its value to the Ziyan journal or to the kvartal's maya (AN-182, P:10250-10251). */
  mode: z.enum(['ZIYAN', 'MAYA']).optional(),
});
/** Every role that reads the land detail reads its field records (AN-182, AN-178). */
const PARCEL_READERS: readonly Role[] = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'VIEWER', 'AGRONOMIST'];
const purchaseBody = z.object({
  farmId: z.string(),
  materialId: z.string(),
  quantityMilli: z.number().int(),
  kind: z.enum(['EXPENSE', 'CAPEX']),
  businessDate: z.iso.date(),
  unitPrice: z.number().int().optional(),
  payMethod: z.enum(['CASH', 'BANK_TRANSFER', 'CREDIT']).optional(),
  partyId: z.string().optional(),
  dueDate: z.iso.date().optional(),
  assignedById: z.string().optional(),
  paidById: z.string().optional(),
  retro: z.boolean().optional(),
  advance: z.object({ amount: z.number().int(), paidById: z.string() }).optional(),
});
type PurchaseBody = z.infer<typeof purchaseBody>;
/** openapi `CreatePriceOverridesRequestDTO` (BW8h2). */
const priceOverrideBody = z.object({
  clientUuid: z.string(),
  farmId: z.string(),
  items: z
    .array(z.object({ batchId: z.string(), unitPrice: z.number().int() }))
    .min(1)
    .max(500),
  lateReason: z.string().optional(),
});
const createBody = purchaseBody.extend({ clientUuid: z.string() });
const stocktakeLine = z.object({
  materialId: z.string(),
  countedMilli: z.number().int(),
  systemMilli: z.number().int(),
  reason: z.string().optional(),
});
/** openapi `CreateStocktakeRequestDTO` (BW8h3). */
const stocktakeBody = z.object({
  clientUuid: z.string(),
  farmId: z.string(),
  lines: z.array(stocktakeLine).min(1).max(500),
});
const stocktakePreviewBody = z.object({
  farmId: z.string(),
  lines: z.array(stocktakeLine.omit({ reason: true })).min(1),
});
/** The drawer asks while the form is incomplete. */
const previewBody = purchaseBody
  .omit({ advance: true })
  .partial()
  .extend({ farmId: z.string(), advanceAmount: z.number().int().optional() });

const transferPreviewBody = z.object({
  fromFarmId: z.string(),
  materialId: z.string(),
  quantityMilli: z.number().int(),
  businessDate: z.iso.date(),
});
const transferBody = transferPreviewBody.extend({
  toFarmId: z.string(),
  requestedById: z.string(),
  handedOverById: z.string(),
  note: z.string().optional(),
  clientUuid: z.string(),
});

const params = (request: Request) => new URL(request.url).searchParams;

/** The unit row a record's text names (mock `units.ts` `unitTexts`), as the catalogue answers it. */
const unitIdOf = (text: string) =>
  db.units.find((unit) => unitTexts(unit).includes(text))?.id ?? '';

/** The batch as `BatchResponseDTO`. */
function batchView(item: BatchRow, money: boolean) {
  const isDocument = item.source === 'PURCHASE' || item.source === 'TRANSFER';
  return {
    id: item.id,
    materialId: item.materialId,
    // The backend dates an opening batch its import day (opening-stock-import.service.ts:67-70).
    receivedOn: item.receivedOn ?? todayIso(),
    source: item.source === 'IMPORT' ? ('OPENING' as const) : item.source,
    purchaseId: db.purchases.find((purchase) => purchase.batchId === item.id)?.id ?? null,
    docNo: isDocument ? item.docNo : null,
    inStockMilli: item.inStockMilli,
    unusableMilli: item.unusableMilli,
    farmId: item.farmId,
    // Money keys are left out without the finance read (openapi §4.5.1), which batches lack a price too (gate G-4).
    ...(money
      ? {
          unpriced: item.unpriced,
          // The price in force, a late one included (stock.repo.ts:117-119).
          unitPrice: item.effectivePrice,
          valueInStock:
            item.effectivePrice === null ? null : lineValue(item.inStockMilli, item.effectivePrice),
        }
      : {}),
    materialName: item.materialName,
    unit: item.unit,
    isSeedling: item.isSeedling,
    ...(item.lockedBy === undefined ? {} : { lockedBy: item.lockedBy }),
  };
}

/**
 * The stored purchase as `PurchaseResponseDTO` (BW8h2): `retro`, `paidByUser` (the mock's payers are employees),
 * `updatedAt` (a purchase is never edited, only voided); the beh `advance` is the pending extra of a credit purchase
 * that carried one (owner Q548 a, BR-73).
 */
function purchaseView({ isRetro, advance, ...record }: PurchaseRecord): Purchase {
  return {
    ...record,
    updatedAt: record.voidedAt ?? record.createdAt,
    retro: isRetro,
    paidByUser: false,
    advance: advance ?? null,
  };
}

/** The farm kassa now, derived from the finance mock's records (FN-c); a purchase moves it by being recorded. */
const kassaOf = (farmId: string) =>
  cashBalance(farmId, {
    operations: db.cashOperations,
    events: db.financeEvents,
    purchases: db.purchases,
    payments: db.payments,
    taraMoves: db.taraMoves,
  });

/**
 * The farms a read covers: the `farmId` asked for when the user holds it (none otherwise), or without one («Bütün
 * bağlar», owner Q47 b) every orchard the user holds (`heldFarmsOf`, S3 F1c). NOT IN BACKEND YET (AN-92): `farmId` is
 * required there.
 */
export function farmsOf(request: Request) {
  return heldFarmsOf(request) ?? [];
}

/** A kvartal of any orchard the user holds (the season orchards f4 / f5 too, which `FARMS` leaves out). */
function parcelInScope(request: Request, parcelId: unknown) {
  const parcel = db.parcels.find((item) => item.id === parcelId);
  return parcel && holdsFarm(request, parcel.farmId) ? parcel : null;
}

export function paged(rows: unknown[], request: Request) {
  const pageNumber = Math.max(1, Number(params(request).get('page') ?? 1));
  const limit = Math.min(100, Math.max(1, Number(params(request).get('limit') ?? 20)));
  const start = (pageNumber - 1) * limit;
  return page(rows.slice(start, start + limit), { page: pageNumber, limit, total: rows.length });
}

/** 422 on a request field, with the business rule when there is one. */
const fieldError = (field: string, rule?: string) =>
  apiError(422, 'VALIDATION', `Invalid ${field}`, {
    details: { field },
    ...(rule ? { rule } : {}),
  });

/** A day rule's refusal: the farm's today, no field. */
const dayError = (rule: string) =>
  apiError(422, 'VALIDATION', 'The day breaks a rule', { rule, details: { today: todayIso() } });

/** The amount of a priced line out of its range (`3.0.9-2`): `max` only over the cap. */
const amountError = (quantityMilli: number, unitPrice: number) => {
  const amount = lineValue(quantityMilli, unitPrice);
  if (amount >= 1 && amount <= SUMMED_AMOUNT_MAX) return null;
  return apiError(422, 'VALIDATION', 'The amount is out of range', {
    rule: '3.0.9-2',
    details: { field: 'unitPrice', ...(amount < 1 ? {} : { max: SUMMED_AMOUNT_MAX }) },
  });
};

/** Cash, bank and a beh show the kassa: 403 without the money. */
const hidesCash = (request: Request, body: Partial<PurchaseBody>, hasAdvance: boolean) =>
  (isCashOut(body) || hasAdvance) && !seesMoney(request);

const isCashOut = (body: Partial<PurchaseBody>) =>
  !body.retro && (body.payMethod === 'CASH' || body.payMethod === 'BANK_TRANSFER');

/** A farm the user does not hold (an empty `farmIds` = its own orchards, not every demo farm: gate BG6 G-44). */
const outOfScope = (request: Request, farmIds: string[]) =>
  farmIds.some((id) => !holdsFarm(request, id));
const scopeError = () => apiError(403, 'FORBIDDEN_SCOPE', 'Farm outside the user scope');

/** Every line names a catalogue material of the farm (422 `3.10.5-fk`). */
const foreignMaterial = (farmId: string, lines: { materialId: string }[]) =>
  lines.some((line) => materialOf(line.materialId)?.farmId !== farmId)
    ? fieldError('materialId', '3.10.5-fk')
    : null;

/** PMt:40, PMt:60, S7:68 checks in the backend's order; null = the purchase may be written. */
function purchaseViolation(body: PurchaseBody) {
  const isEmployee = (id: string) =>
    EMPLOYEES.some((item) => item.id === id && item.farmId === body.farmId && item.active);
  // R-53 (AN-91, inferred on purchases): a payer needs the cash-out permission.
  const mayPayOut = (id: string) => EMPLOYEES.find((item) => item.id === id)?.canPayOut !== false;
  if (body.quantityMilli <= 0) return fieldError('quantityMilli');
  if (body.businessDate > todayIso()) {
    // The day rules name no field (purchase-shape.helper.ts:34, 49).
    return dayError('3.0.9-3');
  }
  if (materialOf(body.materialId)?.farmId !== body.farmId) {
    return fieldError('materialId', '3.10.5-fk');
  }
  if (body.unitPrice !== undefined && body.unitPrice <= 0) {
    return fieldError('unitPrice');
  }
  if (body.retro) {
    if (body.payMethod) return fieldError('payMethod');
    if (body.assignedById || body.paidById) {
      return fieldError('assignedById', 'R-26');
    }
  } else {
    if (!body.payMethod) return fieldError('payMethod');
    // An ordinary purchase is priced; only «Köhnə qeyd» may be unpriced (D-3, Q44).
    if (body.unitPrice === undefined) return fieldError('unitPrice');
    if (!body.assignedById) return fieldError('assignedById', 'R-26');
    if (body.payMethod === 'CREDIT') {
      if (body.paidById) return fieldError('paidById', 'R-26');
      if (!body.partyId) return fieldError('partyId', '3.7.5-payment');
      // Beh (AN-83, inferred): less than the amount, paid by a permitted person of the farm.
      if (body.advance) {
        const amount = lineValue(body.quantityMilli, body.unitPrice);
        if (body.advance.amount <= 0 || body.advance.amount >= amount)
          return fieldError('advance', '3.7.5-payment');
        if (!isEmployee(body.advance.paidById)) return fieldError('paidById', '3.10.5-fk');
        if (!mayPayOut(body.advance.paidById))
          return noCashGrant('paidById', body.advance.paidById, 'OUT');
      }
      if (body.dueDate && body.dueDate < todayIso()) {
        return dayError('R-28');
      }
    } else if (!body.paidById) {
      return fieldError('paidById', 'R-26');
    }
  }
  if (body.advance && (body.retro || body.payMethod !== 'CREDIT')) return fieldError('advance');
  for (const field of ['assignedById', 'paidById'] as const) {
    const person = body[field];
    if (person && !isEmployee(person)) return fieldError(field, '3.10.5-fk');
  }
  if (body.paidById && !mayPayOut(body.paidById))
    return noCashGrant('paidById', body.paidById, 'OUT');
  if (
    body.partyId &&
    !db.parties.some(
      (item) =>
        item.id === body.partyId &&
        item.farmId === body.farmId &&
        item.type === 'SUPPLIER' &&
        item.active,
    )
  ) {
    return fieldError('partyId', '3.10.5-fk');
  }
  return null;
}

/** A transfer answer without its money keys for a caller who may not see them. */
function transferMoney<
  Line extends { unitPrice?: unknown; value?: unknown },
  Answer extends { lines: Line[]; value?: unknown; debt?: unknown; unpricedMilli?: unknown },
>(answer: Answer, money: boolean) {
  if (money) return answer;
  const { value: _value, debt: _debt, unpricedMilli: _unpriced, lines, ...rest } = answer;
  return { ...rest, lines: lines.map(({ unitPrice: _price, value: _share, ...line }) => line) };
}

/** Live IN_STOCK of a material: the figure of its stock row (`material_batch_balances`, CONVENTIONS 523). */
const liveStock = (materialId: string) => {
  const farmId = materialOf(materialId)?.farmId ?? '';
  return (
    stockRows(farmId, db.stockBatches).find((row) => row.materialId === materialId)?.inStockMilli ??
    0
  );
};

/** A stocktake line against the live stock (AN-85). */
function stocktakeOutcome(materialId: string, countedMilli: number) {
  const systemMilli = liveStock(materialId);
  const difference = countedMilli - systemMilli;
  return {
    materialId,
    systemMilli,
    differenceMilli: Math.abs(difference),
    direction: difference === 0 ? 'EQUAL' : difference < 0 ? 'SHORTAGE' : 'SURPLUS',
  } as const;
}

/**
 * Checks shared by the preview and the write: a farm of the user's scope, one line per material of that farm, counts
 * ≥ 0. The field path names the line (inferred, AN-85).
 */
function stocktakeViolation(
  request: Request,
  farmId: string,
  lines: { materialId: string; countedMilli: number }[],
) {
  if (outOfScope(request, [farmId])) return scopeError();
  for (const [index, line] of lines.entries()) {
    const path = `lines.${String(index)}`;
    if (materialOf(line.materialId)?.farmId !== farmId) {
      return fieldError(`${path}.materialId`, '3.10.5-fk');
    }
    if (lines.findIndex((item) => item.materialId === line.materialId) !== index) {
      return fieldError(`${path}.materialId`);
    }
    if (line.countedMilli < 0) return fieldError(`${path}.countedMilli`);
  }
  return null;
}

/**
 * M-n (PMt:45): shortage leaves the oldest batches first (FIFO `STOCKTAKE −`); surplus goes to the oldest live batch
 * (`STOCKTAKE +`), or to a new unpriced batch (`source = STOCKTAKE`) when the material has none. Answers the shortfall's
 * value at the batch prices and the unpriced batches it took (the backend's `StocktakeLineResponseDTO` figures).
 */
function applyStocktake(farmId: string, materialId: string, countedMilli: number) {
  let delta = countedMilli - liveStock(materialId);
  const shortfall = { unpricedBatchCount: 0, shortfallValue: 0 };
  if (delta < 0) {
    db.stockBatches = db.stockBatches.map((batch) => {
      if (delta === 0 || batch.materialId !== materialId || batch.inStockMilli <= 0) return batch;
      const cut = Math.min(-delta, batch.inStockMilli);
      delta += cut;
      if (batch.effectivePrice === null) shortfall.unpricedBatchCount += 1;
      else shortfall.shortfallValue += lineValue(cut, batch.effectivePrice);
      return { ...batch, inStockMilli: batch.inStockMilli - cut };
    });
    return shortfall;
  }
  if (delta === 0) return shortfall;
  const oldest = db.stockBatches.find(
    (batch) => batch.materialId === materialId && batch.inStockMilli > 0,
  );
  if (oldest) {
    db.stockBatches = db.stockBatches.map((batch) =>
      batch === oldest ? { ...batch, inStockMilli: batch.inStockMilli + delta } : batch,
    );
    return shortfall;
  }
  const material = materialOf(materialId);
  const id = `st-${String(db.stocktakeSequence)}`;
  db.stockBatches = [
    ...db.stockBatches,
    {
      id: `bt-${id}`,
      farmId,
      materialId,
      materialName: material?.name ?? '',
      unit: material?.unit ?? '',
      receivedOn: todayIso(),
      inStockMilli: delta,
      effectivePrice: null,
      unpriced: true,
      isSeedling: material?.isSeedling ?? false,
      // (mock) the backend names no document for a stocktake batch; the stocktake id stands in.
      docNo: id,
      unitPrice: null,
      source: 'STOCKTAKE',
      unusableMilli: 0,
    },
  ];
  return shortfall;
}

const FIELD_UNITS = { PIECE: 'ədəd', METRE: 'metr', KG: 'kq', LITRE: 'litr', SET: 'dəst' } as const;
/** «{product} · {n}-ci kvartal» (P:7509-7511): the prototype's kvartal place. */
const kvartalPlace = (parcelId: string) => {
  const parcel = db.parcels.find((item) => item.id === parcelId);
  const product = PRODUCTS.find((item) => item.id === parcel?.productId)?.name ?? '';
  return {
    parcel,
    text: `${product} · ${formatOrdinalAz(parcel?.position ?? 0)} kvartal`,
    product,
  };
};

/**
 * «Sahədə işlək» (AN-87, P:7506-7516): the field material of the farms' kvartals («{place}[ · cərgə a–b]» when not the
 * whole kvartal), then one tree row per planting with live trees «Ağac ({product}) — {sort}» (P:7509-7511).
 */
const englishPlace = (text: string) =>
  text
    .replace(/(\d+)-\S+ kvartal/, 'parcel $1')
    .replace(/(\d+)-\S+ seksiya/, 'section $1')
    .replace('cərgə ', 'rows ');
function fieldRows(farmIds: string[]) {
  const materials = db.fieldMaterials.flatMap((item) => {
    const { parcel, text } = kvartalPlace(item.parcelId);
    // A record at 0 stays listed and counted (P:7507, P:7514: only extra rows and trees drop at 0).
    if (!parcel || !farmIds.includes(parcel.farmId)) return [];
    const rows = parcelFigures(parcel).rowCount;
    // A split or a custom wizard line keeps its own range, even over every row (P:13156-13168).
    const isWhole = !item.rowsExplicit && item.fromRow === 1 && item.toRow >= rows;
    // Its rows run past the kvartal's row count (`_rowRefOrphan`, P:7972).
    const isOrphan = !isWhole && item.toRow > rows;
    return [
      {
        id: item.id,
        farmId: parcel.farmId,
        kind: 'MATERIAL' as const,
        name: item.name,
        unit: FIELD_UNITS[item.unit],
        location: isWhole ? text : `${text} · cərgə ${item.fromRow}–${item.toRow}`,
        quantityMilli: item.quantityMilli,
        unitPrice: item.unitPrice ?? null,
        isOrphan,
      },
    ];
  });
  const trees = db.plantings.flatMap((planting) => {
    const { parcel, text, product } = kvartalPlace(planting.parcelId);
    if (!parcel || !farmIds.includes(parcel.farmId)) return [];
    const live = withCounts(planting, parcel, db.losses).liveCount;
    if (live <= 0) return [];
    const sort = VARIETIES.find((item) => item.id === planting.varietyId)?.name ?? '';
    return [
      {
        id: `tree-${planting.id}`,
        farmId: parcel.farmId,
        kind: 'TREE' as const,
        name: `${product === 'Üzüm' ? 'Tənək' : 'Ağac'} (${product}) — ${sort}`,
        unit: 'ədəd',
        // «… · {n}-ci seksiya» for a planting on a section (P:7510).
        location:
          planting.sectionIndex === null
            ? text
            : `${text} · ${formatOrdinalAz(planting.sectionIndex)} seksiya`,
        quantityMilli: live * 1000,
        unitPrice: null,
        isOrphan: false,
      },
    ];
  });
  return [...materials, ...trees];
}

/**
 * The backend's row share of each field record of the kvartal (AN-189, P:10792-10826). A record over its own rows is
 * listed on those rows only and split inside them (Anker / Gripler per row, else by row length, «≈» only when the rows
 * differ in length); a whole-kvartal record is split over the rows no same-name range covers (over all rows when they
 * all are), always «≈». The share is rounded as the prototype prints it: whole for «ədəd» and from 100 up, else 0.1.
 */
function rowShares(parcel: (typeof db.parcels)[number], row: number, money: boolean) {
  const rows = parcel.rowCount;
  const groups = parcelRows(parcel);
  const lengthOf = (n: number) =>
    groups.find((group) => n >= group.fromRow && n <= group.toRow)?.lengthCm ?? 0;
  const places = new Map(fieldRows([parcel.farmId]).map((place) => [place.id, place]));
  const records = db.fieldMaterials.flatMap((item) => {
    const place = places.get(item.id);
    if (item.parcelId !== parcel.id || !place) return [];
    return [{ item, place, isWhole: place.location === kvartalPlace(parcel.id).text }];
  });
  const covered = new Map<string, Set<number>>();
  for (const { item, isWhole } of records) {
    if (isWhole) continue;
    const set = covered.get(item.name) ?? new Set<number>();
    for (let n = item.fromRow; n <= item.toRow; n += 1) set.add(n);
    covered.set(item.name, set);
  }
  const perRow = (name: string) => name === 'Anker' || name === 'Gripler';
  const round = (share: number, unit: string) => {
    const value = unit === 'ədəd' || share >= 100 ? Math.round(share) : Math.round(share * 10) / 10;
    return Math.round(value * 1000);
  };
  return records.flatMap(({ item, place, isWhole }) => {
    let base: number[];
    let approximate: boolean;
    if (!isWhole) {
      if (row < item.fromRow || row > item.toRow) return [];
      base = [];
      for (let n = item.fromRow; n <= Math.min(item.toRow, rows); n += 1) base.push(n);
      approximate = !perRow(item.name) && new Set(base.map(lengthOf)).size > 1;
    } else {
      const cover = covered.get(item.name);
      const all = Array.from({ length: rows }, (_, index) => index + 1);
      const uncovered = all.filter((n) => !cover?.has(n));
      if (cover && uncovered.length > 0 && cover.has(row)) return [];
      base = uncovered.length > 0 ? uncovered : all;
      approximate = true;
    }
    const qty = item.quantityMilli / 1000;
    const baseLength = base.reduce((sum, n) => sum + lengthOf(n), 0);
    const share = perRow(item.name)
      ? qty / Math.max(1, base.length)
      : baseLength > 0
        ? (qty * lengthOf(row)) / baseLength
        : 0;
    const price = item.unitPrice ?? null;
    return [
      {
        recordId: item.id,
        name: item.name,
        unit: place.unit,
        quantityMilli: item.quantityMilli,
        fromRow: isWhole ? null : item.fromRow,
        toRow: isWhole ? null : item.toRow,
        location: place.location,
        locationEn: englishPlace(place.location),
        ...(money
          ? { lossValue: price !== null ? Math.round((item.quantityMilli * price) / 1000) : null }
          : {}),
        shareMilli: round(share, place.unit),
        approximate,
        note: item.note,
      },
    ];
  });
}

/**
 * The «Sahədə işlək» rows as the group lists them (AN-87): one per farm and name with its backend total and record count,
 * one place line per stored record (owner Q40 a «one row per batch»; the prototype merges by place and price, P:10283).
 */
function fieldGroups(farmIds: string[]) {
  const groups = new Map<
    string,
    {
      id: string;
      farmId: string;
      name: string;
      unit: string;
      quantityMilli: number;
      records: number;
      isOrphan: boolean;
      places: {
        recordId: string;
        isOrphan: boolean;
        lossValue: number | null;
        location: string;
        locationEn: string;
        unitPrice: number | null;
        quantityMilli: number;
      }[];
    }
  >();
  for (const row of fieldRows(farmIds)) {
    const key = `${row.farmId}|${row.name}`;
    const group = groups.get(key) ?? {
      id: key,
      farmId: row.farmId,
      name: row.name,
      unit: row.unit,
      quantityMilli: 0,
      records: 0,
      isOrphan: false,
      places: [],
    };
    group.quantityMilli += row.quantityMilli;
    group.records += 1;
    // One place line per stored record, not merged by place and price (owner Q40 a, MATERIALS_SPEC D-7).
    group.isOrphan ||= row.isOrphan;
    group.places.push({
      recordId: row.id,
      isOrphan: row.isOrphan,
      lossValue:
        row.unitPrice === null ? null : Math.round((row.quantityMilli * row.unitPrice) / 1000),
      location: row.location,
      locationEn: englishPlace(row.location),
      unitPrice: row.unitPrice,
      quantityMilli: row.quantityMilli,
    });
    groups.set(key, group);
  }
  return [...groups.values()];
}

/**
 * BR-89 (AN-25, mocked): the Anbar rows the header search reads, one per row of the screen (P:14332-14338: the
 * prototype groups by name and state, the app's screen lists a material per farm, AN-92), trees left out (`tree-`).
 * Places: a field row's kvartal places, a store batch «{bağ} anbarı» (AN-277), an unusable line its record text.
 */
export function materialSearchRows(farms: readonly { id: string; name: string }[]) {
  const farmIds = farms.map((farm) => farm.id);
  const storeOf = (farmId: string) =>
    `${farms.find((farm) => farm.id === farmId)?.name ?? ''} anbarı`;
  const field = fieldGroups(farmIds)
    .filter((row) => !row.places.some((place) => place.recordId.startsWith('tree-')))
    .map((row) => ({
      id: row.id,
      farmId: row.farmId,
      name: row.name,
      state: 'IN_FIELD' as const,
      quantityMilli: row.quantityMilli,
      unit: row.unit,
      places: [...new Set(row.places.map((place) => place.location))],
    }));
  const store = farmIds.flatMap((farmId) =>
    stockRows(farmId, db.stockBatches).flatMap((row) => {
      const base = { id: row.materialId, farmId, name: row.materialName, unit: row.unit };
      const unusable = db.disposals
        .filter((item) => item.farmId === farmId && item.materialId === row.materialId)
        .map((item) =>
          item.origin === 'WRITE_OFF'
            ? `Ziyan — ${item.reason} · ${formatDate(item.businessDate)} · ${item.parcelName ? `sahə: ${item.parcelName}` : 'anbar'}`
            : item.reason,
        );
      return [
        ...(row.hasBatches
          ? [
              {
                ...base,
                state: 'IN_STOCK' as const,
                quantityMilli: row.inStockMilli,
                places: [storeOf(farmId)],
              },
            ]
          : []),
        ...(row.unusableMilli > 0
          ? [
              {
                ...base,
                state: 'UNUSABLE' as const,
                quantityMilli: row.unusableMilli,
                places: [...new Set(unusable)],
              },
            ]
          : []),
      ];
    }),
  );
  return [...field, ...store];
}

const STATE_LABELS = {
  IN_FIELD: 'Sahədə işlək',
  IN_STOCK: 'Anbarda',
  UNUSABLE: 'Yararsız',
} as const;
/** The raw number with a decimal comma, no grouping (`String(qty).replace('.', ',')`, P:14267). */
const csvNumber = (value: number) => String(value).replace('.', ',');
/** A price as a plain number, empty when there is none or it is 0 (P:14267). */
const csvPrice = (price: number | null | undefined) => (price ? csvNumber(price / 100) : '');

/**
 * NOT IN BACKEND YET (AN-89): the «Anbar balansı» CSV rows (P:14265-14268): one per record the stock screen lists, in
 * its group order: «Sahədə işlək» records and trees, «Anbarda» live batches (Yer = the line «{doc} · {date}»: a batch
 * has no place), «Yararsız» lines. Spent batches and void purchases are not listed (owner Q85 a). Without money the
 * price column goes (P:14236).
 */
export function stockCsvRows(farms: readonly { id: string; name: string }[], money: boolean) {
  const farmIds = farms.map((farm) => farm.id);
  const farmName = (farmId: string) => farms.find((farm) => farm.id === farmId)?.name ?? '';
  const field = fieldRows(farmIds).map((row) => [
    row.name,
    STATE_LABELS.IN_FIELD,
    farmName(row.farmId),
    row.location,
    csvNumber(row.quantityMilli / 1000),
    row.unit,
    csvPrice(row.unitPrice),
    row.isOrphan ? 'BƏLİ' : '',
  ]);
  const stock = db.stockBatches
    .filter((batch) => farmIds.includes(batch.farmId) && batch.inStockMilli > 0)
    .map((batch) => [
      batch.materialName,
      STATE_LABELS.IN_STOCK,
      farmName(batch.farmId),
      batch.receivedOn === null ? batch.docNo : `${batch.docNo} · ${formatDate(batch.receivedOn)}`,
      csvNumber(batch.inStockMilli / 1000),
      batch.unit,
      csvPrice(batch.effectivePrice),
      '',
    ]);
  const unusable = db.disposals
    .filter((item) => farmIds.includes(item.farmId))
    .map((item) => [
      item.materialName,
      STATE_LABELS.UNUSABLE,
      farmName(item.farmId),
      // The screen's line (P:2996-2998, P:13866): a move names its place, a Ziyan line its source.
      item.origin === 'WRITE_OFF'
        ? `Ziyan — ${item.reason} · ${formatDate(item.businessDate)} · ${item.parcelName ? `sahə: ${item.parcelName}` : 'anbar'}`
        : item.reason,
      csvNumber(item.quantityMilli / 1000),
      item.unit,
      item.origin === 'WRITE_OFF' ? '' : csvPrice(item.unitPrice),
      '',
    ]);
  const head = [
    'Material',
    'Vəziyyət',
    'Bağ',
    'Yer',
    'Miqdar',
    'Vahid',
    'Qiymət (₼/vahid)',
    'Silinmiş cərgəyə istinad',
  ];
  const all = [head, ...field, ...stock, ...unusable];
  return money ? all : all.map((line) => line.filter((_, index) => index !== 6));
}

/** openapi `ImportRequestDTO` (BW8h3): `csv` at most 102 400 characters (422 VALIDATION on `csv`, audit F-03). */
const importBody = z.object({
  farmId: z.string().min(1),
  csv: z.string(),
  dryRun: z.boolean().optional(),
});
const IMPORT_CSV_MAX = 102_400;
const IMPORT_ROWS_MAX = 20_000;
/** The backend's cap of a summed amount, qəpik (`SUMMED_AMOUNT_MAX`, openapi `amount` / `value` ≤ 100 000 000 000). */
const SUMMED_AMOUNT_MAX = 100_000_000_000;
/** The template header (BE:src/modules/imports/imports.constant.ts:40). */
const OPENING_HEADER = ['Material', 'Miqdar', 'Qiymət (₼/vahid)', 'Qeyd'] as const;

/**
 * A whole-cell number (owner Q163 b): digits, groups of three after single spaces, one «,» or «.» decimal part; a
 * no-break space counts as a space. Anything else (a sign, letters, a second separator) is not a number.
 */
const IMPORT_NUMBER = /^(\d{1,3}(?: \d{3})+|\d+)(?:[.,](\d+))?$/;
/**
 * The cell at the API scale (qty × 1000, price × 100), rounded as the purchase form (`toScaled`); null = not a number.
 * The journal import (AN-201) reads its number cells the same way.
 */
export function importNumber(cell: string, scale: number) {
  const match = IMPORT_NUMBER.exec(cell.replace(/\u00a0/g, ' '));
  if (!match) return null;
  return Math.round(Number(`${(match[1] ?? '').replace(/ /g, '')}.${match[2] ?? '0'}`) * scale);
}

/** The backend's cell grammar (BE csv.helper `parseMilli` / `parseManat`): at most 3 / 2 places; null = refused. */
const CELL_NUMBER = {
  3: /^(\d{1,3}(?:[ \u00A0]\d{3})+|\d+)(?:[.,](\d{1,3}))?$/,
  2: /^(\d{1,3}(?:[ \u00A0]\d{3})+|\d+)(?:[.,](\d{1,2}))?$/,
} as const;
function scaledCell(cell: string, decimals: keyof typeof CELL_NUMBER) {
  const match = CELL_NUMBER[decimals].exec(cell);
  if (!match) return null;
  return (
    Number((match[1] ?? '').replace(/[ \u00A0]/g, '')) * 10 ** decimals +
    Number((match[2] ?? '').padEnd(decimals, '0'))
  );
}

const importFormat = (line: number, message: string) =>
  apiError(422, 'VALIDATION', message, {
    rule: 'IM-format',
    details: { errors: [{ line, message }] },
  });

/**
 * The opening stock import as the backend runs it (BE:src/modules/imports/services/opening-stock-import.service.ts,
 * owner Q160 b): the template header exactly, at most 20 000 rows, each the template's four cells, else 422 `IM-format`;
 * every row checked first (a name, a quantity above zero with at most three decimals, a price with at most two or empty,
 * a note of at most 200); then today in a closed period → 423; then a live, active material of the orchard by its name
 * key (Z-18; a switched-off one is not matched, S3 RC6 R-9); all broken rows under 422 `IM-rows`. A row whose material,
 * quantity and price an opening batch of the orchard already carries is skipped EXISTS, one an earlier line holds
 * REPEATED (BE `splitFresh`; an empty or 0 price = none).
 */
function planOpeningStock(farmId: string, csv: string) {
  const records = csvRecords(csv.startsWith('\uFEFF') ? csv.slice(1) : csv);
  if (!records) return { refusal: importFormat(1, 'A quoted cell is never closed') };
  if (records[0]?.cells.map((cell) => cell.trim()).join(';') !== OPENING_HEADER.join(';')) {
    const message = `The first line must be the template’s header: ${OPENING_HEADER.join(';')}`;
    return { refusal: importFormat(1, message) };
  }
  const data = records.slice(1).filter((record) => record.cells.some((cell) => cell.trim()));
  const over = data[IMPORT_ROWS_MAX];
  if (over)
    return {
      refusal: importFormat(over.line, `The file has more than ${String(IMPORT_ROWS_MAX)} rows`),
    };
  const wrong = data.find((record) => record.cells.length !== OPENING_HEADER.length);
  if (wrong) {
    const message = `The line has ${String(wrong.cells.length)} cells; the template has ${String(OPENING_HEADER.length)}`;
    return { refusal: importFormat(wrong.line, message) };
  }
  const errors: { line: number; column: string; message: string }[] = [];
  const rows = data.map(({ line, cells }) => {
    const [name = '', qty = '', priceCell = '', note = ''] = cells.map((cell) => cell.trim());
    if (name.length > 200)
      errors.push({ line, column: 'Material', message: 'At most 200 characters' });
    if (!name)
      errors.push({
        line,
        column: 'Material',
        message: 'The material’s name, as in the catalogue',
      });
    const quantityMilli = scaledCell(qty, 3);
    if (!quantityMilli) {
      errors.push({
        line,
        column: 'Miqdar',
        message: 'A quantity above zero in the material’s unit, at most three decimals, e.g. 12,5',
      });
    }
    const price = priceCell === '' ? 0 : scaledCell(priceCell, 2);
    if (price === null) {
      errors.push({
        line,
        column: 'Qiymət (₼/vahid)',
        message: 'A price in manat a unit, e.g. 3,40 — or empty for none',
      });
    }
    if (note.length > 200) errors.push({ line, column: 'Qeyd', message: 'At most 200 characters' });
    return { line, name, quantityMilli: quantityMilli ?? 0, price: price || null, note };
  });
  // R-52: every batch is dated today, so today is held to the lock before the catalogue is read.
  if (isLocked(farmId, todayIso())) return { refusal: locked([farmId], todayIso()) };
  const catalogue = MATERIALS.filter((item) => item.farmId === farmId && item.active !== false);
  const resolved = rows.map((row) => {
    const material = catalogue.find((item) => nameKey(item.name) === nameKey(row.name));
    if (row.name && !material) {
      const message = 'The farm has no live material by this name; add it to the catalogue first';
      errors.push({ line: row.line, column: 'Material', message });
    }
    return { ...row, material };
  });
  if (errors.length) {
    return {
      refusal: apiError(
        422,
        'VALIDATION',
        `${String(errors.length)} row(s) break a rule; nothing was written`,
        {
          rule: 'IM-rows',
          details: { errors: errors.toSorted((a, b) => a.line - b.line) },
        },
      ),
    };
  }
  const seen = new Set<string>();
  const skipped: { line: number; name: string; reason: 'EXISTS' | 'REPEATED' }[] = [];
  const fresh = resolved.filter((row) => {
    const key = `${row.material?.id ?? ''}/${String(row.quantityMilli)}/${String(row.price ?? '')}`;
    const taken = db.stockBatches.some(
      (batch) =>
        batch.farmId === farmId &&
        batch.source === 'IMPORT' &&
        batch.materialId === row.material?.id &&
        batch.importedMilli === row.quantityMilli &&
        (batch.unitPrice ?? null) === row.price,
    );
    const reason = taken ? 'EXISTS' : seen.has(key) ? 'REPEATED' : null;
    seen.add(key);
    if (reason) skipped.push({ line: row.line, name: row.name, reason });
    return reason === null;
  });
  // BR-82 (owner Q591 c): every line's catalogue material, written or skipped, as the catalogue spells it.
  const matched = resolved.flatMap(({ line, material }) =>
    material
      ? [
          {
            line,
            materialId: material.id,
            materialName: materialApiName(material),
            systemKey: material.systemKey ?? null,
          },
        ]
      : [],
  );
  return { fresh, skipped, matched };
}

export const materialsHandlers = [
  // The catalogue read is the registry's (`./materialsCatalog`, S3 RC6).
  http.get(`${v1}/materials/stock`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const money = seesMoney(request);
    // `StockLineResponseDTO` (BW8h1, W25 T-25.2).
    return paged(
      farmsOf(request).flatMap((farm) =>
        stockRows(farm.id, db.stockBatches).map((row) => {
          const material = materialOf(row.materialId);
          return {
            farmId: farm.id,
            materialId: row.materialId,
            name: material ? materialApiName(material) : row.materialName,
            systemKey: material?.systemKey ?? null,
            unitId: unitIdOf(row.unit),
            active: material?.active ?? true,
            inStockMilli: row.inStockMilli,
            unusableMilli: row.unusableMilli,
            minQuantityMilli: material?.minStockMilli ?? null,
            belowMinimum: row.belowMinimum,
            ...(money
              ? { unpricedBatchCount: row.unpricedBatchCount, valueInStock: row.valueInStock }
              : {}),
            hasBatches: row.hasBatches,
            category: row.category,
            farmName: farm.name,
          };
        }),
      ),
      request,
    );
  }),

  // NOT IN BACKEND YET (AN-87, inferred): the «Sahədə işlək» records (owner Q42 a).
  http.get(`${v1}/materials/field`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const isAllFarms = !askedFarmId(request);
    const money = seesMoney(request);
    const farms = farmsOf(request);
    return paged(
      fieldGroups(farms.map((farm) => farm.id)).map((row) => ({
        ...row,
        ...(isAllFarms ? { farmName: farms.find((farm) => farm.id === row.farmId)?.name } : {}),
        places: money
          ? row.places
          : row.places.map(({ unitPrice: _price, lossValue: _loss, ...place }) => place),
      })),
      request,
    );
  }),

  // NOT IN BACKEND YET (AN-182, inferred): the kvartal detail «Sahədəki materiallar» (P:10707-10713), one item per
  // stored record of the parcel, its rows or null for the whole kvartal (the `fieldRows` place rule).
  http.get(`${v1}/parcels/:id/field-records`, async ({ request, params: path }) => {
    const denied = await guard(request, PARCEL_READERS);
    if (denied) return denied;
    const parcel = parcelInScope(request, path.id);
    if (!parcel) return apiError(404, 'NOT_FOUND', 'No such parcel');
    const money = seesMoney(request);
    const records = new Map(
      db.fieldMaterials
        .filter((item) => item.parcelId === parcel.id)
        .map((item) => [item.id, item]),
    );
    return paged(
      fieldRows([parcel.farmId]).flatMap((place) => {
        const item = records.get(place.id);
        if (!item) return [];
        const isWhole = place.location === kvartalPlace(parcel.id).text;
        const price = item.unitPrice ?? null;
        return [
          {
            recordId: item.id,
            name: item.name,
            unit: place.unit,
            quantityMilli: item.quantityMilli,
            fromRow: isWhole ? null : item.fromRow,
            toRow: isWhole ? null : item.toRow,
            location: place.location,
            locationEn: englishPlace(place.location),
            ...(money
              ? {
                  lossValue:
                    price !== null ? Math.round((item.quantityMilli * price) / 1000) : null,
                }
              : {}),
          },
        ];
      }),
      request,
    );
  }),

  // NOT IN BACKEND YET (AN-189, inferred): the row card «MATERİALLAR — cərgənin payı» (P:10792-10826).
  http.get(`${v1}/parcels/:id/rows/:n/materials`, async ({ request, params: path }) => {
    const denied = await guard(request, PARCEL_READERS);
    if (denied) return denied;
    const parcel = parcelInScope(request, path.id);
    const row = Number(path.n);
    if (!parcel || !Number.isInteger(row) || row < 1 || row > parcel.rowCount) {
      return apiError(404, 'NOT_FOUND', 'No such row');
    }
    return paged(rowShares(parcel, row, seesMoney(request)), request);
  }),

  // NOT IN BACKEND YET (AN-87, inferred): an orphan field record back to the farm's stock, or into «Yararsız» with a
  // Ziyan row (P:10247-10280). Empty or 0 kq = all of it; the cut record keeps the rest.
  http.post(`${v1}/materials/field/:id/:action`, async ({ request, params: path }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const action = String(path.action);
    if (action !== 'return' && action !== 'write-off')
      return apiError(404, 'NOT_FOUND', 'No such action');
    const body = fieldMoveBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const record = db.fieldMaterials.find((item) => item.id === path.id);
    const parcel = db.parcels.find((item) => item.id === record?.parcelId);
    if (!record || !parcel || !farmsOf(request).some((farm) => farm.id === parcel.farmId)) {
      return apiError(404, 'NOT_FOUND', 'No such field record');
    }
    const row = fieldRows([parcel.farmId]).find((item) => item.id === record.id);
    if (!row || (!row.isOrphan && body.data.source !== 'PARCEL'))
      return apiError(409, 'STALE_UPDATE', 'The record still points to existing rows');
    const fromParcel = body.data.source === 'PARCEL';
    if (action === 'write-off' && fromParcel) {
      if (!body.data.mode) {
        return apiError(422, 'VALIDATION', 'Choose ZIYAN or MAYA', { details: { field: 'mode' } });
      }
      // The kvartal loss is refused in a locked period (P:10252, R-52).
      if (isLocked(parcel.farmId, todayIso())) return locked([parcel.farmId], todayIso());
    }
    // Within 0.004 of the whole moves the whole record (`q <= rem + 0.004`, P:10255, P:10273).
    const asked = body.data.quantityMilli || record.quantityMilli;
    const want = asked + 4 >= record.quantityMilli ? record.quantityMilli : asked;
    if (asked > record.quantityMilli + 4) {
      return apiError(422, 'VALIDATION', 'Over the record', {
        details: { field: 'quantityMilli' },
      });
    }
    const material = MATERIALS.find(
      (item) => item.farmId === parcel.farmId && item.name === record.name && item.active !== false,
    );
    if (!material) {
      return apiError(422, 'VALIDATION', 'No catalogue material of that name', {
        details: { field: 'materialId' },
      });
    }
    // The moved qty changes state (P:10255-10259): a whole record leaves the field, a cut one keeps the rest.
    db.fieldMaterials =
      want === record.quantityMilli
        ? db.fieldMaterials.filter((item) => item.id !== record.id)
        : db.fieldMaterials.map((item) =>
            item.id === record.id ? { ...item, quantityMilli: item.quantityMilli - want } : item,
          );
    const farmText = FARMS.find((farm) => farm.id === parcel.farmId)?.name ?? '';
    const price = record.unitPrice ?? null;
    if (action === 'return') {
      db.stockBatches = [
        ...db.stockBatches,
        {
          id: `bt-fr-${crypto.randomUUID()}`,
          farmId: parcel.farmId,
          materialId: material.id,
          materialName: material.name,
          unit: material.unit,
          receivedOn: todayIso(),
          inStockMilli: want,
          effectivePrice: price,
          unpriced: price === null,
          isSeedling: false,
          // (mock) no document: the batch names its place «{farm} anbarı» like the prototype's returned row (P:10274).
          docNo: `${farmText} anbarı`,
          unitPrice: price,
          source: 'FIELD',
          unusableMilli: 0,
        },
      ];
      return ok({ quantityMilli: want, unit: row.unit });
    }
    const value = price === null ? null : Math.round((want * price) / 1000);
    const id = `zy-or-${crypto.randomUUID()}`;
    // «Yararsız» counts the batches' unusable kg (stock rows) and lists the disposal lines at their place (P:10257); the
    // `dsp-wo-` disposal is not a second Ziyan row: the record row stands for both.
    db.stockBatches = [
      ...db.stockBatches,
      {
        id: `bt-${id}`,
        farmId: parcel.farmId,
        materialId: material.id,
        materialName: material.name,
        unit: material.unit,
        receivedOn: todayIso(),
        inStockMilli: 0,
        effectivePrice: price,
        unpriced: price === null,
        isSeedling: false,
        docNo: row.location,
        unitPrice: price,
        source: 'FIELD',
        unusableMilli: want,
      },
    ];
    db.disposals = [
      ...db.disposals,
      {
        id: `dsp-wo-${id}`,
        farmId: parcel.farmId,
        materialId: material.id,
        materialName: material.name,
        unit: material.unit,
        quantityMilli: want,
        reason: row.location,
        businessDate: todayIso(),
        value,
        createdAt: new Date().toISOString(),
        origin: 'MOVE' as const,
        parcelName: null,
        unitPrice: price,
      },
    ];
    // MAYA: the value goes to the kvartal's maya, no Ziyan row (P:10257-10262; the maya figure is the backend's, not
    // mocked into the Maya read).
    if (body.data.mode === 'MAYA') return ok({ quantityMilli: want, unit: row.unit });
    db.writeOffs = [
      ...db.writeOffs,
      {
        id,
        farmId: parcel.farmId,
        businessDate: todayIso(),
        category: 'MATERIAL',
        parcelId: fromParcel ? parcel.id : null,
        description: `${fromParcel ? 'Kvartaldan yararsız' : 'Silinmiş cərgəyə istinad'} — ${record.name} («${row.location}»)`,
        quantityMilli: want,
        unit: row.unit,
        value,
        reason: fromParcel ? 'yararsız' : 'cərgə azaldılması',
        materialId: null,
        fieldMaterial: null,
        // A hand-written record, not a stock move: «Əl qeydi — stok toxunulmayıb» (P:13729-13736, P:13797).
        isManual: true,
        machineId: null,
        createdByName: userFromRequest(request)?.name ?? null,
        createdAt: new Date().toISOString(),
      },
    ];
    return ok({ quantityMilli: want, unit: row.unit });
  }),

  // NOT IN BACKEND YET (AN-78, AN-92): path and names (inferred).
  http.get(`${v1}/materials/stock-summary`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const farmIds = farmsOf(request).map((farm) => farm.id);
    const summary = stockSummary(
      askedFarmId(request),
      farmIds,
      db.stockBatches,
      db.disposals,
      fieldRows(farmIds).length,
    );
    // AN-172: the banner also counts the unpriced field material of the farms' kvartals (P:11941-11943).
    const fieldPriceless = db.fieldMaterials.filter(
      (item) =>
        item.quantityMilli > 0 &&
        !item.unitPrice &&
        farmIds.includes(db.parcels.find((parcel) => parcel.id === item.parcelId)?.farmId ?? ''),
    ).length;
    summary.pricelessCount = (summary.unpricedBatchCount ?? 0) + fieldPriceless;
    // The machine cards need MACHINERY READ on a farm of the answer; the money keys are left out, never null, and which
    // records lack a price is money too (stock.converter.ts:75, P:17024, gate G-4).
    const user = userFromRequest(request);
    const readsMachines =
      user !== null && farmIds.some((id) => accessOn(user, id).modules.machinery !== 'none');
    const money = seesMoney(request);
    const machines = (summary.machines ?? []).map(({ purchaseTotal, ...item }) =>
      money ? { ...item, purchaseTotal } : item,
    );
    if (money) return ok({ ...summary, machines: readsMachines ? machines : undefined });
    return ok({
      farmId: summary.farmId,
      states: summary.states,
      categories: summary.categories.map(({ valueInStock: _value, ...item }) => item),
      ...(readsMachines ? { machines } : {}),
    });
  }),

  http.get(`${v1}/materials/batches`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const query = params(request);
    const farmIds = farmsOf(request).map((farm) => farm.id);
    const materialId = query.get('materialId');
    const isUnpricedOnly = query.get('unpriced') === 'true';
    const money = seesMoney(request);
    // Which batches lack a price is money (stock.service.ts, 422 `3.7.5-unpriced`).
    if (query.has('unpriced') && !money) return fieldError('unpriced', '3.7.5-unpriced');
    // No state filter (openapi): spent batches are listed too (stock.repo.ts:79-97, BW8h1 D-h5).
    return paged(
      db.stockBatches
        .filter(
          (item) =>
            farmIds.includes(item.farmId) && (!materialId || item.materialId === materialId),
        )
        // Spent unpriced batches stay in the bulk price list (PMt:43, Q46).
        .filter((item) => !isUnpricedOnly || item.unpriced)
        .map((item) => batchView(item, money)),
      request,
    );
  }),

  http.get(`${v1}/stock-disposals`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const farmIds = farmsOf(request).map((farm) => farm.id);
    const money = seesMoney(request);
    return paged(
      db.disposals
        .filter((item) => farmIds.includes(item.farmId))
        // Newest first (disposal.repo.ts).
        .toSorted(
          (a, b) =>
            b.businessDate.localeCompare(a.businessDate) || b.createdAt.localeCompare(a.createdAt),
        )
        // `DisposalResponseDTO` (BW8h1) plus the AN-166 extras; the value keys and the unit price are money (R-63,
        // gate G-4): left out without the finance read.
        .map((item) => ({
          id: item.id,
          farmId: item.farmId,
          businessDate: item.businessDate,
          materialId: item.materialId,
          quantityMilli: item.quantityMilli,
          reason: item.reason,
          ...(money
            ? {
                unpricedBatchCount: item.value === null ? 1 : 0,
                ...(item.value === null ? {} : { derivedValue: item.value }),
                valueOverride: null,
              }
            : {}),
          createdAt: item.createdAt,
          origin: item.origin,
          parcelName: item.parcelName,
          ...(money ? { unitPrice: item.unitPrice } : {}),
        })),
      request,
    );
  }),

  // Void rows stay in the list (PMt:41).
  http.get(`${v1}/purchases`, async ({ request }) => {
    const denied = await guard(request, FINANCE_READERS, { money: true });
    if (denied) return denied;
    const query = params(request);
    const farmId = askedFarmId(request);
    if (!farmId) return apiError(422, 'VALIDATION', 'farmId is required');
    const materialId = query.get('materialId');
    const status = query.get('status');
    const from = query.get('from');
    const to = query.get('to');
    return paged(
      db.purchases
        .filter(
          (item) =>
            item.farmId === farmId &&
            (!materialId || item.materialId === materialId) &&
            (!status || item.status === status) &&
            (!from || item.businessDate >= from) &&
            (!to || item.businessDate <= to),
        )
        .toSorted((a, b) => b.businessDate.localeCompare(a.businessDate))
        .map(purchaseView),
      request,
    );
  }),

  // The day after a past date that would go below zero (`PAST_DATE`) needs a kassa ledger the mock does not keep; it
  // answers `BALANCE` only.
  http.post(`${v1}/purchases/preview`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = previewBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { quantityMilli, unitPrice, farmId, advanceAmount } = body.data;
    if (hidesCash(request, body.data, (advanceAmount ?? 0) > 0)) return scopeError();
    if (quantityMilli && unitPrice) {
      const range = amountError(quantityMilli, unitPrice);
      if (range) return range;
    }
    const amount =
      quantityMilli && unitPrice && quantityMilli > 0 && unitPrice > 0
        ? lineValue(quantityMilli, unitPrice)
        : null;
    const balance = kassaOf(farmId);
    const beh =
      !body.data.retro && body.data.payMethod === 'CREDIT' && advanceAmount && advanceAmount > 0
        ? advanceAmount
        : null;
    const cashOut = isCashOut(body.data) ? amount : beh;
    const isOver = cashOut !== null && cashOut > balance;
    return ok({
      amount,
      ...(seesMoney(request) ? { cashBalance: balance } : {}),
      overdraft: isOver ? { kind: 'BALANCE', balance } : null,
      advanceIssue: beh !== null && amount !== null && beh >= amount ? 'OVER_AMOUNT' : null,
    });
  }),

  // PMt:43: unpriced, non-void batches of the farm, price > 0, one override per batch; spent batches accepted (Q46).
  // R-52 (S7:248): a batch spent in a locked period is refused with 423 (`lockedBy`, AN-88); the mock keeps no lock
  // ledger, so only a batch that carries `lockedBy` is locked.
  http.post(`${v1}/price-overrides`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = priceOverrideBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { clientUuid, farmId, items, lateReason } = body.data;
    // Retry key (3.0.5): the same clientUuid answers the prices it set (price-override.service.ts:45-48). The mock keeps
    // the answer itself under the key.
    const replay = db.createdByClient.get(clientUuid);
    if (replay) return ok(JSON.parse(replay), 201);
    if (lateReason !== undefined && (lateReason.trim().length < 3 || lateReason.length > 200)) {
      return fieldError('lateReason');
    }
    // One override per batch (PMt:43).
    if (new Set(items.map((item) => item.batchId)).size !== items.length) {
      return fieldError('batchId');
    }
    for (const item of items) {
      const batch = db.stockBatches.find((row) => row.id === item.batchId);
      if (!batch || batch.farmId !== farmId || !holdsFarm(request, batch.farmId)) {
        return fieldError('batchId', '3.10.5-fk');
      }
      if (item.unitPrice <= 0) return fieldError('unitPrice');
      if (!batch.unpriced) return fieldError('batchId', '3.7.5-price');
      // 3.0.9-2 (bx1-c:83, BE f64ca209): a retro price held to the line range. (mock) A spent batch has no quantity left
      // to value here; the backend values the received one.
      const range = batch.inStockMilli > 0 ? amountError(batch.inStockMilli, item.unitPrice) : null;
      if (range) return range;
    }
    const named = items.map((item) => db.stockBatches.find((row) => row.id === item.batchId));
    const locked = items.filter((_item, index) => named[index]?.lockedBy);
    if (locked.length > 0) {
      return apiError(423, 'LOCKED', 'Batch spent in a locked period', {
        rule: 'R-52',
        details: { batchIds: locked.map((item) => item.batchId) },
      });
    }
    // R-07f: a batch a work row used in a closed season moves that season's crop cost: it needs `lateReason`
    // (season-gate.service.ts:58, details `{field, seasonIds}`).
    const closedSeasonIds = [...new Set(named.flatMap((batch) => batch?.closedSeasonIds ?? []))];
    if (closedSeasonIds.length > 0 && lateReason === undefined) {
      return apiError(422, 'VALIDATION', 'A batch was used in a closed season: say why', {
        rule: 'R-07f',
        details: { field: 'lateReason', seasonIds: closedSeasonIds },
      });
    }
    db.stockBatches = db.stockBatches.map((row) => {
      const price = items.find((item) => item.batchId === row.id)?.unitPrice;
      return price === undefined ? row : { ...row, effectivePrice: price, unpriced: false };
    });
    // `PriceOverrideResponseDTO[]`, one row per batch.
    const createdAt = new Date().toISOString();
    const rows = items.map((item) => ({
      id: crypto.randomUUID(),
      batchId: item.batchId,
      unitPrice: item.unitPrice,
      createdAt,
    }));
    db.createdByClient.set(clientUuid, JSON.stringify(rows));
    return ok(rows, 201);
  }),

  http.post(`${v1}/purchases`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = createBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { data } = body;
    const retry = db.purchases.find((item) => item.id === db.createdByClient.get(data.clientUuid));
    if (retry) return ok(purchaseView(retry), 201);
    if (hidesCash(request, data, data.advance !== undefined)) return scopeError();
    const violation =
      purchaseViolation(data) ??
      (data.unitPrice === undefined ? null : amountError(data.quantityMilli, data.unitPrice));
    if (violation) return violation;
    // R-52 (S7:248): the purchase and its beh are money on that day.
    if (isLocked(data.farmId, data.businessDate)) return locked([data.farmId], data.businessDate);
    const amount =
      data.unitPrice === undefined ? null : lineValue(data.quantityMilli, data.unitPrice);
    const balance = kassaOf(data.farmId);
    // R-01 (finance FN-6): cash and bank purchases never take the farm kassa below zero; nor does a beh.
    const cashOut = isCashOut(data) ? amount : (data.advance?.amount ?? null);
    if (cashOut !== null && cashOut > balance) {
      return apiError(409, 'OVERDRAFT', 'Purchase is over the farm cash balance', {
        rule: 'R-01',
        details: { balance },
      });
    }
    db.purchaseSequence += 1;
    const sequence = String(db.purchaseSequence);
    const batchId = `bt-${sequence}`;
    const purchase: PurchaseRecord = {
      id: `pu-${batchId}`,
      farmId: data.farmId,
      docNo: `MA-${sequence.padStart(3, '0')}`,
      materialId: data.materialId,
      batchId,
      businessDate: data.businessDate,
      quantityMilli: data.quantityMilli,
      unitPrice: data.unitPrice ?? null,
      amount,
      kind: data.kind,
      isRetro: data.retro ?? false,
      payMethod: data.payMethod ?? null,
      partyId: data.partyId ?? null,
      dueDate: data.payMethod === 'CREDIT' ? (data.dueDate ?? null) : null,
      assignedById: data.assignedById ?? null,
      paidById: data.paidById ?? null,
      advance: data.advance
        ? {
            ...data.advance,
            docNo: `ÖD-${String((db.paymentSequence += 1)).padStart(3, '0')}`,
          }
        : null,
      status: 'CONFIRMED',
      voidedAt: null,
      voidReason: null,
      createdAt: new Date().toISOString(),
    };
    db.purchases = [...db.purchases, purchase];
    // Purchase + batch + RECEIPT in one transaction (PMt:40): the batch lands IN_STOCK (PMt:37).
    // FIFO order is purchase day, then entry (allocate spends in array order): a past date goes before later days.
    const batch = toBatch(purchase, data.quantityMilli, 0);
    const at = db.stockBatches.findIndex(
      // An undated opening batch (AN-200) stays before every dated one.
      (item) =>
        item.farmId === batch.farmId &&
        item.receivedOn !== null &&
        batch.receivedOn !== null &&
        item.receivedOn > batch.receivedOn,
    );
    db.stockBatches =
      at === -1
        ? [...db.stockBatches, batch]
        : [...db.stockBatches.slice(0, at), batch, ...db.stockBatches.slice(at)];
    // AN-83: the beh is a real `ÖD-` receipt against this purchase: it leaves the kassa and lowers the supplier debt.
    if (purchase.advance && purchase.partyId) {
      db.payments = [
        ...db.payments,
        {
          id: `pay-${String(db.paymentSequence)}`,
          farmId: data.farmId,
          docNo: purchase.advance.docNo,
          partyId: purchase.partyId,
          partyKind: 'PARTY',
          direction: 'OUT',
          amount: purchase.advance.amount,
          businessDate: data.businessDate,
          targets: [purchase.id],
          assignedById: data.assignedById ?? null,
          executedById: purchase.advance.paidById,
          note: 'Beh — alış avansı',
          status: 'CONFIRMED',
          voidReason: null,
          createdAt: purchase.createdAt,
        },
      ];
    }
    db.createdByClient.set(data.clientUuid, purchase.id);
    return ok(purchaseView(purchase), 201);
  }),

  // NOT IN BACKEND YET (AN-85): the difference of each line against the live stock; nothing is written.
  http.post(`${v1}/stocktakes/preview`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = stocktakePreviewBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { farmId, lines } = body.data;
    const violation = stocktakeViolation(request, farmId, lines);
    if (violation) return violation;
    return ok({ lines: lines.map((line) => stocktakeOutcome(line.materialId, line.countedMilli)) });
  }),

  // M-n (PMt:45): single step, many lines, the server stamps today (R52-D15). An equal line is stored too (audit).
  // The mock keeps no stocktake rows (no screen reads them, MATERIALS_SPEC 8.2): only the answer of a `clientUuid`,
  // sent back when the same key comes again (openapi «returns the stocktake it recorded»).
  http.post(`${v1}/stocktakes`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = stocktakeBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { clientUuid, farmId, lines } = body.data;
    const replay = db.createdByClient.get(clientUuid);
    if (replay) return ok(JSON.parse(replay), 201);
    const violation = stocktakeViolation(request, farmId, lines);
    if (violation) return violation;
    if (isLocked(farmId, todayIso())) return locked([farmId], todayIso());
    for (const line of lines) {
      const live = liveStock(line.materialId);
      if (line.systemMilli !== live) {
        return apiError(409, 'STALE_UPDATE', 'Stock changed since it was read', {
          rule: '3.0.4-1',
          details: { materialId: line.materialId, systemMilli: live },
        });
      }
      // R-12 (BE stocktake.service.ts): the reason as sent, at least three letters.
      if (line.countedMilli !== live && (line.reason?.length ?? 0) < 3) {
        return apiError(
          422,
          'VALIDATION',
          'A count that differs needs a reason of at least three letters',
          {
            rule: 'R-12',
            details: { materialId: line.materialId },
          },
        );
      }
    }
    db.stocktakeSequence += 1;
    const id = `st-${String(db.stocktakeSequence)}`;
    const money = seesMoney(request);
    const answer = {
      id,
      farmId,
      businessDate: todayIso(),
      createdAt: new Date().toISOString(),
      lines: lines.map((line) => {
        const { unpricedBatchCount, shortfallValue } = applyStocktake(
          farmId,
          line.materialId,
          line.countedMilli,
        );
        return {
          materialId: line.materialId,
          systemMilli: line.systemMilli,
          countedMilli: line.countedMilli,
          differenceMilli: line.countedMilli - line.systemMilli,
          reason: line.reason ?? null,
          ...(money ? { unpricedBatchCount, shortfallValue } : {}),
        };
      }),
    };
    db.createdByClient.set(clientUuid, JSON.stringify(answer));
    return ok(answer, 201);
  }),

  // NOT IN BACKEND YET (AN-86): the preview has no ledger to go back in time with, so
  // it splits today's stock whatever `businessDate` says.
  http.post(`${v1}/stock-transfers/preview`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = transferPreviewBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { fromFarmId, materialId, quantityMilli } = body.data;
    if (outOfScope(request, [fromFarmId])) return scopeError();
    const foreign = foreignMaterial(fromFarmId, [body.data]);
    if (foreign) return foreign;
    return ok(
      transferMoney(transferSplit(materialId, quantityMilli, db.stockBatches), seesMoney(request)),
    );
  }),

  // NOT IN BACKEND YET (AN-86, R-34 S7:95-103): FIFO shares leave the sending farm and land as new batches of the same
  // material name in the receiving farm's catalogue at their own price; inter-farm debt for the value, no cash.
  http.post(`${v1}/stock-transfers`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = transferBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { data } = body;
    const retry = db.transfers.find((item) => item.id === db.createdByClient.get(data.clientUuid));
    if (retry) return ok(transferMoney(retry, seesMoney(request)), 201);
    if (outOfScope(request, [data.fromFarmId, data.toFarmId])) return scopeError();
    const isEmployeeOf = (id: string, farmId: string) =>
      EMPLOYEES.some((item) => item.id === id && item.farmId === farmId && item.active);
    const material = materialOf(data.materialId);
    if (data.quantityMilli <= 0) return fieldError('quantityMilli');
    if (data.businessDate > todayIso()) return fieldError('businessDate', '3.0.9-3');
    const foreign = foreignMaterial(data.fromFarmId, [data]);
    if (foreign) return foreign;
    if (material?.isSeedling) return fieldError('materialId');
    if (data.toFarmId === data.fromFarmId || !FARMS.some((farm) => farm.id === data.toFarmId)) {
      return fieldError('toFarmId');
    }
    // (inferred) the receiving farm needs the material in its own catalogue; the mock matches by name.
    const target = MATERIALS.find(
      (item) => item.farmId === data.toFarmId && item.name === material?.name,
    );
    if (!target) return fieldError('toFarmId', '3.10.5-fk');
    if (!isEmployeeOf(data.requestedById, data.toFarmId)) {
      return fieldError('requestedById', '3.10.5-fk');
    }
    if (!isEmployeeOf(data.handedOverById, data.fromFarmId)) {
      return fieldError('handedOverById', '3.10.5-fk');
    }
    // R-52 on both farms, like a kassa transfer (P:15282).
    const farmIds = [data.fromFarmId, data.toFarmId];
    if (farmIds.some((id) => isLocked(id, data.businessDate))) {
      return locked(farmIds, data.businessDate);
    }
    const split = transferSplit(data.materialId, data.quantityMilli, db.stockBatches);
    if (split.insufficient) {
      return apiError(409, 'STOCK_INSUFFICIENT', 'Quantity is over the live stock', {
        details: { availableMilli: split.availableMilli },
      });
    }
    const sequence = String(db.transfers.length + 1);
    const docNo = `TR-${sequence.padStart(3, '0')}`;
    const taken = new Map(split.lines.map((line) => [line.batchId, line.quantityMilli]));
    const arrivals: BatchRow[] = split.lines.map((line, index) => ({
      id: `bt-tr${sequence}-${String(index + 1)}`,
      farmId: data.toFarmId,
      materialId: target.id,
      materialName: target.name,
      unit: target.unit,
      receivedOn: data.businessDate,
      inStockMilli: line.quantityMilli,
      effectivePrice: line.unitPrice ?? null,
      unpriced: line.unitPrice === null,
      isSeedling: false,
      docNo,
      unitPrice: line.unitPrice ?? null,
      source: 'TRANSFER',
      unusableMilli: 0,
    }));
    const left = db.stockBatches.map((batch) => {
      const take = taken.get(batch.id);
      return take === undefined ? batch : { ...batch, inStockMilli: batch.inStockMilli - take };
    });
    // FIFO order is the business day, like a purchase: a past date goes before later days.
    const at = left.findIndex(
      (item) =>
        item.farmId === data.toFarmId &&
        item.receivedOn !== null &&
        item.receivedOn > data.businessDate,
    );
    db.stockBatches =
      at === -1 ? [...left, ...arrivals] : [...left.slice(0, at), ...arrivals, ...left.slice(at)];
    const transfer: Transfer = {
      id: `tr-${sequence}`,
      docNo,
      fromFarmId: data.fromFarmId,
      toFarmId: data.toFarmId,
      materialId: data.materialId,
      quantityMilli: data.quantityMilli,
      businessDate: data.businessDate,
      lines: split.lines,
      value: split.value,
      debt: split.debt,
      createdAt: new Date().toISOString(),
    };
    db.transfers = [...db.transfers, transfer];
    db.createdByClient.set(data.clientUuid, transfer.id);
    return ok(transferMoney(transfer, seesMoney(request)), 201);
  }),

  // The opening stock import (openapi `POST /v1/imports/opening-stock`, BW8h3): the template CSV, checked as a whole
  // (`planOpeningStock`); a dry run writes nothing; a write is all or nothing; each new row is a batch without a
  // document or date (Q171 a: the mock keeps no date), first in FIFO, no kassa, debt or expense.
  http.post(`${v1}/imports/opening-stock`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = importBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { farmId, csv } = body.data;
    if (csv.length > IMPORT_CSV_MAX) {
      return apiError(422, 'VALIDATION', 'Validation failed', {
        details: [
          { field: 'csv', constraints: ['csv must be shorter than or equal to 102400 characters'] },
        ],
      });
    }
    if (!holdsFarm(request, farmId)) return apiError(404, 'NOT_FOUND', 'Farm not found');
    // It writes prices: MATERIALS CREATE and the money.
    if (!seesMoney(request)) return scopeError();
    const plan = planOpeningStock(farmId, csv);
    if ('refusal' in plan) return plan.refusal;
    const { fresh, skipped, matched } = plan;
    const dryRun = body.data.dryRun === true;
    if (dryRun || fresh.length === 0)
      return ok({ dryRun, created: fresh.length, skipped, matched });
    const farm = userFromRequest(request)?.farms.find((item) => item.id === farmId);
    const created = fresh.flatMap((write): BatchRow[] => {
      const { material } = write;
      if (!material) return [];
      return [
        {
          id: `bt-im-${crypto.randomUUID()}`,
          farmId,
          materialId: material.id,
          materialName: material.name,
          unit: material.unit,
          // Q171 a: no date; the place is the orchard's store (P:9559).
          receivedOn: null,
          inStockMilli: write.quantityMilli,
          effectivePrice: write.price,
          unpriced: write.price === null,
          isSeedling: material.isSeedling ?? false,
          docNo: `${farm?.name ?? ''} anbarı`,
          unitPrice: write.price,
          source: 'IMPORT',
          unusableMilli: 0,
          importedMilli: write.quantityMilli,
          ...(write.note ? { note: write.note } : {}),
        },
      ];
    });
    // First in FIFO (Q171 a, P:9419-9420): after the orchard's earlier imports, before its first dated batch.
    const at = db.stockBatches.findIndex(
      (batch) => batch.farmId === farmId && batch.receivedOn !== null,
    );
    db.stockBatches =
      at === -1
        ? [...db.stockBatches, ...created]
        : [...db.stockBatches.slice(0, at), ...created, ...db.stockBatches.slice(at)];
    return ok({ dryRun: false, created: created.length, skipped, matched });
  }),
];
