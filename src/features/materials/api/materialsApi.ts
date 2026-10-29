import { apiAllPages, apiRequest, signalOption } from '@/shared/api';
import {
  disposalSchema,
  materialBatchSchema,
  purchasePreviewSchema,
  purchaseSchema,
  stockRowSchema,
  stockSummarySchema,
} from '../schemas';
import type { BatchFilters, CreatePurchaseRequest, PurchaseRequest } from '../types';

function batchQuery(farmId: string, filters: BatchFilters): Record<string, string> {
  const query: Record<string, string> = { farmId };
  if (filters.materialId) query.materialId = filters.materialId;
  if (filters.unpriced) query.unpriced = 'true';
  if (filters.state) query.state = filters.state;
  return query;
}

export const materialKeys = {
  all: ['materials'] as const,
  farm: (farmId: string) => [...materialKeys.all, farmId] as const,
  stock: (farmId: string) => [...materialKeys.farm(farmId), 'stock'] as const,
  summary: (farmId: string) => [...materialKeys.farm(farmId), 'summary'] as const,
  batches: (farmId: string, filters: BatchFilters) =>
    [...materialKeys.farm(farmId), 'batches', filters] as const,
  disposals: (farmId: string) => [...materialKeys.farm(farmId), 'disposals'] as const,
};

export const materialsApi = {
  stock: (farmId: string, signal?: AbortSignal) =>
    apiAllPages('/materials/stock', stockRowSchema, { farmId }, signal),
  /** Card and strip figures (AN-78, inferred path). */
  summary: (farmId: string, signal?: AbortSignal) =>
    apiRequest('/materials/stock-summary', stockSummarySchema, {
      query: { farmId },
      ...signalOption(signal),
    }),
  batches: (farmId: string, filters: BatchFilters, signal?: AbortSignal) =>
    apiAllPages('/materials/batches', materialBatchSchema, batchQuery(farmId, filters), signal),
  disposals: (farmId: string, signal?: AbortSignal) =>
    apiAllPages('/stock-disposals', disposalSchema, { farmId }, signal),
  previewPurchase: (body: PurchaseRequest, signal?: AbortSignal) =>
    apiRequest('/purchases/preview', purchasePreviewSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  createPurchase: (body: CreatePurchaseRequest) =>
    apiRequest('/purchases', purchaseSchema, { method: 'POST', body }),
};
