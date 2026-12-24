import { keepPreviousData, skipToken, useQuery } from '@tanstack/react-query';
import type { TFunction } from 'i18next';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useAccess } from '@/features/farm-scope';
import { taskTypeName, unitShort, unitStoredText, type Unit } from '@/features/registry';
import { fieldWorkPermissions } from '../permissions';
import type {
  CompletePreviewRequest,
  JournalFilters,
  PlanRequest,
  TaskType,
  WorkEntry,
} from '../types';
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

/**
 * One line's detail (`WorkEntryDetailResponseDTO`: the crew lines, the harvest split, the materials and the fuel a
 * journal row does not carry, BW8g1). A journal row stands in while it loads, so the detail opens at once.
 */
export function useEntryQuery(farmId: string, entryId: string, row?: WorkEntry) {
  return useQuery({
    queryKey: fieldWorkKeys.entry(farmId, entryId),
    queryFn: ({ signal }) => fieldWorkApi.entry(farmId, entryId, signal),
    ...(row ? { placeholderData: row } : {}),
  });
}

/**
 * The orchard's task types with their units (BW8b4): the unit by id from the units list (a lookup), its stored text for
 * the rules and the lines (never a label: AU-fix) and its short label for the screens; a base row by its label (owner
 * Q449 a, the plantings' variety pattern). Both texts follow a language switch through `select`.
 */
export function useTaskTypesQuery(farmId: string) {
  const { t } = useTranslation();
  const select = useCallback(
    (rows: Awaited<ReturnType<typeof fieldWorkApi.taskTypes>>): TaskType[] =>
      rows.map(({ unitRow, ...row }) => ({
        ...row,
        name: taskTypeName(row, t),
        storedName: row.name,
        ...unitTexts(row.unitId, unitRow, t),
      })),
    [t],
  );
  return useQuery({
    queryKey: fieldWorkKeys.catalogue(farmId, 'task-types'),
    queryFn: ({ signal }) => fieldWorkApi.taskTypes(farmId, signal),
    select,
  });
}

/** A unit id's two texts; «—» for an id the units list does not hold (or a role that cannot read it). */
function unitTexts(unitId: string | null, unit: Unit | null, t: TFunction) {
  if (unitId === null) return { unit: null, unitLabel: null };
  if (!unit) return { unit: '—', unitLabel: '—' };
  return { unit: unitStoredText(unit), unitLabel: unitShort(unit, t) };
}

export function useWorkerCategoriesQuery(farmId: string) {
  return useQuery({
    queryKey: fieldWorkKeys.catalogue(farmId, 'worker-categories'),
    queryFn: ({ signal }) => fieldWorkApi.workerCategories(farmId, signal),
  });
}

/**
 * The orchard's employees (every picker of a person). A role without the read (the Agronomist, BR-14) asks nothing and
 * gets an empty list: its screens name people from their records (the cache is cleared at every sign-in).
 */
export function useEmployeesQuery(farmId: string) {
  const { readsStaff } = fieldWorkPermissions(useAccess());
  return useQuery({
    queryKey: fieldWorkKeys.catalogue(farmId, 'employees'),
    queryFn: ({ signal }) => (readsStaff ? fieldWorkApi.employees(farmId, signal) : []),
  });
}

/** Batches the complete modal can spend from (F2 material lines); off for work without material. */
export function useStockBatchesQuery(farmId: string, enabled: boolean) {
  return useQuery({
    queryKey: fieldWorkKeys.stock(farmId),
    queryFn: ({ signal }) => fieldWorkApi.stockBatches(farmId, signal),
    enabled,
    refetchOnMount: 'always',
  });
}

/** The farm's machines and implements for the plan drawer (W5a, AN-62). */
export function useMachineOptionsQuery(farmId: string, enabled = true) {
  return useQuery({
    queryKey: fieldWorkKeys.machines(farmId),
    queryFn: ({ signal }) => fieldWorkApi.machineOptions(farmId, signal),
    enabled,
  });
}

/** Fuel tanks with their balance for the complete modal; off for a line without a machine (W5b, AN-62). */
export function useFuelTankOptionsQuery(farmId: string, enabled: boolean) {
  return useQuery({
    queryKey: fieldWorkKeys.fuelTanks(farmId),
    queryFn: ({ signal }) => fieldWorkApi.fuelTankOptions(farmId, signal),
    enabled,
    refetchOnMount: 'always',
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
export function useCompletePreviewQuery(
  entryId: string,
  body: CompletePreviewRequest,
  /** Off while the row is being completed: the refresh after the save would ask for a finished row (409). */
  enabled = true,
) {
  return useQuery({
    enabled,
    queryKey: [...fieldWorkKeys.farm(body.farmId), 'complete-preview', entryId, body],
    queryFn: ({ signal }) => fieldWorkApi.previewComplete(entryId, body, signal),
    placeholderData: keepPreviousData,
    // The stock and the tank move without this screen: the same input asked again is a new question.
    staleTime: 0,
  });
}

/** N2 attendance days of the farm (null: every orchard in scope) in [from, to]; no range: every day (PF F-t). */
export function useAttendanceDaysQuery(
  farmId: string | null,
  from: string,
  to: string,
  enabled = true,
) {
  return useQuery({
    queryKey: fieldWorkKeys.attendanceDays(farmId, from, to),
    queryFn: ({ signal }) => fieldWorkApi.attendanceDays(farmId, from, to, signal),
    enabled,
  });
}

/** Monthly attendance sheet, 3 cards (PF F-11; every role of the module, owner FW-19 / Q121 a). */
export function useAttendanceReportQuery(farmId: string | null, month: string) {
  return useQuery({
    queryKey: fieldWorkKeys.attendanceReport(farmId, month),
    queryFn: ({ signal }) => fieldWorkApi.attendanceReport(farmId, month, signal),
    placeholderData: keepPreviousData,
  });
}
