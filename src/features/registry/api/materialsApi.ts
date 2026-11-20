import { useQuery } from '@tanstack/react-query';
import { apiRequest, queryRoots } from '@/shared/api';
import { materialPreviewSchema, materialRowSchema } from '../schemas';
import { materialName, orderMaterials } from '../systemLabels';
import type { MaterialCategory, MaterialFields, MaterialRow } from '../types';
import { catalogApi, catalogKeys } from './catalogApi';
import { unitsSource } from './unitsApi';

const api = catalogApi<MaterialRow, MaterialFields>('/materials/catalog', materialRowSchema);

/**
 * «Reyestr › Materiallar» (openapi `/v1/materials/catalog`, BW8b5): the orchard's materials, the list the purchase drawer
 * reads too (its own key, its own schema); `farmId=all` = the «Bütün bağlar» merge (AN-5). The backend sends the unit by
 * id: the list joins the units (a lookup, nothing counted), base rows first in the label map's order (AN-202). A write
 * (a switch, a rename, a minimum, a PHI, a new material) reaches the materials screens (pickers, stock names, the
 * minimum flag), field work (PHI, re-entry, dose norm) and the units list (a «+ Yeni vahid» written for a material).
 */
export const materialsSource = {
  segment: 'materials',
  name: materialName,
  invalidates: [queryRoots.materials, queryRoots.fieldWork, catalogKeys.tab('units')],
  api: {
    ...api,
    list: async (farmId: string | null, signal?: AbortSignal): Promise<MaterialRow[]> => {
      const [rows, units] = await Promise.all([
        api.list(farmId, signal),
        unitsSource.api.list(null, signal),
      ]);
      return orderMaterials(rows).map((row) => ({
        ...row,
        unit: units.find((unit) => unit.id === row.unitId) ?? null,
      }));
    },
  },
} as const;

/**
 * The tara type a new inventory name looks like (owner Q252 a: a warning, no reason; not in the backend yet, BR-08: a
 * failed read shows nothing, owner Q494 a); off while `enabled` is false.
 */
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
