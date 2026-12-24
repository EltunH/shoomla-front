import { useMutation, useQueryClient } from '@tanstack/react-query';
import { financeKeys } from '@/features/finance';
import { isApiError, queryRoots } from '@/shared/api';
import type {
  CreatePurchaseRequest,
  CreateTransferRequest,
  PriceOverrideRequest,
  StocktakeRequest,
} from '../types';
import { materialKeys, materialsApi, type FieldMoveExtra } from './materialsApi';

/**
 * Re-reads the farm's materials and the «Bütün bağlar» total after a write that succeeded, or failed with one of
 * `statuses` (the state it was refused for has changed).
 */
function useFarmRefresh(farmId: string) {
  const queryClient = useQueryClient();
  return (error: Error | null, ...statuses: number[]) =>
    !error || (isApiError(error) && statuses.includes(error.status))
      ? Promise.all([
          queryClient.invalidateQueries({ queryKey: materialKeys.farm(farmId) }),
          queryClient.invalidateQueries({ queryKey: materialKeys.farm(null) }),
        ])
      : undefined;
}

/**
 * A purchase adds a batch: stock, summary and batches of the farm and of the «Bütün bağlar» total change, and so does
 * the field-work batch picker (its key is under the farm's materials key). Also after a 409 (the kassa moved).
 */
export function useCreatePurchaseMutation(farmId: string) {
  const queryClient = useQueryClient();
  const refreshAfter = useFarmRefresh(farmId);
  return useMutation({
    mutationFn: (body: Omit<CreatePurchaseRequest, 'farmId'>) =>
      materialsApi.createPurchase({ ...body, farmId }),
    onSettled: (_data, error) =>
      Promise.all([
        refreshAfter(error, 409),
        // A cash or bank purchase is a kassa movement (FN-6): the kassa cards and the cashbook change too.
        !error && queryClient.invalidateQueries({ queryKey: financeKeys.all }),
      ]),
  });
}

/**
 * Late prices change the stock value, the unpriced counts and the batch prices of the farm and of the «Bütün bağlar»
 * total, and the finance reads (a used batch's price enters maya); also after a 409, 422 or 423 (a batch was priced,
 * voided or locked meanwhile).
 */
export function usePriceOverridesMutation(farmId: string) {
  const queryClient = useQueryClient();
  const refreshAfter = useFarmRefresh(farmId);
  return useMutation({
    mutationFn: (body: PriceOverrideRequest) => materialsApi.overridePrices(body),
    onSettled: (_data, error) =>
      Promise.all([
        refreshAfter(error, 409, 422, 423),
        !error && queryClient.invalidateQueries({ queryKey: financeKeys.all }),
      ]),
  });
}

/**
 * A stocktake moves stock (FIFO shortage, surplus to the oldest batch): the farm's reads and the «Bütün bağlar» total
 * change. Also after a 409 `STALE_UPDATE`: the stock moved since it was read, the modal needs the live figure; and after
 * a lost answer (5xx or none): the count may have been written, so «Sistemdə» is read again (gate BG5 G-10). A shortage
 * is a row of the Ziyan journal: the finance reads change too.
 */
export function useStocktakeMutation(farmId: string) {
  const queryClient = useQueryClient();
  const refreshAfter = useFarmRefresh(farmId);
  return useMutation({
    mutationFn: (body: Omit<StocktakeRequest, 'farmId'>) =>
      materialsApi.createStocktake({ ...body, farmId }),
    onSettled: (_data, error) => {
      const settled = error && (!isApiError(error) || error.status >= 500) ? null : error;
      return Promise.all([
        refreshAfter(settled, 409),
        !settled && queryClient.invalidateQueries({ queryKey: financeKeys.all }),
      ]);
    },
  });
}

/**
 * A transfer moves stock out of the sending farm and into the receiving one: both farms and the «Bütün bağlar» total
 * re-read; also after a 409 (the stock moved since the preview).
 */
export function useTransferMutation(fromFarmId: string) {
  const queryClient = useQueryClient();
  const refreshAfter = useFarmRefresh(fromFarmId);
  return useMutation({
    mutationFn: (body: Omit<CreateTransferRequest, 'fromFarmId'>) =>
      materialsApi.createTransfer({ ...body, fromFarmId }),
    onSettled: (_data, error, body) => {
      void refreshAfter(error, 409);
      if (error) return;
      void queryClient.invalidateQueries({ queryKey: materialKeys.farm(body.toFarmId) });
      // The inter-farm debt reads through the balances (AN-86, AN-102).
      void queryClient.invalidateQueries({ queryKey: financeKeys.all });
    },
  });
}

/**
 * «anbara qaytar» / «ziyan yaz» of a field record (AN-87 orphans, AN-182 from the kvartal, P:10247-10280): the stock,
 * the field group, the kvartal's records and the Ziyan journal re-read.
 */
export function useFieldMoveMutation(
  farmId: string,
  action: 'RETURN' | 'WRITE_OFF',
  extra: FieldMoveExtra = {},
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      quantityMilli,
      mode,
    }: {
      id: string;
      quantityMilli: number | null;
      mode?: FieldMoveExtra['mode'];
    }) =>
      action === 'RETURN'
        ? materialsApi.fieldReturn(id, quantityMilli, extra)
        : materialsApi.fieldWriteOff(id, quantityMilli, mode ? { ...extra, mode } : extra),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: materialKeys.farm(farmId) }),
        queryClient.invalidateQueries({ queryKey: materialKeys.farm(null) }),
        queryClient.invalidateQueries({ queryKey: financeKeys.all }),
        // The kvartal's «Tarixçə».
        queryClient.invalidateQueries({ queryKey: queryRoots.land }),
      ]),
  });
}

/**
 * The opening stock import write (`POST /v1/imports/opening-stock`, the template CSV): new batches change the farm's
 * stock, summary and batches and the «Bütün bağlar» total; no money moves (P:9558-9561). Also after a 422 (the rows
 * turned out to have errors: the data changed). The refresh is started, not awaited: the toast and the close follow the
 * write's answer (gate NT G-3, as NT-9); the modal re-reads its own dry run after a refusal.
 */
export function useImportStockMutation(farmId: string) {
  const refreshAfter = useFarmRefresh(farmId);
  return useMutation({
    mutationFn: (csv: string) => materialsApi.importOpeningStock({ farmId, csv, dryRun: false }),
    onSettled: (_data, error) => {
      void refreshAfter(error, 422);
    },
  });
}
