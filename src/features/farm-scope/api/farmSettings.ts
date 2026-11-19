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

export const payPeriodSchema = z.enum(['WEEKLY', 'BIWEEKLY', 'MONTHLY']);

/**
 * The «Tənzimləmələr» values (S3 RS4a / RS4b). NOT IN BACKEND YET (AN-269): GET answers each as the backend reads it
 * (stored, else the default) plus `defaults` for the placeholders; (inferred) names, `fuelTolPct` from 3.10-registry.md:153.
 */
const settingValuesSchema = z.object({
  defaultStartPoint: z.string(),
  defaultRowSpacingCm: z.number().int(),
  dosePct: z.number().int(),
  normPct: z.number().int(),
  leaseWarnDays: z.number().int(),
  taraWarnDays: z.number().int(),
  fuelTolPct: z.number(),
  lotWarnDays: z.number().int(),
  belowNormWindowDays: z.number().int(),
  payPeriod: payPeriodSchema,
  payDay: z.number().int(),
});

export const farmSettingsFullSchema = farmSettingsSchema.extend({
  ...settingValuesSchema.shape,
  updatedAt: z.string(),
  defaults: settingValuesSchema,
  /** Written once by the Sahib (AN-109, AN-273); null = not set yet. */
  salaryStart: z.object({ month: z.string(), setByName: z.string(), setAt: z.string() }).nullable(),
});
export type FarmSettingsFull = z.infer<typeof farmSettingsFullSchema>;
/** A PATCH body: the changed fields, null = back to the default (owner Q337 a). */
export type FarmSettingsPatch = Partial<{
  [key in keyof z.infer<typeof settingValuesSchema> | 'terminologyL2' | 'terminologyL3']:
    FarmSettingsFull[key] | null;
}>;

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
  full: (farmId: string) => [...farmSettingsKeys.all, 'full', farmId] as const,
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

/** Every setting of one orchard (the «Tənzimləmələr» tab). */
export function useFarmSettingsFullQuery(farmId: string | null) {
  return useQuery({
    queryKey: farmSettingsKeys.full(farmId ?? ''),
    queryFn: ({ signal }) =>
      apiRequest('/farm-settings', farmSettingsFullSchema, {
        query: { farmId: farmId ?? '' },
        signal,
      }),
    enabled: farmId !== null,
  });
}

/**
 * `PATCH /v1/farm-settings` (3.16-cross-cutting.md:58, AN-270). A setting feeds figures all over the app (terms, the
 * complete dialog's limits, the lease banner, tara warnings, lot defaults, wage due dates), each derived by the
 * backend: every cached read is refetched after a save or a 409.
 */
export function useUpdateFarmSettingsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      farmId,
      updatedAt,
      patch,
    }: {
      farmId: string;
      updatedAt: string;
      patch: FarmSettingsPatch;
    }) =>
      apiRequest('/farm-settings', farmSettingsFullSchema, {
        method: 'PATCH',
        body: { farmId, updatedAt, ...patch },
      }),
    onSettled: (_data, error) =>
      !error || (isApiError(error) && error.status === 409)
        ? queryClient.invalidateQueries()
        : undefined,
  });
}

/**
 * `PUT /v1/farm-settings/salary-start` (NOT IN BACKEND YET, AN-273): the Sahib writes an orchard's start month once
 * (409 when it has one, 422 after the current month, owner Q342 a); the salary months follow it, so every read is
 * refetched, also after a 409.
 */
export function useSetSalaryStartMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { farmId: string; month: string }) =>
      apiRequest('/farm-settings/salary-start', farmSettingsFullSchema, { method: 'PUT', body }),
    onSettled: (_data, error) =>
      !error || (isApiError(error) && error.status === 409)
        ? queryClient.invalidateQueries()
        : undefined,
  });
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
