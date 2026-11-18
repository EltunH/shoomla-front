import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiCommand, apiRequest } from '@/shared/api';
import type { CatalogTabSegment } from '@/shared/config/routes';
import { catalogDeleteImpactSchema } from '../schemas';
import type { CatalogRow, CatalogTab } from '../types';

export const catalogKeys = {
  all: ['catalog'] as const,
  tab: (segment: CatalogTabSegment) => [...catalogKeys.all, segment] as const,
  /** `farmId` null: an organisation-wide tab (units) or the «Bütün bağlar» merge of a per-orchard tab. */
  list: (segment: CatalogTabSegment, farmId: string | null) =>
    [...catalogKeys.tab(segment), 'list', farmId] as const,
  usage: (segment: CatalogTabSegment, id: string) =>
    [...catalogKeys.tab(segment), 'usage', id] as const,
  deleteImpact: (segment: CatalogTabSegment, id: string) =>
    [...catalogKeys.tab(segment), 'delete-impact', id] as const,
};

/** A PATCH: the form fields or the active flag, with the optimistic lock (409 STALE_UPDATE). */
type CatalogPatch<F> = { updatedAt: string } & ({ active: boolean } | Partial<F>);

/**
 * One catalogue endpoint family (AN-202): the whole list (small, unpaged; owner Q202 a, planned), of one orchard on a
 * per-orchard tab (`farmId`; none = the «Bütün bağlar» merge, AN-5), create, a PATCH for fields or the active flag with
 * the optimistic lock, delete and its impact (AN-204); a row id names one orchard's row. `F` = the form fields.
 */
export function catalogApi<R extends CatalogRow, F>(path: string, schema: z.ZodType<R>) {
  const one = (id: string) => `${path}/${encodeURIComponent(id)}`;
  return {
    one,
    list: (farmId: string | null, signal?: AbortSignal) =>
      apiRequest(path, z.array(schema), {
        ...(farmId ? { query: { farmId } } : {}),
        ...(signal ? { signal } : {}),
      }),
    create: (body: F) => apiRequest(path, schema, { method: 'POST', body }),
    update: (id: string, body: CatalogPatch<F>) =>
      apiRequest(one(id), schema, { method: 'PATCH', body }),
    remove: (id: string) => apiCommand(one(id), { method: 'DELETE' }),
    deleteImpact: (id: string, signal?: AbortSignal) =>
      apiRequest(`${one(id)}/delete-impact`, catalogDeleteImpactSchema, signal ? { signal } : {}),
  };
}

export type CatalogApi<R extends CatalogRow, F> = ReturnType<typeof catalogApi<R, F>>;

/** The part of a tab config the data hooks need (a tab's own form reads it without the whole config). */
type CatalogSource<R extends CatalogRow, F> = Pick<CatalogTab<R, F>, 'segment' | 'api'>;

export function useCatalogListQuery<R extends CatalogRow, F>(
  tab: CatalogSource<R, F>,
  farmId: string | null,
) {
  return useQuery({
    queryKey: catalogKeys.list(tab.segment, farmId),
    queryFn: ({ signal }) => tab.api.list(farmId, signal),
  });
}

function useInvalidateCatalog(segment: CatalogTabSegment) {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: catalogKeys.tab(segment) });
}

export function useCreateCatalogRow<R extends CatalogRow, F>(tab: CatalogSource<R, F>) {
  const invalidate = useInvalidateCatalog(tab.segment);
  return useMutation({ mutationFn: (body: F) => tab.api.create(body), onSuccess: invalidate });
}

export function useUpdateCatalogRow<R extends CatalogRow, F>(tab: CatalogSource<R, F>) {
  const invalidate = useInvalidateCatalog(tab.segment);
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: CatalogPatch<F> }) => tab.api.update(id, body),
    // Also after a failure: a 409 STALE_UPDATE means the list is out of date.
    onSettled: invalidate,
  });
}

export function useDeleteCatalogRow<R extends CatalogRow, F>(tab: CatalogSource<R, F>) {
  const invalidate = useInvalidateCatalog(tab.segment);
  return useMutation({ mutationFn: (id: string) => tab.api.remove(id), onSuccess: invalidate });
}
