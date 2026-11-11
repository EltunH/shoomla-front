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

const placeKind = z.enum(['FARM', 'PARTY']);
const batchSchema = z.object({
  date: z.string(),
  qtyMilli: z.number().int(),
  ageDays: z.number().int().nullable(),
});

/**
 * `GET /v1/tara/balances?farmId` (AN-90, inferred): «Balans — kimdə nə var» (P:11513-11574) as the backend builds it:
 * the sums, the places in order and per place the types with ages, the warning flag (`cfgTaraDays`) and the batches.
 */
const balanceSchema = z.object({
  /** The types with a figure, in the types table order: the type filter (P:11571). */
  types: z.array(z.object({ typeId: z.string(), name: z.string() })),
  inFarmMilli: z.number().int(),
  outsideMilli: z.number().int(),
  partyCount: z.number().int(),
  rows: z.array(
    z.object({
      location: z.string(),
      label: z.string(),
      kind: placeKind,
      /** «Bütün bağlar»: the farms owning tara at a party (P:11455). */
      sourceFarms: z.array(z.string()),
      ageDays: z.number().int().nullable(),
      /** How many types have an age: more than one adds «(ən köhnəsi)» (P:11546). */
      ageTypeCount: z.number().int(),
      isWarn: z.boolean(),
      /** Open deposit in qepik; null without one or for a role without money (R-63). */
      deposit: z.number().int().nullable(),
      totalMilli: z.number().int(),
      items: z.array(
        z.object({
          typeId: z.string(),
          name: z.string(),
          unit: z.string(),
          qtyMilli: z.number().int(),
          ageDays: z.number().int().nullable(),
          isWarn: z.boolean(),
          batchCount: z.number().int(),
          batches: z.array(batchSchema),
        }),
      ),
    }),
  ),
});
export type TaraBalance = z.infer<typeof balanceSchema>;
export type TaraPlace = TaraBalance['rows'][number];

/** `GET /v1/tara/types/{id}/places?farmId` (AN-90, inferred): «{type} — harada nə qədər» (P:11494-11507). */
const placesSchema = z.object({
  totalMilli: z.number().int(),
  rows: z.array(
    z.object({
      location: z.string(),
      label: z.string(),
      kind: placeKind,
      sourceFarms: z.array(z.string()),
      ageDays: z.number().int().nullable(),
      isWarn: z.boolean(),
      qtyMilli: z.number().int(),
    }),
  ),
});

const farmQuery = (farmId: FarmScope): Record<string, string> => (farmId ? { farmId } : {});

export const taraKeys = {
  types: (farmId: FarmScope) => [...materialKeys.farm(farmId), 'tara', 'types'] as const,
  summary: (farmId: FarmScope) => [...materialKeys.farm(farmId), 'tara', 'summary'] as const,
  balances: (farmId: FarmScope) => [...materialKeys.farm(farmId), 'tara', 'balances'] as const,
  places: (farmId: FarmScope, typeId: string) =>
    [...materialKeys.farm(farmId), 'tara', 'places', typeId] as const,
};

export const taraApi = {
  types: (farmId: FarmScope, signal?: AbortSignal) =>
    apiAllPages('/tara/types', taraTypeSchema, farmQuery(farmId), signal),
  summary: (farmId: FarmScope, signal?: AbortSignal) =>
    apiRequest('/tara/summary', taraSummarySchema, {
      query: farmQuery(farmId),
      ...(signal ? { signal } : {}),
    }),
  balances: (farmId: FarmScope, signal?: AbortSignal) =>
    apiRequest('/tara/balances', balanceSchema, {
      query: farmQuery(farmId),
      ...(signal ? { signal } : {}),
    }),
  places: (farmId: FarmScope, typeId: string, signal?: AbortSignal) =>
    apiRequest(`/tara/types/${encodeURIComponent(typeId)}/places`, placesSchema, {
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

export function useTaraBalancesQuery(farmId: FarmScope) {
  return useQuery({
    queryKey: taraKeys.balances(farmId),
    queryFn: ({ signal }) => taraApi.balances(farmId, signal),
  });
}

export function useTaraPlacesQuery(farmId: FarmScope, typeId: string) {
  return useQuery({
    queryKey: taraKeys.places(farmId, typeId),
    queryFn: ({ signal }) => taraApi.places(farmId, typeId, signal),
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
