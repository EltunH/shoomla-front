import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import type { EventFilters } from '../types';
import { financeApi, financeKeys, type SummaryFilters } from './financeApi';

// `farmId` null = «Bütün bağlar» (AN-94). Finance reads are fed by other modules (purchases, field work), whose
// mutations do not know the finance keys: every finance read is stale at once, so opening the tab asks again.
const FRESH = { staleTime: 0 } as const;

/** Rows per request; the groups show 10 first and grow by 25 (P:9039-9040). */
export const EVENT_PAGE_SIZE = 25;

/** A paged event list: pages of 25, loaded on demand; `total` is the backend's `meta.total`. */
export function useEventListQuery(farmId: string | null, filters: EventFilters) {
  return useInfiniteQuery({
    queryKey: financeKeys.events(farmId, filters),
    queryFn: ({ pageParam, signal }) =>
      financeApi.events(farmId, filters, { page: pageParam, limit: EVENT_PAGE_SIZE }, signal),
    initialPageParam: 1,
    getNextPageParam: (last, pages) =>
      pages.length * EVENT_PAGE_SIZE < last.meta.total ? pages.length + 1 : undefined,
    placeholderData: keepPreviousData,
    ...FRESH,
  });
}

export function useFinanceSummaryQuery(farmId: string | null, filters: SummaryFilters) {
  return useQuery({
    queryKey: financeKeys.summary(farmId, filters),
    queryFn: ({ signal }) => financeApi.summary(farmId, filters, signal),
    placeholderData: keepPreviousData,
    ...FRESH,
  });
}

export function usePayablesSummaryQuery(farmId: string | null) {
  return useQuery({
    queryKey: financeKeys.payablesSummary(farmId),
    queryFn: ({ signal }) => financeApi.payablesSummary(farmId, signal),
    ...FRESH,
  });
}

/**
 * The «hamısına bax» list: the first 100 payees by amount (the API's page maximum), searched on the server. A farm
 * owes far fewer parties; paging comes with the backend read (AN-96).
 */
export function usePayablesQuery(farmId: string | null, q: string, enabled: boolean) {
  return useQuery({
    queryKey: financeKeys.payables(farmId, q),
    queryFn: ({ signal }) => financeApi.payables(farmId, q, { page: 1, limit: 100 }, signal),
    enabled,
    placeholderData: keepPreviousData,
    ...FRESH,
  });
}
