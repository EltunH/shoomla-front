import { useMutation, useQueryClient } from '@tanstack/react-query';
import { plantingKeys } from '@/features/plantings';
import { isApiError } from '@/shared/api';
import type { AttendanceRequest, CompleteRequest, CreatePlanRequest, WorkEntry } from '../types';
import { fieldWorkApi, fieldWorkKeys } from './fieldWorkApi';

// A field-work write changes the journal and, through harvests, the plantings maya: refresh this farm's journal and
// every plantings query of the farm.
function useInvalidateFarm(farmId: string) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: fieldWorkKeys.farm(farmId) }),
      queryClient.invalidateQueries({ queryKey: plantingKeys.farm(farmId) }),
    ]);
}

// Also after a 409: the line is no longer pending, so the journal on screen is out of date.
const refreshAfter =
  (invalidate: () => Promise<unknown>) => (_data: unknown, error: Error | null) =>
    !error || (isApiError(error) && error.status === 409) ? invalidate() : undefined;

export function useCreatePlanMutation(farmId: string) {
  const invalidate = useInvalidateFarm(farmId);
  return useMutation({
    mutationFn: (body: CreatePlanRequest) => fieldWorkApi.createPlan(body),
    onSuccess: invalidate,
  });
}

export function useCompleteMutation(farmId: string) {
  const invalidate = useInvalidateFarm(farmId);
  return useMutation({
    mutationFn: ({ entry, body }: { entry: WorkEntry; body: Omit<CompleteRequest, 'farmId'> }) =>
      fieldWorkApi.complete(entry.id, { ...body, farmId }),
    onSettled: refreshAfter(invalidate),
  });
}

export function useCancelMutation(farmId: string) {
  const invalidate = useInvalidateFarm(farmId);
  return useMutation({
    mutationFn: ({ entry, reason }: { entry: WorkEntry; reason: string }) =>
      fieldWorkApi.cancel(entry.id, farmId, reason),
    onSettled: refreshAfter(invalidate),
  });
}

/** An attendance write changes only the day records and the monthly sheet. */
function useInvalidateAttendance(farmId: string) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      (['attendance-days', 'attendance-report'] as const).map((name) =>
        queryClient.invalidateQueries({ queryKey: [...fieldWorkKeys.farm(farmId), name] }),
      ),
    );
}

export function useSaveAttendanceMutation(farmId: string) {
  const invalidate = useInvalidateAttendance(farmId);
  return useMutation({
    mutationFn: ({ day, body }: { day: string; body: Omit<AttendanceRequest, 'farmId'> }) =>
      fieldWorkApi.saveAttendanceDay(day, { ...body, farmId }),
    onSettled: refreshAfter(invalidate),
  });
}

export function useApproveAttendanceMutation(farmId: string) {
  const invalidate = useInvalidateAttendance(farmId);
  return useMutation({
    mutationFn: (day: string) => fieldWorkApi.approveAttendanceDay(day, farmId),
    onSettled: refreshAfter(invalidate),
  });
}
