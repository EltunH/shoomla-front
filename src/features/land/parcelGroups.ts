import type { Parcel } from './types';

/** `farmId`: the orchard of the group; a fruit (product) belongs to one orchard. */
export type ParcelGroup = { farmId: string; productId: string; parcels: Parcel[] };

/**
 * Splits the backend-sorted list into fruit groups (prototype «Alma bağı» headers), keeping the backend order.
 * Grouping only: group totals are not computed here; they need a backend rollup (LAND_SPEC L-40).
 */
export function groupByProduct(parcels: Parcel[]): ParcelGroup[] {
  const groups = new Map<string, ParcelGroup>();
  for (const parcel of parcels) {
    const group = groups.get(parcel.productId);
    if (group) group.parcels.push(parcel);
    else
      groups.set(parcel.productId, {
        farmId: parcel.farmId,
        productId: parcel.productId,
        parcels: [parcel],
      });
  }
  return [...groups.values()];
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
 * what it shows comes off the budget (an override can take it below 0, closing the later groups). Under «Bütün
 * bağlar» the groups of every orchard run through the one budget, in order (P:10904-10908).
 */
export function pageGroups(
  groups: ParcelGroup[],
  overrideOf: (group: ParcelGroup) => number | undefined,
): PagedGroup[] {
  let budget = BUDGET;
  return groups.map((group) => {
    const limit = overrideOf(group) ?? (budget >= 3 ? Math.min(FIRST, budget) : 0);
    const count = Math.min(group.parcels.length, limit);
    budget -= count;
    return { ...group, shown: group.parcels.slice(0, count), more: group.parcels.length - count };
  });
}
