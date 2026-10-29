import { queryOptions, useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { apiRequest } from '@/shared/api';

// GET /v1/farm-settings (3.16, per farm). The terminology names are (inferred) from the columns terminology_l2 /
// terminology_l3 and must be checked against openapi.json; `lockDate` is exact (R-52, S16:164).
export const farmSettingsSchema = z.object({
  terminologyL2: z.string().nullable(),
  terminologyL3: z.string().nullable(),
  /** Period lock (R-52): this day and every earlier one is closed for writes; null = no lock. */
  lockDate: z.string().nullish(),
});

export const farmSettingsKeys = {
  all: ['farm-settings'] as const,
  detail: (farmId: string) => [...farmSettingsKeys.all, farmId] as const,
};

/** Query options of one farm's settings, for `useQuery` / `useQueries` (several farms, e.g. the finance lock chip). */
export const farmSettingsQuery = (farmId: string) =>
  queryOptions({
    queryKey: farmSettingsKeys.detail(farmId),
    queryFn: ({ signal }) =>
      apiRequest('/farm-settings', farmSettingsSchema, { query: { farmId }, signal }),
  });

export function useFarmSettingsQuery(farmId: string | null) {
  return useQuery({ ...farmSettingsQuery(farmId ?? ''), enabled: farmId !== null });
}
