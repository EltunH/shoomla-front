import { useMutation } from '@tanstack/react-query';
import { apiAllPages, apiRequest, farmScopeQuery, queryRoots } from '@/shared/api';
import {
  catalogImportResultSchema,
  partyExportFileSchema,
  productRowSchema,
  varietyRowSchema,
  varietyUsageSchema,
} from '../schemas';
import { orderVarieties, varietyName } from '../systemLabels';
import type { VarietyFields, VarietyRow } from '../types';
import { catalogApi, catalogKeys, useInvalidateCatalog } from './catalogApi';

const api = catalogApi<VarietyRow, VarietyFields>('/varieties', varietyRowSchema);

/**
 * «Reyestr › Sortlar» (openapi `/v1/varieties`, BW8b3): the orchard's sorts, the list the planting pickers read too
 * (their own key); `farmId=all` = the «Bütün bağlar» merge (AN-5). The backend sends the product by id: the list joins
 * the orchard's products (a lookup, nothing counted), base sorts first in the label map's order (AN-202). A write (a
 * rename, a switch, a colour, a new sort) reaches every reader of a variety by id: the plantings (pickers, colours),
 * the land reads (sort bands, finder), field work and finance (names), and the products' «Sortlar» column (P:9808).
 */
export const varietiesSource = {
  segment: 'varieties',
  name: varietyName,
  invalidates: [
    queryRoots.plantings,
    queryRoots.land,
    queryRoots.fieldWork,
    queryRoots.finance,
    catalogKeys.tab('products'),
  ],
  api: {
    ...api,
    /** The sorts as the backend sends them (the products' «Sortlar» join reads these). */
    rows: api.list,
    list: async (farmId: string | null, signal?: AbortSignal): Promise<VarietyRow[]> => {
      const [varieties, products] = await Promise.all([
        api.list(farmId, signal),
        apiAllPages('/products', productRowSchema, farmScopeQuery(farmId), signal),
      ]);
      return orderVarieties(varieties).map((variety) => ({
        ...variety,
        product: products.find((item) => item.id === variety.productId) ?? null,
      }));
    },
    /**
     * Plantings of the sort and their kvartals (AN-221, P:9879-9881). Not in the backend yet (BR-30): a 404 shows «—»
     * (owner Q494 a).
     */
    usage: (id: string, signal?: AbortSignal) =>
      apiRequest(`${api.one(id)}/usage`, varietyUsageSchema, signal ? { signal } : {}),
    /** One colour per sort name for the organisation (AN-222, owner Q228 a); not in the backend yet (BR-34). */
    setColor: (id: string, color: string) =>
      apiRequest(`${api.one(id)}/color`, varietyRowSchema, { method: 'PUT', body: { color } }),
  },
} as const;

/**
 * BF1c (owner Q250 a, Q233 b): the catalogue file routes, NOT IN BACKEND YET. `POST /v1/imports/varieties` (BR-101, the
 * materials import's shape: `dryRun` checks every row and writes nothing, a write is all or nothing, owner Q160 b) and
 * `GET /v1/varieties/export` (BR-102, AN-9: the file the backend builds; `farmId` null = «Bütün bağlar»).
 */
export const varietyFileApi = {
  importCatalog: (body: { farmId: string; csv: string; dryRun: boolean }, signal?: AbortSignal) =>
    apiRequest('/imports/varieties', catalogImportResultSchema, {
      method: 'POST',
      body,
      ...(signal ? { signal } : {}),
    }),
  exportFile: (farmId: string | null) =>
    apiRequest('/varieties/export', partyExportFileSchema, { query: farmScopeQuery(farmId) }),
};

export function useSetVarietyColor() {
  const invalidate = useInvalidateCatalog(varietiesSource);
  return useMutation({
    mutationFn: ({ id, color }: { id: string; color: string }) =>
      varietiesSource.api.setColor(id, color),
    onSuccess: invalidate,
  });
}
