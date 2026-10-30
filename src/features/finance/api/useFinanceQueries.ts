import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { CashbookFilters } from '../types';
import { financeApi, financeKeys } from './financeApi';

// `farmId` null = «Bütün bağlar» (AN-117).

export function useCashAccountsQuery(farmId: string | null) {
  return useQuery({
    queryKey: financeKeys.cash(farmId),
    queryFn: ({ signal }) => financeApi.cash(farmId, signal),
  });
}

export function useCashbookQuery(farmId: string | null, filters: CashbookFilters) {
  return useQuery({
    queryKey: financeKeys.cashbook(farmId, filters),
    queryFn: ({ signal }) => financeApi.cashbook(farmId, filters, signal),
    // A new search or chip keeps the rows on screen until the answer arrives.
    placeholderData: keepPreviousData,
  });
}
