import { apiPage, apiRequest, signalOption } from '@/shared/api';
import {
  financeEventSchema,
  financeSummarySchema,
  payableSchema,
  payablesSummarySchema,
} from '../schemas';
import type { EventFilters } from '../types';

/** Farm of the request; null = «Bütün bağlar» (AN-94 `farmId=all`, mocked as every farm of the user's scope). */
type FarmScope = string | null;

/** One page of a list: the tabs page their groups and count from `meta.total` (FINANCE_SPEC 2). */
export type PageRequest = { page: number; limit: number };

/** Query params of a read: the farm (none = «Bütün bağlar») and every set filter as a string. */
function scopedQuery(
  farmId: FarmScope,
  filters: Record<string, string | number | boolean | undefined>,
) {
  const query: Record<string, string> = farmId ? { farmId } : {};
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== '') query[key] = String(value);
  }
  return query;
}

export const financeKeys = {
  all: ['finance'] as const,
  farm: (farmId: FarmScope) => [...financeKeys.all, farmId] as const,
  events: (farmId: FarmScope, filters: EventFilters) =>
    [...financeKeys.farm(farmId), 'events', filters] as const,
  summary: (farmId: FarmScope, filters: SummaryFilters) =>
    [...financeKeys.farm(farmId), 'summary', filters] as const,
  payablesSummary: (farmId: FarmScope) =>
    [...financeKeys.farm(farmId), 'payables-summary'] as const,
  payables: (farmId: FarmScope, q: string) => [...financeKeys.farm(farmId), 'payables', q] as const,
};

/** Summary query: the tab's kind, the card's year (null = all years) and the list filters (AN-95, inferred). */
export type SummaryFilters = Omit<EventFilters, 'open' | 'order'> & { year: string | null };

export const financeApi = {
  events: (farmId: FarmScope, filters: EventFilters, paging: PageRequest, signal?: AbortSignal) =>
    apiPage('/finance/events', financeEventSchema, {
      query: scopedQuery(farmId, { ...filters, page: paging.page, limit: paging.limit }),
      ...signalOption(signal),
    }),
  summary: (farmId: FarmScope, { year, ...filters }: SummaryFilters, signal?: AbortSignal) =>
    apiRequest('/finance/summary', financeSummarySchema, {
      query: scopedQuery(farmId, { ...filters, year: year ?? 'all' }),
      ...signalOption(signal),
    }),
  payablesSummary: (farmId: FarmScope, signal?: AbortSignal) =>
    apiRequest('/balances/payables/summary', payablesSummarySchema, {
      query: scopedQuery(farmId, { top: 5 }),
      ...signalOption(signal),
    }),
  payables: (farmId: FarmScope, q: string, paging: PageRequest, signal?: AbortSignal) =>
    apiPage('/balances/payables', payableSchema, {
      query: scopedQuery(farmId, { q, page: paging.page, limit: paging.limit }),
      ...signalOption(signal),
    }),
};
