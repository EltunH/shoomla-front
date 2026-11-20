import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { CreatePartyRequest, UpdatePartyRequest } from '../types';
import { ALL_FARMS_KEY, partiesApi, partyKeys, type PartyImportRequest } from './partiesApi';

function useInvalidateParties(farmId: string) {
  const queryClient = useQueryClient();
  // The orchard's lists and the merged «Bütün bağlar» lists that show the same party (gate G-11).
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: partyKeys.lists(farmId) }),
      queryClient.invalidateQueries({ queryKey: partyKeys.lists(ALL_FARMS_KEY) }),
    ]);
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

/** The import write (AN-198): the new parties join the orchard's lists. */
export function useImportPartiesMutation(farmId: string) {
  const invalidate = useInvalidateParties(farmId);
  return useMutation({
    mutationFn: (body: PartyImportRequest) => partiesApi.importParties(body),
    onSuccess: invalidate,
  });
}
