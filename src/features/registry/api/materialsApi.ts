import { useQuery } from '@tanstack/react-query';
import { apiRequest, farmScopeQuery, queryRoots } from '@/shared/api';
import {
  catalogImportResultSchema,
  materialPreviewSchema,
  materialRowSchema,
  partyExportFileSchema,
} from '../schemas';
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
 * BF1 (owner Q250 a): the catalogue file routes, NOT IN BACKEND YET. `POST /v1/imports/materials` (BR-96, the party
 * import's shape: `dryRun` checks every row and writes nothing, a write is all or nothing, owner Q160 b) and
 * `GET /v1/materials/catalog/export` (BR-97, AN-9: the file the backend builds; `farmId` null = «Bütün bağlar»).
 */
export const materialFileApi = {
  importCatalog: (body: { farmId: string; csv: string; dryRun: boolean }, signal?: AbortSignal) =>
    apiRequest('/imports/materials', catalogImportResultSchema, {
      method: 'POST',
      body,
      ...(signal ? { signal } : {}),
    }),
  exportFile: (farmId: string | null) =>
    apiRequest('/materials/catalog/export', partyExportFileSchema, {
      query: farmScopeQuery(farmId),
    }),
};

/**
 * The tara type a new inventory name looks like (owner Q252 a: a warning, no reason; not in the backend yet, BR-08: a
 * failed read shows nothing, owner Q494 a); off while `enabled` is false.
 */
export function useMaterialPreview(
  draft: { farmId: string; name: string; category: MaterialCategory },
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
