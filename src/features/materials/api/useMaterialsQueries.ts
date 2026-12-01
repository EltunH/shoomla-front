import { keepPreviousData, skipToken, useQuery } from '@tanstack/react-query';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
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
/** `enabled: false` keeps a reader that may not need the names from asking (the field-work joins, BW8g1). */
export function useCatalogQuery(farmId: string, enabled = true) {
  const { t } = useTranslation();
  const select = useCallback(
    (rows: Awaited<ReturnType<typeof materialsApi.catalog>>) =>
      rows.filter((row) => row.active).map((row) => ({ ...row, name: materialName(row, t) })),
    [t],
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
 * switch through `select`; under «Bütün bağlar» each row names its farm (the BR-05 extra, else the catalogue's farm).
 * `enabled: false` keeps a closed picker from reading (null is «Bütün bağlar», not «nothing»).
 */
export function useStockQuery(farmId: string | null, enabled = true) {
  const { t } = useTranslation();
  const { farms } = useCurrentUser();
  const select = useCallback(
    (rows: JoinedStockLine[]): StockRow[] =>
      rows.map(({ name, unitRow, farmName, farmId: ownFarm, ...row }) => ({
        ...row,
        materialName: materialName({ systemKey: row.systemKey, name }, t),
        unit: unitRow ? unitShort(unitRow, t) : '',
        storedUnit: unitRow ? unitStoredText(unitRow) : '',
        farmId: farmId ?? ownFarm,
        farmName: farmId
          ? null
          : (farmName ?? farms.find((farm) => farm.id === ownFarm)?.name ?? null),
      })),
    [t, farms, farmId],
  );
  return useQuery({
    queryKey: materialKeys.stock(farmId),
    queryFn: ({ signal }) =>
      materialsApi.stockRows(farmId, farmId ? [farmId] : farms.map((farm) => farm.id), signal),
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

/** The «Reyestrə güzgü» rows, read while a machine card is open (AN-176). */
export function useMachinesQuery(farmId: string | null, enabled = true) {
  return useQuery({
    queryKey: materialKeys.machines(farmId),
    queryFn: ({ signal }) => materialsApi.machines(farmId, signal),
    enabled,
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
    // No staleTime: the kassa balance also moves outside this module (wages, transfers), so a reopened drawer asks again.
  });
}

/** Difference text of the stocktake modal from the backend (AN-85); null body = nothing typed to compare. */
export function useStocktakePreviewQuery(body: StocktakePreviewRequest | null) {
  return useQuery({
    queryKey: [...materialKeys.farm(body?.farmId ?? ''), 'stocktake-preview', body],
    queryFn: body ? ({ signal }) => materialsApi.previewStocktake(body, signal) : skipToken,
    placeholderData: keepPreviousData,
  });
}

/** Split, value and debt of the transfer modal from the backend (AN-86); null body = no valid quantity typed. */
export function useTransferPreviewQuery(body: TransferPreviewRequest | null) {
  return useQuery({
    queryKey: [...materialKeys.farm(body?.fromFarmId ?? ''), 'transfer-preview', body],
    queryFn: body ? ({ signal }) => materialsApi.previewTransfer(body, signal) : skipToken,
    placeholderData: keepPreviousData,
  });
}
