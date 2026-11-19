import { useQuery } from '@tanstack/react-query';
import { apiPage, apiRequest, farmScopeQuery, queryRoots } from '@/shared/api';
import { productCategorySchema, productRowSchema, productUsageSchema } from '../schemas';
import type { ProductCategory, ProductCategoryFields, ProductFields, ProductRow } from '../types';
import { catalogApi, catalogKeys } from './catalogApi';

const api = catalogApi<ProductRow, ProductFields>('/products', productRowSchema);
// The backend's maximum page (CONVENTIONS K-10); an orchard has a few products, one page holds them (owner Q202 a).
const LIST_LIMIT = 100;

/**
 * «Reyestr › Məhsullar» (AN-214): `GET /v1/products`, the paged list the pickers read too (owner Q216 a, Q217 a,
 * planned); no `farmId` = the «Bütün bağlar» merge (AN-5). A write refreshes the land reads (their product names and
 * picker lists, the land key root), the finance reads (the storage lot form's product list) and the categories (a
 * typed new category is created with the product, owner Q218 a).
 */
export const productsSource = {
  segment: 'products',
  invalidates: [queryRoots.land, queryRoots.finance, catalogKeys.tab('prodcat')],
  api: {
    ...api,
    list: async (farmId: string | null, signal?: AbortSignal) =>
      (
        await apiPage('/products', productRowSchema, {
          query: { ...farmScopeQuery(farmId), limit: LIST_LIMIT },
          ...(signal ? { signal } : {}),
        })
      ).items,
    /** Kvartals of the product name in every orchard (AN-215, P:9906). */
    usage: (id: string, signal?: AbortSignal) =>
      apiRequest(`${api.one(id)}/usage`, productUsageSchema, signal ? { signal } : {}),
  },
} as const;

/**
 * The product categories of the chip strip (AN-216), organisation-wide; a rename spreads to every product row (owner
 * Q223 a, planned), so a write refreshes the product lists too.
 */
export const productCategoriesSource = {
  segment: 'prodcat',
  invalidates: [catalogKeys.tab('products'), queryRoots.land],
  api: catalogApi<ProductCategory, ProductCategoryFields>(
    '/product-categories',
    productCategorySchema,
  ),
} as const;

export function useProductCategoriesQuery() {
  return useQuery({
    queryKey: catalogKeys.list(productCategoriesSource.segment, null),
    queryFn: ({ signal }) => productCategoriesSource.api.list(null, signal),
  });
}
