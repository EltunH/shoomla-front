import { useMutation, useQueryClient } from '@tanstack/react-query';
import type {
  CreateLossRequest,
  CreatePlantingRequest,
  Planting,
  UpdatePlantingRequest,
} from '../types';
import { plantingKeys, plantingsApi } from './plantingsApi';

// A planting write changes the list, the card and the land screens that show varieties: refresh this farm's data.
function useInvalidateFarmPlantings(farmId: string) {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: plantingKeys.farm(farmId) });
}

export function useCreatePlantingMutation(farmId: string) {
  const invalidate = useInvalidateFarmPlantings(farmId);
  return useMutation({
    mutationFn: (body: Omit<CreatePlantingRequest, 'farmId'>) =>
      plantingsApi.create({ ...body, farmId }),
    onSuccess: invalidate,
  });
}

export function useUpdatePlantingMutation(farmId: string) {
  const invalidate = useInvalidateFarmPlantings(farmId);
  return useMutation({
    mutationFn: ({
      planting,
      body,
    }: {
      planting: Planting;
      body: Omit<UpdatePlantingRequest, 'farmId' | 'updatedAt'>;
    }) => plantingsApi.update(planting.id, { ...body, farmId, updatedAt: planting.updatedAt }),
    // Also after a failure: a 409 STALE_UPDATE means what is on screen is out of date.
    onSettled: invalidate,
  });
}

export function useAddLossMutation(farmId: string) {
  const invalidate = useInvalidateFarmPlantings(farmId);
  return useMutation({
    mutationFn: ({
      plantingId,
      body,
    }: {
      plantingId: string;
      body: Omit<CreateLossRequest, 'farmId'>;
    }) => plantingsApi.addLoss(plantingId, { ...body, farmId }),
    onSuccess: invalidate,
  });
}
