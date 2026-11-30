import { materialCategory, readUnits, type Unit } from '@/features/registry';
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
  machineMirrorSchema,
  materialBatchSchema,
  parcelFieldRecordSchema,
  parcelRowMaterialSchema,
  priceOverrideResultSchema,
  purchasePreviewSchema,
  purchaseSchema,
  stockImportDryRunSchema,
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
  MaterialCategory,
  StockLineDto,
  TransferPreviewRequest,
} from '../types';

/** Farm of the request; null = «Bütün bağlar»: no `farmId`, the org total of the user's farms (AN-92). */
type FarmScope = string | null;

/** The mapped opening stock import rows of one orchard (AN-200): each with its file line and its field cells. */
export type StockImportRequest = {
  farmId: string;
  rows: readonly Record<string, string | number>[];
};

/** The kvartal detail's move of any record (AN-182). */
export type FieldMoveExtra = { source?: 'PARCEL'; mode?: 'ZIYAN' | 'MAYA' };

function batchQuery(farmId: FarmScope, filters: BatchFilters): Record<string, string> {
  const query: Record<string, string> = farmScopeQuery(farmId);
  if (filters.materialId) query.materialId = filters.materialId;
  if (filters.unpriced) query.unpriced = 'true';
  return query;
}

/** A list the role may not read (403) joins as empty; any other failure fails the read. */
const emptyOn403 = (error: unknown): never[] => {
  if (isApiError(error) && error.status === 403) return [];
  throw error;
};

/** A stock row with its joins before the labels (`useStockQuery` names it in the UI language). */
export type JoinedStockLine = Omit<StockLineDto, 'category'> & {
  unitRow: Unit | null;
  category: MaterialCategory | null;
  /** The catalogue row's farm; null when the catalogue does not list the material. */
  farmId: string | null;
};

/**
 * The stock rows with their joins (BW8h1): the unit row by `unitId` from the organisation's units, the category (when
 * the line has none) and the farm from the farms' catalogue rows (AN-79, D-h4; `farmIds` = the farm, or every farm
 * under «Bütün bağlar»).
 */
async function readStock(
  farmId: FarmScope,
  farmIds: readonly string[],
  signal?: AbortSignal,
): Promise<JoinedStockLine[]> {
  const [rows, units, catalog] = await Promise.all([
    apiAllPages('/materials/stock', stockRowSchema, farmScopeQuery(farmId), signal),
    readUnits(signal).catch(emptyOn403),
    Promise.all(
      farmIds.map((id) =>
        apiAllPages('/materials/catalog', catalogMaterialSchema, { farmId: id }, signal),
      ),
    )
      .then((lists) => lists.flat())
      .catch(emptyOn403),
  ]);
  return rows.map((row) => {
    const material = catalog.find((item) => item.id === row.materialId);
    return {
      ...row,
      unitRow: units.find((unit) => unit.id === row.unitId) ?? null,
      // The line's own category first (BR-56, owner Q585 b), so a role without the catalogue read filters too.
      category: row.category ?? (material ? materialCategory(material) : null),
      farmId: material?.farmId ?? null,
    };
  });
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
  machines: (farmId: FarmScope) => [...materialKeys.farm(farmId), 'machines'] as const,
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
  /** The machinery register rows of the mirror (AN-176, inferred path). */
  machines: (farmId: FarmScope, signal?: AbortSignal) =>
    apiAllPages('/machines', machineMirrorSchema, farmScopeQuery(farmId), signal),
  previewPurchase: (body: PurchasePreviewRequest, signal?: AbortSignal) =>
    apiRequest('/purchases/preview', purchasePreviewSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  createPurchase: (body: CreatePurchaseRequest) =>
    apiRequest('/purchases', purchaseSchema, { method: 'POST', body }),
  /** AN-200: the backend checks every opening stock row and writes nothing. */
  importDryRun: (body: StockImportRequest, signal?: AbortSignal) =>
    apiRequest('/imports/stock', stockImportDryRunSchema, {
      method: 'POST',
      body: { ...body, dryRun: true },
      ...signalOption(signal),
    }),
  /** AN-200: all or nothing (owner Q160 b): one batch per new row, the rows imported before skipped. */
  importWrite: (body: StockImportRequest) =>
    apiRequest('/imports/stock', stockImportResultSchema, {
      method: 'POST',
      body: { ...body, dryRun: false },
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
  /** Moves no money; a shortage is a Ziyan source (PMt:45). */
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
