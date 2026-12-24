import {
  keepPreviousData,
  skipToken,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { financeKeys } from '@/features/finance';
import { apiRequest, signalOption } from '@/shared/api';
import {
  fuelCountPreviewSchema,
  fuelMoveSchema,
  fuelPurchasePreviewSchema,
  fuelTankSavedSchema,
  type CreateFuelCountBody,
  type CreateFuelIssueBody,
  type CreateFuelReturnBody,
  type FuelCountPreviewBody,
  type CreateFuelPurchaseBody,
  type CreateFuelTankBody,
  type FuelPurchasePreviewBody,
  type UpdateFuelTankBody,
} from '../fuelSchemas';
import { fuelKeys } from './fuelApi';
import { machineryKeys } from './machineryApi';

// The «Yanacaq» writes (TX7), loaded with the lazy fuel tab only: backend `fuel-tank.controller.ts:59-91`,
// `fuel-move.controller.ts:74-86`. Each answer starts the reads it moves without waiting (gate NT G-3).

/** «Yeni çən / depo»: `POST /v1/fuel-tanks`. */
export function useCreateFuelTankMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateFuelTankBody) =>
      apiRequest('/fuel-tanks', fuelTankSavedSchema, { method: 'POST', body }),
    onSettled: (_tank, _error, { farmId }) => {
      void queryClient.invalidateQueries({ queryKey: machineryKeys.farm(farmId) });
    },
  });
}

/** «Çəni redaktə et»: `PATCH /v1/fuel-tanks/{id}` with the changed keys; a 409 reads the tanks again too. */
export function useUpdateFuelTankMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateFuelTankBody }) =>
      apiRequest(`/fuel-tanks/${encodeURIComponent(id)}`, fuelTankSavedSchema, {
        method: 'PATCH',
        body,
      }),
    onSettled: (_tank, _error, { body }) => {
      void queryClient.invalidateQueries({ queryKey: fuelKeys.tanks(body.farmId) });
    },
  });
}

/** The tank delete: `DELETE /v1/fuel-tanks/{id}?farmId&reason` (the Sahib, soft). */
export function useDeleteFuelTankMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, farmId, reason }: { id: string; farmId: string; reason: string }) =>
      apiRequest(`/fuel-tanks/${encodeURIComponent(id)}`, fuelTankSavedSchema, {
        method: 'DELETE',
        query: { farmId, reason },
      }),
    onSettled: (_tank, _error, { farmId }) => {
      void queryClient.invalidateQueries({ queryKey: machineryKeys.farm(farmId) });
    },
  });
}

/** «Yanacaq alışı»: `POST /v1/fuel-moves/purchases`; the tank, the journal and the farm's money move. */
export function useFuelPurchaseMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateFuelPurchaseBody) =>
      apiRequest('/fuel-moves/purchases', fuelMoveSchema, { method: 'POST', body }),
    onSettled: (_move, _error, { farmId }) => {
      void queryClient.invalidateQueries({ queryKey: machineryKeys.farm(farmId) });
      void queryClient.invalidateQueries({ queryKey: financeKeys.all });
    },
  });
}

/**
 * «Verilmə» / «Sayım» / «Qayıdış» (TX8): `POST /v1/fuel-moves/{issues|counts|returns}`. The farm's fuel reads move, and the
 * finance ones: an issue is a cost of the crop, a shortfall a loss.
 */
function useFuelMoveMutation<B extends { farmId: string }>(path: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: B) =>
      apiRequest(`/fuel-moves/${path}`, fuelMoveSchema, { method: 'POST', body }),
    onSettled: (_move, _error, { farmId }) => {
      void queryClient.invalidateQueries({ queryKey: machineryKeys.farm(farmId) });
      void queryClient.invalidateQueries({ queryKey: financeKeys.all });
    },
  });
}

export const useFuelIssueMutation = () => useFuelMoveMutation<CreateFuelIssueBody>('issues');
export const useFuelCountMutation = () => useFuelMoveMutation<CreateFuelCountBody>('counts');
export const useFuelReturnMutation = () => useFuelMoveMutation<CreateFuelReturnBody>('returns');

/** AN-376 / BR-147 (mock only): the count's «Fərq»; null body = nothing to ask. */
export function useFuelCountPreviewQuery(body: FuelCountPreviewBody | null) {
  return useQuery({
    queryKey: [...machineryKeys.farm(body?.farmId ?? ''), 'fuel', 'count-preview', body],
    queryFn: body
      ? ({ signal }) =>
          apiRequest('/fuel-moves/counts/preview', fuelCountPreviewSchema, {
            method: 'POST',
            body,
            ...signalOption(signal),
          })
      : skipToken,
    placeholderData: keepPreviousData,
    retry: false,
  });
}

/** The purchase's «CƏM», cash box and overdraft (BR-146); null body = nothing to ask. */
export function useFuelPurchasePreviewQuery(body: FuelPurchasePreviewBody | null) {
  return useQuery({
    queryKey: [...machineryKeys.farm(body?.farmId ?? ''), 'fuel', 'purchase-preview', body],
    queryFn: body
      ? ({ signal }) =>
          apiRequest('/fuel-moves/purchases/preview', fuelPurchasePreviewSchema, {
            method: 'POST',
            body,
            ...signalOption(signal),
          })
      : skipToken,
    placeholderData: keepPreviousData,
    retry: false,
  });
}
