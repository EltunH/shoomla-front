import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/shared/api';
import { machineCardSchema, machineServiceSchema, type CreateMachineServiceBody } from '../schemas';
import { machineryKeys } from './machineryApi';

// The card's TX5 writes, apart from machineryApi.ts / useMachineryMutations.ts: those sit in the shared finance chunk
// (the ExpenseDrawer imports the add form), these load with the lazy service and delete dialogs only.

/**
 * «Baxım yaz»: `POST /v1/machines/{id}/services` (M-6); the card takes a newest line's target, so the card, the «Baxım»
 * tab and the list's due flag are read again without waiting.
 */
export function useServiceMachineMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ machineId, body }: { machineId: string; body: CreateMachineServiceBody }) =>
      apiRequest(`/machines/${encodeURIComponent(machineId)}/services`, machineServiceSchema, {
        method: 'POST',
        body,
      }),
    onSettled: (_line, _error, { body }) => {
      void queryClient.invalidateQueries({ queryKey: machineryKeys.farm(body.farmId) });
    },
  });
}

/**
 * «Texnikanı sil»: `DELETE /v1/machines/{id}?farmId&reason` (M-5, the Sahib only, soft; answers the card as it was);
 * the list, the counts and the register lose the card.
 */
export function useDeleteMachineMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      machineId,
      farmId,
      reason,
    }: {
      machineId: string;
      farmId: string;
      reason: string;
    }) =>
      apiRequest(`/machines/${encodeURIComponent(machineId)}`, machineCardSchema, {
        method: 'DELETE',
        query: { farmId, reason },
      }),
    onSettled: (_card, _error, { farmId }) => {
      void queryClient.invalidateQueries({ queryKey: machineryKeys.farm(farmId) });
    },
  });
}
