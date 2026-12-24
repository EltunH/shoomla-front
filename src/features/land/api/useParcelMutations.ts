import { useMutation, useQueryClient } from '@tanstack/react-query';
import type {
  CreateParcelRequest,
  Parcel,
  ParcelTenure,
  TenureFields,
  TrellisWriteRequest,
  UpdateParcelRequest,
} from '../types';
import { materialKeys } from '@/features/materials';
import { landApi, landKeys } from './landApi';

// Any parcel write changes the list, the detail and the orchard rollup: refresh everything of this farm.
function useInvalidateFarmLand(farmId: string) {
  const queryClient = useQueryClient();
  return () => {
    // A parcel is written under its own orchard, so no «Bütün bağlar» detail is on screen: its cached answers are
    // dropped, not refreshed, or the next visit would draw the old parcel while it reads (gate G-2).
    queryClient.removeQueries({ queryKey: landKeys.orgParcels() });
    return Promise.all([
      queryClient.invalidateQueries({ queryKey: landKeys.farm(farmId) }),
      queryClient.invalidateQueries({ queryKey: landKeys.org() }),
      // A kvartal write adds or moves field material and its places («Sahədə işlək», AN-128, AN-87).
      queryClient.invalidateQueries({ queryKey: materialKeys.all }),
    ]);
  };
}

export function useCreateParcelMutation(farmId: string) {
  const invalidate = useInvalidateFarmLand(farmId);
  return useMutation({
    mutationFn: (body: CreateParcelRequest) => landApi.create(body),
    onSuccess: invalidate,
  });
}

/** Wizard step 4 of a created kvartal (owner Q526 a): its field material, so the materials reads refresh after it. */
export function useWriteTrellisMutation(farmId: string) {
  const invalidate = useInvalidateFarmLand(farmId);
  return useMutation({
    mutationFn: ({ parcelId, body }: { parcelId: string; body: TrellisWriteRequest }) =>
      landApi.writeTrellis(parcelId, body),
    onSettled: invalidate,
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
    // Also after a failure: a 409 STALE_UPDATE means what is on screen is out of date. A confirmed impact clips or
    // deletes plantings, so their cache goes too (`plantingKeys.farm`, spelled out: plantings imports land). TanStack
    // holds `mutateAsync` until the returned promise ends, so only the parcel's own detail (and its tenure, under it) is
    // awaited: the wizard opens again on fresh tokens. The rest refreshes on its own (gate NT G-3: the full plantings
    // read held the wizard's answer for seconds).
    onSettled: (_data, _error, { parcel }) => {
      void invalidate();
      void queryClient.invalidateQueries({ queryKey: ['plantings', farmId] });
      // The fetch the farm refresh started, not a second one (`cancelRefetch: false` joins it).
      return queryClient.invalidateQueries(
        { queryKey: landKeys.parcel(parcel.farmId, parcel.id) },
        { cancelRefetch: false },
      );
    },
  });
}

export function useDeleteParcelMutation(farmId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (parcelId: string) => landApi.remove(farmId, parcelId),
    // The kvartal's own detail is still open here: its reads stop and only go stale, or each would ask for the deleted
    // id and get a 404. Everything else of the farm refreshes as after any parcel write.
    onSuccess: async (_answer, parcelId) => {
      const isDeleted = ({ queryKey }: { queryKey: readonly unknown[] }) =>
        queryKey.includes(parcelId);
      await queryClient.cancelQueries({ predicate: isDeleted });
      queryClient.removeQueries({ queryKey: landKeys.orgParcels() });
      await Promise.all([
        queryClient.invalidateQueries({ predicate: isDeleted, refetchType: 'none' }),
        ...[landKeys.farm(farmId), landKeys.org(), materialKeys.all].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey, predicate: (query) => !isDeleted(query) }),
        ),
      ]);
    },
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
