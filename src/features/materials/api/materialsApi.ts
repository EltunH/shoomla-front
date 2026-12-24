import { readUnits, type Unit } from '@/features/registry';
import {
  apiAllPages,
  apiRequest,
  farmScopeQuery,
  isApiError,
  queryRoots,
  signalOption,
} from '@/shared/api';
import {
  catalogMaterialSchema,
  disposalSchema,
  fieldMoveSchema,
  fieldRowSchema,
  materialBatchSchema,
  parcelFieldRecordSchema,
  parcelRowMaterialSchema,
  priceOverrideResultSchema,
  purchasePreviewSchema,
  purchaseSchema,
  stockImportResultSchema,
  stockRowSchema,
  stockSummarySchema,
  stocktakePreviewSchema,
  stocktakeSchema,
  transferPreviewSchema,
  transferSchema,
} from '../schemas';
import type {
  BatchFilters,
  CreatePurchaseRequest,
  PriceOverrideRequest,
  PurchasePreviewRequest,
  StocktakePreviewRequest,
  StocktakeRequest,
  CreateTransferRequest,
  StockImportRequest,
  StockLineDto,
  TransferPreviewRequest,
} from '../types';

/** Farm of the request; null = «Bütün bağlar»: no `farmId`, the org total of the user's farms (AN-92). */
type FarmScope = string | null;

/** The kvartal detail's move of any record (AN-182). */
export type FieldMoveExtra = { source?: 'PARCEL'; mode?: 'ZIYAN' | 'MAYA' };

function batchQuery(farmId: FarmScope, filters: BatchFilters): Record<string, string> {
  const query: Record<string, string> = farmScopeQuery(farmId);
  if (filters.materialId) query.materialId = filters.materialId;
  if (filters.unpriced) query.unpriced = 'true';
  return query;
}

/** A list the role may not read (403) joins as empty; any other failure fails the read. */
export const emptyOn403 = (error: unknown): never[] => {
  if (isApiError(error) && error.status === 403) return [];
  throw error;
};

/** A stock row with its joins before the labels (`useStockQuery` names it in the UI language). */
export type JoinedStockLine = StockLineDto & { unitRow: Unit | null };

/**
 * The stock rows with the unit row by `unitId` from the organisation's units (BW8h1); the category and the farm are the
 * line's own (BE stock line, W25 T-25.2).
 */
async function readStock(farmId: FarmScope, signal?: AbortSignal): Promise<JoinedStockLine[]> {
  const [rows, units] = await Promise.all([
    apiAllPages('/materials/stock', stockRowSchema, farmScopeQuery(farmId), signal),
    readUnits(signal).catch(emptyOn403),
  ]);
  return rows.map((row) => ({
    ...row,
    unitRow: units.find((unit) => unit.id === row.unitId) ?? null,
  }));
}

export const materialKeys = {
  // The registry «Materiallar» refreshes it after a catalogue write (S3 RC6).
  all: queryRoots.materials,
  farm: (farmId: FarmScope) => [...materialKeys.all, farmId] as const,
  catalog: (farmId: string) => [...materialKeys.farm(farmId), 'catalog'] as const,
  stock: (farmId: FarmScope) => [...materialKeys.farm(farmId), 'stock'] as const,
  summary: (farmId: FarmScope) => [...materialKeys.farm(farmId), 'summary'] as const,
  field: (farmId: FarmScope) => [...materialKeys.farm(farmId), 'field'] as const,
  /** Under the farm key, so every field move of the farm re-reads it. */
  parcelField: (farmId: string, parcelId: string) =>
    [...materialKeys.farm(farmId), 'parcel-field', parcelId] as const,
  /** Under the farm key too: a field move re-reads the row shares. */
  parcelRow: (farmId: string, parcelId: string, row: number) =>
    [...materialKeys.farm(farmId), 'parcel-row', parcelId, row] as const,
  batches: (farmId: FarmScope, filters: BatchFilters) =>
    [...materialKeys.farm(farmId), 'batches', filters] as const,
  disposals: (farmId: FarmScope) => [...materialKeys.farm(farmId), 'disposals'] as const,
  /** Outside the farm key: the write's refresh of the farm must not re-run the closing modal's dry run. */
  importDryRun: (farmId: string) => [...materialKeys.all, 'import', farmId] as const,
};

export const materialsApi = {
  catalog: (farmId: string, signal?: AbortSignal) =>
    apiAllPages('/materials/catalog', catalogMaterialSchema, { farmId }, signal),
  /** The rows as the backend sends them. */
  stock: (farmId: FarmScope, signal?: AbortSignal) =>
    apiAllPages('/materials/stock', stockRowSchema, farmScopeQuery(farmId), signal),
  stockRows: readStock,
  /** «Sahədə işlək» records (AN-87, inferred path). */
  field: (farmId: FarmScope, signal?: AbortSignal) =>
    apiAllPages('/materials/field', fieldRowSchema, farmScopeQuery(farmId), signal),
  /** The field records of one kvartal (AN-182, inferred path). */
  parcelField: (parcelId: string, signal?: AbortSignal) =>
    apiAllPages(
      `/parcels/${encodeURIComponent(parcelId)}/field-records`,
      parcelFieldRecordSchema,
      {},
      signal,
    ),
  /** The row share of the kvartal's field records (AN-189, inferred path). */
  parcelRow: (parcelId: string, row: number, signal?: AbortSignal) =>
    apiAllPages(
      `/parcels/${encodeURIComponent(parcelId)}/rows/${String(row)}/materials`,
      parcelRowMaterialSchema,
      {},
      signal,
    ),
  /**
   * A field record back to stock; null = all of it. An orphan from Materiallar (AN-87), any record from the kvartal
   * detail with `source` (AN-182, inferred).
   */
  fieldReturn: (id: string, quantityMilli: number | null, extra: FieldMoveExtra = {}) =>
    apiRequest(`/materials/field/${encodeURIComponent(id)}/return`, fieldMoveSchema, {
      method: 'POST',
      body: { quantityMilli, ...extra },
    }),
  /** A field record into «Yararsız» with a Ziyan row (AN-87; from the kvartal AN-182, inferred path). */
  fieldWriteOff: (id: string, quantityMilli: number | null, extra: FieldMoveExtra = {}) =>
    apiRequest(`/materials/field/${encodeURIComponent(id)}/write-off`, fieldMoveSchema, {
      method: 'POST',
      body: { quantityMilli, ...extra },
    }),
  /** Card and strip figures (AN-78, inferred path; pending BR-56): a failed read leaves «—». */
  summary: (farmId: FarmScope, signal?: AbortSignal) =>
    apiRequest('/materials/stock-summary', stockSummarySchema, {
      query: farmScopeQuery(farmId),
      ...signalOption(signal),
    }),
  batches: (farmId: FarmScope, filters: BatchFilters, signal?: AbortSignal) =>
    apiAllPages('/materials/batches', materialBatchSchema, batchQuery(farmId, filters), signal),
  disposals: (farmId: FarmScope, signal?: AbortSignal) =>
    apiAllPages('/stock-disposals', disposalSchema, farmScopeQuery(farmId), signal),
  previewPurchase: (body: PurchasePreviewRequest, signal?: AbortSignal) =>
    apiRequest('/purchases/preview', purchasePreviewSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  createPurchase: (body: CreatePurchaseRequest) =>
    apiRequest('/purchases', purchaseSchema, { method: 'POST', body }),
  /**
   * The opening stock import (BW8h3): `dryRun` checks every row and writes nothing; else all or nothing (owner Q160 b),
   * one batch per new row, the rows an opening batch already carries skipped.
   */
  importOpeningStock: (body: StockImportRequest, signal?: AbortSignal) =>
    apiRequest('/imports/opening-stock', stockImportResultSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  /** Late prices: no money moves, only maya (PMt:43). */
  overridePrices: (body: PriceOverrideRequest) =>
    apiRequest('/price-overrides', priceOverrideResultSchema, { method: 'POST', body }),
  /** Difference per line against the live stock (AN-85, inferred path). */
  previewStocktake: (body: StocktakePreviewRequest, signal?: AbortSignal) =>
    apiRequest('/stocktakes/preview', stocktakePreviewSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  /** Moves no money; a shortage is a Ziyan source (PMt:45). A `clientUuid` sent again returns the stocktake it recorded. */
  createStocktake: (body: StocktakeRequest) =>
    apiRequest('/stocktakes', stocktakeSchema, { method: 'POST', body }),
  /** FIFO split, value and debt (AN-86, inferred path). */
  previewTransfer: (body: TransferPreviewRequest, signal?: AbortSignal) =>
    apiRequest('/stock-transfers/preview', transferPreviewSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  /** Stock moves between farms; no cash, an inter-farm debt for the value (R-34). */
  createTransfer: (body: CreateTransferRequest) =>
    apiRequest('/stock-transfers', transferSchema, { method: 'POST', body }),
};
