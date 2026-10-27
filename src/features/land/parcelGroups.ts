import type { Parcel } from './types';

export type ParcelGroup = { productId: string; parcels: Parcel[] };

/**
 * Splits the backend-sorted list into fruit groups (prototype «Alma bağı» headers), keeping the backend order.
 * Grouping only: group totals are not computed here; they need a backend rollup (LAND_SPEC L-40).
 */
export function groupByProduct(parcels: Parcel[]): ParcelGroup[] {
  const groups = new Map<string, Parcel[]>();
  for (const parcel of parcels) {
    groups.set(parcel.productId, [...(groups.get(parcel.productId) ?? []), parcel]);
  }
  return [...groups].map(([productId, items]) => ({ productId, parcels: items }));
}
