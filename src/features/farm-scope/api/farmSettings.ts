import { useQueries, useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { apiRequest } from '@/shared/api';

// GET /v1/farm-settings (3.16, per farm). Terminology names are (inferred) from the columns terminology_l2 /
// terminology_l3 and must be checked against openapi.json; `lockDate` is the R-52 period lock (S16:165, ISO day, null
// = no lock).
export const farmSettingsSchema = z.object({
  terminologyL2: z.string().nullable(),
  terminologyL3: z.string().nullable(),
  lockDate: z.string().nullish(),
});

export const farmSettingsKeys = {
  all: ['farm-settings'] as const,
  detail: (farmId: string) => [...farmSettingsKeys.all, farmId] as const,
};

const settingsQuery = (farmId: string) => ({
  queryKey: farmSettingsKeys.detail(farmId),
  queryFn: ({ signal }: { signal: AbortSignal }) =>
    apiRequest('/farm-settings', farmSettingsSchema, { query: { farmId }, signal }),
});

export function useFarmSettingsQuery(farmId: string | null) {
  return useQuery({ ...settingsQuery(farmId ?? ''), enabled: farmId !== null });
}

type SettingsResult = { data?: z.infer<typeof farmSettingsSchema> | undefined; isError: boolean };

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
