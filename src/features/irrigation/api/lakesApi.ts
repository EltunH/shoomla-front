import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { lakeSchema, landKeys } from '@/features/land';
import { apiRequest, farmScopeQuery, signalOption, type ApiBody } from '@/shared/api';
import { lakeWaterSchema, type LakeSource } from '../schemas';
import { irrigationKeys } from './irrigationApi';

// «Göllər» (IR3): the lakes are the land catalogue (`/v1/lakes`, read through `lakesQueryOptions`); the module adds their
// water (`/v1/irrigation/lakes`) and the writes. `sources` and `parcelIds` are not in the backend yet (AN-320, AN-321,
// BR-81; drift `pending`): the screen sends them, the mock answers them.
type Pending = { sources: LakeSource[]; parcelIds: string[] };
export type CreateLakeBody = ApiBody<'/v1/lakes', 'post'> & Pending;
export type UpdateLakeBody = ApiBody<'/v1/lakes/{id}', 'patch'> & Partial<Pending>;

const id = (value: string) => encodeURIComponent(value);

export const lakesApi = {
  water: (farmId: string | null, signal?: AbortSignal) =>
    apiRequest('/irrigation/lakes', z.array(lakeWaterSchema), {
      query: farmScopeQuery(farmId),
      ...signalOption(signal),
    }),
  create: (body: CreateLakeBody) => apiRequest('/lakes', lakeSchema, { method: 'POST', body }),
  update: (lakeId: string, body: UpdateLakeBody) =>
    apiRequest(`/lakes/${id(lakeId)}`, lakeSchema, { method: 'PATCH', body }),
  remove: (lakeId: string, farmId: string) =>
    apiRequest(`/lakes/${id(lakeId)}`, lakeSchema, { method: 'DELETE', query: { farmId } }),
};

/** The lake water read; the land lake tiles take it from the page layer (AM4, no land ↔ irrigation import cycle). */
export const lakeWaterQueryOptions = (farmId: string | null) => ({
  queryKey: irrigationKeys.lakeWater(farmId),
  queryFn: ({ signal }: { signal: AbortSignal }) => lakesApi.water(farmId, signal),
});

/** «Suvarır» and «Bu il suvarma» of every lake of the scope (`farmId=all` under «Bütün bağlar»). */
export function useLakeWaterQuery(farmId: string | null) {
  return useQuery(lakeWaterQueryOptions(farmId));
}

/**
 * After a lake write: the farm's land reads (its lakes, a kvartal's «Su mənbəyi» name) and the module's reads (the lake
 * water, the journal's lake names).
 */
export function useLakesRefresh() {
  const client = useQueryClient();
  return (farmId: string) =>
    Promise.all([
      client.invalidateQueries({ queryKey: landKeys.farm(farmId) }),
      client.invalidateQueries({ queryKey: irrigationKeys.all }),
    ]);
}

export function useCreateLakeMutation() {
  const refresh = useLakesRefresh();
  return useMutation({
    mutationFn: lakesApi.create,
    onSuccess: (lake) => refresh(lake.farmId),
  });
}

/** An edit, an archive (`active: false` with the reason) or a restore (`active: true`). */
export function useUpdateLakeMutation() {
  const refresh = useLakesRefresh();
  return useMutation({
    mutationFn: ({ lakeId, body }: { lakeId: string; body: UpdateLakeBody }) =>
      lakesApi.update(lakeId, body),
    onSuccess: (lake) => refresh(lake.farmId),
  });
}

export function useDeleteLakeMutation() {
  const refresh = useLakesRefresh();
  return useMutation({
    mutationFn: ({ lakeId, farmId }: { lakeId: string; farmId: string }) =>
      lakesApi.remove(lakeId, farmId),
    onSuccess: (lake) => refresh(lake.farmId),
  });
}
