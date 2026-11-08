import { keepPreviousData, skipToken, useQuery } from '@tanstack/react-query';
import type { CompletePreviewRequest, JournalFilters, PlanRequest } from '../types';
import { fieldWorkApi, fieldWorkKeys } from './fieldWorkApi';

export function useJournalQuery(farmId: string | null, filters: JournalFilters, enabled = true) {
  return useQuery({
    queryKey: fieldWorkKeys.journal(farmId, filters),
    queryFn: ({ signal }) => fieldWorkApi.journal(farmId, filters, signal),
    enabled,
    // Keep the table while a new filter loads instead of flashing a skeleton.
    placeholderData: keepPreviousData,
  });
}

export function useJournalTotalQuery(farmId: string | null) {
  return useQuery({
    queryKey: fieldWorkKeys.total(farmId),
    queryFn: ({ signal }) => fieldWorkApi.total(farmId, signal),
  });
}

export function useEntryQuery(farmId: string, entryId: string) {
  return useQuery({
    queryKey: fieldWorkKeys.entry(farmId, entryId),
    queryFn: ({ signal }) => fieldWorkApi.entry(farmId, entryId, signal),
  });
}

export function useTaskTypesQuery(farmId: string) {
  return useQuery({
    queryKey: fieldWorkKeys.catalogue(farmId, 'task-types'),
    queryFn: ({ signal }) => fieldWorkApi.taskTypes(farmId, signal),
  });
}

export function useWorkerCategoriesQuery(farmId: string) {
  return useQuery({
    queryKey: fieldWorkKeys.catalogue(farmId, 'worker-categories'),
    queryFn: ({ signal }) => fieldWorkApi.workerCategories(farmId, signal),
  });
}

export function useEmployeesQuery(farmId: string) {
  return useQuery({
    queryKey: fieldWorkKeys.catalogue(farmId, 'employees'),
    queryFn: ({ signal }) => fieldWorkApi.employees(farmId, signal),
  });
}

/** Batches the complete modal can spend from (F2 material lines); off for work without material. */
export function useStockBatchesQuery(farmId: string, enabled: boolean) {
  return useQuery({
    queryKey: fieldWorkKeys.stock(farmId),
    queryFn: ({ signal }) => fieldWorkApi.stockBatches(farmId, signal),
    enabled,
  });
}

/** The farm's machines and implements for the plan drawer (W5a, AN-62). */
export function useMachineOptionsQuery(farmId: string) {
  return useQuery({
    queryKey: fieldWorkKeys.machines(farmId),
    queryFn: ({ signal }) => fieldWorkApi.machineOptions(farmId, signal),
  });
}

/** Fuel tanks with their balance for the complete modal; off for a line without a machine (W5b, AN-62). */
export function useFuelTankOptionsQuery(farmId: string, enabled: boolean) {
  return useQuery({
    queryKey: fieldWorkKeys.fuelTanks(farmId),
    queryFn: ({ signal }) => fieldWorkApi.fuelTankOptions(farmId, signal),
    enabled,
  });
}

/** Lakes of the farm for the irrigation water fact (AN-69); off until a water form is on screen. */
export function useLakeOptionsQuery(farmId: string, enabled: boolean) {
  return useQuery({
    queryKey: fieldWorkKeys.lakes(farmId),
    queryFn: ({ signal }) => fieldWorkApi.lakeOptions(farmId, signal),
    enabled,
  });
}

/**
 * Live figures of the plan drawer (day wage, head count, per-parcel shares) from the backend (AN-52). `body` is null
 * while the form has nothing to compute; the previous answer stays on screen while the next one loads.
 */
export function usePlanPreviewQuery(body: PlanRequest | null) {
  return useQuery({
    queryKey: [...fieldWorkKeys.farm(body?.farmId ?? ''), 'plan-preview', body],
    queryFn: body ? ({ signal }) => fieldWorkApi.previewPlan(body, signal) : skipToken,
    placeholderData: keepPreviousData,
    staleTime: Infinity,
  });
}

/** Harvest total, norm, stock and dose checks of the complete modal from the backend (AN-57, AN-61). */
export function useCompletePreviewQuery(entryId: string, body: CompletePreviewRequest) {
  return useQuery({
    queryKey: [...fieldWorkKeys.farm(body.farmId), 'complete-preview', entryId, body],
    queryFn: ({ signal }) => fieldWorkApi.previewComplete(entryId, body, signal),
    placeholderData: keepPreviousData,
    staleTime: Infinity,
  });
}

/** N2 attendance days of the farm (null: every orchard in scope) in [from, to] (PF F-t). */
export function useAttendanceDaysQuery(
  farmId: string | null,
  from: string,
  to: string,
  enabled = true,
  status?: 'PENDING',
) {
  return useQuery({
    queryKey: [...fieldWorkKeys.attendanceDays(farmId, from, to), status ?? 'ALL'],
    queryFn: ({ signal }) => fieldWorkApi.attendanceDays(farmId, from, to, status, signal),
    enabled,
  });
}

/** Monthly attendance sheet, 3 cards (PF F-11); disabled for roles without the report read. */
export function useAttendanceReportQuery(farmId: string | null, month: string, enabled: boolean) {
  return useQuery({
    queryKey: fieldWorkKeys.attendanceReport(farmId, month),
    queryFn: ({ signal }) => fieldWorkApi.attendanceReport(farmId, month, signal),
    enabled,
    placeholderData: keepPreviousData,
  });
}
