import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isApiError } from '@/shared/api';
import type { CreatePurchaseRequest } from '../types';
import { materialKeys, materialsApi } from './materialsApi';

/**
 * A purchase adds a batch: stock, summary and batches of the farm and of the «Bütün bağlar» total change, and so does
 * the field-work batch picker (its key is under the farm's materials key). Also after a 409 (the kassa moved).
 */
export function useCreatePurchaseMutation(farmId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Omit<CreatePurchaseRequest, 'farmId'>) =>
      materialsApi.createPurchase({ ...body, farmId }),
    onSettled: (_data, error) =>
      !error || (isApiError(error) && error.status === 409)
        ? Promise.all([
            queryClient.invalidateQueries({ queryKey: materialKeys.farm(farmId) }),
            queryClient.invalidateQueries({ queryKey: materialKeys.farm(null) }),
          ])
        : undefined,
  });
}
