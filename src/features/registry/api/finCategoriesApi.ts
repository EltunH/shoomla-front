import { apiRequest, queryRoots } from '@/shared/api';
import { finCategoryRowSchema, finCategoryUsageSchema } from '../schemas';
import { finCategoryName, orderFinCategories } from '../systemLabels';
import type { FinCategoryFields, FinCategoryRow } from '../types';
import { catalogApi } from './catalogApi';

const api = catalogApi<FinCategoryRow, FinCategoryFields>('/fin-categories', finCategoryRowSchema);

/**
 * «Reyestr › Maliyyə kateqoriyaları» (openapi `/v1/fin-categories`, BW8b3): one orchard's rows (P:9767), `farmId=all` =
 * the «Bütün bağlar» merge (AN-5); base rows first in the label map's order, then the orchard's own by creation
 * (AN-202). A write refreshes the finance pickers too (`/finance/categories`, D-14), read under the finance root.
 */
export const finCategoriesSource = {
  segment: 'categories',
  name: finCategoryName,
  invalidates: [queryRoots.finance],
  api: {
    ...api,
    list: async (farmId: string | null, signal?: AbortSignal) =>
      // A sales channel is hidden since 12.A (owner Q263 a).
      orderFinCategories(await api.list(farmId, signal)).filter((row) => row.type !== 'CHANNEL'),
    /**
     * The orchard's live records of the category: count and sum (AN-243, owner Q269 a). Not in the backend yet
     * (BR-30 extension): a 404 shows «—» (owner Q494 a).
     */
    usage: (id: string, signal?: AbortSignal) =>
      apiRequest(`${api.one(id)}/usage`, finCategoryUsageSchema, signal ? { signal } : {}),
  },
} as const;
