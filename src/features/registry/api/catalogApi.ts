import { useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { z } from 'zod';
import { apiCommand, apiRequest, farmScopeQuery } from '@/shared/api';
import type { RegistryListSegment } from '@/shared/config/routes';
import { catalogDeleteImpactSchema } from '../schemas';
import type { CatalogRow, CatalogTab } from '../types';

/** A catalogue list: a tab's, or one a tab owns without a route (`prodcat`: the product categories of the chips). */
export type CatalogSegment = RegistryListSegment | 'prodcat';

export const catalogKeys = {
  all: ['catalog'] as const,
  tab: (segment: CatalogSegment) => [...catalogKeys.all, segment] as const,
  /** `farmId` null: an organisation-wide tab (units) or the «Bütün bağlar» merge of a per-orchard tab. */
  list: (segment: CatalogSegment, farmId: string | null) =>
    [...catalogKeys.tab(segment), 'list', farmId] as const,
  usage: (segment: CatalogSegment, id: string) =>
    [...catalogKeys.tab(segment), 'usage', id] as const,
  deleteImpact: (segment: CatalogSegment, id: string) =>
    [...catalogKeys.tab(segment), 'delete-impact', id] as const,
};

/** A PATCH: the form fields or the active flag, with the optimistic lock (409 STALE_UPDATE). */
type CatalogPatch<F> = { updatedAt: string } & ({ active: boolean } | Partial<F>);

/**
 * One catalogue endpoint family (AN-202): the whole list (small, unpaged; owner Q202 a, planned), of one orchard on a
 * per-orchard tab (`farmId`; null = the «Bütün bağlar» merge, `farmId=all`, AN-5, owner Q446 a) or of the organisation
 * (`scope` 'organisation': units, no `farmId`), create, a PATCH for fields or the active flag with the optimistic lock,
 * delete and its impact (AN-204); a row id names one orchard's row. `F` = the form fields.
 */
export function catalogApi<R extends CatalogRow, F>(
  path: string,
  schema: z.ZodType<R>,
  scope: 'farm' | 'organisation' = 'farm',
) {
  const one = (id: string) => `${path}/${encodeURIComponent(id)}`;
  return {
    one,
    list: (farmId: string | null, signal?: AbortSignal) =>
      apiRequest(path, z.array(schema), {
        ...(scope === 'farm' ? { query: farmScopeQuery(farmId) } : {}),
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

/**
 * The part of a tab config the data hooks need (a tab's own form reads it without the whole config); `invalidates`:
 * other reads a write of this list changes (the product pickers read the products, a category rename the product rows).
 */
export type CatalogSource<R extends CatalogRow, F> = Pick<CatalogTab<R, F>, 'api'> & {
  segment: CatalogSegment;
  invalidates?: readonly QueryKey[];
};

export function useCatalogListQuery<R extends CatalogRow, F>(
  tab: CatalogSource<R, F>,
  farmId: string | null,
) {
  return useQuery({
    queryKey: catalogKeys.list(tab.segment, farmId),
    queryFn: ({ signal }) => tab.api.list(farmId, signal),
  });
}

/** Refreshes the tab's lists and the other reads its writes change (`invalidates`). */
export function useInvalidateCatalog({
  segment,
  invalidates = [],
}: Pick<CatalogSource<CatalogRow, unknown>, 'segment' | 'invalidates'>) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      [catalogKeys.tab(segment), ...invalidates].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    );
}

export function useCreateCatalogRow<R extends CatalogRow, F>(tab: CatalogSource<R, F>) {
  const invalidate = useInvalidateCatalog(tab);
  return useMutation({ mutationFn: (body: F) => tab.api.create(body), onSuccess: invalidate });
}

export function useUpdateCatalogRow<R extends CatalogRow, F>(tab: CatalogSource<R, F>) {
  const invalidate = useInvalidateCatalog(tab);
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: CatalogPatch<F> }) => tab.api.update(id, body),
    // Also after a failure: a 409 STALE_UPDATE means the list is out of date.
    onSettled: invalidate,
  });
}

export function useDeleteCatalogRow<R extends CatalogRow, F>(tab: CatalogSource<R, F>) {
  const invalidate = useInvalidateCatalog(tab);
  return useMutation({ mutationFn: (id: string) => tab.api.remove(id), onSuccess: invalidate });
}
