import { useMutation } from '@tanstack/react-query';
import { apiAllPages, apiRequest, farmScopeQuery, queryRoots } from '@/shared/api';
import { varietyCreatedSchema, varietyRowSchema, varietyUsageSchema } from '../schemas';
import type { VarietyFields, VarietyRow } from '../types';
import { catalogApi, catalogKeys, useInvalidateCatalog } from './catalogApi';

const api = catalogApi<VarietyRow, VarietyFields>('/varieties', varietyRowSchema);

/**
 * «Reyestr › Sortlar» (AN-218): `GET /v1/varieties`, the list the planting pickers read too (their own key); no
 * `farmId` = the «Bütün bağlar» merge (AN-5). A write (a rename, a switch, a colour, a new sort) reaches every reader
 * of a variety by id: the plantings (pickers, colours), the land reads (sort bands, finder), field work and finance
 * (names), and the products' «Sortlar» column (P:9808).
 */
export const varietiesSource = {
  segment: 'varieties',
  invalidates: [
    queryRoots.plantings,
    queryRoots.land,
    queryRoots.fieldWork,
    queryRoots.finance,
    catalogKeys.tab('products'),
  ],
  api: {
    ...api,
    list: (farmId: string | null, signal?: AbortSignal) =>
      apiAllPages('/varieties', varietyRowSchema, farmScopeQuery(farmId), signal),
    /** A name taken under another product comes back suffixed with `renamedFrom` (AN-219, owner Q232 a). */
    create: (body: VarietyFields) =>
      apiRequest('/varieties', varietyCreatedSchema, { method: 'POST', body }),
    /** Plantings of the sort and their kvartals (AN-221, P:9879-9881). */
    usage: (id: string, signal?: AbortSignal) =>
      apiRequest(`${api.one(id)}/usage`, varietyUsageSchema, signal ? { signal } : {}),
    /** One colour per sort name for the organisation (AN-222, owner Q228 a). */
    setColor: (id: string, color: string) =>
      apiRequest(`${api.one(id)}/color`, varietyRowSchema, { method: 'PUT', body: { color } }),
  },
} as const;

/** «Yeni sort»: the created row with `renamedFrom` (the shared create hook types the plain row). */
export function useCreateVariety() {
  const invalidate = useInvalidateCatalog(varietiesSource);
  return useMutation({
    mutationFn: (body: VarietyFields) => varietiesSource.api.create(body),
    onSuccess: invalidate,
  });
}

export function useSetVarietyColor() {
  const invalidate = useInvalidateCatalog(varietiesSource);
  return useMutation({
    mutationFn: ({ id, color }: { id: string; color: string }) =>
      varietiesSource.api.setColor(id, color),
    onSuccess: invalidate,
  });
}
