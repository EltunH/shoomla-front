import { useMutation, useQueryClient } from '@tanstack/react-query';
import { financeKeys } from '@/features/finance';
import { landKeys } from '@/features/land';
import { materialKeys } from '@/features/materials';
import { plantingKeys } from '@/features/plantings';
import { isApiError } from '@/shared/api';
import type {
  AttendanceRequest,
  CompleteRequest,
  CreatePlanRequest,
  PhiResolutionRequest,
  WaterRequest,
  WorkEntry,
} from '../types';
import {
  ALL_FARMS_KEY,
  fieldWorkApi,
  fieldWorkKeys,
  type JournalImportRequest,
} from './fieldWorkApi';

// A field-work write changes the journal, through harvests the plantings maya and the Gəlir product balance, and
// through material use the warehouse (this farm and the «Bütün bağlar» total): refresh them all.
function useInvalidateFarm(farmId: string) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: fieldWorkKeys.farm(farmId) }),
      // The «Bütün bağlar» journal lists this orchard's lines too (FW-01).
      queryClient.invalidateQueries({ queryKey: fieldWorkKeys.farm(ALL_FARMS_KEY) }),
      queryClient.invalidateQueries({ queryKey: plantingKeys.farm(farmId) }),
      queryClient.invalidateQueries({ queryKey: materialKeys.farm(farmId) }),
      queryClient.invalidateQueries({ queryKey: materialKeys.farm(null) }),
      queryClient.invalidateQueries({ queryKey: financeKeys.all }),
      // The kvartal detail: «Tarixçə» lists the field work (AN-183), «Bu sezon su» sums the water (AN-181); the
      // «Bütün bağlar» detail reads the parcel under the organisation key.
      queryClient.invalidateQueries({ queryKey: landKeys.parcels(farmId) }),
      queryClient.invalidateQueries({ queryKey: landKeys.org() }),
      // A recommendation's state follows the lines made from it (AG6, BR-128): `agronomyKeys.all` (agronomy reads
      // field work, so the key is written here, not imported).
      queryClient.invalidateQueries({ queryKey: ['agronomy'] }),
      // Motor-hours and fuel move the machine and the tank, a fertigation its lake's figures (both features read field
      // work, so the keys are written here too).
      queryClient.invalidateQueries({ queryKey: ['machinery'] }),
      queryClient.invalidateQueries({ queryKey: ['irrigation'] }),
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

/**
 * The journal import (AN-201): new completed lines in the journal, its count and the kvartal «Tarixçə». The refresh is
 * started, not awaited: the toast and the close follow the write's answer (gate NT G-3, as NT-9).
 */
export function useImportJournalMutation(farmId: string) {
  const invalidate = useInvalidateFarm(farmId);
  return useMutation({
    mutationFn: (body: Omit<JournalImportRequest, 'farmId'>) =>
      fieldWorkApi.importWrite({ ...body, farmId }),
    onSuccess: () => {
      void invalidate();
    },
  });
}

export function useCompleteMutation(farmId: string) {
  const invalidate = useInvalidateFarm(farmId);
  return useMutation({
    mutationFn: ({
      entry,
      body,
    }: {
      entry: Pick<WorkEntry, 'id'>;
      body: Omit<CompleteRequest, 'farmId'>;
    }) => fieldWorkApi.complete(entry.id, { ...body, farmId }),
    onSettled: refreshAfter(invalidate),
  });
}

export function useCancelMutation(farmId: string) {
  const invalidate = useInvalidateFarm(farmId);
  return useMutation({
    mutationFn: ({ entry, reason }: { entry: Pick<WorkEntry, 'id'>; reason: string }) =>
      fieldWorkApi.cancel(entry.id, farmId, reason),
    onSettled: refreshAfter(invalidate),
  });
}

/** A write on one line (water fact, PHI resolution): the journal rows, the entry detail, the kvartal and «Suvarma». */
function useInvalidateLine(farmId: string) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      ...(['journal', 'entry'] as const).map((name) =>
        queryClient.invalidateQueries({ queryKey: [...fieldWorkKeys.farm(farmId), name] }),
      ),
      // The «Bütün bağlar» journal shows the line too (FW-01 G-2).
      queryClient.invalidateQueries({
        queryKey: [...fieldWorkKeys.farm(ALL_FARMS_KEY), 'journal'],
      }),
      // A water fact changes the kvartal's «Bu sezon su» (AN-181) of one orchard and of «Bütün bağlar».
      queryClient.invalidateQueries({ queryKey: landKeys.parcels(farmId) }),
      queryClient.invalidateQueries({ queryKey: landKeys.org() }),
      // The irrigation journal lists the line with its water.
      queryClient.invalidateQueries({ queryKey: ['irrigation'] }),
    ]);
}

/**
 * Write or correct the water fact of a completed irrigation line (AN-68). It changes that line (the journal rows and
 * the entry detail) and the kvartal's «Bu sezon su». Not the count (total), the catalogues or the plantings maya.
 */
export function useSaveWaterMutation(farmId: string) {
  const invalidate = useInvalidateLine(farmId);
  return useMutation({
    mutationFn: ({
      entry,
      body,
    }: {
      entry: Pick<WorkEntry, 'id'>;
      body: Omit<WaterRequest, 'farmId'>;
    }) => fieldWorkApi.saveWater(entry.id, { ...body, farmId }),
    onSettled: refreshAfter(invalidate),
  });
}

/**
 * The Sahib marks a PHI harvest lot handled (`reason`) or takes it back (no reason) (AN-73). Like the water fact it
 * changes only that line: the journal rows (chip, PHI filter) and the entry detail.
 */
export function usePhiResolutionMutation(farmId: string) {
  const invalidate = useInvalidateLine(farmId);
  return useMutation({
    mutationFn: ({
      entry,
      body,
    }: {
      entry: Pick<WorkEntry, 'id'>;
      body: Omit<PhiResolutionRequest, 'farmId'> | null;
    }) =>
      body
        ? fieldWorkApi.resolvePhi(entry.id, { ...body, farmId })
        : fieldWorkApi.reopenPhi(entry.id, farmId),
    onSettled: refreshAfter(invalidate),
  });
}

/**
 * An attendance write changes the day records, the monthly sheet, the plan's day-over check (gate FW-12 G-2) and the
 * days of the salary list (`attendanceDays`).
 */
function useInvalidateAttendance(farmId: string) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      // The «Bütün bağlar» tab reads this orchard's days too (FW-01b).
      ...[farmId, ALL_FARMS_KEY].flatMap((key) =>
        (['attendance-days', 'attendance-report', 'plan-preview'] as const).map((name) =>
          queryClient.invalidateQueries({ queryKey: [...fieldWorkKeys.farm(key), name] }),
        ),
      ),
      queryClient.invalidateQueries({ queryKey: financeKeys.all }),
    ]);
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
    mutationFn: ({ day, updatedAt }: { day: string; updatedAt: string }) =>
      fieldWorkApi.approveAttendanceDay(day, farmId, updatedAt),
    onSettled: refreshAfter(invalidate),
  });
}
