import {
  skipToken,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { z } from 'zod';
import {
  apiRequest,
  farmScopeQuery,
  isApiError,
  type ApiBody,
  type ApiSchemas,
} from '@/shared/api';

// `GET /v1/farm-settings` answers `FarmSettingsResponseDTO` (api/openapi.json at 82533ed, BW8d1). The settings the
// backend does not store yet are mock extras (owner Q494 a), each optional here and absent on the real backend: the
// level names (BR-06; absent = the base name), the kvartal wizard defaults (BR-07, AN-23; absent = the wizard's own
// base), the tara / lot / below-norm days and the placeholders' `defaults` (AN-269), and who wrote the salary start
// month and when (AN-273; absent = «—», owner Q518 a).
type SettingsDto = ApiSchemas['FarmSettingsResponseDTO'];

/** The level names (BR-06) and the kvartal wizard defaults (BR-07, AN-23): NOT IN BACKEND, mock extras. */
type TermExtras = {
  terminologyL2?: string | null;
  terminologyL3?: string | null;
  defaultRowSpacingCm?: number | null;
  defaultStartPoint?: string | null;
};
const termExtras = {
  terminologyL2: z.string().nullish(),
  terminologyL3: z.string().nullish(),
  defaultRowSpacingCm: z.number().int().nullish(),
  defaultStartPoint: z.string().nullish(),
};

const lockNoticeSchema: z.ZodType<ApiSchemas['LockNoticeDTO']> = z.object({
  byUserId: z.string(),
  byName: z.string(),
  at: z.string(),
  oldDate: z.string().nullable(),
  newDate: z.string(),
});
export type LockNotice = z.infer<typeof lockNoticeSchema>;

/**
 * What the lock chip, the terms, the kvartal wizard and the lock modal read of the settings: the R-52 lock day (null =
 * no lock), the token a lock PUT sends back (3.0.4) and the Sahib's notice of a delegate's forward move (Z-20 b; null
 * to every other role). The complete dialog's dose header reads `dosePct` (audit FW-21); absent = no header.
 */
export const farmSettingsSchema: z.ZodType<
  Pick<SettingsDto, 'lockDate' | 'updatedAt' | 'lockNotice'> &
    Partial<Pick<SettingsDto, 'dosePct'>> &
    TermExtras
> = z.object({
  lockDate: z.string().nullable(),
  updatedAt: z.string(),
  lockNotice: lockNoticeSchema.nullable(),
  dosePct: z.number().int().optional(),
  ...termExtras,
});

export const payPeriodSchema = z.enum(['WEEKLY', 'BIWEEKLY', 'MONTHLY']);

/** The «Tənzimləmələr» extras the backend does not store (AN-269, AN-273): mock only, absent = «—». */
type FullExtras = TermExtras & {
  taraWarnDays?: number | null;
  lotWarnDays?: number | null;
  belowNormWindowDays?: number | null;
  /** The placeholders: each setting's value when nobody wrote it (AN-269, AN-290). */
  defaults?: {
    defaultRowSpacingCm?: number;
    dosePct?: number;
    normPct?: number;
    leaseWarnDays?: number;
    taraWarnDays?: number;
  } | null;
  salaryStartSetByName?: string | null;
  salaryStartSetAt?: string | null;
};

/** Every setting of one orchard (the «Tənzimləmələr» tab, the PATCH and salary start answers). */
export const farmSettingsFullSchema: z.ZodType<SettingsDto & FullExtras> = z.object({
  farmId: z.string(),
  timezone: z.string(),
  normPct: z.number().int(),
  dosePct: z.number().int(),
  // A whole number 0..100 (owner Q517 a).
  fuelTolPct: z.number().int(),
  leaseWarnDays: z.number().int(),
  lockDate: z.string().nullable(),
  salaryStartMonth: z.string().nullable(),
  wagePayPeriod: payPeriodSchema,
  wagePayWeekday: z.number().int(),
  updatedAt: z.string(),
  lockNotice: lockNoticeSchema.nullable(),
  ...termExtras,
  taraWarnDays: z.number().int().nullish(),
  lotWarnDays: z.number().int().nullish(),
  belowNormWindowDays: z.number().int().nullish(),
  defaults: z
    .object({
      defaultRowSpacingCm: z.number().int(),
      dosePct: z.number().int(),
      normPct: z.number().int(),
      leaseWarnDays: z.number().int(),
      taraWarnDays: z.number().int(),
    })
    .partial()
    .nullish(),
  salaryStartSetByName: z.string().nullish(),
  salaryStartSetAt: z.string().nullish(),
});
export type FarmSettingsFull = z.infer<typeof farmSettingsFullSchema>;

type SettingsPatchBody = ApiBody<'/v1/farm-settings', 'patch'>;

/**
 * The settings the backend does not store (BR-06, BR-07, AN-269): NOT IN BACKEND, each sent alone in its row's PATCH
 * (owner Q515 a, drift entries `pending`); the mock keeps them, null = the base name / the default there (Q337 a).
 */
type PendingSettings = Partial<{
  terminologyL2: string | null;
  terminologyL3: string | null;
  defaultStartPoint: string | null;
  defaultRowSpacingCm: number | null;
  taraWarnDays: number | null;
  lotWarnDays: number | null;
  belowNormWindowDays: number | null;
}>;

/**
 * The changed fields of one row (owner Q338): an `UpdateFarmSettingsRequestDTO` setting, never null (no reset on the
 * backend, owner Q516 a), or one pending setting.
 */
export type FarmSettingsPatch = Omit<SettingsPatchBody, 'farmId' | 'updatedAt'> & PendingSettings;

/**
 * Work the lock would freeze unfinished (S16:169, R52-Q4; openapi `OpenItemsDTO`): a warning only, never a block. A count
 * the caller's role does not read is null (a delegate, Z-20 b).
 */
export const lockOpenItemsSchema: z.ZodType<ApiSchemas['OpenItemsDTO']> = z.object({
  pendingWorkRows: z.number().int().nullable(),
  pendingAttendanceDays: z.number().int().nullable(),
  unpricedBatches: z.number().int().nullable(),
  unbookedSalaryMonths: z.number().int().nullable(),
});

/**
 * `PUT /v1/farm-settings/lock-date` answer (`LockDateResponseDTO`): every changed farm, in farm id order, with its open
 * items (R52-Q4); the app reads its lock day and token only.
 */
const lockDateResultSchema: z.ZodType<{
  farms: Pick<
    ApiSchemas['LockDateFarmResponseDTO'],
    'farmId' | 'lockDate' | 'updatedAt' | 'openItems'
  >[];
}> = z.object({
  farms: z.array(
    z.object({
      farmId: z.string(),
      lockDate: z.string().nullable(),
      updatedAt: z.string(),
      openItems: lockOpenItemsSchema,
    }),
  ),
});

/**
 * Pre-save dry run of the open items over the picked farms, totals by the server (P:16122-16127). NOT IN BACKEND YET:
 * AN-107, BR-08 (drift entry `pending`, owner Q494 a), mocked in MSW with the `OpenItemsDTO` shape.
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

/** A delegate's forward move (openapi `ForwardLockDateRequestDTO`): never null, no reason. */
export type ForwardLockDateRequest = ApiBody<'/v1/farm-settings/lock-date/forward', 'put'>;
type SeeLockNoticeRequest = ApiBody<'/v1/farm-settings/lock-notice', 'put'>;

export const farmSettingsKeys = {
  all: ['farm-settings'] as const,
  detail: (farmId: string) => [...farmSettingsKeys.all, farmId] as const,
  full: (farmId: string) => [...farmSettingsKeys.all, 'full', farmId] as const,
  lockPreview: (farmIds: readonly string[], lockDate: string) =>
    [...farmSettingsKeys.all, 'lock-preview', farmIds, lockDate] as const,
  initialInvestment: (farmId: string | null) =>
    [...farmSettingsKeys.all, 'initial-investment', farmId] as const,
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
 * `PATCH /v1/farm-settings` (`UpdateFarmSettingsRequestDTO`; the owner only). A setting feeds figures all over the app
 * (terms, the complete dialog's limits, the lease banner, tara warnings, lot defaults, wage due dates), each derived by
 * the backend: every cached read is refetched after a save or a 409. Saves run one at a time and each sends the
 * newest token the cache holds (the answer of the save before it is written there), so a second row saved before the
 * first answer lands is no false 409 (BG1b G-36). TanStack holds `mutateAsync` until the promise `onSettled` returns
 * ends, so only the farm's own settings (the terms, the rows, the token after a 409) are awaited; every other read
 * refreshes on its own (gate AM G-5, as NT G-3).
 */
export function useUpdateFarmSettingsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    scope: { id: 'farm-settings' },
    mutationFn: ({
      farmId,
      updatedAt,
      patch,
    }: {
      farmId: string;
      updatedAt: string;
      patch: FarmSettingsPatch;
    }) => {
      const latest = queryClient.getQueryData<FarmSettingsFull>(
        farmSettingsKeys.full(farmId),
      )?.updatedAt;
      const body: SettingsPatchBody & PendingSettings = {
        farmId,
        updatedAt: latest ?? updatedAt,
        ...patch,
      };
      return apiRequest('/farm-settings', farmSettingsFullSchema, { method: 'PATCH', body });
    },
    onSuccess: (data, { farmId }) => queryClient.setQueryData(farmSettingsKeys.full(farmId), data),
    onSettled: (_data, error, { farmId }) => {
      if (error && !(isApiError(error) && error.status === 409)) return undefined;
      void queryClient.invalidateQueries();
      // The fetches the full refresh started, not second ones (`cancelRefetch: false` joins them).
      return Promise.all(
        [farmSettingsKeys.detail(farmId), farmSettingsKeys.full(farmId)].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }, { cancelRefetch: false }),
        ),
      );
    },
  });
}

/**
 * `PUT /v1/farm-settings/salary-start` (`SetSalaryStartRequestDTO`): the Sahib writes an orchard's start month once
 * (the same month again 200; another 409 DUPLICATE; after the current month or more than 36 before it 422 with
 * `details {min, max}`, owner Q342 a); the salary months follow it, so every read is refetched, also after a 409.
 */
export function useSetSalaryStartMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ApiBody<'/v1/farm-settings/salary-start', 'put'>) =>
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

/**
 * A delegate moves the lock forward (Z-20 b, `PUT /v1/farm-settings/lock-date/forward`): the dates are re-read after a
 * save, a 409 and a 403 R-52-forward (the Sahib moved it meanwhile); a 403 without a rule means the grant is gone, so
 * every read (the signed-in user too) is re-read and the modal turns read-only.
 */
export function useForwardLockDateMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ForwardLockDateRequest) =>
      apiRequest('/farm-settings/lock-date/forward', lockDateResultSchema, { method: 'PUT', body }),
    onSettled: (_data, error) => {
      if (!error || (isApiError(error) && (error.status === 409 || error.rule === 'R-52-forward')))
        return queryClient.invalidateQueries({ queryKey: farmSettingsKeys.all });
      if (isApiError(error) && error.status === 403) return queryClient.invalidateQueries();
      return undefined;
    },
  });
}

/**
 * The Sahib's «Gördüm» on a delegate's forward move (Z-20 b, `PUT /v1/farm-settings/lock-notice`): cleared only while
 * `at` is the notice read; a 409 (a newer move since) re-reads the settings so the newer notice shows.
 */
export function useSeeLockNoticeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: SeeLockNoticeRequest) =>
      apiRequest('/farm-settings/lock-notice', farmSettingsSchema, { method: 'PUT', body }),
    onSettled: (_data, error) =>
      !error || (isApiError(error) && error.status === 409)
        ? queryClient.invalidateQueries({ queryKey: farmSettingsKeys.all })
        : undefined,
  });
}

/**
 * «İlkin sərmayə» (`InitialInvestmentResponseDTO`, BW8d5; AN-113): one farm's figure in qəpik with the farm settings
 * token, or for «Bütün bağlar» (`farmId=all`) the sum with no token (not editable). `amount` null = never written.
 */
const initialInvestmentSchema: z.ZodType<ApiSchemas['InitialInvestmentResponseDTO']> = z.object({
  farmId: z.string().nullable(),
  amount: z.number().int().nullable(),
  updatedAt: z.string().nullable(),
});

/** Finance READ only (a role without it gets 403): read only where the Sərmayə cards show. */
export function useInitialInvestmentQuery(farmId: string | null) {
  return useQuery({
    queryKey: farmSettingsKeys.initialInvestment(farmId),
    queryFn: ({ signal }) =>
      apiRequest('/farm-settings/initial-investment', initialInvestmentSchema, {
        query: farmScopeQuery(farmId),
        signal,
      }),
  });
}

/**
 * `PUT /v1/farm-settings/initial-investment` (the owner only): an unchanged amount is left alone; a changed one needs the
 * settings token (409 STALE_UPDATE) and moves it, so every settings read and the Sərmayə summary are read again after a
 * save or a 409.
 */
export function useSetInitialInvestmentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ApiBody<'/v1/farm-settings/initial-investment', 'put'>) =>
      apiRequest('/farm-settings/initial-investment', initialInvestmentSchema, {
        method: 'PUT',
        body,
      }),
    onSettled: (_data, error) =>
      !error || (isApiError(error) && error.status === 409)
        ? queryClient.invalidateQueries()
        : undefined,
  });
}
