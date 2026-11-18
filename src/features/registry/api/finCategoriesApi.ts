import { apiRequest, queryRoots } from '@/shared/api';
import { finCategoryRowSchema, finCategoryUsageSchema } from '../schemas';
import type { FinCategoryFields, FinCategoryRow } from '../types';
import { catalogApi } from './catalogApi';

const api = catalogApi<FinCategoryRow, FinCategoryFields>('/fin-categories', finCategoryRowSchema);

/**
 * «Reyestr › Maliyyə kateqoriyaları» (AN-239 .. AN-243): one orchard's rows (P:9767), none = the «Bütün bağlar» merge;
 * a write refreshes the finance pickers too (`/finance/categories`, D-14), read under the finance root.
 */
export const finCategoriesSource = {
  segment: 'categories',
  invalidates: [queryRoots.finance],
  api: {
    ...api,
    /** The orchard's live records of the category: count and sum (AN-243, owner Q269 a). */
    usage: (id: string, signal?: AbortSignal) =>
      apiRequest(`${api.one(id)}/usage`, finCategoryUsageSchema, signal ? { signal } : {}),
  },
} as const;
