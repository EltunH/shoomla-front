import { useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useRef } from 'react';
import type { z } from 'zod';
import { useSelectedFarm } from '@/features/farm-scope';
import { apiAllPages, apiCommand, apiRequest, farmScopeQuery } from '@/shared/api';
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

/** The retry key of a create (openapi: «sending the same clientUuid again returns the row it created»). */
export type WithClientUuid<F> = F & { clientUuid: string };

/**
 * One catalogue endpoint family (AN-202; openapi at 82533ed, BW8b): every page of the list (`limit` 100, the backend's
 * maximum), of one orchard on a per-orchard tab (`farmId`; null = the «Bütün bağlar» merge, `farmId=all`, AN-5, owner
 * Q446 a) or of the organisation (`scope` 'organisation': units, no `farmId` anywhere), create with its `clientUuid`, a
 * PATCH for fields or the active flag with the optimistic lock and the row's orchard, delete (`?farmId` on a per-orchard
 * row) and its impact (AN-204, not in the backend yet: BR-25). `F` = the form fields.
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
      apiAllPages(path, schema, scope === 'farm' ? farmScopeQuery(farmId) : {}, signal),
    create: (body: WithClientUuid<F>) => apiRequest(path, schema, { method: 'POST', body }),
    /** `farmId`: the orchard of a per-orchard row (openapi `Update*RequestDTO.farmId`, required); units send none. */
    update: (id: string, body: CatalogPatch<F>, farmId: string | null) =>
      apiRequest(one(id), schema, {
        method: 'PATCH',
        body: scope === 'farm' && farmId ? { farmId, ...body } : body,
      }),
    remove: (id: string, farmId: string | null) =>
      apiCommand(one(id), {
        method: 'DELETE',
        ...(scope === 'farm' && farmId ? { query: { farmId } } : {}),
      }),
    deleteImpact: (id: string, signal?: AbortSignal) =>
      apiRequest(`${one(id)}/delete-impact`, catalogDeleteImpactSchema, signal ? { signal } : {}),
  };
}

export type CatalogApi<R extends CatalogRow, F> = ReturnType<typeof catalogApi<R, F>>;

/**
 * The part of a tab config the data hooks need (a tab's own form reads it without the whole config); `invalidates`:
 * other reads a write of this list changes (the product pickers read the products, a category rename the product rows).
 */
export type CatalogSource<R extends CatalogRow, F> = Pick<CatalogTab<R, F>, 'api' | 'name'> & {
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

/**
 * The `clientUuid` of one open form (BW8b B1-2, B1-3): made at the first save, sent again by every retry of it, a new
 * one after a save went through (a form that stays open for the next row).
 */
export function useClientUuid() {
  const current = useRef<string | null>(null);
  return {
    take: () => (current.current ??= crypto.randomUUID()),
    done: () => {
      current.current = null;
    },
  };
}

/** A create with its retry key, then the refresh of the tab's reads. */
export function useCreateWithUuid<B, T>(
  source: Pick<CatalogSource<CatalogRow, unknown>, 'segment' | 'invalidates'>,
  create: (body: WithClientUuid<B>) => Promise<T>,
) {
  const invalidate = useInvalidateCatalog(source);
  const uuid = useClientUuid();
  return useMutation({
    mutationFn: (body: B) => create({ ...body, clientUuid: uuid.take() }),
    onSuccess: () => {
      uuid.done();
      return invalidate();
    },
  });
}

export function useCreateCatalogRow<R extends CatalogRow, F>(tab: CatalogSource<R, F>) {
  return useCreateWithUuid(tab, (body: WithClientUuid<F>) => tab.api.create(body));
}

export function useUpdateCatalogRow<R extends CatalogRow, F>(tab: CatalogSource<R, F>) {
  const invalidate = useInvalidateCatalog(tab);
  const { farmId } = useSelectedFarm();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: CatalogPatch<F> }) =>
      tab.api.update(id, body, farmId),
    // Also after a failure: a 409 STALE_UPDATE means the list is out of date.
    onSettled: invalidate,
  });
}

/** The delete names the row's own orchard (openapi `?farmId`, BW8c3 C3-12), not the header's selection. */
export function useDeleteCatalogRow<R extends CatalogRow, F>(tab: CatalogSource<R, F>) {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateCatalog(tab);
  return useMutation({
    mutationFn: (row: R) => tab.api.remove(row.id, row.farmId ?? null),
    onSuccess: (_, { id }) => {
      // The gone row's own reads are dropped, not refreshed (they would ask for a deleted row: a 404).
      for (const queryKey of [
        catalogKeys.deleteImpact(tab.segment, id),
        catalogKeys.usage(tab.segment, id),
      ])
        queryClient.removeQueries({ queryKey });
      return invalidate();
    },
  });
}
