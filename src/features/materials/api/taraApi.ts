import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiAllPages, apiRequest } from '@/shared/api';
import { materialKeys } from './materialsApi';

type FarmScope = string | null;

/** `GET /v1/tara/types?farmId` (AN-90, inferred): the farm's types with the backend totals «bağda / kənarda». */
export const taraTypeSchema = z.object({
  id: z.string(),
  farmId: z.string(),
  farmName: z.string(),
  name: z.string(),
  unit: z.string(),
  /** Qepik per unit; null without a price or for a role without money (R-63, owner Q88 a). */
  price: z.number().int().nullable(),
  note: z.string(),
  lifeYears: z.number(),
  active: z.boolean(),
  inFarmMilli: z.number().int(),
  outMilli: z.number().int(),
  /** A receipt names it: it cannot be deleted (P:11493). */
  hasReceipts: z.boolean(),
});
export type TaraTypeRow = z.infer<typeof taraTypeSchema>;

/** `GET /v1/tara/summary?farmId` (AN-90, inferred): balance locations with a non-zero figure (P:11513). */
const taraSummarySchema = z.object({ locationCount: z.number().int() });

const farmQuery = (farmId: FarmScope): Record<string, string> => (farmId ? { farmId } : {});

export const taraKeys = {
  types: (farmId: FarmScope) => [...materialKeys.farm(farmId), 'tara', 'types'] as const,
  summary: (farmId: FarmScope) => [...materialKeys.farm(farmId), 'tara', 'summary'] as const,
};

export const taraApi = {
  types: (farmId: FarmScope, signal?: AbortSignal) =>
    apiAllPages('/tara/types', taraTypeSchema, farmQuery(farmId), signal),
  summary: (farmId: FarmScope, signal?: AbortSignal) =>
    apiRequest('/tara/summary', taraSummarySchema, {
      query: farmQuery(farmId),
      ...(signal ? { signal } : {}),
    }),
  setActive: (id: string, active: boolean) =>
    apiRequest(`/tara/types/${encodeURIComponent(id)}`, taraTypeSchema, {
      method: 'PATCH',
      body: { active },
    }),
};

export function useTaraTypesQuery(farmId: FarmScope) {
  return useQuery({
    queryKey: taraKeys.types(farmId),
    queryFn: ({ signal }) => taraApi.types(farmId, signal),
  });
}

export function useTaraSummaryQuery(farmId: FarmScope) {
  return useQuery({
    queryKey: taraKeys.summary(farmId),
    queryFn: ({ signal }) => taraApi.summary(farmId, signal),
  });
}

/** «Aktiv» / «Deaktiv» (P:11489-11491); re-reads every tara list of the materials cache. */
export function useSetTaraTypeActive() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => taraApi.setActive(id, active),
    onSettled: () => queryClient.invalidateQueries({ queryKey: materialKeys.all }),
  });
}
