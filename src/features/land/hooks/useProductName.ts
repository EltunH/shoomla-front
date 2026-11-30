import { useProductsQuery } from '../api/useLandQueries';

/**
 * Product (Meyvə) name: the orchard's list (live and switched-off rows), else the one stored on the kvartal or season
 * (`stored`, R-25, AN-280; a deleted product is no longer listed, and a failed read keeps a name), else «—». The
 * kvartal and the season show the current name of a renamed product (owner Q463 b). Pickers call it without `stored`.
 */
export function useProductName(farmId: string) {
  const products = useProductsQuery(farmId);
  return (productId: string, stored?: string | null) =>
    products.data?.find((product) => product.id === productId)?.name ?? stored ?? '—';
}
