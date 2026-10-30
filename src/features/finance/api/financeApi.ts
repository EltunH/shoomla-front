import { apiPage, apiRequest, signalOption } from '@/shared/api';
import {
  balanceListSchema,
  balancesTodaySchema,
  balanceSummarySchema,
  cashAccountsSchema,
  cashbookRowSchema,
  cashOperationPreviewSchema,
  cashOperationSchema,
  partyBalanceSchema,
  paymentPreviewSchema,
  paymentSchema,
} from '../schemas';
import type {
  BalanceFilters,
  CashbookFilters,
  CashOperationPreviewRequest,
  CashOperationRequest,
  PaymentPreviewRequest,
  PaymentRequest,
} from '../types';

/** Farm of the request; null = «Bütün bağlar»: no `farmId`, every farm of the user's scope (AN-117). */
type FarmScope = string | null;

const farmQuery = (farmId: FarmScope): Record<string, string> => (farmId ? { farmId } : {});

/** The prototype shows the newest 25 movements and says how many older ones are left (P:9214, P:9225). */
export const CASHBOOK_LIMIT = 25;

export const financeKeys = {
  all: ['finance'] as const,
  farm: (farmId: FarmScope) => [...financeKeys.all, farmId] as const,
  cash: (farmId: FarmScope) => [...financeKeys.farm(farmId), 'cash'] as const,
  cashbook: (farmId: FarmScope, filters: CashbookFilters) =>
    [...financeKeys.farm(farmId), 'cashbook', filters] as const,
  balanceSummary: (farmId: FarmScope) => [...financeKeys.farm(farmId), 'balance-summary'] as const,
  balancesToday: (farmId: FarmScope) => [...financeKeys.farm(farmId), 'balances-today'] as const,
  balances: (farmId: FarmScope, filters: BalanceFilters) =>
    [...financeKeys.farm(farmId), 'balances', filters] as const,
  partyBalance: (farmId: string, partyId: string) =>
    [...financeKeys.farm(farmId), 'party-balance', partyId] as const,
  paymentPreview: (body: PaymentPreviewRequest) =>
    [...financeKeys.farm(body.farmId), 'payment-preview', body] as const,
  cashOperationPreview: (body: CashOperationPreviewRequest) =>
    [...financeKeys.farm(body.farmId), 'cash-operation-preview', body] as const,
};

/** Only the set filters go out; `side` always. */
function balanceQuery(farmId: FarmScope, filters: BalanceFilters): Record<string, string> {
  const query: Record<string, string> = { ...farmQuery(farmId), side: filters.side };
  if (filters.bucket) query.bucket = filters.bucket;
  if (filters.type) query.type = filters.type;
  if (filters.sort) query.sort = filters.sort;
  if (filters.from) query.from = filters.from;
  if (filters.to) query.to = filters.to;
  return query;
}

export const financeApi = {
  cash: (farmId: FarmScope, signal?: AbortSignal) =>
    apiRequest('/accounts/cash', cashAccountsSchema, {
      query: farmQuery(farmId),
      ...signalOption(signal),
    }),
  cashbook: (farmId: FarmScope, filters: CashbookFilters, signal?: AbortSignal) =>
    apiPage('/accounts/cashbook', cashbookRowSchema, {
      query: {
        ...farmQuery(farmId),
        ...(filters.q ? { q: filters.q } : {}),
        ...(filters.kind ? { kind: filters.kind } : {}),
        limit: String(CASHBOOK_LIMIT),
      },
      ...signalOption(signal),
    }),
  /** Section totals and receivable aging (AN-104, inferred path). */
  balanceSummary: (farmId: FarmScope, signal?: AbortSignal) =>
    apiRequest('/balances/summary', balanceSummarySchema, {
      query: farmQuery(farmId),
      ...signalOption(signal),
    }),
  /** «Bu gün» lists (AN-103, inferred path). */
  balancesToday: (farmId: FarmScope, signal?: AbortSignal) =>
    apiRequest('/balances/today', balancesTodaySchema, {
      query: farmQuery(farmId),
      ...signalOption(signal),
    }),
  balances: (farmId: FarmScope, filters: BalanceFilters, signal?: AbortSignal) =>
    apiRequest('/balances', balanceListSchema, {
      query: balanceQuery(farmId, filters),
      ...signalOption(signal),
    }),
  partyBalance: (farmId: string, partyId: string, signal?: AbortSignal) =>
    apiRequest(`/balances/${encodeURIComponent(partyId)}`, partyBalanceSchema, {
      query: { farmId },
      ...signalOption(signal),
    }),
  /** AN-96 (inferred path). */
  paymentPreview: (body: PaymentPreviewRequest, signal?: AbortSignal) =>
    apiRequest('/payments/preview', paymentPreviewSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  /** A party payment goes to `/payments`, a wage debt to `/payments/wages` (AC-4, AC-7). */
  createPayment: (body: PaymentRequest) =>
    apiRequest('categoryId' in body ? '/payments/wages' : '/payments', paymentSchema, {
      method: 'POST',
      body,
    }),
  /** AN-96 (inferred path). */
  cashOperationPreview: (body: CashOperationPreviewRequest, signal?: AbortSignal) =>
    apiRequest('/cash-operations/preview', cashOperationPreviewSchema, {
      method: 'POST',
      body,
      ...signalOption(signal),
    }),
  createCashOperation: (body: CashOperationRequest) =>
    apiRequest('/cash-operations', cashOperationSchema, { method: 'POST', body }),
  cancelCashOperation: (id: string, reason: string) =>
    apiRequest(`/cash-operations/${encodeURIComponent(id)}/cancel`, cashOperationSchema, {
      method: 'POST',
      body: { reason },
    }),
  cancelPayment: (id: string, reason: string) =>
    apiRequest(`/payments/${encodeURIComponent(id)}/cancel`, paymentSchema, {
      method: 'POST',
      body: { reason },
    }),
};
