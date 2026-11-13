import { useMutation, useQueryClient } from '@tanstack/react-query';
import type {
  CreateParcelRequest,
  Parcel,
  ParcelTenure,
  TenureFields,
  UpdateParcelRequest,
} from '../types';
import { materialKeys } from '@/features/materials';
import { landApi, landKeys } from './landApi';

// Any parcel write changes the list, the detail and the orchard rollup: refresh everything of this farm.
function useInvalidateFarmLand(farmId: string) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: landKeys.farm(farmId) }),
      queryClient.invalidateQueries({ queryKey: landKeys.orgRollup() }),
      // A kvartal write adds or moves field material and its places («Sahədə işlək», AN-128, AN-87).
      queryClient.invalidateQueries({ queryKey: materialKeys.all }),
    ]);
}

export function useCreateParcelMutation(farmId: string) {
  const invalidate = useInvalidateFarmLand(farmId);
  return useMutation({
    mutationFn: (body: CreateParcelRequest) => landApi.create(body),
    onSuccess: invalidate,
  });
}

export function useUpdateParcelMutation(farmId: string) {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateFarmLand(farmId);
  return useMutation({
    mutationFn: ({
      parcel,
      body,
    }: {
      parcel: Parcel;
      body: Omit<UpdateParcelRequest, 'farmId' | 'updatedAt'>;
    }) => landApi.update(parcel.id, { ...body, farmId, updatedAt: parcel.updatedAt }),
    // Also after a failure: a 409 STALE_UPDATE means what is on screen is out of date. An impact answer clips or
    // moves plantings, so their cache goes too (`plantingKeys.farm`, spelled out: plantings imports land).
    onSettled: () =>
      Promise.all([
        invalidate(),
        queryClient.invalidateQueries({ queryKey: ['plantings', farmId] }),
      ]),
  });
}

export function useUpdateTenureMutation(farmId: string) {
  const invalidate = useInvalidateFarmLand(farmId);
  return useMutation({
    mutationFn: ({
      parcelId,
      current,
      fields,
    }: {
      parcelId: string;
      current: ParcelTenure;
      fields: TenureFields;
    }) => landApi.updateTenure(parcelId, { ...fields, farmId, updatedAt: current.updatedAt }),
    onSettled: invalidate,
  });
}
