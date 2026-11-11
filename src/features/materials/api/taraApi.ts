import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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

export const TARA_KINDS = [
  'alis',
  'satis',
  'gonder',
  'qayit',
  'qaldi',
  'itki',
  'kocur',
  'sayim',
] as const;
export type TaraKind = (typeof TARA_KINDS)[number];

const receiptRowSchema = z.object({
  id: z.string(),
  date: z.string(),
  kind: z.enum(TARA_KINDS),
  /** A transfer back: the chip reads «Qaytarma» (P:11586). */
  ret: z.boolean(),
  typeId: z.string(),
  typeName: z.string().nullable(),
  unit: z.string(),
  /** A count holds the signed difference. */
  qtyMilli: z.number().int(),
  /** A count: the counted figure. */
  totalMilli: z.number().int().nullable(),
  fromLabel: z.string().nullable(),
  toLabel: z.string().nullable(),
  /** Qepik; null without one or for a role without money (R-63). */
  deposit: z.number().int().nullable(),
  note: z.string(),
});
export type TaraReceiptRow = z.infer<typeof receiptRowSchema>;

/** `GET /v1/tara/receipts` (AN-90, inferred): the journal page, the matching count and every farm's receipt count. */
const receiptsSchema = z.object({
  total: z.number().int(),
  matched: z.number().int(),
  rows: z.array(receiptRowSchema),
});

/** `GET /v1/tara/receipts/{id}` (AN-90, inferred): «Tara qəbzi — {id}» (P:11590-11609). */
const receiptDetailSchema = receiptRowSchema.extend({
  /** |qty| × the type's price, qepik; null without a price or money (a count: the difference). */
  value: z.number().int().nullable(),
  /** `qaldi` / `satis` with a value: the money record it needs, `docNo` null when none was written. */
  moneyRecord: z
    .object({ kind: z.enum(['INCOME', 'EXPENSE']), docNo: z.string().nullable() })
    .nullable(),
  who: z.string().nullable(),
  createdAt: z.string().nullable(),
});
export type TaraReceiptDetail = z.infer<typeof receiptDetailSchema>;

export type TaraReceiptFilters = {
  q: string;
  kind: string;
  typeId: string;
  from: string;
  to: string;
  limit: number;
};

const farmQuery = (farmId: FarmScope): Record<string, string> => (farmId ? { farmId } : {});

export const taraKeys = {
  types: (farmId: FarmScope) => [...materialKeys.farm(farmId), 'tara', 'types'] as const,
  summary: (farmId: FarmScope) => [...materialKeys.farm(farmId), 'tara', 'summary'] as const,
  balances: (farmId: FarmScope) => [...materialKeys.farm(farmId), 'tara', 'balances'] as const,
  places: (farmId: FarmScope, typeId: string) =>
    [...materialKeys.farm(farmId), 'tara', 'places', typeId] as const,
  receipts: (farmId: FarmScope, filters: TaraReceiptFilters) =>
    [...materialKeys.farm(farmId), 'tara', 'receipts', filters] as const,
  receipt: (id: string) => [...materialKeys.all, 'tara', 'receipt', id] as const,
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
  receipts: (farmId: FarmScope, filters: TaraReceiptFilters, signal?: AbortSignal) =>
    apiRequest('/tara/receipts', receiptsSchema, {
      query: {
        ...farmQuery(farmId),
        ...Object.fromEntries(
          Object.entries({ ...filters, q: filters.q.trim() }).filter(([, value]) => value !== ''),
        ),
        limit: String(filters.limit),
      },
      ...(signal ? { signal } : {}),
    }),
  receipt: (id: string, signal?: AbortSignal) =>
    apiRequest(`/tara/receipts/${encodeURIComponent(id)}`, receiptDetailSchema, {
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

export function useTaraReceiptsQuery(farmId: FarmScope, filters: TaraReceiptFilters) {
  return useQuery({
    queryKey: taraKeys.receipts(farmId, filters),
    queryFn: ({ signal }) => taraApi.receipts(farmId, filters, signal),
    // A filter or «Daha çox göstər» keeps the shown rows until the next page answers.
    placeholderData: keepPreviousData,
  });
}

export function useTaraReceiptQuery(id: string) {
  return useQuery({
    queryKey: taraKeys.receipt(id),
    queryFn: ({ signal }) => taraApi.receipt(id, signal),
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
