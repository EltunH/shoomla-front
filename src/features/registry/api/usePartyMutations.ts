import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { CreatePartyRequest, UpdatePartyRequest } from '../types';
import { partiesApi, partyKeys } from './partiesApi';

function useInvalidateParties(farmId: string) {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: partyKeys.lists(farmId) });
}

export function useCreatePartyMutation(farmId: string) {
  const invalidate = useInvalidateParties(farmId);
  return useMutation({
    mutationFn: (body: CreatePartyRequest) => partiesApi.create(body),
    onSuccess: invalidate,
  });
}

export function useUpdatePartyMutation(farmId: string) {
  const invalidate = useInvalidateParties(farmId);
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdatePartyRequest }) =>
      partiesApi.update(id, body),
    // Also after a failure: a 409 STALE_UPDATE means the list is out of date.
    onSettled: invalidate,
  });
}

export function useDeletePartyMutation(farmId: string) {
  const invalidate = useInvalidateParties(farmId);
  return useMutation({
    mutationFn: (id: string) => partiesApi.remove(id, farmId),
    onSuccess: invalidate,
  });
}
