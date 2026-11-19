import { useProductsQuery } from '../api/useLandQueries';

/**
 * Product (Meyvə) name: the one stored on the record (`stored`, R-25, AN-280; a deleted product is no longer listed),
 * else the orchard's list (live and switched-off rows), else «—». Pickers call it without `stored`.
 */
export function useProductName(farmId: string) {
  const products = useProductsQuery(farmId);
  return (productId: string, stored?: string | null) =>
    stored ?? products.data?.find((product) => product.id === productId)?.name ?? '—';
}
