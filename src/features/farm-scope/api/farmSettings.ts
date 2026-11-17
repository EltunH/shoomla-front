import {
  skipToken,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { z } from 'zod';
import { apiRequest, isApiError } from '@/shared/api';

// GET /v1/farm-settings (3.16, per farm). Terminology names are (inferred) from the columns terminology_l2 /
// terminology_l3 and must be checked against openapi.json; `lockDate` is the R-52 period lock (S16:165, ISO day, null
// = no lock); `updatedAt` is the concurrency token the lock PUT sends back (3.0.4, S16:166). It is optional here:
// the schema also feeds the lock chip and the terminology, which must not fail if the real answer lacks it (not
// confirmed against openapi.json); the lock modal then cannot save.
export const farmSettingsSchema = z.object({
  terminologyL2: z.string().nullable(),
  terminologyL3: z.string().nullable(),
  lockDate: z.string().nullish(),
  updatedAt: z.string().nullish(),
  /**
   * NOT IN BACKEND YET (docs/API_NEEDS.md AN-23): kvartal wizard defaults `cfg_row_space` / `cfg_start_point`
   * (Registry → Tənzimləmələr). (inferred) names; null = the prototype base default.
   */
  defaultRowSpacingCm: z.number().int().nullish(),
  defaultStartPoint: z.string().nullish(),
});

/** Work the lock would freeze unfinished (S16:169, R52-Q4): a warning only, never a block. */
export const lockOpenItemsSchema = z.object({
  pendingWorkRows: z.number().int(),
  pendingAttendanceDays: z.number().int(),
  unpricedBatches: z.number().int(),
});

/** `PUT /v1/farm-settings/lock-date` answer: every changed farm, in farm id order, with its open items (R52-Q4). */
const lockDateResultSchema = z.object({
  farms: z.array(farmSettingsSchema.extend({ farmId: z.string(), openItems: lockOpenItemsSchema })),
});

/**
 * Pre-save dry run of the open items over the picked farms, totals by the server (P:15913-15919). NOT IN BACKEND YET:
 * AN-107, mocked in MSW.
 */
const lockPreviewSchema = z.object({ openItems: lockOpenItemsSchema });

export type LockOpenItems = z.infer<typeof lockOpenItemsSchema>;

/** One farm per entry, each with its own token (R52-Q1: `alsoFarms[{farmId, updatedAt}]`, fail-closed). */
export type LockDateRequest = {
  farmId: string;
  lockDate: string | null;
  updatedAt: string;
  reason?: string;
  alsoFarms?: { farmId: string; updatedAt: string }[];
};

export const farmSettingsKeys = {
  all: ['farm-settings'] as const,
  detail: (farmId: string) => [...farmSettingsKeys.all, farmId] as const,
  lockPreview: (farmIds: readonly string[], lockDate: string) =>
    [...farmSettingsKeys.all, 'lock-preview', farmIds, lockDate] as const,
};

const settingsQuery = (farmId: string) => ({
  queryKey: farmSettingsKeys.detail(farmId),
  queryFn: ({ signal }: { signal: AbortSignal }) =>
    apiRequest('/farm-settings', farmSettingsSchema, { query: { farmId }, signal }),
});

export function useFarmSettingsQuery(farmId: string | null) {
  return useQuery({ ...settingsQuery(farmId ?? ''), enabled: farmId !== null });
}

type FarmSettings = z.infer<typeof farmSettingsSchema>;
type SettingsResult = { data?: FarmSettings | undefined; isError: boolean };

/** Undefined while a farm is loading, null when a read failed (no lock state may be claimed), else the dates. */
const combineLockDates = (results: SettingsResult[]) => {
  if (results.some((result) => result.isError)) return null;
  if (results.some((result) => !result.data)) return undefined;
  return results.map((result) => result.data?.lockDate ?? null);
};

/** Lock dates of several farms (the «Bütün bağlar» lock chip). */
export function useFarmLockDates(farmIds: readonly string[]) {
  return useQueries({ queries: farmIds.map(settingsQuery), combine: combineLockDates });
}

/**
 * Settings of several farms in the given order (the lock modal); undefined while one is loading, null when a read
 * failed: no lock state may be claimed then.
 */
export function useFarmSettingsList(farmIds: readonly string[]) {
  return useQueries({
    queries: farmIds.map(settingsQuery),
    combine: (results) => {
      if (results.some((result) => result.isError)) return null;
      return results.every((result) => result.data)
        ? results.map((result) => result.data as FarmSettings)
        : undefined;
    },
  });
}

/** Open items the lock would leave in the closed period; null = nothing to ask (no new day, or no right to save). */
export function useLockPreviewQuery(farmIds: readonly string[], lockDate: string | null) {
  return useQuery({
    queryKey: farmSettingsKeys.lockPreview(farmIds, lockDate ?? ''),
    queryFn: lockDate
      ? ({ signal }) =>
          apiRequest('/farm-settings/lock-date/preview', lockPreviewSchema, {
            method: 'POST',
            body: { farmIds, lockDate },
            signal,
          })
      : skipToken,
    // The open items of the whole data set: every open of the dialog reads them anew, never a cached answer from
    // before a stock import or a purchase (gate IM G-4).
    gcTime: 0,
  });
}

/**
 * Sets, moves or clears the period lock (Sahib only, S16:166). The lock chip and every form re-read the dates after a
 * save, and after a 409 (another Sahib moved it meanwhile: the modal shows the live dates).
 */
export function useSetLockDateMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: LockDateRequest) =>
      apiRequest('/farm-settings/lock-date', lockDateResultSchema, { method: 'PUT', body }),
    onSettled: (_data, error) =>
      !error || (isApiError(error) && error.status === 409)
        ? queryClient.invalidateQueries({ queryKey: farmSettingsKeys.all })
        : undefined,
  });
}
