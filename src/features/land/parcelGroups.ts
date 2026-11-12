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

/** Parcels a group shows (`shown`) and how many it hides (`more`). */
export type PagedGroup = ParcelGroup & { shown: Parcel[]; more: number };

/** One click shows this many more (P:10910); the first view of a group shows at most FIRST of a BUDGET (P:10906). */
export const PAGE_STEP = 25;
const FIRST = 10;
const BUDGET = 25;

/**
 * The prototype's `_pgBudget(lens, keys, lgOver, 10, 25)` (P:7531): UI paging of the whole list, not a figure. Groups in
 * order share a budget of 25: a group shows its override when set, else min(10, budget) while 3 or more are left, else 0;
 * what it shows comes off the budget (an override can take it below 0, closing the later groups).
 */
export function pageGroups(
  groups: ParcelGroup[],
  overrideOf: (productId: string) => number | undefined,
): PagedGroup[] {
  let budget = BUDGET;
  return groups.map((group) => {
    const limit = overrideOf(group.productId) ?? (budget >= 3 ? Math.min(FIRST, budget) : 0);
    const count = Math.min(group.parcels.length, limit);
    budget -= count;
    return { ...group, shown: group.parcels.slice(0, count), more: group.parcels.length - count };
  });
}
