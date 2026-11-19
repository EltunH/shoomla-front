import { useMutation, useQuery } from '@tanstack/react-query';
import { apiAllPages, apiRequest, farmScopeQuery, queryRoots } from '@/shared/api';
import { materialCreatedSchema, materialPreviewSchema, materialRowSchema } from '../schemas';
import type { MaterialCategory, MaterialFields, MaterialRow } from '../types';
import { catalogApi, catalogKeys, useInvalidateCatalog } from './catalogApi';

const api = catalogApi<MaterialRow, MaterialFields>('/materials/catalog', materialRowSchema);

/**
 * «Reyestr › Materiallar» (AN-230): `GET /v1/materials/catalog`, the list the purchase drawer reads too (its own key,
 * its own schema); no `farmId` = the «Bütün bağlar» merge (AN-5). A write (a switch, a rename, a minimum, a PHI, a new
 * material) reaches the materials screens (pickers, stock names, the minimum flag), field work (PHI, re-entry, dose
 * norm) and the units list (a «+ Yeni vahid» written with a material).
 */
export const materialsSource = {
  segment: 'materials',
  invalidates: [queryRoots.materials, queryRoots.fieldWork, catalogKeys.tab('units')],
  api: {
    ...api,
    list: (farmId: string | null, signal?: AbortSignal) =>
      apiAllPages('/materials/catalog', materialRowSchema, farmScopeQuery(farmId), signal),
    /** The created row with the «+ Yeni vahid» written with it (owner Q247 a). */
    create: (body: MaterialFields) =>
      apiRequest('/materials/catalog', materialCreatedSchema, { method: 'POST', body }),
  },
} as const;

/** «Yeni material»: the created row with `createdUnit` (the shared create hook types the plain row). */
export function useCreateMaterial() {
  const invalidate = useInvalidateCatalog(materialsSource);
  return useMutation({
    mutationFn: (body: MaterialFields) => materialsSource.api.create(body),
    onSuccess: invalidate,
  });
}

/** The tara type a new inventory name looks like (owner Q252 a: the backend answers); off while `enabled` is false. */
export function useMaterialPreview(
  draft: { farmId: string | null; name: string; category: MaterialCategory },
  enabled: boolean,
) {
  return useQuery({
    queryKey: [...catalogKeys.tab('materials'), 'preview', draft],
    queryFn: ({ signal }) =>
      apiRequest('/materials/catalog/preview', materialPreviewSchema, {
        method: 'POST',
        body: draft,
        signal,
      }),
    enabled,
    staleTime: 30_000,
  });
}
