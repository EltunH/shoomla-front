import { apiAllPages, apiRequest, signalOption } from '@/shared/api';
import {
  catalogMaterialSchema,
  disposalSchema,
  fieldMoveSchema,
  fieldRowSchema,
  machineMirrorSchema,
  materialBatchSchema,
  priceOverrideResultSchema,
  purchasePreviewSchema,
  purchaseSchema,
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
  TransferPreviewRequest,
} from '../types';

/** Farm of the request; null = «Bütün bağlar»: no `farmId`, the org total of the user's farms (AN-92). */
type FarmScope = string | null;

const farmQuery = (farmId: FarmScope): Record<string, string> => (farmId ? { farmId } : {});

function batchQuery(farmId: FarmScope, filters: BatchFilters): Record<string, string> {
  const query = farmQuery(farmId);
  if (filters.materialId) query.materialId = filters.materialId;
  if (filters.unpriced) query.unpriced = 'true';
  if (filters.state) query.state = filters.state;
  return query;
}

export const materialKeys = {
  all: ['materials'] as const,
  farm: (farmId: FarmScope) => [...materialKeys.all, farmId] as const,
  catalog: (farmId: string) => [...materialKeys.farm(farmId), 'catalog'] as const,
  stock: (farmId: FarmScope) => [...materialKeys.farm(farmId), 'stock'] as const,
  summary: (farmId: FarmScope) => [...materialKeys.farm(farmId), 'summary'] as const,
  field: (farmId: FarmScope) => [...materialKeys.farm(farmId), 'field'] as const,
  batches: (farmId: FarmScope, filters: BatchFilters) =>
    [...materialKeys.farm(farmId), 'batches', filters] as const,
  disposals: (farmId: FarmScope) => [...materialKeys.farm(farmId), 'disposals'] as const,
  machines: (farmId: FarmScope) => [...materialKeys.farm(farmId), 'machines'] as const,
};

export const materialsApi = {
  catalog: (farmId: string, signal?: AbortSignal) =>
    apiAllPages('/materials/catalog', catalogMaterialSchema, { farmId }, signal),
  stock: (farmId: FarmScope, signal?: AbortSignal) =>
    apiAllPages('/materials/stock', stockRowSchema, farmQuery(farmId), signal),
  /** «Sahədə işlək» records (AN-87, inferred path). */
  field: (farmId: FarmScope, signal?: AbortSignal) =>
    apiAllPages('/materials/field', fieldRowSchema, farmQuery(farmId), signal),
  /** An orphan field record back to stock (AN-87, inferred path); null = all of it. */
  fieldReturn: (id: string, quantityMilli: number | null) =>
    apiRequest(`/materials/field/${encodeURIComponent(id)}/return`, fieldMoveSchema, {
      method: 'POST',
      body: { quantityMilli },
    }),
  /** An orphan field record into «Yararsız» with a Ziyan row (AN-87, inferred path). */
  fieldWriteOff: (id: string, quantityMilli: number | null) =>
    apiRequest(`/materials/field/${encodeURIComponent(id)}/write-off`, fieldMoveSchema, {
      method: 'POST',
      body: { quantityMilli },
    }),
  /** Card and strip figures (AN-78, inferred path). */
  summary: (farmId: FarmScope, signal?: AbortSignal) =>
    apiRequest('/materials/stock-summary', stockSummarySchema, {
      query: farmQuery(farmId),
      ...signalOption(signal),
    }),
  batches: (farmId: FarmScope, filters: BatchFilters, signal?: AbortSignal) =>
    apiAllPages('/materials/batches', materialBatchSchema, batchQuery(farmId, filters), signal),
  disposals: (farmId: FarmScope, signal?: AbortSignal) =>
    apiAllPages('/stock-disposals', disposalSchema, farmQuery(farmId), signal),
  /** The machinery register rows of the mirror (AN-176, inferred path). */
  machines: (farmId: FarmScope, signal?: AbortSignal) =>
    apiAllPages('/machines', machineMirrorSchema, farmQuery(farmId), signal),
  previewPurchase: (body: PurchasePreviewRequest, signal?: AbortSignal) =>
    apiRequest('/purchases/preview', purchasePreviewSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  createPurchase: (body: CreatePurchaseRequest) =>
    apiRequest('/purchases', purchaseSchema, { method: 'POST', body }),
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
