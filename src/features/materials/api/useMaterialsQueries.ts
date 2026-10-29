import { keepPreviousData, skipToken, useQuery } from '@tanstack/react-query';
import type { BatchFilters, PurchaseRequest } from '../types';
import { materialKeys, materialsApi } from './materialsApi';

// `farmId` null = «Bütün bağlar»: the org-wide answers (owner Q47 b, AN-92), view only.

export function useStockQuery(farmId: string | null) {
  return useQuery({
    queryKey: materialKeys.stock(farmId),
    queryFn: ({ signal }) => materialsApi.stock(farmId, signal),
  });
}

export function useStockSummaryQuery(farmId: string | null) {
  return useQuery({
    queryKey: materialKeys.summary(farmId),
    queryFn: ({ signal }) => materialsApi.summary(farmId, signal),
  });
}

export function useBatchesQuery(farmId: string | null, filters: BatchFilters) {
  return useQuery({
    queryKey: materialKeys.batches(farmId, filters),
    queryFn: ({ signal }) => materialsApi.batches(farmId, filters, signal),
  });
}

export function useDisposalsQuery(farmId: string | null) {
  return useQuery({
    queryKey: materialKeys.disposals(farmId),
    queryFn: ({ signal }) => materialsApi.disposals(farmId, signal),
  });
}

/** «Xərc», kassa line and overdraft of the purchase drawer from the backend (AN-81); null body = nothing to ask. */
export function usePurchasePreviewQuery(body: PurchaseRequest | null) {
  return useQuery({
    queryKey: [...materialKeys.farm(body?.farmId ?? ''), 'purchase-preview', body],
    queryFn: body ? ({ signal }) => materialsApi.previewPurchase(body, signal) : skipToken,
    placeholderData: keepPreviousData,
    staleTime: Infinity,
  });
}
