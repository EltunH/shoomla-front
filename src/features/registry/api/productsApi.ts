import { useQuery } from '@tanstack/react-query';
import { apiRequest, queryRoots } from '@/shared/api';
import { productCategorySchema, productRowSchema, productUsageSchema } from '../schemas';
import {
  orderProductCategories,
  orderProducts,
  orderVarieties,
  productCategoryName,
  productName,
} from '../systemLabels';
import type { ProductCategory, ProductCategoryFields, ProductFields, ProductRow } from '../types';
import { catalogApi, catalogKeys } from './catalogApi';
import { unitsSource } from './unitsApi';
import { varietiesSource } from './varietiesApi';

const categoriesApi = catalogApi<ProductCategory, ProductCategoryFields>(
  '/product-categories',
  productCategorySchema,
);

/**
 * The product categories of the chip strip and the product form (openapi `/v1/product-categories`, BW8b2), one orchard's
 * (owner Q223 b), or every held orchard's under «Bütün bağlar» (`farmId=all`, AN-5): the system rows first in the label
 * map's order, then the orchard's own by creation (AN-202). A known name returns the existing row (Q345 b). Rename and
 * delete are not in the backend yet (BR-33): the app keeps calling them, their 404 is the error toast / the plain
 * confirm (owner Q494 a). A write refreshes the product rows that name the category.
 */
export const productCategoriesSource = {
  segment: 'prodcat',
  name: productCategoryName,
  invalidates: [catalogKeys.tab('products'), queryRoots.land],
  api: {
    ...categoriesApi,
    list: async (farmId: string | null, signal?: AbortSignal) =>
      orderProductCategories(await categoriesApi.list(farmId, signal)),
  },
} as const;

const api = catalogApi<ProductRow, ProductFields>('/products', productRowSchema);

/**
 * «Reyestr › Məhsullar» (openapi `/v1/products`, BW8b2): the orchard's products, the list the pickers read too (owner
 * Q216 a, Q217 a); `farmId=all` = the «Bütün bağlar» merge (AN-5). The backend sends the category and the unit by id
 * and no sort names (BR-30): the list joins the orchard's categories, the units and the active sorts of the product
 * from their own lists (a lookup, nothing counted; owner Q494 a). A write refreshes the land reads (product names and
 * pickers), the finance reads (the storage lot form's product list) and the categories (a typed new one, B2-15).
 */
export const productsSource = {
  segment: 'products',
  name: productName,
  invalidates: [queryRoots.land, queryRoots.finance, catalogKeys.tab('prodcat')],
  api: {
    ...api,
    list: async (farmId: string | null, signal?: AbortSignal): Promise<ProductRow[]> => {
      const [products, categories, units, varieties] = await Promise.all([
        api.list(farmId, signal),
        productCategoriesSource.api.list(farmId, signal),
        unitsSource.api.list(null, signal),
        varietiesSource.api.rows(farmId, signal),
      ]);
      return orderProducts(products).map((product) => ({
        ...product,
        category: categories.find((item) => item.id === product.categoryId) ?? null,
        unit: units.find((item) => item.id === product.unitId) ?? null,
        sorts: orderVarieties(
          varieties.filter((item) => item.productId === product.id && item.active),
        ),
      }));
    },
    /**
     * Kvartals of the product name in every orchard (AN-215, P:9906). Not in the backend yet (BR-30): a 404 shows «—»
     * (owner Q494 a).
     */
    usage: (id: string, signal?: AbortSignal) =>
      apiRequest(`${api.one(id)}/usage`, productUsageSchema, signal ? { signal } : {}),
  },
} as const;

/** The orchard's categories (`farmId` null: every held orchard's, «Bütün bağlar»). */
export function useProductCategoriesQuery(farmId: string | null) {
  return useQuery({
    queryKey: catalogKeys.list(productCategoriesSource.segment, farmId),
    queryFn: ({ signal }) => productCategoriesSource.api.list(farmId, signal),
  });
}
