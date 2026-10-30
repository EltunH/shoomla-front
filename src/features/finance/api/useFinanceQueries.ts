import { keepPreviousData, skipToken, useQuery } from '@tanstack/react-query';
import type {
  BalanceFilters,
  CashbookFilters,
  CashOperationPreviewRequest,
  PaymentPreviewRequest,
} from '../types';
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

export function useBalanceSummaryQuery(farmId: string | null) {
  return useQuery({
    queryKey: financeKeys.balanceSummary(farmId),
    queryFn: ({ signal }) => financeApi.balanceSummary(farmId, signal),
  });
}

export function useBalancesTodayQuery(farmId: string | null) {
  return useQuery({
    queryKey: financeKeys.balancesToday(farmId),
    queryFn: ({ signal }) => financeApi.balancesToday(farmId, signal),
  });
}

export function useBalancesQuery(farmId: string | null, filters: BalanceFilters) {
  return useQuery({
    queryKey: financeKeys.balances(farmId, filters),
    queryFn: ({ signal }) => financeApi.balances(farmId, filters, signal),
    placeholderData: keepPreviousData,
  });
}

export function usePartyBalanceQuery(
  farmId: string,
  partyId: string,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: financeKeys.partyBalance(farmId, partyId),
    queryFn: ({ signal }) => financeApi.partyBalance(farmId, partyId, signal),
    enabled,
  });
}

/** Payment modal figures from the backend (AN-96). */
export function usePaymentPreviewQuery(body: PaymentPreviewRequest) {
  return useQuery({
    queryKey: financeKeys.paymentPreview(body),
    queryFn: ({ signal }) => financeApi.paymentPreview(body, signal),
    placeholderData: keepPreviousData,
  });
}

/** Kassa drawer figures from the backend (AN-96); null = the kassas are not picked yet. */
export function useCashOperationPreviewQuery(body: CashOperationPreviewRequest | null) {
  return useQuery({
    queryKey: body
      ? financeKeys.cashOperationPreview(body)
      : [...financeKeys.all, 'cash-operation-preview'],
    queryFn: body ? ({ signal }) => financeApi.cashOperationPreview(body, signal) : skipToken,
    placeholderData: keepPreviousData,
  });
}
