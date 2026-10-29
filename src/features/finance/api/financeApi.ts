import { apiPage, signalOption } from '@/shared/api';
import { financeEventSchema } from '../schemas';
import type { EventFilters } from '../types';

/** Farm of the request; null = «Bütün bağlar» (AN-94 `farmId=all`, mocked as every farm of the user's scope). */
type FarmScope = string | null;

/** One page of a list: the tabs page their groups and count from `meta.total` (FINANCE_SPEC 2). */
export type PageRequest = { page: number; limit: number };

function eventQuery(farmId: FarmScope, filters: EventFilters, paging: PageRequest) {
  const query: Record<string, string | number> = { page: paging.page, limit: paging.limit };
  if (farmId) query.farmId = farmId;
  for (const [key, value] of Object.entries(filters)) {
    if (value) query[key] = value;
  }
  return query;
}

export const financeApi = {
  events: (farmId: FarmScope, filters: EventFilters, paging: PageRequest, signal?: AbortSignal) =>
    apiPage('/finance/events', financeEventSchema, {
      query: eventQuery(farmId, filters, paging),
      ...signalOption(signal),
    }),
};
