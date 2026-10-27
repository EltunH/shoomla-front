import { useProductsQuery } from '../api/useLandQueries';

/** Product (Meyvə) name by id for the orchard; «—» while products load or for an unknown id. */
export function useProductName(farmId: string) {
  const products = useProductsQuery(farmId);
  return (productId: string) =>
    products.data?.find((product) => product.id === productId)?.name ?? '—';
}
