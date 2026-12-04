import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { CreateMachineBody, CreateMachineTypeBody, UpdateMachineBody } from '../schemas';
import { machineryApi, machineryKeys } from './machineryApi';

/**
 * The machine writes (TX4). A card write changes the farm's list, counts, register and the opened card: every read of
 * the farm is refreshed without waiting (gate NT G-3); the caller closes and toasts from the `mutateAsync` promise.
 */
export function useCreateMachineMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateMachineBody) => machineryApi.create(body),
    onSettled: (_card, _error, body) => {
      void queryClient.invalidateQueries({ queryKey: machineryKeys.farm(body.farmId) });
    },
  });
}

export function useUpdateMachineMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ machineId, body }: { machineId: string; body: UpdateMachineBody }) =>
      machineryApi.update(machineId, body),
    onSettled: (_card, _error, { body }) => {
      void queryClient.invalidateQueries({ queryKey: machineryKeys.farm(body.farmId) });
    },
  });
}

/** A new type: the form selects it from the list, so the list is read again before the promise settles. */
export function useCreateMachineTypeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateMachineTypeBody) => machineryApi.createType(body),
    onSettled: (_type, _error, body) =>
      queryClient.invalidateQueries({ queryKey: machineryKeys.types(body.farmId) }),
  });
}
