import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { apiRequest } from '@/shared/api';

// GET /v1/farm-settings (3.16, per farm). Only the terminology fields are read here; names are (inferred) from
// the columns terminology_l2 / terminology_l3 and must be checked against openapi.json.
export const farmSettingsSchema = z.object({
  terminologyL2: z.string().nullable(),
  terminologyL3: z.string().nullable(),
});

export const farmSettingsKeys = {
  all: ['farm-settings'] as const,
  detail: (farmId: string) => [...farmSettingsKeys.all, farmId] as const,
};

export function useFarmSettingsQuery(farmId: string | null) {
  return useQuery({
    queryKey: farmSettingsKeys.detail(farmId ?? ''),
    queryFn: ({ signal }) =>
      apiRequest('/farm-settings', farmSettingsSchema, { query: { farmId }, signal }),
    enabled: farmId !== null,
  });
}
