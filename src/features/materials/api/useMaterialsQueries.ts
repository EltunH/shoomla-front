import { keepPreviousData, skipToken, useQuery } from '@tanstack/react-query';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { materialName, unitShort, unitStoredText } from '@/features/registry';
import type {
  BatchFilters,
  PurchasePreviewRequest,
  StockRow,
  StocktakePreviewRequest,
  TransferPreviewRequest,
} from '../types';
import { materialKeys, materialsApi, type JoinedStockLine } from './materialsApi';

// `farmId` null = «Bütün bağlar»: the org-wide answers (owner Q47 b, AN-92), view only.

/**
 * Active catalogue materials of the farm: the purchase drawer's options; a base material by its label (owner Q449 a,
 * BW8b5), following a language switch through `select`.
 */
/**
 * `enabled: false` keeps a reader that may not need the names from asking (the field-work joins, BW8g1); `withInactive`
 * keeps the switched-off ones, which past work still names.
 */
export function useCatalogQuery(farmId: string, enabled = true, withInactive = false) {
  const { t } = useTranslation();
  const select = useCallback(
    (rows: Awaited<ReturnType<typeof materialsApi.catalog>>) =>
      rows
        .filter((row) => withInactive || row.active)
        .map((row) => ({ ...row, name: materialName(row, t) })),
    [t, withInactive],
  );
  return useQuery({
    queryKey: materialKeys.catalog(farmId),
    queryFn: ({ signal }) => materialsApi.catalog(farmId, signal),
    select,
    enabled,
  });
}

/**
 * The stock rows for the readers (BW8h1): a base material by its label, the unit by its short, following a language
 * switch through `select`; under «Bütün bağlar» each row names its farm.
 * `enabled: false` keeps a closed picker from reading (null is «Bütün bağlar», not «nothing»).
 */
export function useStockQuery(farmId: string | null, enabled = true) {
  const { t } = useTranslation();
  const select = useCallback(
    (rows: JoinedStockLine[]): StockRow[] =>
      rows.map(({ name, unitRow, farmName, ...row }) => ({
        ...row,
        materialName: materialName({ systemKey: row.systemKey, name }, t),
        unit: unitRow ? unitShort(unitRow, t) : '',
        storedUnit: unitRow ? unitStoredText(unitRow) : '',
        farmName: farmId ? null : farmName,
      })),
    [t, farmId],
  );
  return useQuery({
    queryKey: materialKeys.stock(farmId),
    queryFn: ({ signal }) => materialsApi.stockRows(farmId, signal),
    select,
    enabled,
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

export function useFieldQuery(farmId: string | null) {
  return useQuery({
    queryKey: materialKeys.field(farmId),
    queryFn: ({ signal }) => materialsApi.field(farmId, signal),
  });
}

export function useDisposalsQuery(farmId: string | null) {
  return useQuery({
    queryKey: materialKeys.disposals(farmId),
    queryFn: ({ signal }) => materialsApi.disposals(farmId, signal),
  });
}

/** «Xərc», kassa line and overdraft of the purchase drawer from the backend (AN-81); null body = nothing to ask. */
export function usePurchasePreviewQuery(body: PurchasePreviewRequest | null) {
  return useQuery({
    queryKey: [...materialKeys.farm(body?.farmId ?? ''), 'purchase-preview', body],
    queryFn: body ? ({ signal }) => materialsApi.previewPurchase(body, signal) : skipToken,
    placeholderData: keepPreviousData,
    // Always stale: the kassa balance also moves outside this module (wages, transfers), so a reopened drawer asks again.
    staleTime: 0,
  });
}

/** Difference text of the stocktake modal from the backend (AN-85); null body = nothing typed to compare. */
export function useStocktakePreviewQuery(body: StocktakePreviewRequest | null) {
  return useQuery({
    queryKey: [...materialKeys.farm(body?.farmId ?? ''), 'stocktake-preview', body],
    queryFn: body ? ({ signal }) => materialsApi.previewStocktake(body, signal) : skipToken,
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
}

/** Split, value and debt of the transfer modal from the backend (AN-86); null body = no valid quantity typed. */
export function useTransferPreviewQuery(body: TransferPreviewRequest | null) {
  return useQuery({
    queryKey: [...materialKeys.farm(body?.fromFarmId ?? ''), 'transfer-preview', body],
    queryFn: body ? ({ signal }) => materialsApi.previewTransfer(body, signal) : skipToken,
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
}
